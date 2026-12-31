export default function NuevoEquipoLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto max-w-3xl space-y-6"
    >
      <span className="sr-only">Cargando formulario de nuevo equipo…</span>

      <div aria-hidden="true" className="space-y-6">
        <header className="space-y-2">
          <div className="flex items-center gap-1.5">
            <div className="h-3 w-16 animate-pulse rounded bg-navy-100" />
            <div className="h-3 w-3 animate-pulse rounded bg-navy-50" />
            <div className="h-3 w-20 animate-pulse rounded bg-navy-100" />
          </div>
          <div className="h-9 w-48 max-w-full animate-pulse rounded-lg bg-navy-100" />
          <div className="max-w-2xl space-y-1.5">
            <div className="h-4 w-full animate-pulse rounded bg-navy-50" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-navy-50" />
          </div>
        </header>

        <div className="space-y-2 rounded-xl border border-sky-200 bg-sky-50 p-4">
          <div className="h-4 w-56 max-w-full animate-pulse rounded bg-navy-100" />
          <div className="h-4 w-full animate-pulse rounded bg-navy-50" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-navy-50" />
        </div>

        <div className="rounded-2xl border border-line bg-white shadow-card">
          <div className="space-y-2 p-5">
            <div className="h-5 w-36 animate-pulse rounded bg-navy-100" />
            <div className="h-4 w-64 max-w-full animate-pulse rounded bg-navy-50" />
          </div>
          <div className="space-y-6 px-5 pb-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <div className="h-3.5 w-32 animate-pulse rounded bg-navy-100" />
                <div className="h-10 animate-pulse rounded-xl bg-navy-50" />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <div className="h-3.5 w-16 animate-pulse rounded bg-navy-100" />
                <div className="h-10 animate-pulse rounded-xl bg-navy-50" />
                <div className="h-3 w-64 max-w-full animate-pulse rounded bg-navy-50" />
              </div>

              <div className="space-y-2">
                <div className="h-3.5 w-32 animate-pulse rounded bg-navy-100" />
                <div className="h-10 animate-pulse rounded-xl bg-navy-50" />
              </div>
              <div className="space-y-2">
                <div className="h-3.5 w-16 animate-pulse rounded bg-navy-100" />
                <div className="h-10 animate-pulse rounded-xl bg-navy-50" />
              </div>

              <div className="space-y-2">
                <div className="h-3.5 w-20 animate-pulse rounded bg-navy-100" />
                <div className="h-10 animate-pulse rounded-xl bg-navy-50" />
                <div className="h-3 w-56 max-w-full animate-pulse rounded bg-navy-50" />
              </div>
              <div className="space-y-2">
                <div className="h-3.5 w-32 animate-pulse rounded bg-navy-100" />
                <div className="h-10 animate-pulse rounded-xl bg-navy-50" />
                <div className="h-3 w-16 animate-pulse rounded bg-navy-50" />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <div className="h-3.5 w-28 animate-pulse rounded bg-navy-100" />
                <div className="h-24 animate-pulse rounded-xl bg-navy-50" />
                <div className="h-3 w-40 animate-pulse rounded bg-navy-50" />
              </div>
            </div>

            <div className="flex justify-end">
              <div className="h-10 w-32 animate-pulse rounded-xl bg-navy-100" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
