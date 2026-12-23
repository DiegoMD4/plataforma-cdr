/**
 * Gráfica de dona en SVG puro (sin librerías): un anillo de fondo y un arco
 * por segmento mediante strokeDasharray/strokeDashoffset, con texto central
 * y leyenda de etiqueta, cantidad y porcentaje. Componente de servidor.
 */

const RADIO = 60;
const GROSOR = 16;
const CENTRO = 80;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO;

const formateadorCantidad = new Intl.NumberFormat("es-HN", {
  maximumFractionDigits: 1,
});

const formateadorPorcentaje = new Intl.NumberFormat("es-HN", {
  maximumFractionDigits: 1,
  useGrouping: false,
});

/** Porcentaje con hasta un decimal y coma decimal (p. ej. «33,3 %»). */
function formatearPorcentaje(valor: number): string {
  const numero = formateadorPorcentaje.format(valor).replace(".", ",");
  return `${numero}\u00a0%`;
}

export function GraficaDona({
  datos,
  tituloCentro,
  valorCentro,
  tamano = 176,
}: {
  datos: Array<{ etiqueta: string; valor: number; color: string }>;
  tituloCentro?: string;
  valorCentro?: string | number;
  tamano?: number;
}) {
  // Los valores inválidos o negativos se tratan como cero para no romper el anillo.
  const total = datos.reduce((acumulado, dato) => {
    if (!Number.isFinite(dato.valor) || dato.valor <= 0) return acumulado;
    return acumulado + dato.valor;
  }, 0);

  // Segmentos con su longitud y desplazamiento acumulado; se construyen sin
  // mutar variables externas para mantener el componente puro.
  const { segmentos } = datos.reduce<{
    segmentos: Array<{
      etiqueta: string;
      color: string;
      valor: number;
      porcentaje: number;
      longitud: number;
      desplazamiento: number;
    }>;
    recorrido: number;
  }>(
    (estado, dato) => {
      const valor = Number.isFinite(dato.valor) ? Math.max(0, dato.valor) : 0;
      const fraccion = total > 0 ? valor / total : 0;
      const longitud = fraccion * CIRCUNFERENCIA;
      const segmento = {
        etiqueta: dato.etiqueta,
        color: dato.color,
        valor,
        porcentaje: fraccion * 100,
        longitud,
        desplazamiento: estado.recorrido,
      };
      return {
        segmentos: [...estado.segmentos, segmento],
        recorrido: estado.recorrido + longitud,
      };
    },
    { segmentos: [], recorrido: 0 },
  );

  const textoValor =
    valorCentro !== undefined && valorCentro !== null
      ? typeof valorCentro === "number"
        ? formateadorCantidad.format(valorCentro)
        : valorCentro
      : total > 0
        ? formateadorCantidad.format(total)
        : "—";

  // Texto central algo más pequeño si el valor es largo para que no desborde.
  const tamanoValor =
    textoValor.length > 6 ? 18 : textoValor.length > 4 ? 22 : 26;

  const resumen = segmentos
    .filter((segmento) => segmento.valor > 0)
    .map(
      (segmento) =>
        `${segmento.etiqueta}: ${formateadorCantidad.format(segmento.valor)} (${formatearPorcentaje(segmento.porcentaje)})`,
    )
    .join("; ");

  const etiquetaAria =
    total > 0
      ? `Gráfica de dona${tituloCentro ? ` de ${tituloCentro}` : ""}: ${resumen}`
      : "Gráfica de dona sin datos";

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <svg
        viewBox="0 0 160 160"
        width={tamano}
        height={tamano}
        role="img"
        aria-label={etiquetaAria}
        className="h-auto max-w-full shrink-0"
      >
        {/* Anillo de fondo (también visible cuando no hay datos) */}
        <circle
          cx={CENTRO}
          cy={CENTRO}
          r={RADIO}
          fill="none"
          stroke="#eef2f7"
          strokeWidth={GROSOR}
        />

        {total > 0
          ? segmentos
              .filter((segmento) => segmento.longitud > 0)
              .map((segmento, indice) => (
                <circle
                  key={`${segmento.etiqueta}-${indice}`}
                  cx={CENTRO}
                  cy={CENTRO}
                  r={RADIO}
                  fill="none"
                  stroke={segmento.color}
                  strokeWidth={GROSOR}
                  strokeDasharray={`${segmento.longitud} ${Math.max(0, CIRCUNFERENCIA - segmento.longitud)}`}
                  strokeDashoffset={-segmento.desplazamiento}
                  transform={`rotate(-90 ${CENTRO} ${CENTRO})`}
                >
                  <title>
                    {`${segmento.etiqueta}: ${formateadorCantidad.format(segmento.valor)} (${formatearPorcentaje(segmento.porcentaje)})`}
                  </title>
                </circle>
              ))
          : null}

        {/* Valor central; si hay título se coloca ligeramente por encima */}
        <text
          x={CENTRO}
          y={tituloCentro ? 73 : CENTRO}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={tamanoValor}
          fontWeight={700}
          fill="#162646"
          className="tabular-nums"
        >
          {textoValor}
        </text>
        {tituloCentro ? (
          <text
            x={CENTRO}
            y={93}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={10}
            fill="#64748b"
            className="fill-slate-500 text-[10px]"
          >
            {tituloCentro}
          </text>
        ) : null}
      </svg>

      {segmentos.length > 0 ? (
        <ul role="list" className="w-full min-w-0 flex-1 space-y-2">
          {segmentos.map((segmento, indice) => (
            <li
              key={`${segmento.etiqueta}-${indice}`}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: segmento.color }}
                />
                <span className="truncate text-navy-800">{segmento.etiqueta}</span>
              </span>
              <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
                <span className="font-semibold text-navy-900">
                  {formateadorCantidad.format(segmento.valor)}
                </span>
                <span className="w-12 text-right text-xs text-slate-500">
                  {formatearPorcentaje(segmento.porcentaje)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
