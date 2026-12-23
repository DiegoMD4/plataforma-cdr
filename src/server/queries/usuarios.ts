import "server-only";

import type { Usuario } from "@/lib/dominio";
import { etiquetaAlcance } from "../authz";
import { getStore } from "../data/store";

export interface PerfilDemo {
  usuario: Usuario;
  alcance: string;
}

/** Perfiles demo disponibles para el selector de acceso. */
export async function listarPerfilesDemo(): Promise<PerfilDemo[]> {
  const datos = getStore();
  return datos.usuarios.map((usuario) => ({
    usuario,
    alcance: etiquetaAlcance(usuario, datos),
  }));
}
