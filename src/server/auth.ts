import "server-only";

import { redirect } from "next/navigation";

import type { Rol, Sesion, Usuario } from "@/lib/dominio";
import { crearClienteSupabaseServidor } from "@/lib/supabase/server";

interface FilaPerfil {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  titulo: string;
  descripcion: string;
  region_id: string | null;
  zona_id: string | null;
  equipo_id: string | null;
}

function mapearPerfil(fila: FilaPerfil): Usuario {
  return {
    id: fila.id,
    nombre: fila.nombre,
    email: fila.email,
    rol: fila.rol,
    titulo: fila.titulo,
    descripcion: fila.descripcion,
    regionId: fila.region_id ?? undefined,
    zonaId: fila.zona_id ?? undefined,
    equipoId: fila.equipo_id ?? undefined,
  };
}

/** Valida la sesión con Supabase Auth y carga el perfil autorizado desde la BD. */
export async function obtenerSesion(): Promise<Sesion | null> {
  const supabase = await crearClienteSupabaseServidor();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return null;

  const { data, error } = await supabase
    .from("usuarios")
    .select("id,nombre,email,rol,titulo,descripcion,region_id,zona_id,equipo_id")
    .eq("id", authData.user.id)
    .eq("activo", true)
    .maybeSingle();

  if (error || !data) return null;
  return { usuario: mapearPerfil(data as FilaPerfil) };
}

export async function requerirSesion(): Promise<Sesion> {
  const sesion = await obtenerSesion();
  if (!sesion) redirect("/login");
  return sesion;
}
