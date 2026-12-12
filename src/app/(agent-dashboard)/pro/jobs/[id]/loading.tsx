export default function ProJobDetailLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading job">
      <div className="flex items-center justify-between gap-3">
        <div className="h-5 w-32 rounded-md bg-slate-200" />
        <div className="h-9 w-32 rounded-full bg-slate-100" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <div className="space-y-4 rounded-3xl border border-line bg-white p-5 sm:p-7">
            <div className="flex gap-2">
              <div className="h-6 w-24 rounded-full bg-slate-100" />
              <div className="h-6 w-28 rounded-full bg-slate-100" />
            </div>
            <div className="h-8 w-3/4 rounded-md bg-slate-200" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-2xl bg-slate-100" />
              ))}
            </div>
          </div>

          <div className="space-y-3 rounded-3xl border border-line bg-white p-5 sm:p-7">
            <div className="h-6 w-48 rounded-md bg-slate-200" />
            <div className="h-4 w-full rounded-md bg-slate-100" />
            <div className="h-4 w-full rounded-md bg-slate-100" />
            <div className="h-4 w-2/3 rounded-md bg-slate-100" />
          </div>
        </div>

        <div className="space-y-5">
          <div className="space-y-4 rounded-3xl border border-line bg-white p-5 sm:p-6">
            <div className="h-4 w-24 rounded-md bg-slate-100" />
            <div className="h-9 w-36 rounded-md bg-slate-200" />
            <div className="h-11 w-full rounded-xl bg-slate-100" />
            <div className="h-24 w-full rounded-xl bg-slate-100" />
            <div className="h-11 w-full rounded-xl bg-slate-200" />
          </div>
        </div>
      </div>
    </div>
  );
}
