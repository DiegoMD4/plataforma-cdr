import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import type { Sesion } from "@/lib/dominio";
import { getStore } from "./data/store";

export const COOKIE_SESION_DEMO = "cdr_sesion_demo";
const DURACION_SESION_SEGUNDOS = 60 * 60 * 24 * 7;

/**
 * Sesión de demostración: el identificador del usuario demo se guarda en una
 * cookie httpOnly. No es un mecanismo de autenticación real; se sustituirá por
 * el proveedor de autenticación definitivo.
 */
export async function obtenerSesion(): Promise<Sesion | null> {
  const almacen = await cookies();
  const usuarioId = almacen.get(COOKIE_SESION_DEMO)?.value;
  if (!usuarioId) return null;
  const usuario = getStore().usuarios.find((item) => item.id === usuarioId);
  return usuario ? { usuario } : null;
}

export async function requerirSesion(): Promise<Sesion> {
  const sesion = await obtenerSesion();
  if (!sesion) redirect("/login");
  return sesion;
}

export async function establecerSesionDemo(usuarioId: string): Promise<void> {
  const almacen = await cookies();
  almacen.set(COOKIE_SESION_DEMO, usuarioId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_SESION_SEGUNDOS,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function eliminarSesionDemo(): Promise<void> {
  const almacen = await cookies();
  almacen.delete(COOKIE_SESION_DEMO);
}
