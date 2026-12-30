/**
 * Reglas de selección de registros de la estructura organizativa.
 * Módulo puro: puede importarse en cliente y servidor.
 */

import type { EstadoActivo, EstadoEquipo } from "./dominio";

export type EstadoSeleccionable = EstadoActivo | EstadoEquipo;

export type MotivoNoOperativo =
  | "equipo_inactivo"
  | "iglesia_inactiva"
  | "zona_inactiva"
  | "region_inactiva";

/**
 * Regiones, zonas e iglesias solo son seleccionables cuando están activas.
 * Los equipos son seleccionables cuando están activos o en formación.
 */
export function esEstadoSeleccionable(estado: EstadoSeleccionable): boolean {
  return estado === "activa" || estado === "activo" || estado === "en_formacion";
}

const SUFIJO_ESTADO: Record<EstadoSeleccionable, string> = {
  activa: "",
  activo: "",
  en_formacion: " (en formación)",
  inactiva: " (inactiva)",
  inactivo: " (inactivo)",
  suspendido: " (suspendido)",
};

/** Sufijo para mostrar el estado de un registro en selectores de consulta o edición. */
export function sufijoEstadoOpcion(estado: EstadoSeleccionable): string {
  return SUFIJO_ESTADO[estado];
}

/** En las tablas de gestión solo los equipos inactivos o suspendidos llevan pill roja. */
export function esEquipoConAlerta(estado: EstadoEquipo): boolean {
  return estado === "inactivo" || estado === "suspendido";
}

export interface EstadosCadena {
  region?: EstadoActivo;
  zona?: EstadoActivo;
  iglesia?: EstadoActivo;
  equipo?: EstadoEquipo;
}

/**
 * Estado efectivo: un registro es operativo solo si él mismo y todos los
 * ancestros indicados están activos. Devuelve el primer motivo de bloqueo
 * en orden equipo → iglesia → zona → región.
 */
export function motivoNoOperativo(estados: EstadosCadena): MotivoNoOperativo | null {
  if (estados.equipo !== undefined && !esEstadoSeleccionable(estados.equipo)) {
    return "equipo_inactivo";
  }
  if (estados.iglesia !== undefined && estados.iglesia !== "activa") {
    return "iglesia_inactiva";
  }
  if (estados.zona !== undefined && estados.zona !== "activa") {
    return "zona_inactiva";
  }
  if (estados.region !== undefined && estados.region !== "activa") {
    return "region_inactiva";
  }
  return null;
}

/** Indica si un equipo y toda su cadena de ancestros están operativos. */
export function esEquipoOperativo(estados: {
  equipo: EstadoEquipo;
  iglesia: EstadoActivo;
  zona: EstadoActivo;
  region: EstadoActivo;
}): boolean {
  return motivoNoOperativo(estados) === null;
}

/** Etiqueta breve del motivo de no operatividad para avisos y badges. */
export function etiquetaMotivoNoOperativo(motivo: MotivoNoOperativo): string {
  switch (motivo) {
    case "equipo_inactivo":
      return "Equipo inactivo o suspendido";
    case "iglesia_inactiva":
      return "Iglesia inactiva";
    case "zona_inactiva":
      return "Zona inactiva";
    case "region_inactiva":
      return "Región inactiva";
  }
}

/** Descripción en minúscula para componer mensajes de error. */
export function descripcionMotivoNoOperativo(motivo: MotivoNoOperativo): string {
  switch (motivo) {
    case "equipo_inactivo":
      return "el equipo está inactivo o suspendido";
    case "iglesia_inactiva":
      return "la iglesia está inactiva";
    case "zona_inactiva":
      return "la zona está inactiva";
    case "region_inactiva":
      return "la región está inactiva";
  }
}

/** Mensaje estándar cuando se intenta asignar un registro bajo un padre no operativo. */
export function mensajeAsignacionNoPermitida(motivo: MotivoNoOperativo): string {
  switch (motivo) {
    case "equipo_inactivo":
      return "No se puede asignar un registro a un equipo inactivo o suspendido.";
    case "iglesia_inactiva":
      return "No se puede asignar un registro a una iglesia inactiva.";
    case "zona_inactiva":
      return "No se puede asignar un registro a una zona inactiva.";
    case "region_inactiva":
      return "No se puede asignar un registro a una región inactiva.";
  }
}
