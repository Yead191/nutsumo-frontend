export default function ProJobsLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading jobs">
      <div className="flex flex-col gap-4 border-b border-line/70 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-48 max-w-full rounded-md bg-slate-200" />
          <div className="h-4 w-72 max-w-full rounded-md bg-slate-100" />
        </div>
        <div className="h-10 w-36 rounded-full bg-slate-200" />
      </div>

      <div className="@container">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 @3xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-3 rounded-2xl border border-line bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="h-3 w-20 rounded bg-slate-100" />
                <div className="h-8 w-8 rounded-xl bg-slate-100" />
              </div>
              <div className="h-7 w-16 rounded-md bg-slate-200" />
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-2 overflow-hidden border-b border-line pb-2">
        <div className="h-8 w-40 shrink-0 rounded-md bg-slate-200" />
        <div className="h-8 w-44 shrink-0 rounded-md bg-slate-100" />
        <div className="h-8 w-48 shrink-0 rounded-md bg-slate-100" />
      </div>

      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="space-y-4 rounded-3xl border border-line bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="h-6 w-36 rounded-full bg-slate-100" />
              <div className="h-6 w-24 rounded-md bg-slate-200" />
            </div>
            <div className="h-5 w-2/3 rounded-md bg-slate-200" />
            <div className="h-14 w-full rounded-2xl bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
