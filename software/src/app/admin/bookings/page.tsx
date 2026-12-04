import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { BookingManager } from "@/components/admin/BookingManager";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams?: { status?: string; search?: string };
}) {
  const user = await requireAuth(["ADMIN", "STAFF"]).catch(() => null);
  if (!user) {
    redirect("/admin/login");
  }

  const [bookings, cars, customers] = await Promise.all([
    prisma.booking.findMany({
      where: { isDeleted: false },
      include: {
        car: true,
        customer: true,
        extras: true,
        payments: {
          where: { isDeleted: false },
          orderBy: { paidAt: "desc" },
        },
        invoices: {
          where: { isDeleted: false },
          select: {
            id: true,
            invoiceNumber: true,
            status: true,
            grandTotal: true,
            balanceDue: true,
          },
          orderBy: { createdAt: "desc" },
        },
        inspections: {
          orderBy: { createdAt: "desc" },
        },
        auditLogs: {
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.car.findMany({
      where: { operationalStatus: { in: ["AVAILABLE", "RENTED"] }, isDeleted: false },
      select: {
        id: true,
        make: true,
        model: true,
        year: true,
        registrationNumber: true,
        dailyRate: true,
        currency: true,
      },
      orderBy: { make: "asc" },
    }),
    prisma.customer.findMany({
      where: { isDeleted: false },
      select: {
        id: true,
        fullName: true,
        phone: true,
        email: true,
        drivingLicenceDetails: true,
      },
      orderBy: { fullName: "asc" },
      take: 150,
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Booking Administration
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Create reservations, review pending requests, run vehicle & Mobil oil inspections, collect payments, and issue proforma invoices.
        </p>
      </div>

      <BookingManager
        initialBookings={bookings}
        cars={cars.map((c) => ({ ...c, dailyRate: Number(c.dailyRate) }))}
        customers={customers}
        initialStatus={searchParams?.status || "ALL"}
        initialSearch={searchParams?.search || ""}
      />
    </div>
  );
}
