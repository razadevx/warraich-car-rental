import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { InvoiceManager } from "@/components/admin/InvoiceManager";
import { syncCompletedBookingInvoices } from "@/app/actions/invoices";

export const dynamic = "force-dynamic";

export default async function AdminInvoicesPage() {
  const user = await requireAuth(["ADMIN", "STAFF"]).catch(() => null);
  if (!user) {
    redirect("/admin/login");
  }

  // Ensure every COMPLETED booking has a Final Invoice and all booking-linked invoices reflect latest payments
  await syncCompletedBookingInvoices();

  // Fetch all non-deleted invoices with booking, payment history, extras & latest inspection
  const invoices = await prisma.invoice.findMany({
    where: { isDeleted: false },
    include: {
      booking: {
        include: {
          payments: {
            where: { isDeleted: false },
            orderBy: { paidAt: "asc" },
          },
          extras: true,
          inspections: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      },
    },
    orderBy: { invoiceDate: "desc" },
  });

  // Fetch active/completed bookings for invoice generation dropdown
  const bookings = await prisma.booking.findMany({
    where: { isDeleted: false },
    include: {
      customer: { select: { fullName: true, phone: true, drivingLicenceDetails: true } },
      car: { select: { make: true, model: true, year: true, registrationNumber: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  // Fetch active fleet cars
  const cars = await prisma.car.findMany({
    where: { isDeleted: false },
    select: { id: true, make: true, model: true, year: true, registrationNumber: true, dailyRate: true },
    orderBy: { make: "asc" },
  });

  // Fetch customers
  const customers = await prisma.customer.findMany({
    where: { isDeleted: false },
    select: { id: true, fullName: true, phone: true, drivingLicenceDetails: true },
    orderBy: { fullName: "asc" },
  });

  const serializedInvoices = JSON.parse(JSON.stringify(invoices));
  const serializedBookings = JSON.parse(JSON.stringify(bookings));

  return (
    <InvoiceManager
      initialInvoices={serializedInvoices}
      bookings={serializedBookings}
      cars={cars.map((c) => ({ ...c, dailyRate: Number(c.dailyRate) }))}
      customers={customers}
      userRole={user.role}
    />
  );
}
