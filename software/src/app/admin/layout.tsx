import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { AdminShell } from "@/components/admin/AdminSidebar";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser().catch(() => null);

  // If user is not authenticated, render cleanly (e.g. for /admin/login)
  if (!user) {
    return <>{children}</>;
  }

  let quickActionData = {
    cars: [] as any[],
    customers: [] as any[],
    bookings: [] as any[],
    parkingRecords: [] as any[],
  };

  try {
    const [cars, customers, bookings, parkingRecords] = await Promise.all([
      prisma.car.findMany({
        where: { isDeleted: false },
        select: {
          id: true,
          make: true,
          model: true,
          year: true,
          registrationNumber: true,
          dailyRate: true,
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
        take: 100,
      }),
      prisma.booking.findMany({
        where: {
          isDeleted: false,
          status: { in: ["PENDING", "CONFIRMED", "ACTIVE"] },
        },
        include: {
          customer: { select: { fullName: true, phone: true } },
          car: { select: { make: true, model: true, registrationNumber: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      prisma.parkingRecord.findMany({
        where: { isDeleted: false },
        select: {
          id: true,
          vehiclePlate: true,
          ownerName: true,
          vehicleModel: true,
          monthlyFee: true,
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    ]);

    quickActionData = {
      cars: cars.map((c) => ({
        ...c,
        dailyRate: Number(c.dailyRate),
      })),
      customers,
      bookings: bookings.map((b) => ({
        id: b.id,
        bookingReference: b.bookingReference,
        customerName: b.customer.fullName,
        customerPhone: b.customer.phone,
        carLabel: `${b.car.make} ${b.car.model}`,
        vehiclePlate: b.car.registrationNumber,
        totalAmount: Number(b.totalAmount),
        amountPaid: Number(b.amountPaid),
      })),
      parkingRecords: parkingRecords.map((p) => ({
        ...p,
        monthlyFee: Number(p.monthlyFee),
      })),
    };
  } catch (err) {
    console.warn("Quick actions data fetch error:", err);
  }

  return (
    <AdminShell
      userRole={user.role}
      userName={user.name}
      quickActionData={quickActionData}
    >
      {children}
    </AdminShell>
  );
}
