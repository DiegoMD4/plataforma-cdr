export default function PanelLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-6"
    >
      <span className="sr-only">Cargando contenido…</span>
      <div className="space-y-2">
        <div className="h-3 w-28 animate-pulse rounded-full bg-navy-100" />
        <div className="h-8 w-64 max-w-full animate-pulse rounded-lg bg-navy-100" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded bg-navy-50" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, indice) => (
          <div
            key={indice}
            className="h-28 animate-pulse rounded-2xl border border-line bg-white shadow-card"
          />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="h-72 animate-pulse rounded-2xl border border-line bg-white shadow-card lg:col-span-2" />
        <div className="h-72 animate-pulse rounded-2xl border border-line bg-white shadow-card" />
      </div>
    </div>
  );
}
