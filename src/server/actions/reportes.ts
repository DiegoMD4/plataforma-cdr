"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ResultadoAccion } from "@/lib/acciones";
import { erroresDeCampos } from "@/lib/acciones";
import type { EstadoReporte } from "@/lib/dominio";
import { descripcionMotivoNoOperativo } from "@/lib/seleccion";
import { requerirSesion } from "../auth";
import { crearClienteSupabaseServidor } from "@/lib/supabase/server";
import { obtenerMotivoEquipoDeReporte } from "../estructura-operativa";

const fechaISO = /^\d{4}-\d{2}-\d{2}$/;

function fechaValida(valor: string): boolean {
  if (!fechaISO.test(valor)) return false;
  const [anio, mes, dia] = valor.split("-").map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
}

function revalidarReporte(reporteId?: string): void {
  revalidatePath("/dashboard");
  revalidatePath("/reportes");
  revalidatePath("/evaluaciones");
  revalidatePath("/ranking");
  revalidatePath("/equipos");
  if (reporteId) revalidatePath(`/reportes/${reporteId}`);
}

const esquemaActividad = z.object({
  reporteId: z.uuid("Reporte no válido."),
  categoriaId: z.uuid("Selecciona una categoría válida."),
  nombre: z.string().trim().min(3).max(100),
  descripcion: z.string().trim().min(10).max(600),
  fecha: z.string().trim().refine(fechaValida, "Ingresa una fecha válida."),
  lugar: z.string().trim().min(3).max(120),
  participantes: z.number().int().min(1).max(500),
  responsable: z.string().trim().min(3).max(100),
});

/** Registra actividad y transición a en_proceso de forma atómica en Supabase. */
export async function registrarActividad(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  await requerirSesion();
  const valorParticipantes = formData.get("participantes");
  const parsed = esquemaActividad.safeParse({
    reporteId: formData.get("reporteId"),
    categoriaId: formData.get("categoriaId"),
    nombre: formData.get("nombre"),
    descripcion: formData.get("descripcion"),
    fecha: formData.get("fecha"),
    lugar: formData.get("lugar"),
    participantes: valorParticipantes === null ? undefined : Number(String(valorParticipantes).replace(",", ".")),
    responsable: formData.get("responsable"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Revisa los campos marcados antes de guardar la actividad.", errors: erroresDeCampos(parsed.error.issues) };
  }
  const motivo = await obtenerMotivoEquipoDeReporte(parsed.data.reporteId);
  if (motivo) {
    return {
      ok: false,
      message: `No se pueden registrar actividades: ${descripcionMotivoNoOperativo(motivo)}.`,
    };
  }

  const supabase = await crearClienteSupabaseServidor();
  const { error } = await supabase.rpc("cdr_registrar_actividad", {
    p_reporte_id: parsed.data.reporteId,
    p_categoria_id: parsed.data.categoriaId,
    p_nombre: parsed.data.nombre,
    p_descripcion: parsed.data.descripcion,
    p_fecha: parsed.data.fecha,
    p_lugar: parsed.data.lugar,
    p_participantes: parsed.data.participantes,
    p_responsable: parsed.data.responsable,
  });
  if (error) return { ok: false, message: error.message };

  revalidarReporte(parsed.data.reporteId);
  return { ok: true, message: `Actividad «${parsed.data.nombre}» registrada correctamente.` };
}

const esquemaSoloReporte = z.object({ reporteId: z.uuid("Reporte no válido.") });

/** Envía el reporte a revisión (RPC valida dueño, estado y actividades). */
export async function enviarReporte(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  await requerirSesion();
  const parsed = esquemaSoloReporte.safeParse({ reporteId: formData.get("reporteId") });
  if (!parsed.success) return { ok: false, message: "Reporte no válido." };
  const motivo = await obtenerMotivoEquipoDeReporte(parsed.data.reporteId);
  if (motivo) {
    return {
      ok: false,
      message: `No se puede enviar el reporte: ${descripcionMotivoNoOperativo(motivo)}.`,
    };
  }

  const supabase = await crearClienteSupabaseServidor();
  const { data, error } = await supabase.rpc("cdr_enviar_reporte", { p_reporte_id: parsed.data.reporteId });
  if (error) return { ok: false, message: error.message };
  revalidarReporte(parsed.data.reporteId);
  return {
    ok: true,
    message: data === "reenviado" ? "Reporte reenviado. El equipo revisor lo revisará nuevamente." : "Reporte enviado. El equipo revisor iniciará la revisión.",
  };
}

/** Inicia la revisión dentro del ámbito autorizado en Postgres. */
export async function iniciarRevision(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  await requerirSesion();
  const parsed = esquemaSoloReporte.safeParse({ reporteId: formData.get("reporteId") });
  if (!parsed.success) return { ok: false, message: "Reporte no válido." };
  const supabase = await crearClienteSupabaseServidor();
  const { error } = await supabase.rpc("cdr_iniciar_revision", { p_reporte_id: parsed.data.reporteId });
  if (error) return { ok: false, message: error.message };
  revalidarReporte(parsed.data.reporteId);
  return { ok: true, message: "Revisión iniciada. Ya puedes registrar la evaluación o devolver el reporte con observaciones." };
}

const esquemaObservacion = z.object({
  reporteId: z.uuid("Reporte no válido."),
  observacion: z.string().trim().min(10).max(1000),
});

/** Devuelve el reporte con observaciones y guarda el historial atómicamente. */
export async function observarReporte(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  await requerirSesion();
  const parsed = esquemaObservacion.safeParse({
    reporteId: formData.get("reporteId"),
    observacion: formData.get("observacion"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Revisa las observaciones ingresadas.", errors: erroresDeCampos(parsed.error.issues) };
  }
  const supabase = await crearClienteSupabaseServidor();
  const { error } = await supabase.rpc("cdr_observar_reporte", {
    p_reporte_id: parsed.data.reporteId,
    p_observacion: parsed.data.observacion,
  });
  if (error) return { ok: false, message: error.message };
  revalidarReporte(parsed.data.reporteId);
  return { ok: true, message: "Reporte devuelto al equipo con observaciones." };
}

/** Estados editables exportados para la UI (sin lógica de servidor). */
export async function listarEstadosEditables(): Promise<EstadoReporte[]> {
  return ["abierto", "en_proceso", "con_observaciones"];
}
