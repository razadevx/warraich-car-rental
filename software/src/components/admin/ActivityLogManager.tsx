"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Activity,
  Calendar,
  Search,
  Filter,
  Download,
  RefreshCw,
  Loader2,
  CalendarCheck,
  Users,
  Car,
  CreditCard,
  Receipt,
  CircleParking,
  Wrench,
  ShieldCheck,
  Trash2,
  Settings,
  LogIn,
  Clock,
  User,
} from "lucide-react";
import { getActivityLogsAction, ActivityFilterInput } from "@/app/actions/activity";

interface ActivityLogItem {
  id: string;
  userId: string | null;
  userName: string;
  userRole: string;
  module: string;
  action: string;
  entityId: string | null;
  entityLabel: string | null;
  description: string;
  metadata: string | null;
  createdAt: string;
}

interface ActivityLogManagerProps {
  initialLogs: ActivityLogItem[];
  staffNames: string[];
}

export function ActivityLogManager({
  initialLogs,
  staffNames,
}: ActivityLogManagerProps) {
  const [logs, setLogs] = useState<ActivityLogItem[]>(initialLogs);
  const [range, setRange] = useState<ActivityFilterInput["range"]>("TODAY");
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [moduleFilter, setModuleFilter] = useState("ALL");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [userFilter, setUserFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const fetchFilteredLogs = async (overrides?: Partial<ActivityFilterInput>) => {
    setIsLoading(true);
    try {
      const nextRange = overrides?.range ?? range;
      const res = await getActivityLogsAction({
        range: nextRange,
        startDate: overrides?.startDate ?? startDate,
        endDate: overrides?.endDate ?? endDate,
        module: overrides?.module ?? moduleFilter,
        action: overrides?.action ?? actionFilter,
        userName: overrides?.userName ?? userFilter,
        search: overrides?.search ?? searchTerm,
        limit: 400,
      });
      setLogs(res);
    } finally {
      setIsLoading(false);
    }
  };

  // Re-fetch whenever dropdowns/range change
  const handleRangeChange = (nextRange: ActivityFilterInput["range"]) => {
    setRange(nextRange);
    fetchFilteredLogs({ range: nextRange });
  };

  const handleModuleChange = (val: string) => {
    setModuleFilter(val);
    fetchFilteredLogs({ module: val });
  };

  const handleActionChange = (val: string) => {
    setActionFilter(val);
    fetchFilteredLogs({ action: val });
  };

  const handleUserChange = (val: string) => {
    setUserFilter(val);
    fetchFilteredLogs({ userName: val });
  };

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchFilteredLogs({ search: searchTerm });
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  // Summary stats for the currently viewed logs
  const stats = useMemo(() => {
    const total = logs.length;
    const opsCount = logs.filter((l) =>
      ["BOOKING", "CAR", "INSPECTION", "MAINTENANCE", "PARKING"].includes(l.module)
    ).length;
    const financialCount = logs.filter((l) =>
      ["PAYMENT", "INVOICE"].includes(l.module)
    ).length;
    const trashCount = logs.filter((l) =>
      ["DELETED", "PURGED", "RESTORED"].includes(l.action)
    ).length;
    return { total, opsCount, financialCount, trashCount };
  }, [logs]);

  // Group logs by Day Label
  const groupedByDay = useMemo(() => {
    const groups: Array<{ dateKey: string; label: string; items: ActivityLogItem[] }> = [];
    const map = new Map<string, ActivityLogItem[]>();

    const todayStr = new Date().toDateString();
    const y = new Date();
    y.setDate(y.getDate() - 1);
    const yesterdayStr = y.toDateString();

    for (const item of logs) {
      const d = new Date(item.createdAt);
      const key = d.toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    }

    for (const [key, items] of Array.from(map.entries())) {
      const d = new Date(items[0].createdAt);
      const formatted = d.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      let label = formatted;
      if (key === todayStr) label = `Today — ${formatted}`;
      else if (key === yesterdayStr) label = `Yesterday — ${formatted}`;

      groups.push({ dateKey: key, label, items });
    }
    return groups;
  }, [logs]);

  const getModuleBadge = (mod: string) => {
    switch (mod) {
      case "BOOKING":
        return {
          icon: <CalendarCheck className="w-3.5 h-3.5 text-blue-600" />,
          bg: "bg-blue-50 text-blue-700 border-blue-200",
          label: "Booking",
        };
      case "PAYMENT":
        return {
          icon: <CreditCard className="w-3.5 h-3.5 text-emerald-600" />,
          bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
          label: "Payment",
        };
      case "INVOICE":
        return {
          icon: <Receipt className="w-3.5 h-3.5 text-brand-600" />,
          bg: "bg-brand-50 text-brand-700 border-brand-200",
          label: "Invoice",
        };
      case "CUSTOMER":
        return {
          icon: <Users className="w-3.5 h-3.5 text-indigo-600" />,
          bg: "bg-indigo-50 text-indigo-700 border-indigo-200",
          label: "Customer",
        };
      case "CAR":
        return {
          icon: <Car className="w-3.5 h-3.5 text-sky-600" />,
          bg: "bg-sky-50 text-sky-700 border-sky-200",
          label: "Fleet",
        };
      case "PARKING":
        return {
          icon: <CircleParking className="w-3.5 h-3.5 text-purple-600" />,
          bg: "bg-purple-50 text-purple-700 border-purple-200",
          label: "Parking",
        };
      case "MAINTENANCE":
        return {
          icon: <Wrench className="w-3.5 h-3.5 text-amber-600" />,
          bg: "bg-amber-50 text-amber-700 border-amber-200",
          label: "Maintenance",
        };
      case "INSPECTION":
        return {
          icon: <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />,
          bg: "bg-teal-50 text-teal-700 border-teal-200",
          label: "Inspection",
        };
      case "TRASH":
        return {
          icon: <Trash2 className="w-3.5 h-3.5 text-red-600" />,
          bg: "bg-red-50 text-red-700 border-red-200",
          label: "Trash",
        };
      case "SETTINGS":
        return {
          icon: <Settings className="w-3.5 h-3.5 text-slate-600" />,
          bg: "bg-slate-100 text-slate-700 border-slate-300",
          label: "Settings",
        };
      default:
        return {
          icon: <LogIn className="w-3.5 h-3.5 text-slate-600" />,
          bg: "bg-slate-100 text-slate-700 border-slate-200",
          label: mod,
        };
    }
  };

  const getActionBadge = (action: string) => {
    switch (action) {
      case "CREATED":
      case "PAYMENT_RECORDED":
        return "bg-emerald-100 text-emerald-800";
      case "STATUS_CHANGED":
      case "UPDATED":
        return "bg-blue-100 text-blue-800";
      case "DELETED":
      case "PURGED":
        return "bg-red-100 text-red-800";
      case "RESTORED":
        return "bg-amber-100 text-amber-800";
      default:
        return "bg-slate-100 text-slate-700";
    }
  };

  const handleExportCsv = () => {
    const headers = ["Timestamp", "User", "Role", "Module", "Action", "Reference", "Description"];
    const rows = logs.map((l) => [
      new Date(l.createdAt).toLocaleString(),
      l.userName,
      l.userRole,
      l.module,
      l.action,
      l.entityLabel || "",
      `"${(l.description || "").replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `warraich-activity-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Activity className="w-7 h-7 text-brand-600" />
            <span>Activity Log & Daily Audit Trail</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Track every action across bookings, payments, invoices, fleet, parking, and staff logins by day, week, or custom date.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fetchFilteredLogs()}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-sm transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={logs.length === 0}
            className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-black disabled:opacity-50 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-sm transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Events in Period
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1 tabular-nums">
            {stats.total}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Matching active filters</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm">
          <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
            Fleet & Booking Ops
          </div>
          <div className="text-2xl font-black text-blue-600 mt-1 tabular-nums">
            {stats.opsCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Bookings, cars, inspections, parking</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
            Financial Events
          </div>
          <div className="text-2xl font-black text-emerald-600 mt-1 tabular-nums">
            {stats.financialCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Payments, receipts & invoices</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm">
          <div className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
            Trash & Restores
          </div>
          <div className="text-2xl font-black text-rose-600 mt-1 tabular-nums">
            {stats.trashCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Soft-deletes, restores & purges</div>
        </div>
      </div>

      {/* Complete Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        {/* Row 1: Day / Week / Month / Custom Date Range Pills */}
        <div className="px-4 pt-3 pb-2.5 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: "TODAY", label: "Today" },
            { id: "YESTERDAY", label: "Yesterday" },
            { id: "WEEK", label: "Last 7 Days (Week)" },
            { id: "MONTH", label: "This Month" },
            { id: "ALL", label: "All Time" },
            { id: "CUSTOM", label: "Custom Day / Range" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleRangeChange(tab.id as ActivityFilterInput["range"])}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                range === tab.id
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
              }`}
            >
              {tab.id === "CUSTOM" && <Calendar className="w-3.5 h-3.5" />}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Optional Custom Date / Single-Day Picker */}
        {range === "CUSTOM" && (
          <div className="px-4 py-3 bg-brand-50/40 border-b border-brand-100 flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2">
              <label className="font-bold text-slate-700">From:</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  fetchFilteredLogs({ range: "CUSTOM", startDate: e.target.value, endDate });
                }}
                className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="font-bold text-slate-700">To:</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  fetchFilteredLogs({ range: "CUSTOM", startDate, endDate: e.target.value });
                }}
                className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setEndDate(startDate);
                fetchFilteredLogs({ range: "CUSTOM", startDate, endDate: startDate });
              }}
              className="px-3 py-1.5 rounded-lg bg-white border border-brand-200 text-brand-700 font-bold hover:bg-brand-50 transition"
            >
              Exact Single Day
            </button>
          </div>
        )}

        {/* Row 2: Search + Module + Action + Staff Filters */}
        <div className="p-3.5 bg-slate-50/50 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search description, booking ref, receipt #, customer..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 mr-1">
              <Filter className="w-3.5 h-3.5" />
              <span>Filters:</span>
            </div>

            <select
              value={moduleFilter}
              onChange={(e) => handleModuleChange(e.target.value)}
              className="text-xs rounded-xl border border-slate-200 py-2 px-3 bg-white text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="ALL">All Modules</option>
              <option value="BOOKING">Bookings</option>
              <option value="PAYMENT">Payments & Ledger</option>
              <option value="INVOICE">Invoices & Billing</option>
              <option value="CUSTOMER">Customers CRM</option>
              <option value="CAR">Fleet Cars</option>
              <option value="PARKING">Monthly Parking</option>
              <option value="MAINTENANCE">Maintenance</option>
              <option value="INSPECTION">Vehicle Inspections</option>
              <option value="TRASH">Trash & Restores</option>
              <option value="SETTINGS">Business Settings</option>
              <option value="AUTH">Logins & Auth</option>
            </select>

            <select
              value={actionFilter}
              onChange={(e) => handleActionChange(e.target.value)}
              className="text-xs rounded-xl border border-slate-200 py-2 px-3 bg-white text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="ALL">All Actions</option>
              <option value="CREATED">Created</option>
              <option value="PAYMENT_RECORDED">Payment Recorded</option>
              <option value="STATUS_CHANGED">Status Changed</option>
              <option value="UPDATED">Updated</option>
              <option value="DELETED">Moved to Trash</option>
              <option value="RESTORED">Restored</option>
              <option value="PURGED">Permanently Deleted</option>
              <option value="LOGIN">Staff Login</option>
              <option value="LOGOUT">Staff Logout</option>
            </select>

            <select
              value={userFilter}
              onChange={(e) => handleUserChange(e.target.value)}
              className="text-xs rounded-xl border border-slate-200 py-2 px-3 bg-white text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="ALL">All Staff / Users</option>
              {staffNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Grouped Daily Timeline */}
      <div className="space-y-5">
        {isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
            <span>Loading activity logs...</span>
          </div>
        ) : groupedByDay.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
            <Activity className="w-10 h-10 mx-auto text-slate-300 mb-2 stroke-1" />
            No activity recorded for the selected date range and filters.
          </div>
        ) : (
          groupedByDay.map((group) => (
            <div
              key={group.dateKey}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden"
            >
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
                  <Calendar className="w-4 h-4 text-brand-600" />
                  <span>{group.label}</span>
                </div>
                <span className="text-[11px] font-bold text-slate-500 bg-white px-2.5 py-0.5 rounded-full border border-slate-200">
                  {group.items.length} event{group.items.length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {group.items.map((item) => {
                  const mod = getModuleBadge(item.module);
                  const timeStr = new Date(item.createdAt).toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <div
                      key={item.id}
                      className="px-5 py-3.5 hover:bg-slate-50/70 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="text-[11px] font-mono font-semibold text-slate-400 pt-0.5 shrink-0 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{timeStr}</span>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-bold uppercase shrink-0 ${mod.bg}`}
                        >
                          {mod.icon}
                          <span>{mod.label}</span>
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="text-slate-800 font-semibold leading-snug">
                            {item.description}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${getActionBadge(
                                item.action
                              )}`}
                            >
                              {item.action.replace("_", " ")}
                            </span>
                            {item.entityLabel && (
                              <span className="font-mono text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                                {item.entityLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 shrink-0 sm:pl-4">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-bold text-slate-700">{item.userName}</span>
                        <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-semibold">
                          {item.userRole}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
