import "server-only";

import type { Equipo, EstadoReporte, Usuario } from "@/lib/dominio";

/** Estas funciones controlan la presentación; RLS y las RPC vuelven a validar en PostgreSQL. */
export function esAdminNacional(usuario: Usuario): boolean {
  return usuario.rol === "admin_nacional";
}

export function esAdminOrganizacional(usuario: Usuario): boolean {
  return ["admin_nacional", "admin_regional", "admin_zonal"].includes(usuario.rol);
}

export function esRevisor(usuario: Usuario): boolean {
  return ["admin_nacional", "admin_regional", "admin_zonal", "supervisor_nacional"].includes(usuario.rol);
}

/** Etiqueta del ámbito sin consultar el antiguo store de demostración. */
export function etiquetaAlcance(usuario: Usuario, _datos?: unknown): string {
  void _datos;
  switch (usuario.rol) {
    case "admin_nacional": return "Nivel nacional";
    case "supervisor_nacional": return "Supervisión nacional";
    case "admin_regional": return "Administración regional";
    case "admin_zonal": return "Administración zonal";
    case "lider_equipo": return "Liderazgo de equipo";
  }
}

/** El conjunto recibido por las páginas ya viene filtrado por RLS. */
export function equipoEnAlcance(usuario: Usuario, equipoId: string): boolean {
  if (usuario.rol === "admin_nacional" || usuario.rol === "supervisor_nacional") return true;
  if (usuario.rol === "admin_regional" || usuario.rol === "admin_zonal") return true;
  return usuario.rol === "lider_equipo" && usuario.equipoId === equipoId;
}

export function filtrarEquiposEnAlcance(usuario: Usuario, equipos: readonly Equipo[]): Equipo[] {
  if (usuario.rol === "lider_equipo") return equipos.filter((equipo) => equipo.id === usuario.equipoId);
  return equipos.filter((equipo) => equipoEnAlcance(usuario, equipo.id));
}

export function puedeCrearEquipos(usuario: Usuario): boolean {
  return esAdminOrganizacional(usuario);
}

/** Solo el administrador nacional crea, edita y cambia el estado de la estructura. */
export function puedeGestionarEstructura(usuario: Usuario): boolean {
  return esAdminNacional(usuario);
}

/** Administradores nacionales, regionales y zonales editan equipos dentro de su ámbito. */
export function puedeEditarEquipos(usuario: Usuario): boolean {
  return esAdminOrganizacional(usuario);
}

export function puedeCrearEquipo(usuario: Usuario, iglesiaId: string): boolean {
  return Boolean(iglesiaId) && esAdminOrganizacional(usuario);
}

export function puedeCrearCastillista(usuario: Usuario, equipoId: string): boolean {
  return Boolean(equipoId) && (esAdminOrganizacional(usuario) || (usuario.rol === "lider_equipo" && usuario.equipoId === equipoId));
}

/** Administradores organizacionales y líderes pueden activar/desactivar castillistas de su ámbito. */
export function puedeGestionarCastillistas(usuario: Usuario): boolean {
  return esAdminOrganizacional(usuario) || usuario.rol === "lider_equipo";
}

export const ESTADOS_REPORTE_EDITABLES: readonly EstadoReporte[] = ["abierto", "en_proceso", "con_observaciones"];

export function puedeRegistrarActividad(
  usuario: Usuario,
  equipoId: string,
  estado: EstadoReporte,
): boolean {
  return ESTADOS_REPORTE_EDITABLES.includes(estado)
    && (esAdminOrganizacional(usuario) || (usuario.rol === "lider_equipo" && usuario.equipoId === equipoId));
}

export function puedeEnviarReporte(usuario: Usuario, equipoId: string, estado: EstadoReporte): boolean {
  return usuario.rol === "lider_equipo" && usuario.equipoId === equipoId && ESTADOS_REPORTE_EDITABLES.includes(estado);
}

export function puedeIniciarRevision(usuario: Usuario, equipoId: string, estado: EstadoReporte): boolean {
  return esRevisor(usuario) && equipoEnAlcance(usuario, equipoId) && (estado === "enviado" || estado === "reenviado");
}

export function puedeObservarReporte(usuario: Usuario, equipoId: string, estado: EstadoReporte): boolean {
  return esRevisor(usuario) && equipoEnAlcance(usuario, equipoId) && estado === "en_revision";
}

export function puedeEvaluarReporte(usuario: Usuario, equipoId: string, estado: EstadoReporte): boolean {
  return esRevisor(usuario) && equipoEnAlcance(usuario, equipoId) && estado === "en_revision";
}

export function puedePublicarEvaluacion(usuario: Usuario, equipoId: string): boolean {
  return esRevisor(usuario) && equipoEnAlcance(usuario, equipoId);
}
