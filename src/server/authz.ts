import "server-only";

import type { DatosCDR, Equipo, EstadoReporte, Usuario } from "@/lib/dominio";
import { contextoDeEquipo, contextoDeIglesia } from "./data/indices";
import { getStore } from "./data/store";

/** Estados en los que el equipo aún puede editar su reporte. */
export const ESTADOS_REPORTE_EDITABLES: readonly EstadoReporte[] = [
  "abierto",
  "en_proceso",
  "con_observaciones",
];

export function esAdminNacional(usuario: Usuario): boolean {
  return usuario.rol === "admin_nacional";
}

export function esAdminOrganizacional(usuario: Usuario): boolean {
  return (
    usuario.rol === "admin_nacional" ||
    usuario.rol === "admin_regional" ||
    usuario.rol === "admin_zonal"
  );
}

/** Perfiles que pueden supervisar reportes y evaluar dentro de su ámbito. */
export function esRevisor(usuario: Usuario): boolean {
  return (
    usuario.rol === "admin_nacional" ||
    usuario.rol === "admin_regional" ||
    usuario.rol === "admin_zonal" ||
    usuario.rol === "supervisor_nacional"
  );
}

/** Texto legible del ámbito de responsabilidad del usuario. */
export function etiquetaAlcance(usuario: Usuario, datos: DatosCDR = getStore()): string {
  switch (usuario.rol) {
    case "admin_nacional":
      return "Nivel nacional";
    case "supervisor_nacional":
      return "Supervisión nacional";
    case "admin_regional": {
      const region = datos.regiones.find((item) => item.id === usuario.regionId);
      return region ? region.nombre : "Región sin asignar";
    }
    case "admin_zonal": {
      const zona = datos.zonas.find((item) => item.id === usuario.zonaId);
      return zona ? zona.nombre : "Zona sin asignar";
    }
    case "lider_equipo": {
      const equipo = datos.equipos.find((item) => item.id === usuario.equipoId);
      return equipo ? equipo.nombre : "Equipo sin asignar";
    }
  }
}

/** Verifica si un equipo pertenece al ámbito organizativo del usuario. */
export function equipoEnAlcance(
  usuario: Usuario,
  equipoId: string,
  datos: DatosCDR = getStore(),
): boolean {
  if (usuario.rol === "admin_nacional" || usuario.rol === "supervisor_nacional") {
    return datos.equipos.some((equipo) => equipo.id === equipoId);
  }
  const contexto = contextoDeEquipo(equipoId, datos);
  if (!contexto) return false;
  switch (usuario.rol) {
    case "admin_regional":
      return contexto.region.id === usuario.regionId;
    case "admin_zonal":
      return contexto.zona.id === usuario.zonaId;
    case "lider_equipo":
      return contexto.equipo.id === usuario.equipoId;
  }
}

export function filtrarEquiposEnAlcance(
  usuario: Usuario,
  equipos: readonly Equipo[],
  datos: DatosCDR = getStore(),
): Equipo[] {
  return equipos.filter((equipo) => equipoEnAlcance(usuario, equipo.id, datos));
}

export function idsEquiposEnAlcance(usuario: Usuario, datos: DatosCDR = getStore()): Set<string> {
  return new Set(
    filtrarEquiposEnAlcance(usuario, datos.equipos, datos).map((equipo) => equipo.id),
  );
}

export function iglesiaEnAlcance(
  usuario: Usuario,
  iglesiaId: string,
  datos: DatosCDR = getStore(),
): boolean {
  const contexto = contextoDeIglesia(iglesiaId, datos);
  if (!contexto) return false;
  switch (usuario.rol) {
    case "admin_nacional":
    case "supervisor_nacional":
      return true;
    case "admin_regional":
      return contexto.region.id === usuario.regionId;
    case "admin_zonal":
      return contexto.zona.id === usuario.zonaId;
    case "lider_equipo":
      return false;
  }
}

/* -------------------------------------------------------------------------- */
/*                     Permisos de gestión y flujo de reportes                */
/* -------------------------------------------------------------------------- */

export function puedeCrearEquipos(usuario: Usuario): boolean {
  return esAdminOrganizacional(usuario);
}

export function puedeCrearEquipo(
  usuario: Usuario,
  iglesiaId: string,
  datos: DatosCDR = getStore(),
): boolean {
  return esAdminOrganizacional(usuario) && iglesiaEnAlcance(usuario, iglesiaId, datos);
}

export function puedeCrearCastillista(
  usuario: Usuario,
  equipoId: string,
  datos: DatosCDR = getStore(),
): boolean {
  if (esAdminOrganizacional(usuario)) return equipoEnAlcance(usuario, equipoId, datos);
  if (usuario.rol === "lider_equipo") return usuario.equipoId === equipoId;
  return false;
}

/** ¿Puede registrar actividades en el reporte de este equipo? */
export function puedeRegistrarActividad(
  usuario: Usuario,
  equipoId: string,
  estado: EstadoReporte,
  datos: DatosCDR = getStore(),
): boolean {
  if (!ESTADOS_REPORTE_EDITABLES.includes(estado)) return false;
  if (esAdminOrganizacional(usuario)) return equipoEnAlcance(usuario, equipoId, datos);
  if (usuario.rol === "lider_equipo") return usuario.equipoId === equipoId;
  return false;
}

export function puedeEnviarReporte(
  usuario: Usuario,
  equipoId: string,
  estado: EstadoReporte,
): boolean {
  return (
    usuario.rol === "lider_equipo" &&
    usuario.equipoId === equipoId &&
    ESTADOS_REPORTE_EDITABLES.includes(estado)
  );
}

export function puedeIniciarRevision(
  usuario: Usuario,
  equipoId: string,
  estado: EstadoReporte,
  datos: DatosCDR = getStore(),
): boolean {
  return (
    esRevisor(usuario) &&
    equipoEnAlcance(usuario, equipoId, datos) &&
    (estado === "enviado" || estado === "reenviado")
  );
}

export function puedeObservarReporte(
  usuario: Usuario,
  equipoId: string,
  estado: EstadoReporte,
  datos: DatosCDR = getStore(),
): boolean {
  return (
    esRevisor(usuario) &&
    equipoEnAlcance(usuario, equipoId, datos) &&
    estado === "en_revision"
  );
}

export function puedeEvaluarReporte(
  usuario: Usuario,
  equipoId: string,
  estado: EstadoReporte,
  datos: DatosCDR = getStore(),
): boolean {
  return (
    esRevisor(usuario) &&
    equipoEnAlcance(usuario, equipoId, datos) &&
    estado === "en_revision"
  );
}

export function puedePublicarEvaluacion(
  usuario: Usuario,
  equipoId: string,
  datos: DatosCDR = getStore(),
): boolean {
  return esRevisor(usuario) && equipoEnAlcance(usuario, equipoId, datos);
}
