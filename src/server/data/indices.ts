import "server-only";

import type {
  DatosCDR,
  Equipo,
  Evaluacion,
  Iglesia,
  Periodo,
  Region,
  Reporte,
  ReporteResumen,
  Zona,
} from "@/lib/dominio";
import { getStore } from "./store";

export interface ContextoIglesia {
  iglesia: Iglesia;
  zona: Zona;
  region: Region;
}

export interface ContextoEquipo extends ContextoIglesia {
  equipo: Equipo;
}

export function contextoDeIglesia(
  iglesiaId: string,
  datos: DatosCDR = getStore(),
): ContextoIglesia | null {
  const iglesia = datos.iglesias.find((item) => item.id === iglesiaId);
  if (!iglesia) return null;
  const zona = datos.zonas.find((item) => item.id === iglesia.zonaId);
  if (!zona) return null;
  const region = datos.regiones.find((item) => item.id === zona.regionId);
  if (!region) return null;
  return { iglesia, zona, region };
}

export function contextoDeZona(
  zonaId: string,
  datos: DatosCDR = getStore(),
): { zona: Zona; region: Region } | null {
  const zona = datos.zonas.find((item) => item.id === zonaId);
  if (!zona) return null;
  const region = datos.regiones.find((item) => item.id === zona.regionId);
  if (!region) return null;
  return { zona, region };
}

export function contextoDeEquipo(
  equipoId: string,
  datos: DatosCDR = getStore(),
): ContextoEquipo | null {
  const equipo = datos.equipos.find((item) => item.id === equipoId);
  if (!equipo) return null;
  const contexto = contextoDeIglesia(equipo.iglesiaId, datos);
  if (!contexto) return null;
  return { equipo, ...contexto };
}

export function mapaPeriodos(datos: DatosCDR = getStore()): Map<string, Periodo> {
  return new Map(datos.periodos.map((periodo) => [periodo.id, periodo]));
}

export function mapaEvaluacionesPorReporte(
  datos: DatosCDR = getStore(),
): Map<string, Evaluacion> {
  return new Map(datos.evaluaciones.map((evaluacion) => [evaluacion.reporteId, evaluacion]));
}

export function periodoAbierto(datos: DatosCDR = getStore()): Periodo {
  return (
    datos.periodos.find((periodo) => periodo.estado === "abierto") ??
    datos.periodos[datos.periodos.length - 1]
  );
}

/** Último período cerrado (o el actual si no hay cerrados). */
export function ultimoPeriodoCerrado(datos: DatosCDR = getStore()): Periodo {
  const cerrados = datos.periodos
    .filter((periodo) => periodo.estado === "cerrado")
    .sort((a, b) => b.clave.localeCompare(a.clave));
  return cerrados[0] ?? periodoAbierto(datos);
}

export function armarResumenReporte(
  reporte: Reporte,
  datos: DatosCDR,
  periodos: Map<string, Periodo>,
  evaluacionesPorReporte: Map<string, Evaluacion>,
): ReporteResumen | null {
  const contexto = contextoDeEquipo(reporte.equipoId, datos);
  const periodo = periodos.get(reporte.periodoId);
  if (!contexto || !periodo) return null;
  return {
    reporte,
    equipo: contexto.equipo,
    iglesia: contexto.iglesia,
    zona: contexto.zona,
    region: contexto.region,
    periodo,
    evaluacion: evaluacionesPorReporte.get(reporte.id),
  };
}
