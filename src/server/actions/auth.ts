"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import type { ResultadoAccion } from "@/lib/acciones";
import { erroresDeCampos } from "@/lib/acciones";
import { crearClienteSupabaseServidor } from "@/lib/supabase/server";

const esquemaInicioSesion = z.object({
  email: z.string().trim().max(254).pipe(z.email("Ingresa un correo válido.")),
  password: z.string().min(1, "Ingresa tu contraseña.").max(256),
});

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
