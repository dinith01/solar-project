export default function DashboardLoading() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-28 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-40 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50" />
    </div>
  );
}
