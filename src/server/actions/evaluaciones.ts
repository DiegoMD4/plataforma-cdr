"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ResultadoAccion } from "@/lib/acciones";
import { erroresDeCampos } from "@/lib/acciones";
import { RUBRICA_DEMO } from "@/lib/evaluacion";
import { crearClienteSupabaseServidor } from "@/lib/supabase/server";
import { requerirSesion } from "../auth";

const esquemaObservaciones = z.object({
  reporteId: z.uuid("Reporte no válido."),
  observaciones: z.string().trim().max(1000).optional().or(z.literal("")),
});

function revalidarEvaluacion(reporteId?: string, evaluacionId?: string): void {
  revalidatePath("/dashboard");
  revalidatePath("/reportes");
  revalidatePath("/evaluaciones");
  revalidatePath("/ranking");
  revalidatePath("/equipos");
  if (reporteId) revalidatePath(`/reportes/${reporteId}`);
  if (evaluacionId) revalidatePath(`/evaluaciones/${evaluacionId}`);
}

/** Persiste evaluación, detalle, fotografía y aprobación del reporte en una RPC. */
export async function registrarEvaluacion(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  await requerirSesion();
  const base = esquemaObservaciones.safeParse({
    reporteId: formData.get("reporteId"),
    observaciones: formData.get("observaciones") ?? "",
  });
  if (!base.success) {
    return { ok: false, message: "Revisa los datos de la evaluación.", errors: erroresDeCampos(base.error.issues) };
  }

  const puntajes: Record<string, number> = {};
  const errors: Record<string, string> = {};
  for (const criterio of RUBRICA_DEMO) {
    const raw = formData.get(`puntaje-${criterio.id}`);
    const text = raw === null ? "" : String(raw).trim();
    const value = text === "" ? Number.NaN : Number(text.replace(",", "."));
    const parsed = z.number().int().min(0).max(100).safeParse(value);
    if (!parsed.success) errors[`puntaje_${criterio.id}`] = "Ingresa un puntaje entero entre 0 y 100.";
    else puntajes[criterio.id] = parsed.data;
  }
  if (Object.keys(errors).length) {
    return { ok: false, message: "Corrige los puntajes marcados antes de registrar la evaluación.", errors };
  }

  const supabase = await crearClienteSupabaseServidor();
  const { data, error } = await supabase.rpc("cdr_registrar_evaluacion", {
    p_reporte_id: base.data.reporteId,
    p_puntajes: puntajes,
    p_observaciones: base.data.observaciones ?? "",
  });
  if (error) return { ok: false, message: error.message };
  const evaluacionId = typeof data === "string" ? data : undefined;
  revalidarEvaluacion(base.data.reporteId, evaluacionId);
  return {
    ok: true,
    message: "Evaluación registrada. Ya puedes publicar la calificación.",
  };
}

const esquemaPublicar = z.object({ evaluacionId: z.uuid("Evaluación no válida.") });

/** Publica la calificación aprobada y cierra su reporte mediante RPC. */
export async function publicarEvaluacion(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  await requerirSesion();
  const parsed = esquemaPublicar.safeParse({ evaluacionId: formData.get("evaluacionId") });
  if (!parsed.success) return { ok: false, message: "Evaluación no válida." };

  const supabase = await crearClienteSupabaseServidor();
  const { data: evaluacion, error: queryError } = await supabase
    .from("evaluaciones")
    .select("reporte_id")
    .eq("id", parsed.data.evaluacionId)
    .maybeSingle();
  if (queryError) return { ok: false, message: queryError.message };
  if (!evaluacion) return { ok: false, message: "La evaluación no existe o está fuera de tu ámbito." };

  const { error } = await supabase.rpc("cdr_publicar_evaluacion", { p_evaluacion_id: parsed.data.evaluacionId });
  if (error) return { ok: false, message: error.message };
  revalidarEvaluacion(evaluacion.reporte_id, parsed.data.evaluacionId);
  return { ok: true, message: "Calificación publicada. El reporte quedó cerrado y el equipo aparece en el ranking." };
}
