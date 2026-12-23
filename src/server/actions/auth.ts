"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import type { ResultadoAccion } from "@/lib/acciones";
import { erroresDeCampos } from "@/lib/acciones";
import { eliminarSesionDemo, establecerSesionDemo } from "../auth";
import { getStore } from "../data/store";

const esquemaInicioSesion = z.object({
  usuarioId: z.string().trim().min(1, "Selecciona un perfil de demostración."),
});

/** Inicia sesión demo con el perfil elegido en /login. */
export async function iniciarSesionDemo(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  const resultado = esquemaInicioSesion.safeParse({
    usuarioId: formData.get("usuarioId"),
  });

  if (!resultado.success) {
    return {
      ok: false,
      message: "No se pudo iniciar la sesión demo.",
      errors: erroresDeCampos(resultado.error.issues),
    };
  }

  const usuario = getStore().usuarios.find(
    (item) => item.id === resultado.data.usuarioId,
  );
  if (!usuario) {
    return {
      ok: false,
      message: "El perfil seleccionado no existe en los datos demo.",
    };
  }

  await establecerSesionDemo(usuario.id);
  redirect("/dashboard");
}

/** Cierra la sesión demo y vuelve a la pantalla de acceso. */
export async function cerrarSesionDemo(): Promise<void> {
  await eliminarSesionDemo();
  redirect("/login");
}
