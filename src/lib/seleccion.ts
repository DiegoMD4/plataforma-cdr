/**
 * Reglas de selección de registros de la estructura organizativa.
 * Módulo puro: puede importarse en cliente y servidor.
 */

import type { EstadoActivo, EstadoEquipo } from "./dominio";

export type EstadoSeleccionable = EstadoActivo | EstadoEquipo;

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
