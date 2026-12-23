import type { Calificacion, DetalleEvaluacion } from "./dominio";

/**
 * RÚBRICA DEMO — ILUSTRATIVA, NO OFICIAL.
 *
 * Las ponderaciones provienen del ejemplo del documento maestro de CDR Connect.
 * El formato oficial de evaluación de Castillo del Rey Honduras aún no ha sido
 * entregado. Cuando esté disponible, sustituir estos valores y versionar la
 * plantilla. Las evaluaciones ya guardadas conservan su propia "fotografía".
 */
export const VERSION_RUBRICA_DEMO = "demo-v1";
export const ES_RUBRICA_DEMO = true;

export interface CriterioRubrica {
  id: string;
  categoria: string;
  descripcion: string;
  ponderacion: number;
}

export const RUBRICA_DEMO: readonly CriterioRubrica[] = [
  {
    id: "actividades",
    categoria: "Actividades realizadas",
    descripcion: "Cumplimiento de las actividades planificadas en el mes.",
    ponderacion: 25,
  },
  {
    id: "reuniones",
    categoria: "Reuniones y participación",
    descripcion: "Asistencia y participación de los castillistas.",
    ponderacion: 20,
  },
  {
    id: "evangelismo",
    categoria: "Evangelismo y servicio",
    descripcion: "Acciones de evangelización y servicio comunitario.",
    ponderacion: 20,
  },
  {
    id: "formacion",
    categoria: "Formación de castillistas",
    descripcion: "Discipulado, talleres y acompañamiento formativo.",
    ponderacion: 15,
  },
  {
    id: "evidencias",
    categoria: "Evidencias fotográficas",
    descripcion: "Fotografías y respaldos de las actividades reportadas.",
    ponderacion: 10,
  },
  {
    id: "puntualidad",
    categoria: "Entrega puntual del reporte",
    descripcion: "Envío del reporte dentro de la fecha límite.",
    ponderacion: 10,
  },
];

export const PONDERACION_TOTAL = RUBRICA_DEMO.reduce(
  (total, criterio) => total + criterio.ponderacion,
  0,
);

export interface RangoCalificacion {
  calificacion: Calificacion;
  etiqueta: string;
  min: number;
  max: number;
  descripcion: string;
}

export const ESCALA_DEMO: readonly RangoCalificacion[] = [
  {
    calificacion: "A",
    etiqueta: "Excelente",
    min: 90,
    max: 100,
    descripcion: "Cumplimiento sobresaliente de los criterios.",
  },
  {
    calificacion: "B",
    etiqueta: "Muy bueno",
    min: 80,
    max: 89,
    descripcion: "Cumplimiento alto con oportunidades menores de mejora.",
  },
  {
    calificacion: "C",
    etiqueta: "Bueno",
    min: 70,
    max: 79,
    descripcion: "Cumplimiento adecuado con aspectos por fortalecer.",
  },
  {
    calificacion: "D",
    etiqueta: "En desarrollo",
    min: 60,
    max: 69,
    descripcion: "Cumplimiento parcial; requiere acompañamiento.",
  },
  {
    calificacion: "E",
    etiqueta: "Requiere apoyo",
    min: 0,
    max: 59,
    descripcion: "Cumplimiento bajo; necesita atención prioritaria.",
  },
];

/** Devuelve el rango de la escala demo para un puntaje de 0 a 100. */
export function rangoPorPuntaje(puntaje: number): RangoCalificacion {
  const normalizado = Math.max(0, Math.min(100, Math.round(puntaje)));
  return (
    ESCALA_DEMO.find(
      (rango) => normalizado >= rango.min && normalizado <= rango.max,
    ) ?? ESCALA_DEMO[ESCALA_DEMO.length - 1]
  );
}

export function calificacionPorPuntaje(puntaje: number): Calificacion {
  return rangoPorPuntaje(puntaje).calificacion;
}

/**
 * Puntaje total ponderado (0–100, redondeado).
 * Se normaliza entre la suma de ponderaciones para tolerar rúbricas futuras.
 */
export function calcularPuntajeTotal(
  detalles: ReadonlyArray<Pick<DetalleEvaluacion, "ponderacion" | "puntaje">>,
): number {
  const pesoTotal = detalles.reduce(
    (total, detalle) => total + detalle.ponderacion,
    0,
  );
  if (pesoTotal <= 0) return 0;
  const acumulado = detalles.reduce((total, detalle) => {
    const puntaje = Math.max(0, Math.min(100, detalle.puntaje));
    return total + puntaje * detalle.ponderacion;
  }, 0);
  return Math.round(acumulado / pesoTotal);
}

/** Construye el detalle "congelado" de una evaluación a partir de puntajes 0–100. */
export function crearDetalles(
  puntajes: Record<string, number>,
  rubrica: readonly CriterioRubrica[] = RUBRICA_DEMO,
): DetalleEvaluacion[] {
  return rubrica.map((criterio) => ({
    criterioId: criterio.id,
    categoria: criterio.categoria,
    ponderacion: criterio.ponderacion,
    puntaje: Math.max(
      0,
      Math.min(100, Math.round(Number(puntajes[criterio.id] ?? 0))),
    ),
  }));
}

export interface ResultadoEvaluacionDemo {
  detalles: DetalleEvaluacion[];
  puntajeTotal: number;
  calificacion: Calificacion;
  rango: RangoCalificacion;
}

export function evaluarPuntajes(
  puntajes: Record<string, number>,
  rubrica: readonly CriterioRubrica[] = RUBRICA_DEMO,
): ResultadoEvaluacionDemo {
  const detalles = crearDetalles(puntajes, rubrica);
  const puntajeTotal = calcularPuntajeTotal(detalles);
  const rango = rangoPorPuntaje(puntajeTotal);
  return {
    detalles,
    puntajeTotal,
    calificacion: rango.calificacion,
    rango,
  };
}
