export default function EstructuraLoading() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">Cargando estructura organizativa…</span>

      <div aria-hidden="true" className="space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <div className="h-9 w-72 max-w-full animate-pulse rounded-lg bg-navy-100" />
            <div className="h-4 w-[28rem] max-w-full animate-pulse rounded bg-navy-50" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="h-10 w-44 animate-pulse rounded-xl bg-navy-50" />
            <div className="h-10 w-36 animate-pulse rounded-xl bg-navy-100" />
          </div>
        </header>

        <section className="space-y-6">
          <article className="arbol-region overflow-hidden rounded-2xl border shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
              <div className="min-w-0 space-y-2">
                <div className="h-7 w-48 max-w-full animate-pulse rounded-lg bg-navy-100" />
                <div className="h-4 w-64 max-w-full animate-pulse rounded bg-navy-50" />
              </div>
              <div className="flex flex-col items-end gap-1">
                <div className="h-9 w-9 animate-pulse rounded-[0.625rem] bg-navy-50" />
                <div className="h-4 w-48 max-w-full animate-pulse rounded bg-navy-50" />
              </div>
            </div>

            <div className="arbol-cuerpo border-t px-4 pb-5 pt-4 sm:px-6">
              <ul className="arbol-ramas">
                <li>
                  <article className="arbol-zona overflow-hidden rounded-xl border">
                    <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3.5 sm:px-5">
                      <div className="min-w-0 space-y-2">
                        <div className="h-5 w-32 max-w-full animate-pulse rounded bg-navy-100" />
                        <div className="h-4 w-56 max-w-full animate-pulse rounded bg-navy-50" />
                      </div>
                      <div className="h-9 w-9 animate-pulse rounded-[0.625rem] bg-navy-50" />
                    </div>

                    <div className="arbol-cuerpo border-t px-4 pb-4 pt-4 sm:px-5">
                      <ul className="arbol-ramas">
                        <li>
                          <article className="arbol-iglesia flex items-center gap-3 rounded-xl border px-3.5 py-3 sm:gap-3.5 sm:px-4 sm:py-3.5">
                            <div className="arbol-icono-iglesia h-10 w-10 shrink-0 animate-pulse rounded-xl sm:h-12 sm:w-12" />
                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="h-4 w-44 max-w-full animate-pulse rounded bg-navy-100" />
                              <div className="h-3.5 w-72 max-w-full animate-pulse rounded bg-navy-50" />
                            </div>
                          </article>

                          <ul className="arbol-ramas arbol-sublista">
                            <li>
                              <div className="arbol-equipo flex items-center gap-3 rounded-xl border px-3.5 py-3 sm:gap-3.5 sm:px-4">
                                <div className="arbol-icono-equipo h-10 w-10 shrink-0 animate-pulse rounded-xl sm:h-11 sm:w-11" />
                                <div className="min-w-0 flex-1 space-y-2">
                                  <div className="h-4 w-28 max-w-full animate-pulse rounded bg-navy-100" />
                                  <div className="h-3.5 w-48 max-w-full animate-pulse rounded bg-navy-50" />
                                </div>
                              </div>
                            </li>
                          </ul>
                        </li>
                      </ul>
                    </div>
                  </article>
                </li>

                <li>
                  <article className="arbol-zona overflow-hidden rounded-xl border">
                    <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3.5 sm:px-5">
                      <div className="min-w-0 space-y-2">
                        <div className="h-5 w-36 max-w-full animate-pulse rounded bg-navy-100" />
                        <div className="h-4 w-52 max-w-full animate-pulse rounded bg-navy-50" />
                      </div>
                      <div className="h-9 w-9 animate-pulse rounded-[0.625rem] bg-navy-50" />
                    </div>
                    <div className="arbol-cuerpo border-t px-4 pb-4 pt-4 sm:px-5">
                      <ul className="arbol-ramas">
                        <li>
                          <article className="arbol-iglesia flex items-center gap-3 rounded-xl border px-3.5 py-3 sm:gap-3.5 sm:px-4 sm:py-3.5">
                            <div className="arbol-icono-iglesia h-10 w-10 shrink-0 animate-pulse rounded-xl sm:h-12 sm:w-12" />
                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="h-4 w-40 max-w-full animate-pulse rounded bg-navy-100" />
                              <div className="h-3.5 w-64 max-w-full animate-pulse rounded bg-navy-50" />
                            </div>
                          </article>
                        </li>
                      </ul>
                    </div>
                  </article>
                </li>
              </ul>
            </div>
          </article>
        </section>
      </div>
    </div>
  );
}
