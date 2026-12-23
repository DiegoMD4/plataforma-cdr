import "server-only";

import type {
  FiltrosRanking,
  RankingFila,
  RankingResultado,
  RankingSinResultado,
  Sesion,
} from "@/lib/dominio";
import { idsEquiposEnAlcance } from "../authz";
import { contextoDeEquipo, ultimoPeriodoCerrado } from "../data/indices";
import { getStore } from "../data/store";

/**
 * Ranking de un período. Solo incluye evaluaciones en estado «publicada»;
 * las aprobadas sin publicar se contabilizan aparte para avisar al revisor.
 */
export async function obtenerRanking(
  sesion: Sesion,
  filtros: FiltrosRanking = {},
): Promise<RankingResultado> {
  const datos = getStore();
  const periodo =
    datos.periodos.find((item) => item.id === filtros.periodoId) ??
    ultimoPeriodoCerrado(datos);
  const idsAlcance = idsEquiposEnAlcance(sesion.usuario, datos);

  const equipos = datos.equipos.filter((equipo) => {
    if (!idsAlcance.has(equipo.id)) return false;
    if (!filtros.regionId) return true;
    const contexto = contextoDeEquipo(equipo.id, datos);
    return contexto?.region.id === filtros.regionId;
  });
  const idsEquipos = new Set(equipos.map((equipo) => equipo.id));

  const reportesPeriodo = new Map(
    datos.reportes
      .filter((reporte) => reporte.periodoId === periodo.id)
      .map((reporte) => [reporte.equipoId, reporte]),
  );
  const evaluacionesPeriodo = datos.evaluaciones.filter(
    (evaluacion) =>
      evaluacion.periodoId === periodo.id && idsEquipos.has(evaluacion.equipoId),
  );
  const evaluacionPublicadaPorEquipo = new Map(
    evaluacionesPeriodo
      .filter((evaluacion) => evaluacion.estado === "publicada")
      .map((evaluacion) => [evaluacion.equipoId, evaluacion]),
  );

  const filasSinOrden: Omit<RankingFila, "posicion">[] = [];
  const sinResultado: RankingSinResultado[] = [];

  for (const equipo of equipos) {
    const contexto = contextoDeEquipo(equipo.id, datos);
    if (!contexto) continue;
    const evaluacion = evaluacionPublicadaPorEquipo.get(equipo.id);
    const reporte = reportesPeriodo.get(equipo.id);

    if (evaluacion) {
      if (filtros.calificacion && evaluacion.calificacion !== filtros.calificacion) {
        continue;
      }
      filasSinOrden.push({
        equipo,
        iglesia: contexto.iglesia,
        zona: contexto.zona,
        region: contexto.region,
        puntaje: evaluacion.puntajeTotal,
        calificacion: evaluacion.calificacion,
        evaluacionId: evaluacion.id,
        reporteId: evaluacion.reporteId,
        fechaEvaluacion: evaluacion.fechaEvaluacion,
      });
    } else {
      sinResultado.push({
        equipo,
        iglesia: contexto.iglesia,
        zona: contexto.zona,
        region: contexto.region,
        estadoReporte: reporte?.estado,
        reporteId: reporte?.id,
      });
    }
  }

  filasSinOrden.sort((a, b) => {
    if (b.puntaje !== a.puntaje) return b.puntaje - a.puntaje;
    return a.equipo.nombre.localeCompare(b.equipo.nombre, "es");
  });

  const filas: RankingFila[] = filasSinOrden.map((fila, indice) => ({
    ...fila,
    posicion: indice + 1,
  }));

  const promedio =
    filas.length > 0
      ? Math.round(
          (filas.reduce((total, fila) => total + fila.puntaje, 0) / filas.length) * 10,
        ) / 10
      : null;

  const aprobadasSinPublicar = evaluacionesPeriodo.filter(
    (evaluacion) => evaluacion.estado === "aprobada",
  ).length;

  return {
    periodo,
    filas,
    sinResultado: sinResultado.sort((a, b) =>
      a.equipo.nombre.localeCompare(b.equipo.nombre, "es"),
    ),
    totalEquipos: equipos.length,
    promedio,
    aprobadasSinPublicar,
  };
}
