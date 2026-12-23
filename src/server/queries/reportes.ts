import "server-only";

import type {
  ActividadVista,
  CategoriaActividad,
  FiltrosReportes,
  Periodo,
  ReporteDetalle,
  ReporteResumen,
  Sesion,
} from "@/lib/dominio";
import { idsEquiposEnAlcance } from "../authz";
import {
  armarResumenReporte,
  contextoDeEquipo,
  mapaEvaluacionesPorReporte,
  mapaPeriodos,
} from "../data/indices";
import { getStore } from "../data/store";

const ESTADOS_PENDIENTES_REVISION = ["enviado", "en_revision", "reenviado"] as const;

/** Períodos del más reciente al más antiguo. */
export async function listarPeriodos(): Promise<Periodo[]> {
  return [...getStore().periodos].sort((a, b) => b.clave.localeCompare(a.clave));
}

/** Categorías configuradas para clasificar actividades. */
export async function listarCategorias(): Promise<CategoriaActividad[]> {
  return [...getStore().categorias].sort((a, b) =>
    a.nombre.localeCompare(b.nombre, "es"),
  );
}

export async function listarReportes(
  sesion: Sesion,
  filtros: FiltrosReportes = {},
): Promise<ReporteResumen[]> {
  const datos = getStore();
  const idsEquipos = idsEquiposEnAlcance(sesion.usuario, datos);
  const periodos = mapaPeriodos(datos);
  const evaluacionesPorReporte = mapaEvaluacionesPorReporte(datos);
  const q = filtros.q?.trim().toLowerCase() ?? "";

  const resultados: ReporteResumen[] = [];
  for (const reporte of datos.reportes) {
    if (!idsEquipos.has(reporte.equipoId)) continue;
    if (filtros.periodoId && reporte.periodoId !== filtros.periodoId) continue;
    if (filtros.equipoId && reporte.equipoId !== filtros.equipoId) continue;

    if (filtros.estado === "pendientes") {
      if (
        !(ESTADOS_PENDIENTES_REVISION as readonly string[]).includes(reporte.estado)
      ) {
        continue;
      }
    } else if (filtros.estado && reporte.estado !== filtros.estado) {
      continue;
    }

    const resumen = armarResumenReporte(
      reporte,
      datos,
      periodos,
      evaluacionesPorReporte,
    );
    if (!resumen) continue;

    if (q) {
      const texto = [
        resumen.equipo.nombre,
        resumen.equipo.codigo,
        resumen.iglesia.nombre,
        resumen.zona.nombre,
        resumen.region.nombre,
      ]
        .join(" ")
        .toLowerCase();
      if (!texto.includes(q)) continue;
    }

    resultados.push(resumen);
  }

  return resultados.sort((a, b) => {
    const periodo = b.periodo.clave.localeCompare(a.periodo.clave);
    if (periodo !== 0) return periodo;
    return a.equipo.nombre.localeCompare(b.equipo.nombre, "es");
  });
}

export async function obtenerReporte(
  sesion: Sesion,
  reporteId: string,
): Promise<ReporteDetalle | null> {
  const datos = getStore();
  const reporte = datos.reportes.find((item) => item.id === reporteId);
  if (!reporte) return null;

  const idsEquipos = idsEquiposEnAlcance(sesion.usuario, datos);
  if (!idsEquipos.has(reporte.equipoId)) return null;

  const contexto = contextoDeEquipo(reporte.equipoId, datos);
  const periodo = datos.periodos.find((item) => item.id === reporte.periodoId);
  if (!contexto || !periodo) return null;

  const evaluacion = datos.evaluaciones.find(
    (item) => item.reporteId === reporte.id,
  );
  const categorias = new Map(datos.categorias.map((item) => [item.id, item]));

  const actividades: ActividadVista[] = datos.actividades
    .filter(
      (actividad) =>
        actividad.equipoId === reporte.equipoId &&
        actividad.periodoId === reporte.periodoId,
    )
    .map((actividad) => ({
      actividad,
      categoria: categorias.get(actividad.categoriaId) ?? {
        id: actividad.categoriaId,
        nombre: "Sin categoría",
      },
      evidencias: datos.evidencias
        .filter((evidencia) => evidencia.actividadId === actividad.id)
        .sort((a, b) => a.fechaCarga.localeCompare(b.fechaCarga)),
    }))
    .sort((a, b) => b.actividad.fecha.localeCompare(a.actividad.fecha));

  return {
    reporte,
    equipo: contexto.equipo,
    iglesia: contexto.iglesia,
    zona: contexto.zona,
    region: contexto.region,
    periodo,
    evaluacion,
    actividades,
  };
}
