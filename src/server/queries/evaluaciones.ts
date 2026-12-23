import "server-only";

import type {
  EvaluacionResumen,
  FiltrosEvaluaciones,
  Sesion,
} from "@/lib/dominio";
import { idsEquiposEnAlcance } from "../authz";
import { contextoDeEquipo } from "../data/indices";
import { getStore } from "../data/store";

function armarEvaluacionResumen(
  evaluacionId: string,
  sesion: Sesion,
): EvaluacionResumen | null {
  const datos = getStore();
  const evaluacion = datos.evaluaciones.find((item) => item.id === evaluacionId);
  if (!evaluacion) return null;
  if (!idsEquiposEnAlcance(sesion.usuario, datos).has(evaluacion.equipoId)) return null;

  const reporte = datos.reportes.find((item) => item.id === evaluacion.reporteId);
  const periodo = datos.periodos.find((item) => item.id === evaluacion.periodoId);
  const contexto = contextoDeEquipo(evaluacion.equipoId, datos);
  if (!reporte || !periodo || !contexto) return null;

  return {
    evaluacion,
    reporte,
    equipo: contexto.equipo,
    iglesia: contexto.iglesia,
    zona: contexto.zona,
    region: contexto.region,
    periodo,
  };
}

export async function listarEvaluaciones(
  sesion: Sesion,
  filtros: FiltrosEvaluaciones = {},
): Promise<EvaluacionResumen[]> {
  const datos = getStore();
  const idsEquipos = idsEquiposEnAlcance(sesion.usuario, datos);
  const resultados: EvaluacionResumen[] = [];

  for (const evaluacion of datos.evaluaciones) {
    if (!idsEquipos.has(evaluacion.equipoId)) continue;
    if (filtros.periodoId && evaluacion.periodoId !== filtros.periodoId) continue;
    if (filtros.estado && evaluacion.estado !== filtros.estado) continue;

    const resumen = armarEvaluacionResumen(evaluacion.id, sesion);
    if (resumen) resultados.push(resumen);
  }

  return resultados.sort((a, b) => {
    const fecha = b.evaluacion.fechaEvaluacion.localeCompare(
      a.evaluacion.fechaEvaluacion,
    );
    if (fecha !== 0) return fecha;
    return a.equipo.nombre.localeCompare(b.equipo.nombre, "es");
  });
}

export async function obtenerEvaluacion(
  sesion: Sesion,
  evaluacionId: string,
): Promise<EvaluacionResumen | null> {
  return armarEvaluacionResumen(evaluacionId, sesion);
}
