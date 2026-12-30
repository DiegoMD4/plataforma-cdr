"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { ResultadoAccion } from "@/lib/acciones";
import { erroresDeCampos } from "@/lib/acciones";
import { HOY_DEMO } from "@/lib/constantes";
import { ESTADOS_EQUIPO } from "@/lib/etiquetas";
import type { EstadoEquipo } from "@/lib/dominio";
import { mensajeAsignacionNoPermitida } from "@/lib/seleccion";
import { crearClienteSupabaseServidor } from "@/lib/supabase/server";
import { requerirSesion } from "../auth";
import { puedeCrearEquipos, puedeEditarEquipos } from "../authz";
import {
  obtenerMotivoCadenaIglesia,
  obtenerMotivoReasignacionEquipo,
} from "../estructura-operativa";

const fechaISO = /^\d{4}-\d{2}-\d{2}$/;

function fechaValida(valor: string): boolean {
  if (!fechaISO.test(valor)) return false;
  const [anio, mes, dia] = valor.split("-").map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
}

const esquemaEquipo = z.object({
  nombre: z.string().trim().min(3).max(80),
  iglesiaId: z.uuid("Selecciona una iglesia válida."),
  fechaFundacion: z.string().trim().refine(fechaValida, "Ingresa una fecha de fundación válida.").refine((valor) => valor <= HOY_DEMO, "La fecha de fundación no puede ser futura."),
  estado: z.enum(ESTADOS_EQUIPO as unknown as [EstadoEquipo, ...EstadoEquipo[]]),
  telefono: z.string().trim().max(25).optional().or(z.literal("")),
  email: z.string().trim().max(120).optional().or(z.literal("")).refine((value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), "Ingresa un correo electrónico válido."),
  observaciones: z.string().trim().max(500).optional().or(z.literal("")),
});

/** Crea equipo y reporte mensual mediante una RPC transaccional protegida. */
export async function crearEquipo(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  const sesion = await requerirSesion();
  if (!puedeCrearEquipos(sesion.usuario)) {
    return { ok: false, message: "Tu perfil no puede crear equipos." };
  }
  const parsed = esquemaEquipo.safeParse({
    nombre: formData.get("nombre"),
    iglesiaId: formData.get("iglesiaId"),
    fechaFundacion: formData.get("fechaFundacion"),
    estado: formData.get("estado"),
    telefono: formData.get("telefono") ?? "",
    email: formData.get("email") ?? "",
    observaciones: formData.get("observaciones") ?? "",
  });
  if (!parsed.success) return { ok: false, message: "Revisa los campos marcados antes de guardar el equipo.", errors: erroresDeCampos(parsed.error.issues) };

  const motivo = await obtenerMotivoCadenaIglesia(parsed.data.iglesiaId);
  if (motivo) return { ok: false, message: mensajeAsignacionNoPermitida(motivo) };

  const supabase = await crearClienteSupabaseServidor();
  const { data, error } = await supabase.rpc("cdr_crear_equipo", {
    p_iglesia_id: parsed.data.iglesiaId,
    p_nombre: parsed.data.nombre,
    p_fecha_fundacion: parsed.data.fechaFundacion,
    p_estado: parsed.data.estado,
    p_telefono: parsed.data.telefono ?? "",
    p_email: parsed.data.email ?? "",
    p_observaciones: parsed.data.observaciones ?? "",
  });
  if (error) {
    if (error.code === "23505" && error.message.includes("equipos_nombre_iglesia")) {
      return { ok: false, message: "Ya existe un equipo con ese nombre en la iglesia seleccionada.", errors: { nombre: "Ya existe un equipo con ese nombre en esta iglesia." } };
    }
    return { ok: false, message: error.message };
  }

  const equipoId = typeof data === "string" ? data : "";
  revalidatePath("/dashboard");
  revalidatePath("/estructura");
  revalidatePath("/equipos");
  revalidatePath("/castillistas");
  revalidatePath("/reportes");
  revalidatePath("/ranking");
  redirect(`/equipos/${equipoId}`);
}

function revalidarEquipo(equipoId: string): void {
  revalidatePath("/estructura");
  revalidatePath("/estructura/configurar");
  revalidatePath("/equipos");
  revalidatePath(`/equipos/${equipoId}`);
  revalidatePath("/dashboard");
  revalidatePath("/ranking");
}

/** Edita un equipo existente mediante RPC protegida por rol y ámbito. */
export async function actualizarEquipo(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  const sesion = await requerirSesion();
  if (!puedeEditarEquipos(sesion.usuario)) {
    return { ok: false, message: "Tu perfil no puede editar equipos." };
  }
  const parsed = esquemaEquipo.extend({
    equipoId: z.uuid("Equipo no válido."),
  }).safeParse({
    equipoId: formData.get("equipoId"),
    nombre: formData.get("nombre"),
    iglesiaId: formData.get("iglesiaId"),
    fechaFundacion: formData.get("fechaFundacion"),
    estado: formData.get("estado"),
    telefono: formData.get("telefono") ?? "",
    email: formData.get("email") ?? "",
    observaciones: formData.get("observaciones") ?? "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Revisa los campos marcados antes de guardar el equipo.",
      errors: erroresDeCampos(parsed.error.issues),
    };
  }

  const motivo = await obtenerMotivoReasignacionEquipo(parsed.data.equipoId, parsed.data.iglesiaId);
  if (motivo) return { ok: false, message: mensajeAsignacionNoPermitida(motivo) };

  const supabase = await crearClienteSupabaseServidor();
  const { error } = await supabase.rpc("cdr_actualizar_equipo", {
    p_equipo_id: parsed.data.equipoId,
    p_iglesia_id: parsed.data.iglesiaId,
    p_nombre: parsed.data.nombre,
    p_fecha_fundacion: parsed.data.fechaFundacion,
    p_estado: parsed.data.estado,
    p_telefono: parsed.data.telefono ?? "",
    p_email: parsed.data.email ?? "",
    p_observaciones: parsed.data.observaciones ?? "",
  });
  if (error) {
    if (error.code === "23505" && error.message.includes("equipos_nombre_iglesia")) {
      return {
        ok: false,
        message: "Ya existe un equipo con ese nombre en la iglesia seleccionada.",
        errors: { nombre: "Ya existe un equipo con ese nombre en esta iglesia." },
      };
    }
    return { ok: false, message: error.message };
  }

  revalidarEquipo(parsed.data.equipoId);
  return { ok: true, message: "Equipo actualizado correctamente." };
}

/** Cambia el estado lógico de un equipo sin eliminar el registro. */
export async function cambiarEstadoEquipo(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  const sesion = await requerirSesion();
  if (!puedeEditarEquipos(sesion.usuario)) {
    return { ok: false, message: "Tu perfil no puede editar equipos." };
  }
  const parsed = z.object({
    equipoId: z.uuid("Equipo no válido."),
    estado: z.enum(ESTADOS_EQUIPO as unknown as [EstadoEquipo, ...EstadoEquipo[]]),
  }).safeParse({
    equipoId: formData.get("equipoId"),
    estado: formData.get("estado"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Revisa el estado del equipo.",
      errors: erroresDeCampos(parsed.error.issues),
    };
  }

  const supabase = await crearClienteSupabaseServidor();
  const { error } = await supabase.rpc("cdr_cambiar_estado_equipo", {
    p_equipo_id: parsed.data.equipoId,
    p_estado: parsed.data.estado,
  });
  if (error) return { ok: false, message: error.message };

  revalidarEquipo(parsed.data.equipoId);
  return { ok: true, message: "Estado del equipo actualizado correctamente." };
}
