import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import {
  Car,
  CheckCircle2,
  Clock,
  Calendar,
  AlertTriangle,
  CreditCard,
  Receipt,
  Activity,
} from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await requireAuth(["ADMIN", "STAFF"]).catch(() => null);
  if (!user) {
    redirect("/admin/login");
  }

  const now = new Date();
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  // 1. Fetch real summary statistics
  let totalCars = 0;
  let availableCars = 0;
  let activeRentals = 0;
  let pendingRequests = 0;
  let upcomingPickups = 0;
  let dueReturns = 0;
  let totalOutstanding = 0;
  let recentPending: any[] = [];
  let activeBookings: any[] = [];
  let recentActivity: any[] = [];

  try {
    const [
      tc,
      ac,
      ar,
      pr,
      up,
      dr,
      allBookings,
      pendingList,
      activeList,
      activityList,
    ] = await Promise.all([
      prisma.car.count({ where: { isDeleted: false } }),
      prisma.car.count({ where: { operationalStatus: "AVAILABLE", isPublished: true, isDeleted: false } }),
      prisma.booking.count({ where: { status: "ACTIVE", isDeleted: false } }),
      prisma.booking.count({ where: { status: "PENDING", isDeleted: false } }),
      prisma.booking.count({
        where: {
          status: "CONFIRMED",
          pickupDateTime: { gte: now },
          isDeleted: false,
        },
      }),
      prisma.booking.count({
        where: {
          status: "ACTIVE",
          returnDateTime: { lte: endOfToday },
          isDeleted: false,
        },
      }),
      prisma.booking.findMany({
        where: { status: { not: "CANCELLED" }, isDeleted: false },
        select: { totalAmount: true, amountPaid: true, currency: true },
      }),
      prisma.booking.findMany({
        where: { status: "PENDING", isDeleted: false },
        include: {
          car: true,
          customer: true,
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.booking.findMany({
        where: { status: "ACTIVE", isDeleted: false },
        include: {
          car: true,
          customer: true,
        },
        orderBy: { returnDateTime: "asc" },
        take: 5,
      }),
      prisma.activityLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
    ]);

    totalCars = tc;
    availableCars = ac;
    activeRentals = ar;
    pendingRequests = pr;
    upcomingPickups = up;
    dueReturns = dr;
    recentPending = pendingList;
    activeBookings = activeList;
    recentActivity = activityList;

    for (const b of allBookings) {
      const diff = Number(b.totalAmount) - Number(b.amountPaid);
      if (diff > 0) totalOutstanding += diff;
    }
  } catch (err) {
    console.warn("Database not accessible in admin dashboard:", err);
  }


  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Fleet Operations Overview
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time status of Warraich Motors fleet, reservations, and customer collections.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/invoices"
            className="inline-flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-sm transition"
          >
            <Receipt className="w-3.5 h-3.5 text-brand-600" />
            <span>Invoices</span>
          </Link>
          <Link
            href="/admin/payments"
            className="inline-flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-sm transition"
          >
            <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
            <span>Payments</span>
          </Link>
          <Link
            href="/admin/cars"
            className="inline-flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-sm transition"
          >
            <Car className="w-3.5 h-3.5 text-slate-600" />
            <span>Manage Fleet</span>
          </Link>
          <Link
            href="/admin/bookings"
            className="inline-flex items-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>All Bookings</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Total Fleet */}
        <Link
          href="/admin/cars"
          className="bg-white p-4 rounded-2xl border border-slate-200/90 hover:border-slate-300 shadow-sm hover:shadow transition flex flex-col justify-between gap-2 min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">
              Fleet
            </span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
              <Car className="w-3.5 h-3.5 text-blue-600" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 tabular-nums">{totalCars}</div>
            <div className="text-[11px] text-slate-500 truncate mt-0.5">{availableCars} currently available</div>
          </div>
        </Link>

        {/* Pending Requests */}
        <Link
          href="/admin/bookings"
          className="bg-white p-4 rounded-2xl border border-slate-200/90 hover:border-amber-300 shadow-sm hover:shadow transition flex flex-col justify-between gap-2 min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 truncate">
              Pending
            </span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-amber-600 tabular-nums">{pendingRequests}</div>
            <div className="text-[11px] text-slate-500 truncate mt-0.5">Require staff approval</div>
          </div>
        </Link>

        {/* Active Rentals */}
        <Link
          href="/admin/bookings"
          className="bg-white p-4 rounded-2xl border border-slate-200/90 hover:border-emerald-300 shadow-sm hover:shadow transition flex flex-col justify-between gap-2 min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 truncate">
              Active
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-emerald-600 tabular-nums">{activeRentals}</div>
            <div className="text-[11px] text-slate-500 truncate mt-0.5">Out with customers</div>
          </div>
        </Link>

        {/* Upcoming Pickups */}
        <Link
          href="/admin/calendar"
          className="bg-white p-4 rounded-2xl border border-slate-200/90 hover:border-blue-300 shadow-sm hover:shadow transition flex flex-col justify-between gap-2 min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 truncate">
              Pickups
            </span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
              <Calendar className="w-3.5 h-3.5 text-blue-500" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-blue-600 tabular-nums">{upcomingPickups}</div>
            <div className="text-[11px] text-slate-500 truncate mt-0.5">Confirmed upcoming</div>
          </div>
        </Link>

        {/* Due Returns */}
        <Link
          href="/admin/bookings"
          className="bg-white p-4 rounded-2xl border border-slate-200/90 hover:border-purple-300 shadow-sm hover:shadow transition flex flex-col justify-between gap-2 min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-600 truncate">
              Due Today
            </span>
            <div className="w-7 h-7 rounded-lg bg-purple-50 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-3.5 h-3.5 text-purple-500" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-purple-600 tabular-nums">{dueReturns}</div>
            <div className="text-[11px] text-slate-500 truncate mt-0.5">Expiring returns</div>
          </div>
        </Link>

        {/* Outstanding Balances */}
        <Link
          href="/admin/payments"
          className="bg-white p-4 rounded-2xl border border-slate-200/90 hover:border-emerald-300 shadow-sm hover:shadow transition flex flex-col justify-between gap-2 min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 truncate">
              Receivable
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
              <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
            </div>
          </div>
          <div>
            <div className="text-xl font-black text-slate-900 truncate tabular-nums">
              {formatCurrency(totalOutstanding, "PKR")}
            </div>
            <div className="text-[11px] text-slate-500 truncate mt-0.5">Uncollected balances</div>
          </div>
        </Link>
      </div>

      {/* Main Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Pending Requests Needing Approval */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Pending Booking Requests</h2>
              <p className="text-xs text-slate-500">Requests submitted online awaiting manual approval</p>
            </div>
            <Link
              href="/admin/bookings?status=PENDING"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              View all &rarr;
            </Link>
          </div>

          {recentPending.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {recentPending.map((b) => (
                <div key={b.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{b.bookingReference}</span>
                      <span className="text-xs text-slate-500">&bull; {b.customer.fullName}</span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {b.car.make} {b.car.model} &bull; {formatDateTime(b.pickupDateTime)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold text-xs text-slate-900">
                      {formatCurrency(b.totalAmount, b.currency)}
                    </span>
                    <Link
                      href={`/admin/bookings?search=${b.bookingReference}`}
                      className="bg-blue-50 text-blue-700 hover:bg-blue-100 px-2.5 py-1 rounded-lg text-xs font-bold transition"
                    >
                      Review
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
              No pending requests. All bookings reviewed!
            </div>
          )}
        </div>

        {/* Active Rentals Out on Road */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Active Rentals</h2>
              <p className="text-xs text-slate-500">Vehicles currently dispatched with customers</p>
            </div>
            <Link
              href="/admin/bookings?status=ACTIVE"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              View all &rarr;
            </Link>
          </div>

          {activeBookings.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {activeBookings.map((b) => (
                <div key={b.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{b.bookingReference}</span>
                      <span className="text-xs text-emerald-600 font-semibold">&bull; Active</span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {b.car.make} {b.car.model} &bull; Return: {formatDateTime(b.returnDateTime)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-bold text-slate-900">{b.customer.fullName}</div>
                    <div className="text-[11px] text-slate-500">{b.customer.phone}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
              No vehicles currently active on rent.
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity Log Feed */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Portal Activity</h2>
              <p className="text-xs text-slate-500">Latest staff actions, payments, bookings, and fleet updates</p>
            </div>
          </div>
          <Link
            href="/admin/activity"
            className="text-xs font-bold text-brand-600 hover:text-brand-700"
          >
            Full Activity Log &rarr;
          </Link>
        </div>

        {recentActivity.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {recentActivity.map((log) => (
              <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-[10px] uppercase shrink-0">
                    {log.module}
                  </span>
                  <span className="text-slate-800 font-medium truncate">{log.description}</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-slate-500 shrink-0">
                  <span className="font-bold text-slate-700">{log.userName}</span>
                  <span>&bull;</span>
                  <span>{formatDateTime(log.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
            No activity recorded yet. New bookings, payments, and updates will appear here.
          </div>
        )}
      </div>
    </div>
  );
}
