/**
 * Barras horizontales en HTML/CSS puro (sin librerías de gráficas).
 * Cada fila muestra etiqueta, valor, detalle opcional y una pista cuyo ancho
 * es proporcional al valor máximo del conjunto. Componente de servidor.
 */

const formateadorNumero = new Intl.NumberFormat("es-HN", {
  maximumFractionDigits: 1,
});

export function BarrasHorizontales({
  items,
  color = "#1f335c",
  vacio = "Sin datos para mostrar.",
}: {
  items: Array<{ etiqueta: string; valor: number; detalle?: string; color?: string }>;
  color?: string;
  vacio?: string;
}) {
  if (items.length === 0) {
    return <p className="text-sm text-slate-500">{vacio}</p>;
  }

  // El máximo solo considera valores finitos y positivos para evitar divisiones raras.
  const maximo = items.reduce((mayor, item) => {
    if (!Number.isFinite(item.valor)) return mayor;
    return Math.max(mayor, item.valor);
  }, 0);

  return (
    <ul role="list" className="space-y-4">
      {items.map((item, indice) => {
        const valorSeguro = Number.isFinite(item.valor) ? Math.max(0, item.valor) : 0;
        const porcentaje = maximo > 0 ? Math.min(100, (valorSeguro / maximo) * 100) : 0;
        const colorBarra = item.color ?? color;

        return (
          <li key={`${item.etiqueta}-${indice}`} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 break-words text-sm text-navy-800">
                {item.etiqueta}
              </span>
              <span className="flex shrink-0 items-baseline gap-1.5 text-sm text-navy-900 tabular-nums">
                <span className="font-semibold">
                  {Number.isFinite(item.valor)
                    ? formateadorNumero.format(item.valor)
                    : "—"}
                </span>
                {item.detalle ? (
                  <span className="text-xs text-slate-500">{item.detalle}</span>
                ) : null}
              </span>
            </div>
            <div
              className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full"
                style={{ width: `${porcentaje}%`, backgroundColor: colorBarra }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
