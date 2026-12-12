/** Generic dashboard skeleton for /pro pages without their own loading state. */
export default function ProDashboardLoading() {
  return (
    <div className="@container space-y-5 animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="flex flex-col gap-4 rounded-3xl border border-line bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 shrink-0 rounded-2xl bg-slate-200" />
          <div className="space-y-2">
            <div className="h-3 w-24 rounded bg-slate-100" />
            <div className="h-7 w-48 max-w-full rounded-md bg-slate-200" />
          </div>
        </div>
        <div className="h-12 w-full rounded-2xl bg-slate-100 sm:w-56" />
      </div>

      <div className="grid gap-3 @lg:grid-cols-2 @5xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="space-y-3 rounded-2xl border border-line bg-white p-4">
            <div className="h-3 w-20 rounded bg-slate-100" />
            <div className="h-7 w-32 rounded-md bg-slate-200" />
            <div className="h-3 w-40 max-w-full rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <div className="grid gap-4 @4xl:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
        <div className="space-y-4 rounded-2xl border border-line bg-white p-5">
          <div className="h-5 w-40 rounded bg-slate-200" />
          <div className="h-44 rounded-xl bg-slate-100" />
        </div>
        <div className="space-y-3 rounded-2xl border border-line bg-white p-5">
          <div className="h-5 w-36 rounded bg-slate-200" />
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-6 rounded bg-slate-100" />
          ))}
        </div>
      </div>
    </div>
  );
}
