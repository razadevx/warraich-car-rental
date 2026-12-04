import { Loader2 } from "lucide-react";

export default function AdminLoading() {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-56 bg-slate-200/80 rounded-xl animate-pulse" />
          <div className="h-3.5 w-80 max-w-full bg-slate-200/60 rounded-lg animate-pulse" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-28 bg-slate-200/80 rounded-xl animate-pulse" />
          <div className="h-9 w-36 bg-brand-100/80 rounded-xl animate-pulse" />
        </div>
      </div>

      {/* KPI Cards Skeleton */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-20 bg-slate-200/80 rounded animate-pulse" />
              <div className="w-7 h-7 rounded-lg bg-slate-100 animate-pulse" />
            </div>
            <div className="h-7 w-24 bg-slate-200/90 rounded-lg animate-pulse" />
            <div className="h-2.5 w-32 bg-slate-100 rounded animate-pulse" />
          </div>
        ))}
      </div>

      {/* Filter Bar Skeleton */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-4">
        <div className="flex gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-8 w-24 bg-slate-100 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-8 w-56 bg-slate-100 rounded-xl animate-pulse hidden sm:block" />
      </div>

      {/* Table Skeleton */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2.5 text-xs font-bold text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
          <span>Loading Warraich Motors data...</span>
        </div>
        <div className="divide-y divide-slate-100">
          {[1, 2, 3, 4, 5].map((row) => (
            <div key={row} className="px-6 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-1">
                <div className="w-10 h-10 rounded-xl bg-slate-100 animate-pulse shrink-0" />
                <div className="space-y-2 flex-1 max-w-md">
                  <div className="h-3.5 w-48 bg-slate-200/80 rounded animate-pulse" />
                  <div className="h-2.5 w-32 bg-slate-100 rounded animate-pulse" />
                </div>
              </div>
              <div className="h-6 w-20 bg-slate-100 rounded-full animate-pulse hidden sm:block" />
              <div className="h-8 w-24 bg-slate-100 rounded-lg animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
