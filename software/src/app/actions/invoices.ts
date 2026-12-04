"use server";

import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth/session";
import { revalidatePath } from "next/cache";
import { softDeleteEntityAction } from "./trash";
import { logActivity } from "@/lib/activity";

function generateInvoiceNumber(): string {
  const d = new Date();
  const yearMonth = `${d.getFullYear().toString().slice(-2)}${(d.getMonth() + 1).toString().padStart(2, "0")}`;
  const random = Math.floor(1000 + Math.random() * 9000);
  return `WM-INV-${yearMonth}-${random}`;
}

export async function createInvoiceAction(input: {
  bookingId?: string;
  customerId?: string;
  carId?: string;
  invoiceDate?: string;
  dueDate?: string;
  customerName: string;
  customerCnic?: string;
  customerPhone: string;
  pickupLocation?: string;
  dropoffLocation?: string;
  vehicleColor?: string;
  vehicleMakeModel: string;
  modelYearNumber: string;
  rentalStartDate: string;
  rentalEndDate: string;
  rentPerDay: number;
  numberOfDays?: number;
  advancePaid?: number;
  otherCharges?: number;
  discount?: number;
  paymentMethod?: "CASH" | "BANK_TRANSFER" | "CREDIT_CARD" | "POS" | "CHEQUE";
  status?: string;
  terms?: string;
  notes?: string;
}) {
  const staff = await requireAuth(["ADMIN", "STAFF"]);

  if (!input.customerName || !input.customerPhone || !input.vehicleMakeModel) {
    return { success: false, error: "Please fill required customer and vehicle details" };
  }

  try {
    const start = new Date(input.rentalStartDate);
    const end = new Date(input.rentalEndDate);

    // Calculate days if not provided
    let days = input.numberOfDays;
    if (!days || days <= 0) {
      const diffHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      days = Math.max(1, Math.ceil(diffHours / 24));
    }

    const rentPerDay = Number(input.rentPerDay) || 0;
    const totalRent = Math.round(rentPerDay * days);
    const otherCharges = Number(input.otherCharges) || 0;
    const discount = Number(input.discount) || 0;
    const grandTotal = Math.max(0, totalRent + otherCharges - discount);
    const advancePaid = Number(input.advancePaid) || 0;
    const balanceDue = Math.max(0, grandTotal - advancePaid);

    let status = input.status || "UNPAID";
    if (balanceDue === 0 && grandTotal > 0) {
      status = "PAID";
    } else if (advancePaid > 0 && balanceDue > 0) {
      status = "PARTIAL";
    }

    const invoiceNumber = generateInvoiceNumber();

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        invoiceDate: input.invoiceDate ? new Date(input.invoiceDate) : new Date(),
        dueDate: input.dueDate ? new Date(input.dueDate) : end,
        currency: "PKR",
        status,
        bookingId: input.bookingId || null,
        customerId: input.customerId || null,
        carId: input.carId || null,
        customerName: input.customerName.trim(),
        customerCnic: input.customerCnic?.trim() || null,
        customerPhone: input.customerPhone.trim(),
        pickupLocation: input.pickupLocation?.trim() || "Gujrat Main Hub",
        dropoffLocation: input.dropoffLocation?.trim() || "Gujrat Main Hub",
        vehicleColor: input.vehicleColor?.trim() || null,
        vehicleMakeModel: input.vehicleMakeModel.trim(),
        modelYearNumber: input.modelYearNumber.trim(),
        rentalStartDate: start,
        rentalEndDate: end,
        rentPerDay,
        numberOfDays: days,
        totalRent,
        advancePaid,
        otherCharges,
        discount,
        grandTotal,
        balanceDue,
        paymentMethod: input.paymentMethod || "CASH",
        terms: input.terms || undefined,
        notes: input.notes?.trim() || null,
      },
    });

    revalidatePath("/admin/invoices");
    revalidatePath("/admin/bookings");
    revalidatePath("/admin");

    await logActivity({
      userId: staff.id,
      userName: staff.name,
      userRole: staff.role,
      module: "INVOICE",
      action: "CREATED",
      entityId: invoice.id,
      entityLabel: invoice.invoiceNumber,
      description: `Created Proforma Invoice ${invoice.invoiceNumber} for ${invoice.customerName} (${invoice.vehicleMakeModel}) — PKR ${grandTotal.toLocaleString()}`,
      metadata: { grandTotal, advancePaid, balanceDue, status },
    });

    return { success: true, invoice };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to create invoice" };
  }
}

export async function syncFinalInvoiceForBooking(bookingId: string, createIfMissing = true) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      customer: true,
      car: true,
      payments: {
        where: { isDeleted: false },
        orderBy: { paidAt: "desc" },
      },
    },
  });

  if (!booking || booking.isDeleted) {
    return null;
  }

  const start = new Date(booking.pickupDateTime);
  const end = new Date(booking.returnDateTime);
  const diffHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
  const days = Math.max(1, Math.ceil(diffHours / 24));

  const totalRent = Number(booking.rentalPrice);
  const rentPerDay = Math.round(totalRent / days);
  const otherCharges = Number(booking.extrasTotal) + Number(booking.depositAmount);
  const discount = Number(booking.discount) || 0;
  const grandTotal = Number(booking.totalAmount);
  const advancePaid = Number(booking.amountPaid);
  const balanceDue = Math.max(0, grandTotal - advancePaid);

  let status = "UNPAID";
  if (balanceDue === 0 && grandTotal > 0) status = "PAID";
  else if (advancePaid > 0) status = "PARTIAL";

  const latestMethod = booking.payments?.[0]?.paymentMethod || "CASH";
  const isFinal = booking.status === "COMPLETED";

  const existing = await prisma.invoice.findFirst({
    where: { bookingId, isDeleted: false },
  });

  if (existing) {
    return await prisma.invoice.update({
      where: { id: existing.id },
      data: {
        rentPerDay,
        numberOfDays: days,
        totalRent,
        otherCharges,
        discount,
        grandTotal,
        advancePaid,
        balanceDue,
        status: existing.status === "CANCELLED" ? "CANCELLED" : status,
        paymentMethod: latestMethod,
        notes: isFinal
          ? `Final Invoice — Completed rental (${booking.bookingReference})`
          : existing.notes || `Proforma Invoice — Booking ${booking.bookingReference}`,
      },
    });
  }

  if (!createIfMissing) return null;

  const invoiceNumber = generateInvoiceNumber();

  return await prisma.invoice.create({
    data: {
      invoiceNumber,
      invoiceDate: new Date(),
      dueDate: end,
      currency: booking.currency || "PKR",
      status,
      bookingId: booking.id,
      customerId: booking.customerId,
      carId: booking.carId,
      customerName: booking.customer.fullName,
      customerCnic: booking.customer.drivingLicenceDetails || null,
      customerPhone: booking.customer.phone,
      pickupLocation: booking.pickupLocation || "Gujrat Main Hub",
      dropoffLocation: booking.returnLocation || "Gujrat Main Hub",
      vehicleColor: "Standard",
      vehicleMakeModel: `${booking.car.make} ${booking.car.model}`,
      modelYearNumber: `${booking.car.year} / ${booking.car.registrationNumber}`,
      rentalStartDate: start,
      rentalEndDate: end,
      rentPerDay,
      numberOfDays: days,
      totalRent,
      advancePaid,
      otherCharges,
      discount,
      grandTotal,
      balanceDue,
      paymentMethod: latestMethod,
      notes: isFinal
        ? `Final Invoice — Completed rental (${booking.bookingReference})`
        : `Generated from booking reference ${booking.bookingReference}`,
    },
  });
}

export async function syncCompletedBookingInvoices() {
  try {
    const completedBookings = await prisma.booking.findMany({
      where: { status: "COMPLETED", isDeleted: false },
      select: { id: true },
    });
    for (const b of completedBookings) {
      await syncFinalInvoiceForBooking(b.id, true);
    }

    // Also sync any active invoices linked to non-completed bookings so payments are up to date
    const linkedInvoices = await prisma.invoice.findMany({
      where: {
        isDeleted: false,
        bookingId: { not: null },
      },
      select: { bookingId: true },
    });
    const syncedSet = new Set(completedBookings.map((b) => b.id));
    for (const inv of linkedInvoices) {
      if (inv.bookingId && !syncedSet.has(inv.bookingId)) {
        await syncFinalInvoiceForBooking(inv.bookingId, false);
        syncedSet.add(inv.bookingId);
      }
    }
  } catch (err) {
    console.warn("Failed syncing completed booking invoices:", err);
  }
}

export async function createInvoiceFromBookingAction(bookingId: string) {
  const staff = await requireAuth(["ADMIN", "STAFF"]);

  try {
    const existingBefore = await prisma.invoice.findFirst({
      where: { bookingId, isDeleted: false },
    });

    const invoice = await syncFinalInvoiceForBooking(bookingId, true);
    if (!invoice) {
      return { success: false, error: "Booking not found" };
    }

    revalidatePath("/admin/invoices");
    revalidatePath("/admin/bookings");
    revalidatePath("/admin");

    if (!existingBefore) {
      await logActivity({
        userId: staff.id,
        userName: staff.name,
        userRole: staff.role,
        module: "INVOICE",
        action: "CREATED",
        entityId: invoice.id,
        entityLabel: invoice.invoiceNumber,
        description: `Generated Invoice ${invoice.invoiceNumber} from booking (${invoice.customerName}) — PKR ${Number(invoice.grandTotal).toLocaleString()}`,
        metadata: {
          grandTotal: Number(invoice.grandTotal),
          balanceDue: Number(invoice.balanceDue),
        },
      });
    }

    return { success: true, invoice, alreadyExisted: Boolean(existingBefore) };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to generate invoice from booking" };
  }
}

export async function updateInvoiceStatusAction(id: string, status: string) {
  const staff = await requireAuth(["ADMIN", "STAFF"]);

  try {
    const updated = await prisma.invoice.update({
      where: { id },
      data: { status },
    });
    revalidatePath("/admin/invoices");
    await logActivity({
      userId: staff.id,
      userName: staff.name,
      userRole: staff.role,
      module: "INVOICE",
      action: "STATUS_CHANGED",
      entityId: updated.id,
      entityLabel: updated.invoiceNumber,
      description: `Updated Invoice ${updated.invoiceNumber} (${updated.customerName}) status to ${status}`,
    });
    return { success: true, invoice: updated };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to update invoice status" };
  }
}

export async function deleteInvoiceAction(id: string) {
  await requireAuth(["ADMIN"]);
  return softDeleteEntityAction("INVOICE", id);
}
