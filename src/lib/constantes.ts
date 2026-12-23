/** Constantes generales del prototipo. */

export const NOMBRE_APLICACION = "CDR Connect";
export const SUBTITULO_APLICACION =
  "Plataforma Nacional Castillo del Rey Honduras";

/**
 * Fecha de referencia del prototipo (22 de diciembre de 2026).
 * Los datos demo se generan de forma determinista respecto a esta fecha.
 */
export const HOY_DEMO = "2026-12-22";

/** Cantidad de equipos CDR que reporta la organización en el documento maestro. */
export const EQUIPOS_ESPERADOS_NACIONAL = 100;

/** Colores de la escala de calificación (usados en gráficas SVG). */
export const COLORES_CALIFICACION: Record<string, string> = {
  A: "#10b981",
  B: "#0ea5e9",
  C: "#d9ab38",
  D: "#f97316",
  E: "#ef4444",
  "Sin datos": "#cbd5e1",
};

/** Paleta para las miniaturas placeholder de evidencias. */
export const TONOS_EVIDENCIA = [
  "from-navy-700 via-navy-600 to-navy-500",
  "from-gold-500 via-gold-400 to-gold-300",
  "from-emerald-600 via-emerald-500 to-teal-400",
  "from-sky-700 via-sky-600 to-cyan-400",
  "from-violet-700 via-violet-600 to-fuchsia-400",
  "from-rose-700 via-rose-600 to-orange-400",
] as const;
