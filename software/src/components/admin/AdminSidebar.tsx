"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Car,
  CalendarCheck,
  CalendarDays,
  Users,
  CreditCard,
  Receipt,
  CircleParking,
  Wrench,
  Activity,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Loader2,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import {
  QuickActionsBar,
  QuickActionCar,
  QuickActionCustomer,
  QuickActionBooking,
  QuickActionParking,
} from "./QuickActionsBar";

interface AdminShellProps {
  userRole?: string;
  userName?: string;
  quickActionData?: {
    cars: QuickActionCar[];
    customers: QuickActionCustomer[];
    bookings: QuickActionBooking[];
    parkingRecords: QuickActionParking[];
  };
  children: React.ReactNode;
}

export function AdminShell({
  userRole,
  userName,
  quickActionData,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [navigatingTo, setNavigatingTo] = useState<string | null>(null);

  useEffect(() => {
    setNavigatingTo(null);
  }, [pathname]);

  const navItems = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/cars", label: "Fleet Management", icon: Car },
    { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck },
    { href: "/admin/calendar", label: "Reservation Calendar", icon: CalendarDays },
    { href: "/admin/customers", label: "Customers CRM", icon: Users },
    { href: "/admin/parking", label: "Car Parking (Monthly)", icon: CircleParking },
    { href: "/admin/payments", label: "Payments & Ledger", icon: CreditCard },
    { href: "/admin/invoices", label: "Invoices & Billing", icon: Receipt },
    { href: "/admin/maintenance", label: "Maintenance", icon: Wrench },
    { href: "/admin/activity", label: "Activity Log", icon: Activity },
    ...(userRole === "ADMIN"
      ? [{ href: "/admin/settings", label: "Business Settings", icon: Settings }]
      : []),
  ];

  const currentNav =
    navItems.find((item) => item.href === pathname) ||
    navItems.find((item) => item.href !== "/admin" && pathname.startsWith(item.href));

  const initials = (userName || "WM")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const SidebarContent = ({ onNavigate }: { onNavigate?: () => void }) => (
    <div className="flex flex-col h-full bg-slate-950 text-slate-300 border-r border-slate-800/80">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80 shrink-0">
        <Link
          href="/admin"
          onClick={onNavigate}
          className="flex items-center gap-3 min-w-0 flex-1"
        >
          <div className="relative w-9 h-9 shrink-0 rounded-lg bg-white/5 p-1 ring-1 ring-white/10">
            <Image
              src="/Warraich-Motors-logo.png"
              alt="Warraich Motors Gujrat"
              fill
              className="object-contain p-0.5"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-extrabold text-[13px] text-white tracking-tight leading-tight truncate">
              WARRAICH <span className="text-brand-300">MOTORS</span>
            </div>
            <div className="text-[10px] font-semibold text-slate-400 tracking-wide truncate mt-0.5">
              Staff Portal &bull; Gujrat
            </div>
          </div>
        </Link>

        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 lg:hidden shrink-0"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto custom-scrollbar">
        <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">
          Operations
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const isLoadingLink = navigatingTo === item.href && !isActive;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => {
                if (pathname !== item.href) setNavigatingTo(item.href);
                if (onNavigate) onNavigate();
              }}
              className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                isActive
                  ? "bg-brand-600 text-white font-semibold shadow-sm shadow-brand-900/40"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/70"
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? "text-white" : "text-slate-400"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {isLoadingLink && (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-300 shrink-0" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Profile & Actions */}
      <div className="p-3 border-t border-slate-800/80 space-y-2.5 shrink-0 bg-slate-950">
        <a
          href={process.env.NEXT_PUBLIC_WEBSITE_URL || "https://warraichmotorsgujrat.com"}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800/80 transition"
        >
          <span className="truncate">View Public Website</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>

        <div className="pt-2 border-t border-slate-800/70 flex items-center gap-2.5 px-1">
          <div className="w-8 h-8 rounded-full bg-brand-600/30 border border-brand-400/30 text-brand-200 flex items-center justify-center text-[11px] font-extrabold shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-white truncate">
              {userName || "Staff Member"}
            </div>
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
              {userRole || "STAFF"}
            </div>
          </div>

          <form action={logoutAction} className="shrink-0">
            <button
              type="submit"
              title="Sign Out"
              className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50/90 text-slate-900">
      {/* Top Route Navigation Loading Bar */}
      {navigatingTo && (
        <div className="fixed top-0 left-0 right-0 z-[70] h-0.5 bg-brand-100 overflow-hidden print:hidden">
          <div className="h-full bg-brand-600 w-2/3 animate-pulse rounded-r-full" />
        </div>
      )}
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen print:hidden">
        <SidebarContent />
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex print:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            <SidebarContent onNavigate={() => setMobileNavOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-slate-200/90 bg-white px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 shadow-[0_1px_2px_rgba(15,23,42,0.03)] print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs min-w-0">
              <span className="hidden sm:inline font-bold text-slate-400 uppercase tracking-wider">
                Warraich Portal
              </span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="font-bold text-slate-800 truncate">
                {currentNav?.label || "Management Hub"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {quickActionData && (
              <QuickActionsBar
                cars={quickActionData.cars}
                customers={quickActionData.customers}
                bookings={quickActionData.bookings}
                parkingRecords={quickActionData.parkingRecords}
              />
            )}
            <div className="hidden 2xl:flex items-center gap-2 text-xs pl-2 border-l border-slate-200">
              <span className="font-bold text-slate-800">{userName}</span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-50 text-brand-700 border border-brand-200/70 uppercase tracking-wider">
                {userRole}
              </span>
            </div>
            <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-[11px] font-bold sm:hidden">
              {initials}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

/* Keep legacy AdminSidebar export for backward compatibility */
export function AdminSidebar({
  userRole,
  userName,
}: {
  userRole?: string;
  userName?: string;
}) {
  return (
    <AdminShell userRole={userRole} userName={userName}>
      {null}
    </AdminShell>
  );
}
