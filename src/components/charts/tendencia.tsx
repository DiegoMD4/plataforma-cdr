/**
 * Gráfica de tendencia (línea + área) en SVG puro, con dominio fijo 0–100.
 * Los puntos nulos se omiten sin romper la línea; las posiciones del eje X
 * conservan el índice original para que los huecos mantengan su lugar.
 * Componente de servidor, sin estado ni efectos.
 */

const ANCHO = 640;
const ALTO = 250;
const PAD_IZQUIERDA = 40;
const PAD_DERECHA = 18;
const PAD_SUPERIOR = 16;
const PAD_INFERIOR = 34;

const X_INICIO = PAD_IZQUIERDA;
const X_FIN = ANCHO - PAD_DERECHA;
const Y_INICIO = PAD_SUPERIOR;
const Y_FIN = ALTO - PAD_INFERIOR;
const ANCHO_UTIL = X_FIN - X_INICIO;
const ALTO_UTIL = Y_FIN - Y_INICIO;

const MARCAS_Y = [0, 25, 50, 75, 100] as const;

const formateadorValor = new Intl.NumberFormat("es-HN", {
  maximumFractionDigits: 1,
  useGrouping: false,
});

/** Hasta un decimal, con coma decimal y sin separador de miles. */
function formatearNumero(valor: number): string {
  return formateadorValor.format(valor).replace(".", ",");
}

function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/** Convierte un valor 0–100 a coordenada Y; lo recorta si sale del dominio. */
function coordenadaY(valor: number): number {
  const limitado = Math.min(100, Math.max(0, valor));
  return redondear(Y_FIN - (limitado / 100) * ALTO_UTIL);
}

export function GraficaTendencia({
  puntos,
  color = "#1f335c",
  id = "tendencia",
  unidad = "%",
}: {
  puntos: Array<{ etiqueta: string; valor: number | null }>;
  color?: string;
  id?: string;
  unidad?: string;
}) {
  const cantidad = puntos.length;

  // Posición X según el índice original (con un solo punto queda centrado).
  const coordenadaX = (indice: number): number => {
    if (cantidad <= 1) return redondear(X_INICIO + ANCHO_UTIL / 2);
    return redondear(X_INICIO + (indice / (cantidad - 1)) * ANCHO_UTIL);
  };

  // Solo los puntos con valor numérico entran en la línea, el área y los círculos.
  const validos = puntos.flatMap((punto, indice) => {
    if (punto.valor === null || !Number.isFinite(punto.valor)) return [];
    const valor: number = punto.valor;
    return [
      {
        etiqueta: punto.etiqueta,
        valor,
        indice,
        x: coordenadaX(indice),
        y: coordenadaY(valor),
      },
    ];
  });

  const rutaLinea = validos
    .map((punto, indice) => `${indice === 0 ? "M" : "L"} ${punto.x} ${punto.y}`)
    .join(" ");

  const primero = validos[0];
  const ultimo = validos[validos.length - 1];
  const rutaArea =
    primero && ultimo && validos.length >= 2
      ? `${rutaLinea} L ${ultimo.x} ${Y_FIN} L ${primero.x} ${Y_FIN} Z`
      : "";

  // Con pocos puntos (≤ 6) se etiqueta cada valor encima del círculo.
  const mostrarValores = cantidad > 0 && cantidad <= 6;
  // Con más de 12 puntos se muestra una etiqueta sí y una no.
  const mostrarEtiquetaX = (indice: number): boolean =>
    cantidad <= 12 || indice % 2 === 0;

  const valores = validos.map((punto) => punto.valor);
  const etiquetaAria =
    validos.length === 0
      ? `Gráfica de tendencia "${id}": sin evaluaciones publicadas en este período.`
      : `Gráfica de tendencia "${id}" con ${validos.length} de ${cantidad} puntos. Mínimo ${formatearNumero(Math.min(...valores))}${unidad}, máximo ${formatearNumero(Math.max(...valores))}${unidad}.`;

  return (
    <svg
      viewBox={`0 0 ${ANCHO} ${ALTO}`}
      preserveAspectRatio="xMidYMid meet"
      className="h-auto w-full"
      role="img"
      aria-label={etiquetaAria}
    >
      <defs>
        <linearGradient id={`${id}-grad`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.22} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>

      {/* Rejilla horizontal y etiquetas del eje Y (dominio fijo 0–100) */}
      {MARCAS_Y.map((marca) => {
        const y = coordenadaY(marca);
        return (
          <g key={marca}>
            <line
              x1={X_INICIO}
              y1={y}
              x2={X_FIN}
              y2={y}
              stroke="#e2e8f0"
              strokeWidth={1}
            />
            <text
              x={X_INICIO - 8}
              y={y}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize={11}
              fill="#94a3b8"
              className="tabular-nums"
            >
              {marca}
            </text>
          </g>
        );
      })}

      {/* Etiquetas del eje X centradas bajo cada punto */}
      {puntos.map((punto, indice) => {
        if (!mostrarEtiquetaX(indice)) return null;
        return (
          <text
            key={`${punto.etiqueta}-${indice}`}
            x={coordenadaX(indice)}
            y={Y_FIN + 20}
            textAnchor="middle"
            fontSize={11}
            fill="#94a3b8"
          >
            {punto.etiqueta}
          </text>
        );
      })}

      {validos.length === 0 ? (
        <text
          x={redondear(X_INICIO + ANCHO_UTIL / 2)}
          y={redondear(Y_INICIO + ALTO_UTIL / 2)}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={13}
          fill="#64748b"
        >
          Sin evaluaciones publicadas en este período.
        </text>
      ) : (
        <>
          {rutaArea ? (
            <path d={rutaArea} fill={`url(#${id}-grad)`} stroke="none" />
          ) : null}
          {validos.length >= 2 ? (
            <path
              d={rutaLinea}
              fill="none"
              stroke={color}
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ) : null}

          {validos.map((punto) => (
            <g key={`${punto.etiqueta}-${punto.indice}`}>
              {mostrarValores ? (
                <text
                  x={punto.x}
                  y={Math.max(9, redondear(punto.y - 9))}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill="#1f335c"
                  className="tabular-nums"
                >
                  {`${formatearNumero(punto.valor)}${unidad}`}
                </text>
              ) : null}
              <circle
                cx={punto.x}
                cy={punto.y}
                r={4}
                fill="#ffffff"
                stroke={color}
                strokeWidth={2.5}
              >
                <title>{`${punto.etiqueta}: ${formatearNumero(punto.valor)}${unidad}`}</title>
              </circle>
            </g>
          ))}
        </>
      )}
    </svg>
  );
}
