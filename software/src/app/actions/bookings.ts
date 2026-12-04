"use server";

import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth/session";
import { createBookingRequestSchema, bookingStatusUpdateSchema } from "@/lib/validations/booking";
import { createBookingSafe, BookingConflictError, CarNotRentableError } from "@/lib/booking-engine/availability";
import { validateBookingTransition } from "@/lib/booking-engine/state-machine";
import { revalidatePath } from "next/cache";
import { BookingStatus } from "@/types";
import { logActivity } from "@/lib/activity";

export async function submitPublicBookingAction(formData: {
  carId: string;
  pickupDateTime: string;
  returnDateTime: string;
  pickupLocation: string;
  returnLocation: string;
  fullName: string;
  email: string;
  phone: string;
  address?: string;
  nationalIdOrPassport?: string;
  customerNotes?: string;
  extras?: Array<{ extraId: string; quantity: number }>;
}) {
  const validation = createBookingRequestSchema.safeParse(formData);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.errors[0]?.message || "Invalid booking data",
    };
  }

  try {
    const booking = await createBookingSafe({
      carId: formData.carId,
      pickupDateTime: formData.pickupDateTime,
      returnDateTime: formData.returnDateTime,
      pickupLocation: formData.pickupLocation,
      returnLocation: formData.returnLocation,
      fullName: formData.fullName,
      email: formData.email,
      phone: formData.phone,
      address: formData.address,
      nationalIdOrPassport: formData.nationalIdOrPassport,
      customerNotes: formData.customerNotes,
      extras: formData.extras,
    });

    revalidatePath("/admin/bookings");
    revalidatePath("/admin");

    await logActivity({
      userName: formData.fullName,
      userRole: "PUBLIC",
      module: "BOOKING",
      action: "CREATED",
      entityId: booking.id,
      entityLabel: booking.bookingReference,
      description: `Online booking ${booking.bookingReference} submitted by ${formData.fullName} (PKR ${Number(booking.totalAmount).toLocaleString()})`,
      metadata: {
        carId: formData.carId,
        pickupDateTime: formData.pickupDateTime,
        returnDateTime: formData.returnDateTime,
        totalAmount: Number(booking.totalAmount),
      },
    });

    return {
      success: true,
      bookingReference: booking.bookingReference,
      bookingId: booking.id,
      totalAmount: Number(booking.totalAmount),
      currency: booking.currency,
    };
  } catch (error: any) {
    if (error instanceof BookingConflictError || error instanceof CarNotRentableError) {
      return {
        success: false,
        error: error.message,
      };
    }
    console.error("Booking creation error:", error);
    return {
      success: false,
      error: error.message || "Failed to process booking request. Please try again.",
    };
  }
}

export async function updateBookingStatusAction(input: {
  bookingId: string;
  status: BookingStatus;
  reason?: string;
  internalNotes?: string;
}) {
  const staffUser = await requireAuth(["ADMIN", "STAFF"]);

  const validation = bookingStatusUpdateSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.errors[0]?.message || "Invalid status update data",
    };
  }

  const existingBooking = await prisma.booking.findUnique({
    where: { id: input.bookingId },
    include: { car: true },
  });

  if (!existingBooking) {
    return { success: false, error: "Booking not found" };
  }

  try {
    validateBookingTransition(existingBooking.status as BookingStatus, input.status);

    const updated = await prisma.$transaction(async (tx) => {
      // If moving to ACTIVE, we can update the car's operational status to RENTED
      if (input.status === "ACTIVE") {
        await tx.car.update({
          where: { id: existingBooking.carId },
          data: { operationalStatus: "RENTED" },
        });
      } else if (input.status === "COMPLETED" || input.status === "CANCELLED") {
        // If car was rented, free it back to AVAILABLE if no other active booking
        const activeBookingsCount = await tx.booking.count({
          where: {
            carId: existingBooking.carId,
            id: { not: existingBooking.id },
            status: "ACTIVE",
          },
        });
        if (activeBookingsCount === 0) {
          await tx.car.update({
            where: { id: existingBooking.carId },
            data: { operationalStatus: "AVAILABLE" },
          });
        }
      }

      const booking = await tx.booking.update({
        where: { id: input.bookingId },
        data: {
          status: input.status,
          internalNotes: input.internalNotes !== undefined ? input.internalNotes : existingBooking.internalNotes,
          auditLogs: {
            create: {
              userId: staffUser.id,
              action: `STATUS_CHANGE_TO_${input.status}`,
              fromStatus: existingBooking.status,
              toStatus: input.status,
              details: input.reason || `Status updated by ${staffUser.name}`,
            },
          },
        },
      });

      return booking;
    }, { maxWait: 10000, timeout: 25000 });

    revalidatePath("/admin/bookings");
    revalidatePath("/admin/invoices");
    revalidatePath("/admin");
    revalidatePath(`/booking/${existingBooking.bookingReference}`);

    if (input.status === "COMPLETED") {
      try {
        const { syncFinalInvoiceForBooking } = await import("./invoices");
        await syncFinalInvoiceForBooking(existingBooking.id, true);
      } catch (invErr) {
        console.warn("Auto-invoice generation on completion failed:", invErr);
      }
    }

    await logActivity({
      userId: staffUser.id,
      userName: staffUser.name,
      userRole: staffUser.role,
      module: "BOOKING",
      action: "STATUS_CHANGED",
      entityId: existingBooking.id,
      entityLabel: existingBooking.bookingReference,
      description: `Booking ${existingBooking.bookingReference} (${existingBooking.car.make} ${existingBooking.car.model}) status changed from ${existingBooking.status} to ${input.status}${input.reason ? ` — ${input.reason}` : ""}`,
      metadata: { fromStatus: existingBooking.status, toStatus: input.status },
    });

    return { success: true, booking: updated };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to update booking status" };
  }
}

export async function createAdminBookingAction(input: {
  carId: string;
  pickupDateTime: string;
  returnDateTime: string;
  pickupLocation: string;
  returnLocation: string;
  fullName: string;
  email?: string;
  phone: string;
  address?: string;
  nationalIdOrPassport?: string;
  customerNotes?: string;
}) {
  const staff = await requireAuth(["ADMIN", "STAFF"]);

  const emailToUse = input.email ? input.email.trim() : "";

  try {
    const booking = await createBookingSafe({
      carId: input.carId,
      pickupDateTime: input.pickupDateTime,
      returnDateTime: input.returnDateTime,
      pickupLocation: input.pickupLocation || "Ramtalai Chowk, Gujrat Hub",
      returnLocation: input.returnLocation || "Ramtalai Chowk, Gujrat Hub",
      fullName: input.fullName.trim(),
      email: emailToUse,
      phone: input.phone.trim(),
      address: input.address?.trim() || undefined,
      nationalIdOrPassport: input.nationalIdOrPassport?.trim() || undefined,
      customerNotes: input.customerNotes?.trim() || undefined,
      userId: staff.id,
    });

    revalidatePath("/admin/bookings");
    revalidatePath("/admin/calendar");
    revalidatePath("/admin");

    await logActivity({
      userId: staff.id,
      userName: staff.name,
      userRole: staff.role,
      module: "BOOKING",
      action: "CREATED",
      entityId: booking.id,
      entityLabel: booking.bookingReference,
      description: `Created booking ${booking.bookingReference} for ${input.fullName} (PKR ${Number(booking.totalAmount).toLocaleString()})`,
      metadata: {
        carId: input.carId,
        pickupDateTime: input.pickupDateTime,
        returnDateTime: input.returnDateTime,
        totalAmount: Number(booking.totalAmount),
      },
    });

    return {
      success: true,
      bookingReference: booking.bookingReference,
      bookingId: booking.id,
      totalAmount: Number(booking.totalAmount),
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to create booking",
    };
  }
}

export async function deleteBookingAction(id: string) {
  await requireAuth(["ADMIN"]);
  const { softDeleteEntityAction } = await import("./trash");
  return softDeleteEntityAction("BOOKING", id);
}
