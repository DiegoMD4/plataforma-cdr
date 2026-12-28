"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import type { ResultadoAccion } from "@/lib/acciones";
import { erroresDeCampos } from "@/lib/acciones";
import { crearClienteSupabaseServidor } from "@/lib/supabase/server";
import { crearClienteSupabaseAdmin, crearClienteSupabaseAuthPublico } from "@/lib/supabase/admin";

const esquemaInicioSesion = z.object({
  email: z.string().trim().max(254).pipe(z.email("Ingresa un correo válido.")),
  password: z.string().min(1, "Ingresa tu contraseña.").max(256),
});
const esquemaRegistro = z.object({
  nombre: z.string().trim().min(2, "Ingresa tu nombre.").max(200),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email("Ingresa un correo válido.")),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres.").max(256),
});
const esquemaRecuperarContrasena = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email("Ingresa un correo válido.")),
});
const esquemaCambiarContrasena = z.object({
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres.").max(256),
  confirmarPassword: z.string().min(1, "Confirma la contraseña."),
}).refine((datos) => datos.password === datos.confirmarPassword, {
  path: ["confirmarPassword"],
  message: "Las contraseñas no coinciden.",
});

function urlBaseAplicacion(): string {
  const url = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.NODE_ENV === "production" ? "" : "http://localhost:3000");
  if (!url) throw new Error("Falta NEXT_PUBLIC_SITE_URL para enviar enlaces de recuperación.");
  return url.replace(/\/$/, "");
}

/** Solicita un enlace de recuperación sin revelar si el correo está registrado. */
export async function solicitarRecuperacionContrasena(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  const resultado = esquemaRecuperarContrasena.safeParse({ email: formData.get("email") });
  if (!resultado.success) {
    return { ok: false, message: "Ingresa un correo válido.", errors: erroresDeCampos(resultado.error.issues) };
  }

  try {
    const supabase = await crearClienteSupabaseServidor();
    await supabase.auth.resetPasswordForEmail(resultado.data.email, {
      redirectTo: `${urlBaseAplicacion()}/auth/callback?next=/restablecer-contrasena`,
    });
  } catch {
    // Respuesta genérica para no revelar existencia de cuentas.
  }
  return { ok: true, message: "Si existe una cuenta con ese correo, recibirás un enlace para cambiar la contraseña." };
}

/** Guarda la contraseña desde una sesión creada por el enlace de recuperación. */
export async function cambiarContrasena(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  const resultado = esquemaCambiarContrasena.safeParse({
    password: formData.get("password"),
    confirmarPassword: formData.get("confirmarPassword"),
  });
  if (!resultado.success) {
    return { ok: false, message: "Revisa la contraseña ingresada.", errors: erroresDeCampos(resultado.error.issues) };
  }

  const supabase = await crearClienteSupabaseServidor();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return { ok: false, message: "El enlace no es válido o ya venció. Solicita uno nuevo." };
  }
  const { error } = await supabase.auth.updateUser({ password: resultado.data.password });
  if (error) return { ok: false, message: "No se pudo cambiar la contraseña. Solicita un enlace nuevo e intenta otra vez." };

  await supabase.auth.signOut();
  redirect("/login?restablecida=1");
}

/** Registra una cuenta pendiente. Rol y ámbito los asigna un administrador nacional. */
export async function registrarse(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  const resultado = esquemaRegistro.safeParse({
    nombre: formData.get("nombre"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!resultado.success) {
    return { ok: false, message: "Revisa los datos ingresados.", errors: erroresDeCampos(resultado.error.issues) };
  }

  const { nombre, email, password } = resultado.data;
  let admin: ReturnType<typeof crearClienteSupabaseAdmin>;
  try {
    admin = crearClienteSupabaseAdmin();
  } catch {
    return { ok: false, message: "El registro no está configurado. Contacta al administrador de la plataforma." };
  }
  const { data: perfilesActivos, error: errorPerfil } = await admin
    .from("usuarios").select("id").ilike("email", email).eq("activo", true).limit(1);
  if (errorPerfil) return { ok: false, message: "No se pudo validar el correo. Intenta de nuevo." };
  if (perfilesActivos?.length) return { ok: false, message: "Ya existe una cuenta activa con ese correo." };

  const { data: perfilPendiente, error: errorPendiente } = await admin
    .from("usuarios").select("id").ilike("email", email).eq("activo", false).eq("eliminado_logico", false).is("rol", null).limit(1).maybeSingle();
  if (errorPendiente) return { ok: false, message: "No se pudo validar el correo. Intenta de nuevo." };
  if (perfilPendiente) return { ok: false, message: "Ya existe una solicitud pendiente con ese correo." };

  const { data: perfilInactivo, error: errorInactivo } = await admin
    .from("usuarios").select("id").ilike("email", email).eq("activo", false).eq("eliminado_logico", true).limit(1).maybeSingle();
  if (errorInactivo) return { ok: false, message: "No se pudo validar el correo. Intenta de nuevo." };

  let correoAuthAnterior: string | undefined;
  if (perfilInactivo) {
    const { data: usuarioAnterior, error: errorUsuarioAnterior } = await admin.auth.admin.getUserById(perfilInactivo.id);
    if (!errorUsuarioAnterior && usuarioAnterior.user) {
      correoAuthAnterior = usuarioAnterior.user.email;
      const correoLiberado = `inactivo+${perfilInactivo.id}@cuentas-cdr.invalid`;
      const { error: errorLiberacion } = await admin.auth.admin.updateUserById(perfilInactivo.id, { email: correoLiberado, email_confirm: true });
      if (errorLiberacion) return { ok: false, message: "No se pudo liberar el correo de la cuenta inactiva." };
    }
  }

  const authPublico = crearClienteSupabaseAuthPublico();
  const { data: nuevoAuth, error: errorAuth } = await authPublico.auth.signUp({
    email,
    password,
    options: { data: { nombre } },
  });
  const registroDuplicadoOculto = Boolean(nuevoAuth.user && nuevoAuth.user.identities?.length === 0);
  if (errorAuth || !nuevoAuth.user || registroDuplicadoOculto) {
    if (perfilInactivo && correoAuthAnterior) {
      await admin.auth.admin.updateUserById(perfilInactivo.id, { email: correoAuthAnterior, email_confirm: true });
    }
    const correoDuplicado = registroDuplicadoOculto || /already|registered|exists|duplicate/i.test(errorAuth?.message ?? "");
    if (errorAuth) {
      console.error("[registro] Supabase Auth rechazó el alta", {
        code: errorAuth.code,
        status: errorAuth.status,
      });
    }
    if (/rate.?limit|over_email_send_rate_limit/i.test(`${errorAuth?.code ?? ""} ${errorAuth?.message ?? ""}`)) {
      return { ok: false, message: "Supabase limitó temporalmente los correos de registro. Intenta más tarde." };
    }
    if (/confirmation|email.*send|send.*email|smtp|mailer/i.test(errorAuth?.message ?? "")) {
      return { ok: false, message: "No se pudo enviar el correo de verificación. Revisa la configuración SMTP de Supabase e intenta de nuevo." };
    }
    return { ok: false, message: correoDuplicado ? "Ya existe una cuenta registrada con ese correo." : "No se pudo crear la cuenta. Verifica el correo e intenta de nuevo." };
  }

  const { error: errorInsertar } = await admin.from("usuarios").insert({
    id: nuevoAuth.user.id,
    nombre,
    email,
    rol: null,
    titulo: "Pendiente de asignación",
    descripcion: "Cuenta nueva pendiente de revisión y asignación por un administrador nacional.",
    activo: false,
    eliminado_logico: false,
  });
  if (errorInsertar) {
    await admin.auth.admin.deleteUser(nuevoAuth.user.id);
    if (perfilInactivo && correoAuthAnterior) {
      await admin.auth.admin.updateUserById(perfilInactivo.id, { email: correoAuthAnterior, email_confirm: true });
    }
    return { ok: false, message: "No se pudo completar el registro. Intenta de nuevo." };
  }

  return { ok: true, message: "Cuenta creada. Un administrador nacional debe revisar y activar tu acceso." };
}

/** Inicia sesión con las credenciales de Supabase y exige perfil CDR activo. */
export async function iniciarSesion(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  const resultado = esquemaInicioSesion.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!resultado.success) {
    return {
      ok: false,
      message: "Revisa el correo y la contraseña ingresados.",
      errors: erroresDeCampos(resultado.error.issues),
    };
  }

  const supabase = await crearClienteSupabaseServidor();
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: resultado.data.email,
    password: resultado.data.password,
  });

  if (authError || !authData.user) {
    return { ok: false, message: "No se pudo iniciar sesión. Revisa tus credenciales." };
  }

  const { data: perfil, error: perfilError } = await supabase
    .from("usuarios")
    .select("id")
    .eq("id", authData.user.id)
    .eq("activo", true)
    .maybeSingle();

  if (perfilError || !perfil) {
    await supabase.auth.signOut();
    return {
      ok: false,
      message: "Tu cuenta aún no tiene un perfil CDR activo. Contacta al administrador nacional.",
    };
  }

  redirect("/dashboard");
}

/** Cierra la sesión de Supabase en el servidor y limpia sus cookies. */
export async function cerrarSesion(): Promise<void> {
  const supabase = await crearClienteSupabaseServidor();
  await supabase.auth.signOut();
  redirect("/login");
}
