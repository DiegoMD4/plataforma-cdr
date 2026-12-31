const CELDAS_TABLA = [
  "flex flex-col gap-1.5",
  "flex flex-col gap-1.5",
  "flex flex-col justify-center gap-1.5",
  "flex flex-col items-end justify-center gap-1.5",
  "flex flex-col justify-center gap-1.5",
  "flex flex-col justify-center gap-1.5",
  "flex items-center justify-end gap-2",
] as const;

export default function EquiposLoading() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">Cargando equipos…</span>

      <div aria-hidden="true" className="space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="h-9 w-48 max-w-full animate-pulse rounded-lg bg-navy-100" />
          <div className="h-10 w-36 animate-pulse rounded-xl bg-navy-100" />
        </header>

        <div className="rounded-2xl border border-line bg-white shadow-card">
          <div className="p-5">
            <div className="h-5 w-40 animate-pulse rounded bg-navy-100" />
          </div>
          <div className="space-y-4 px-5 pb-5">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              {Array.from({ length: 5 }).map((_, indice) => (
                <div key={indice} className="space-y-2">
                  <div className="h-3.5 w-24 animate-pulse rounded bg-navy-100" />
                  <div className="h-10 animate-pulse rounded-xl bg-navy-50" />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="h-10 w-36 animate-pulse rounded-xl bg-navy-100" />
              <div className="h-10 w-24 animate-pulse rounded-xl bg-navy-50" />
            </div>
          </div>
        </div>

        <div className="h-4 w-72 max-w-full animate-pulse rounded bg-navy-50" />

        <div className="overflow-x-auto rounded-xl border border-line bg-white">
          <div className="min-w-[640px] text-sm">
            <div className="grid grid-cols-[minmax(160px,1.5fr)_minmax(150px,1.4fr)_minmax(110px,1fr)_72px_96px_minmax(150px,1.2fr)_88px] items-center gap-4 border-b border-line bg-slate-50 px-4 py-3">
              {Array.from({ length: 7 }).map((_, indice) => (
                <div
                  key={indice}
                  className={
                    indice === 3 || indice === 6
                      ? "ml-auto h-3 w-14 animate-pulse rounded bg-navy-100"
                      : "h-3 w-16 animate-pulse rounded bg-navy-100"
                  }
                />
              ))}
            </div>
            <div className="divide-y divide-line">
              {Array.from({ length: 6 }).map((_, fila) => (
                <div
                  key={fila}
                  className="grid grid-cols-[minmax(160px,1.5fr)_minmax(150px,1.4fr)_minmax(110px,1fr)_72px_96px_minmax(150px,1.2fr)_88px] items-center gap-4 px-4 py-3.5"
                >
                  {CELDAS_TABLA.map((clase, columna) => {
                    if (columna === 0) {
                      return (
                        <div key={columna} className={clase}>
                          <div className="h-4 w-32 max-w-full animate-pulse rounded bg-navy-100" />
                          <div className="h-3 w-16 animate-pulse rounded bg-navy-50" />
                        </div>
                      );
                    }
                    if (columna === 1) {
                      return (
                        <div key={columna} className={clase}>
                          <div className="h-4 w-36 max-w-full animate-pulse rounded bg-navy-100" />
                          <div className="h-3 w-24 max-w-full animate-pulse rounded bg-navy-50" />
                        </div>
                      );
                    }
                    if (columna === 2) {
                      return (
                        <div key={columna} className={clase}>
                          <div className="h-4 w-24 max-w-full animate-pulse rounded bg-navy-100" />
                        </div>
                      );
                    }
                    if (columna === 3) {
                      return (
                        <div key={columna} className={clase}>
                          <div className="h-4 w-8 animate-pulse rounded bg-navy-100" />
                        </div>
                      );
                    }
                    if (columna === 4) {
                      return <div key={columna} className={clase} />;
                    }
                    if (columna === 5) {
                      return (
                        <div key={columna} className={clase}>
                          <div className="h-5 w-24 max-w-full animate-pulse rounded-full bg-navy-50" />
                        </div>
                      );
                    }
                    return (
                      <div key={columna} className={clase}>
                        <div className="h-8 w-8 animate-pulse rounded-lg bg-navy-50" />
                        <div className="h-8 w-8 animate-pulse rounded-lg bg-navy-50" />
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-1">
          <div className="h-9 w-20 animate-pulse rounded-xl bg-navy-50" />
          <div className="h-9 w-9 animate-pulse rounded-xl bg-navy-100" />
          <div className="h-9 w-9 animate-pulse rounded-xl bg-navy-50" />
          <div className="h-9 w-9 animate-pulse rounded-xl bg-navy-50" />
          <div className="h-9 w-20 animate-pulse rounded-xl bg-navy-50" />
        </div>
      </div>
    </div>
  );
}
