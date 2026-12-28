"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ResultadoAccion } from "@/lib/acciones";
import { erroresDeCampos } from "@/lib/acciones";
import { DESCRIPCION_ROL, ETIQUETAS_ROL } from "@/lib/etiquetas";
import { crearClienteSupabaseAdmin } from "@/lib/supabase/admin";
import { requerirSesion } from "@/server/auth";
import { esAdminNacional } from "@/server/authz";

const esquemaRol = z.enum(["admin_nacional", "admin_regional", "admin_zonal", "lider_equipo", "supervisor_nacional"]);
const esquemaActualizar = z.object({
  usuarioId: z.string().uuid(),
  rol: esquemaRol,
  regionId: z.string().optional(),
  zonaId: z.string().optional(),
  equipoId: z.string().optional(),
});

async function requerirAdminNacional() {
  const sesion = await requerirSesion();
  if (!esAdminNacional(sesion.usuario)) throw new Error("Solo el administrador nacional puede gestionar usuarios.");
  return sesion;
}

async function validarAmbito(datos: z.infer<typeof esquemaActualizar>) {
  const admin = crearClienteSupabaseAdmin();
  if (datos.rol === "admin_regional") {
    if (!datos.regionId) return false;
    const { data } = await admin.from("regiones").select("id").eq("id", datos.regionId).maybeSingle();
    return Boolean(data);
  }
  if (datos.rol === "admin_zonal") {
    if (!datos.zonaId) return false;
    const { data } = await admin.from("zonas").select("id").eq("id", datos.zonaId).maybeSingle();
    return Boolean(data);
  }
  if (datos.rol === "lider_equipo") {
    if (!datos.equipoId) return false;
    const { data } = await admin.from("equipos").select("id").eq("id", datos.equipoId).maybeSingle();
    return Boolean(data);
  }
  return true;
}

async function quedaAdministradorNacionalActivo(admin: ReturnType<typeof crearClienteSupabaseAdmin>, usuarioId: string) {
  const { count, error } = await admin.from("usuarios").select("id", { count: "exact", head: true })
    .eq("rol", "admin_nacional").eq("activo", true).neq("id", usuarioId);
  return !error && (count ?? 0) > 0;
}

export async function actualizarPerfilUsuario(_estado: ResultadoAccion, formData: FormData): Promise<ResultadoAccion> {
  const sesion = await requerirAdminNacional();
  const resultado = esquemaActualizar.safeParse({
    usuarioId: formData.get("usuarioId"),
    rol: formData.get("rol"),
    regionId: formData.get("regionId") || undefined,
    zonaId: formData.get("zonaId") || undefined,
    equipoId: formData.get("equipoId") || undefined,
  });
  if (!resultado.success) return { ok: false, message: "Revisa el rol y el ámbito seleccionados.", errors: erroresDeCampos(resultado.error.issues) };
  if (!await validarAmbito(resultado.data)) return { ok: false, message: "Selecciona el ámbito requerido para ese rol." };

  const { usuarioId, rol } = resultado.data;
  if (sesion.usuario.id === usuarioId) return { ok: false, message: "No puedes cambiar tu propio rol o ámbito." };
  const admin = crearClienteSupabaseAdmin();
  const { data: perfilActual } = await admin.from("usuarios").select("rol,activo").eq("id", usuarioId).maybeSingle();
  if (!perfilActual) return { ok: false, message: "No se encontró el usuario." };
  if (perfilActual.rol === "admin_nacional" && perfilActual.activo && rol !== "admin_nacional" && !await quedaAdministradorNacionalActivo(admin, usuarioId)) {
    return { ok: false, message: "Debe quedar al menos un administrador nacional activo." };
  }
  const { data, error } = await admin.from("usuarios").update({
    rol,
    region_id: rol === "admin_regional" ? resultado.data.regionId : null,
    zona_id: rol === "admin_zonal" ? resultado.data.zonaId : null,
    equipo_id: rol === "lider_equipo" ? resultado.data.equipoId : null,
    titulo: ETIQUETAS_ROL[rol],
    descripcion: DESCRIPCION_ROL[rol],
    updated_at: new Date().toISOString(),
  }).eq("id", usuarioId).select("id").maybeSingle();
  if (error || !data) return { ok: false, message: "No se pudo actualizar el usuario. Puede estar eliminado lógicamente." };
  revalidatePath("/usuarios");
  return { ok: true, message: "Rol y ámbito actualizados." };
}

export async function activarUsuario(_estado: ResultadoAccion, formData: FormData): Promise<ResultadoAccion> {
  const sesion = await requerirAdminNacional();
  const id = z.string().uuid().safeParse(formData.get("usuarioId"));
  if (!id.success) return { ok: false, message: "El usuario indicado no es válido." };
  if (sesion.usuario.id === id.data) return { ok: false, message: "Tu cuenta ya está activa." };

  const admin = crearClienteSupabaseAdmin();
  const { data: usuario, error: errorPerfil } = await admin.from("usuarios")
    .select("rol,activo,eliminado_logico,email").eq("id", id.data).maybeSingle();
  if (errorPerfil || !usuario) return { ok: false, message: "No se encontró el usuario." };
  if (!usuario.rol) return { ok: false, message: "Primero asigna un rol y su ámbito." };

  if (usuario.eliminado_logico) {
    const { data: otraCuentaActiva, error: errorDuplicado } = await admin.from("usuarios")
      .select("id").ilike("email", usuario.email).eq("activo", true).neq("id", id.data).limit(1).maybeSingle();
    if (errorDuplicado) return { ok: false, message: "No se pudo validar el correo asociado a esta cuenta." };
    if (otraCuentaActiva) return { ok: false, message: "Ese correo ya pertenece a otra cuenta activa. No se puede reactivar esta cuenta." };

    const { data: authAnterior, error: errorAuthAnterior } = await admin.auth.admin.getUserById(id.data);
    if (errorAuthAnterior || !authAnterior.user) return { ok: false, message: "No se encontró la identidad de autenticación de esta cuenta." };
    if (authAnterior.user.email?.toLowerCase() !== usuario.email.toLowerCase()) {
      const { error: errorRestaurarCorreo } = await admin.auth.admin.updateUserById(id.data, {
        email: usuario.email,
        email_confirm: true,
      });
      if (errorRestaurarCorreo) return { ok: false, message: "El correo ya está asociado a otra identidad. No se reactivó la cuenta." };
    }
  }

  const { error } = await admin.from("usuarios").update({
    activo: true,
    eliminado_logico: false,
    updated_at: new Date().toISOString(),
  }).eq("id", id.data);
  if (error) return { ok: false, message: "No se pudo activar el usuario." };
  revalidatePath("/usuarios");
  return { ok: true, message: "Cuenta activada." };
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
  return { ok: true, message: "Usuario marcado como eliminado. Ya puede borrarse definitivamente." };
}

export async function borrarUsuarioDefinitivamente(_estado: ResultadoAccion, formData: FormData): Promise<ResultadoAccion> {
  const sesion = await requerirAdminNacional();
  const id = z.string().uuid().safeParse(formData.get("usuarioId"));
  if (!id.success) return { ok: false, message: "El usuario indicado no es válido." };
  if (sesion.usuario.id === id.data) return { ok: false, message: "No puedes borrar tu propia cuenta." };

  const admin = crearClienteSupabaseAdmin();
  const { data: usuario, error: errorPerfil } = await admin.from("usuarios")
    .select("activo,eliminado_logico").eq("id", id.data).maybeSingle();
  if (errorPerfil || !usuario) return { ok: false, message: "No se encontró el usuario." };
  if (usuario.activo || !usuario.eliminado_logico) {
    return { ok: false, message: "Solo se pueden borrar cuentas marcadas previamente como eliminadas lógicamente." };
  }

  // `false` exige borrado físico en auth.users, no una baja lógica de Auth.
  const { error } = await admin.auth.admin.deleteUser(id.data, false);
  if (error) return { ok: false, message: "No se pudo borrar definitivamente. Revisa las referencias de historial antes de volver a intentar." };
  revalidatePath("/usuarios");
  return { ok: true, message: "Usuario borrado definitivamente." };
}
