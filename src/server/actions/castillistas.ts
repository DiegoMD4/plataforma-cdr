"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { ResultadoAccion } from "@/lib/acciones";
import { erroresDeCampos } from "@/lib/acciones";
import { HOY_DEMO } from "@/lib/constantes";
import { CARGOS } from "@/lib/etiquetas";
import { edad } from "@/lib/formato";
import type { Cargo } from "@/lib/dominio";
import { descripcionMotivoNoOperativo } from "@/lib/seleccion";
import { crearClienteSupabaseServidor } from "@/lib/supabase/server";
import { requerirSesion } from "../auth";
import { puedeGestionarCastillistas } from "../authz";
import { obtenerMotivoEquipo } from "../estructura-operativa";

const fechaISO = /^\d{4}-\d{2}-\d{2}$/;

function fechaValida(valor: string): boolean {
  if (!fechaISO.test(valor)) return false;
  const [anio, mes, dia] = valor.split("-").map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
}

const esquemaCastillista = z.object({
  nombres: z.string().trim().min(2).max(60),
  apellidos: z.string().trim().min(2).max(60),
  fechaNacimiento: z.string().trim().refine(fechaValida, "Ingresa una fecha de nacimiento válida.").refine((value) => value <= HOY_DEMO, "La fecha de nacimiento no puede ser futura.").refine((value) => edad(value, HOY_DEMO) >= 10, "El castillista debe tener al menos 10 años."),
  sexo: z.enum(["M", "F"]),
  telefono: z.string().trim().min(7).max(25).refine((value) => /^[0-9+()\-\s]+$/.test(value), "El teléfono contiene caracteres no válidos."),
  email: z.string().trim().max(120).pipe(z.email("Ingresa un correo válido.")),
  departamento: z.string().trim().min(2).max(60),
  municipio: z.string().trim().min(2).max(60),
  direccion: z.string().trim().min(5).max(160),
  fechaIngreso: z.string().trim().refine(fechaValida, "Ingresa una fecha de ingreso válida.").refine((value) => value <= HOY_DEMO, "La fecha de ingreso no puede ser futura."),
  equipoId: z.uuid("Selecciona un equipo válido."),
  cargo: z.enum(CARGOS as unknown as [Cargo, ...Cargo[]]),
});

/** Registra al castillista y su primera membresía en una operación transaccional. */
export async function crearCastillista(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  await requerirSesion();
  const parsed = esquemaCastillista.safeParse({
    nombres: formData.get("nombres"),
    apellidos: formData.get("apellidos"),
    fechaNacimiento: formData.get("fechaNacimiento"),
    sexo: formData.get("sexo"),
    telefono: formData.get("telefono"),
    email: formData.get("email"),
    departamento: formData.get("departamento"),
    municipio: formData.get("municipio"),
    direccion: formData.get("direccion"),
    fechaIngreso: formData.get("fechaIngreso"),
    equipoId: formData.get("equipoId"),
    cargo: formData.get("cargo"),
  });
  if (!parsed.success) return { ok: false, message: "Revisa los campos marcados antes de guardar al castillista.", errors: erroresDeCampos(parsed.error.issues) };
  if (parsed.data.fechaIngreso < parsed.data.fechaNacimiento) {
    return { ok: false, message: "La fecha de ingreso no puede ser anterior a la fecha de nacimiento.", errors: { fechaIngreso: "La fecha de ingreso es anterior al nacimiento." } };
  }
  const motivo = await obtenerMotivoEquipo(parsed.data.equipoId);
  if (motivo) {
    return {
      ok: false,
      message: `No se puede registrar castillistas: ${descripcionMotivoNoOperativo(motivo)}.`,
    };
  }

  const supabase = await crearClienteSupabaseServidor();
  const { data, error } = await supabase.rpc("cdr_crear_castillista", {
    p_equipo_id: parsed.data.equipoId,
    p_cargo_codigo: parsed.data.cargo,
    p_nombres: parsed.data.nombres,
    p_apellidos: parsed.data.apellidos,
    p_fecha_nacimiento: parsed.data.fechaNacimiento,
    p_sexo: parsed.data.sexo,
    p_telefono: parsed.data.telefono,
    p_email: parsed.data.email,
    p_departamento: parsed.data.departamento,
    p_municipio: parsed.data.municipio,
    p_direccion: parsed.data.direccion,
    p_fecha_ingreso: parsed.data.fechaIngreso,
  });
  if (error) {
    if (error.code === "23505" && (error.message.includes("castillistas_email_lower") || error.message.includes("castillistas_identidad"))) {
      return { ok: false, message: "Ya existe un castillista registrado con esos datos.", errors: { email: "El correo o la identidad ya están registrados." } };
    }
    return { ok: false, message: error.message };
  }

  const castillistaId = typeof data === "string" ? data : "";
  revalidatePath("/dashboard");
  revalidatePath("/castillistas");
  revalidatePath("/equipos");
  revalidatePath(`/equipos/${parsed.data.equipoId}`);
  revalidatePath("/estructura");
  redirect(`/castillistas/${castillistaId}`);
}

/** Activa o desactiva a un castillista sin eliminar su historial ni sus membresías. */
export async function cambiarEstadoCastillista(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  const sesion = await requerirSesion();
  if (!puedeGestionarCastillistas(sesion.usuario)) {
    return {
      ok: false,
      message: "Tu perfil no puede editar castillistas.",
    };
  }
  const parsed = z
    .object({
      castillistaId: z.uuid("Castillista no válido."),
      estado: z.enum(["activo", "inactivo"]),
      equipoId: z.uuid().optional().or(z.literal("")),
    })
    .safeParse({
      castillistaId: formData.get("castillistaId"),
      estado: formData.get("estado"),
      equipoId: formData.get("equipoId") ?? "",
    });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Revisa el estado del castillista.",
      errors: erroresDeCampos(parsed.error.issues),
    };
  }

  const supabase = await crearClienteSupabaseServidor();
  const { error } = await supabase.rpc("cdr_cambiar_estado_castillista", {
    p_castillista_id: parsed.data.castillistaId,
    p_estado: parsed.data.estado,
  });
  if (error) return { ok: false, message: error.message };

  revalidatePath("/dashboard");
  revalidatePath("/castillistas");
  revalidatePath(`/castillistas/${parsed.data.castillistaId}`);
  revalidatePath("/equipos");
  if (parsed.data.equipoId) {
    revalidatePath(`/equipos/${parsed.data.equipoId}`);
  }
  revalidatePath("/ranking");
  return {
    ok: true,
    message:
      parsed.data.estado === "inactivo"
        ? "Castillista desactivado correctamente."
        : "Castillista activado correctamente.",
  };
}
