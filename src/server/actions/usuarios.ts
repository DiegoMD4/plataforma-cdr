"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ResultadoAccion } from "@/lib/acciones";
import { erroresDeCampos } from "@/lib/acciones";
import { DESCRIPCION_ROL, ETIQUETAS_ROL } from "@/lib/etiquetas";
import { crearClienteSupabaseAdmin } from "@/lib/supabase/admin";
import { requerirSesion } from "@/server/auth";
import { esAdminNacional } from "@/server/authz";
import { obtenerUsuarioAdministrable } from "@/server/queries/usuarios";
import type { EstadoActivo, EstadoEquipo, ResultadoUsuarioEdicion } from "@/lib/dominio";
import {
  descripcionMotivoNoOperativo,
  motivoNoOperativo,
} from "@/lib/seleccion";

const esquemaRol = z.enum(["admin_nacional", "admin_regional", "admin_zonal", "lider_equipo", "supervisor_nacional"]);
const esquemaActualizar = z.object({
  usuarioId: z.string().uuid(),
  rol: esquemaRol,
  regionId: z.string().optional(),
  zonaId: z.string().optional(),
  equipoId: z.string().optional(),
  intencion: z.enum(["guardar", "activar"]).optional(),
});

async function requerirAdminNacional() {
  const sesion = await requerirSesion();
  if (!esAdminNacional(sesion.usuario)) throw new Error("Solo el administrador nacional puede gestionar usuarios.");
  return sesion;
}

async function validarAmbito(datos: z.infer<typeof esquemaActualizar>): Promise<string | null> {
  const admin = crearClienteSupabaseAdmin();
  if (datos.rol === "admin_regional") {
    if (!datos.regionId) return "Selecciona la región para ese rol.";
    const { data: region } = await admin.from("regiones").select("id,estado").eq("id", datos.regionId).maybeSingle();
    if (!region) return "La región seleccionada no existe.";
    if (region.estado !== "activa") {
      const { data: actual } = await admin.from("usuarios").select("region_id").eq("id", datos.usuarioId).maybeSingle();
      if (actual?.region_id !== datos.regionId) return "La región seleccionada está inactiva. Elige una región activa.";
    }
    return null;
  }
  if (datos.rol === "admin_zonal") {
    if (!datos.zonaId) return "Selecciona la zona para ese rol.";
    const { data: zona } = await admin
      .from("zonas")
      .select("id,estado,region_id")
      .eq("id", datos.zonaId)
      .maybeSingle();
    if (!zona) return "La zona seleccionada no existe.";
    const { data: region } = await admin
      .from("regiones")
      .select("estado")
      .eq("id", zona.region_id)
      .maybeSingle();
    const motivo = motivoNoOperativo({
      zona: zona.estado as EstadoActivo,
      region: (region?.estado as EstadoActivo | undefined) ?? "inactiva",
    });
    if (motivo) {
      const { data: actual } = await admin.from("usuarios").select("zona_id").eq("id", datos.usuarioId).maybeSingle();
      if (actual?.zona_id !== datos.zonaId) {
        return motivo === "zona_inactiva"
          ? "La zona seleccionada está inactiva. Elige una zona activa."
          : "La región de la zona seleccionada está inactiva. Elige una zona de una región activa.";
      }
    }
    return null;
  }
  if (datos.rol === "lider_equipo") {
    if (!datos.equipoId) return "Selecciona el equipo para ese rol.";
    const { data: equipo } = await admin
      .from("equipos")
      .select("id,estado,iglesia_id")
      .eq("id", datos.equipoId)
      .maybeSingle();
    if (!equipo) return "El equipo seleccionado no existe.";
    const { data: iglesia } = await admin
      .from("iglesias")
      .select("estado,zona_id")
      .eq("id", equipo.iglesia_id)
      .maybeSingle();
    const { data: zona } = await admin
      .from("zonas")
      .select("estado,region_id")
      .eq("id", iglesia?.zona_id ?? "")
      .maybeSingle();
    const { data: region } = await admin
      .from("regiones")
      .select("estado")
      .eq("id", zona?.region_id ?? "")
      .maybeSingle();
    const motivo = motivoNoOperativo({
      equipo: equipo.estado as EstadoEquipo,
      iglesia: (iglesia?.estado as EstadoActivo | undefined) ?? "inactiva",
      zona: (zona?.estado as EstadoActivo | undefined) ?? "inactiva",
      region: (region?.estado as EstadoActivo | undefined) ?? "inactiva",
    });
    if (motivo) {
      const { data: actual } = await admin.from("usuarios").select("equipo_id").eq("id", datos.usuarioId).maybeSingle();
      if (actual?.equipo_id !== datos.equipoId) {
        return motivo === "equipo_inactivo"
          ? "El equipo seleccionado está inactivo o suspendido. Elige un equipo activo o en formación."
          : `El equipo seleccionado no es operativo: ${descripcionMotivoNoOperativo(motivo)}. Elige un equipo con estructura activa.`;
      }
    }
    return null;
  }
  return null;
}

async function quedaAdministradorNacionalActivo(admin: ReturnType<typeof crearClienteSupabaseAdmin>, usuarioId: string) {
  const { count, error } = await admin.from("usuarios").select("id", { count: "exact", head: true })
    .eq("rol", "admin_nacional").eq("activo", true).neq("id", usuarioId);
  return !error && (count ?? 0) > 0;
}

async function prepararReactivacion(
  admin: ReturnType<typeof crearClienteSupabaseAdmin>,
  usuario: { id: string; email: string; eliminado_logico: boolean },
): Promise<string | null> {
  if (!usuario.eliminado_logico) return null;

  const { data: otraCuentaActiva, error: errorDuplicado } = await admin.from("usuarios")
    .select("id").ilike("email", usuario.email).eq("activo", true).neq("id", usuario.id).limit(1).maybeSingle();
  if (errorDuplicado) return "No se pudo validar el correo asociado a esta cuenta.";
  if (otraCuentaActiva) return "Ese correo ya pertenece a otra cuenta activa. No se puede reactivar esta cuenta.";

  const { data: authAnterior, error: errorAuthAnterior } = await admin.auth.admin.getUserById(usuario.id);
  if (errorAuthAnterior || !authAnterior.user) return "No se encontró la identidad de autenticación de esta cuenta.";
  if (authAnterior.user.email?.toLowerCase() !== usuario.email.toLowerCase()) {
    const { error: errorRestaurarCorreo } = await admin.auth.admin.updateUserById(usuario.id, {
      email: usuario.email,
      email_confirm: true,
    });
    if (errorRestaurarCorreo) return "El correo ya está asociado a otra identidad. No se reactivó la cuenta.";
  }
  return null;
}

export async function obtenerUsuarioEdicion(
  usuarioId: string,
): Promise<ResultadoUsuarioEdicion> {
  await requerirAdminNacional();
  const id = z.string().uuid().safeParse(usuarioId);
  if (!id.success) {
    return { ok: false, message: "El usuario indicado no es válido." };
  }
  const usuario = await obtenerUsuarioAdministrable(id.data);
  if (!usuario) return { ok: false, message: "No se encontró el usuario." };
  return { ok: true, usuario };
}

export async function actualizarPerfilUsuario(_estado: ResultadoAccion, formData: FormData): Promise<ResultadoAccion> {
  const sesion = await requerirAdminNacional();
  const resultado = esquemaActualizar.safeParse({
    usuarioId: formData.get("usuarioId"),
    rol: formData.get("rol"),
    regionId: formData.get("regionId") || undefined,
    zonaId: formData.get("zonaId") || undefined,
    equipoId: formData.get("equipoId") || undefined,
    intencion: formData.get("intencion") || undefined,
  });
  if (!resultado.success) return { ok: false, message: "Revisa el rol y el ámbito seleccionados.", errors: erroresDeCampos(resultado.error.issues) };
  const errorAmbito = await validarAmbito(resultado.data);
  if (errorAmbito) return { ok: false, message: errorAmbito };

  const { usuarioId, rol } = resultado.data;
  const activar = resultado.data.intencion === "activar";
  if (sesion.usuario.id === usuarioId) return { ok: false, message: "No puedes cambiar tu propio rol o ámbito." };
  const admin = crearClienteSupabaseAdmin();
  const { data: perfilActual, error: errorPerfil } = await admin.from("usuarios")
    .select("rol,activo,eliminado_logico,email").eq("id", usuarioId).maybeSingle();
  if (errorPerfil || !perfilActual) return { ok: false, message: "No se encontró el usuario." };
  const esCuentaPendiente = perfilActual.rol === null && !perfilActual.eliminado_logico;
  const activarCuenta = activar || esCuentaPendiente;
  if (perfilActual.rol === "admin_nacional" && perfilActual.activo && rol !== "admin_nacional" && !await quedaAdministradorNacionalActivo(admin, usuarioId)) {
    return { ok: false, message: "Debe quedar al menos un administrador nacional activo." };
  }
  if (activarCuenta) {
    const errorReactivacion = await prepararReactivacion(admin, {
      id: usuarioId,
      email: perfilActual.email,
      eliminado_logico: perfilActual.eliminado_logico,
    });
    if (errorReactivacion) return { ok: false, message: errorReactivacion };
  }
  const { data, error } = await admin.from("usuarios").update({
    rol,
    region_id: rol === "admin_regional" ? resultado.data.regionId : null,
    zona_id: rol === "admin_zonal" ? resultado.data.zonaId : null,
    equipo_id: rol === "lider_equipo" ? resultado.data.equipoId : null,
    titulo: ETIQUETAS_ROL[rol],
    descripcion: DESCRIPCION_ROL[rol],
    ...(activarCuenta ? { activo: true, eliminado_logico: false } : {}),
    updated_at: new Date().toISOString(),
  }).eq("id", usuarioId).select("id").maybeSingle();
  if (error || !data) {
    return {
      ok: false,
      message: activarCuenta
        ? "No se pudo activar el usuario. Revisa el rol y el ámbito seleccionados."
        : "No se pudo actualizar el rol y el ámbito del usuario.",
    };
  }
  revalidatePath("/usuarios");
  return {
    ok: true,
    message: esCuentaPendiente
      ? "Rol asignado y cuenta activada."
      : activar
        ? perfilActual.eliminado_logico
          ? "Cuenta reactivada con el rol y ámbito seleccionados."
          : "Cuenta activada con el rol y ámbito seleccionados."
        : "Rol y ámbito actualizados.",
  };
}

export async function eliminarUsuarioLogicamente(_estado: ResultadoAccion, formData: FormData): Promise<ResultadoAccion> {
  const sesion = await requerirAdminNacional();
  const id = z.string().uuid().safeParse(formData.get("usuarioId"));
  if (!id.success) return { ok: false, message: "El usuario indicado no es válido." };
  if (sesion.usuario.id === id.data) return { ok: false, message: "No puedes eliminar tu propia cuenta." };

  const admin = crearClienteSupabaseAdmin();
  const { data: actual } = await admin.from("usuarios").select("rol,activo").eq("id", id.data).maybeSingle();
  if (actual?.rol === "admin_nacional" && actual.activo && !await quedaAdministradorNacionalActivo(admin, id.data)) {
    return { ok: false, message: "Debe quedar al menos un administrador nacional activo." };
  }
  const { data, error } = await admin.from("usuarios").update({
    activo: false,
    eliminado_logico: true,
    updated_at: new Date().toISOString(),
  }).eq("id", id.data).eq("eliminado_logico", false).select("id").maybeSingle();
  if (error || !data) return { ok: false, message: "No se pudo marcar el usuario como eliminado." };
  revalidatePath("/usuarios");
  return { ok: true, message: "Usuario eliminado. Puedes reactivarlo desde su edición." };
}
