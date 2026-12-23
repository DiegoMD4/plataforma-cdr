"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ResultadoAccion } from "@/lib/acciones";
import { erroresDeCampos } from "@/lib/acciones";
import type { Evaluacion, ReporteHistorialItem } from "@/lib/dominio";
import {
  RUBRICA_DEMO,
  VERSION_RUBRICA_DEMO,
  evaluarPuntajes,
} from "@/lib/evaluacion";
import { requerirSesion } from "../auth";
import { puedeEvaluarReporte, puedePublicarEvaluacion } from "../authz";
import { getStore } from "../data/store";

const esquemaObservaciones = z.object({
  reporteId: z.string().trim().min(1),
  observaciones: z
    .string()
    .trim()
    .max(1000, "Las observaciones no pueden superar 1000 caracteres.")
    .optional()
    .or(z.literal("")),
});

function revalidarEvaluacion(reporteId: string, equipoId: string, evaluacionId?: string): void {
  revalidatePath("/dashboard");
  revalidatePath("/reportes");
  revalidatePath(`/reportes/${reporteId}`);
  revalidatePath("/evaluaciones");
  if (evaluacionId) revalidatePath(`/evaluaciones/${evaluacionId}`);
  revalidatePath("/ranking");
  revalidatePath("/equipos");
  revalidatePath(`/equipos/${equipoId}`);
}

function idUnicoEvaluacion(base: string, evaluaciones: readonly Evaluacion[]): string {
  const usados = new Set(evaluaciones.map((evaluacion) => evaluacion.id));
  if (!usados.has(base)) return base;
  let n = 2;
  while (usados.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

/**
 * Registra la evaluación de un reporte en revisión con la rúbrica demo vigente.
 * Guarda una fotografía (criterios, ponderaciones, puntajes y versión).
 */
export async function registrarEvaluacion(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  const sesion = await requerirSesion();
  const datos = getStore();

  const base = esquemaObservaciones.safeParse({
    reporteId: formData.get("reporteId"),
    observaciones: formData.get("observaciones") ?? "",
  });
  if (!base.success) {
    return {
      ok: false,
      message: "Revisa los datos de la evaluación.",
      errors: erroresDeCampos(base.error.issues),
    };
  }

  const reporte = datos.reportes.find(
    (item) => item.id === base.data.reporteId,
  );
  if (!reporte) return { ok: false, message: "El reporte no existe." };

  if (
    !puedeEvaluarReporte(sesion.usuario, reporte.equipoId, reporte.estado, datos)
  ) {
    return {
      ok: false,
      message: "Solo se pueden evaluar reportes que están en revisión.",
    };
  }

  const errores: Record<string, string> = {};
  const puntajes: Record<string, number> = {};
  for (const criterio of RUBRICA_DEMO) {
    const valor = formData.get(`puntaje-${criterio.id}`);
    const texto = valor === null ? "" : String(valor).trim();
    if (texto === "") {
      errores[`puntaje_${criterio.id}`] = "Ingresa un puntaje entre 0 y 100.";
      continue;
    }
    const numero = Number(texto.replace(",", "."));
    const resultado = z
      .number({ error: "Ingresa un puntaje entre 0 y 100." })
      .int("El puntaje debe ser un número entero.")
      .min(0, "El puntaje mínimo es 0.")
      .max(100, "El puntaje máximo es 100.")
      .safeParse(numero);
    if (!resultado.success) {
      errores[`puntaje_${criterio.id}`] =
        resultado.error.issues[0]?.message ?? "Puntaje no válido.";
      continue;
    }
    puntajes[criterio.id] = resultado.data;
  }

  if (Object.keys(errores).length > 0) {
    return {
      ok: false,
      message: "Corrige los puntajes marcados antes de registrar la evaluación.",
      errors: errores,
    };
  }

  const periodo = datos.periodos.find((item) => item.id === reporte.periodoId);
  if (!periodo) return { ok: false, message: "El período del reporte no existe." };

  const resultado = evaluarPuntajes(puntajes);
  const ahora = new Date().toISOString();
  const baseId = `eval-${reporte.equipoId}-${periodo.clave}`;

  const evaluacion: Evaluacion = {
    id: idUnicoEvaluacion(baseId, datos.evaluaciones),
    reporteId: reporte.id,
    equipoId: reporte.equipoId,
    periodoId: reporte.periodoId,
    puntajeTotal: resultado.puntajeTotal,
    calificacion: resultado.calificacion,
    estado: "aprobada",
    fechaEvaluacion: ahora,
    evaluador: sesion.usuario.nombre,
    observaciones: base.data.observaciones ?? "",
    versionCriterios: VERSION_RUBRICA_DEMO,
    detalles: resultado.detalles,
  };
  datos.evaluaciones.push(evaluacion);

  reporte.estado = "aprobado";
  const itemHistorial: ReporteHistorialItem = {
    estado: "aprobado",
    fecha: ahora,
    usuario: sesion.usuario.nombre,
    comentario: `Evaluación registrada: ${resultado.puntajeTotal}% (${resultado.calificacion}).`,
  };
  reporte.historial.push(itemHistorial);

  revalidarEvaluacion(reporte.id, reporte.equipoId, evaluacion.id);
  return {
    ok: true,
    message: `Evaluación registrada: ${resultado.puntajeTotal}% (${resultado.calificacion}). Ya puedes publicar la calificación.`,
  };
}

const esquemaPublicar = z.object({
  evaluacionId: z.string().trim().min(1),
});

/** Publica una evaluación aprobada y cierra el reporte. */
export async function publicarEvaluacion(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  const sesion = await requerirSesion();
  const datos = getStore();
  const resultado = esquemaPublicar.safeParse({
    evaluacionId: formData.get("evaluacionId"),
  });
  if (!resultado.success) {
    return { ok: false, message: "Evaluación no válida." };
  }

  const evaluacion = datos.evaluaciones.find(
    (item) => item.id === resultado.data.evaluacionId,
  );
  if (!evaluacion) return { ok: false, message: "La evaluación no existe." };

  if (!puedePublicarEvaluacion(sesion.usuario, evaluacion.equipoId, datos)) {
    return {
      ok: false,
      message: "No tienes permisos para publicar esta evaluación.",
    };
  }

  if (evaluacion.estado !== "aprobada") {
    return { ok: false, message: "La evaluación ya fue publicada." };
  }

  const reporte = datos.reportes.find((item) => item.id === evaluacion.reporteId);
  if (!reporte || reporte.estado !== "aprobado") {
    return {
      ok: false,
      message: "El reporte debe estar aprobado antes de publicar la calificación.",
    };
  }

  const ahora = new Date().toISOString();
  evaluacion.estado = "publicada";
  evaluacion.fechaPublicacion = ahora;
  reporte.estado = "cerrado";
  reporte.historial.push({
    estado: "cerrado",
    fecha: ahora,
    usuario: sesion.usuario.nombre,
    comentario: `Calificación publicada: ${evaluacion.puntajeTotal}% (${evaluacion.calificacion}).`,
  });

  revalidarEvaluacion(reporte.id, reporte.equipoId, evaluacion.id);
  return {
    ok: true,
    message:
      "Calificación publicada. El reporte quedó cerrado y el equipo ya aparece en el ranking.",
  };
}
