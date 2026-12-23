import "server-only";

import type {
  Calificacion,
  DashboardResumen,
  DistribucionCalificacion,
  EstadoReporte,
  PuntoEvolucion,
  RankingFila,
  ReporteResumen,
  Sesion,
} from "@/lib/dominio";
import { ESTADOS_REPORTE } from "@/lib/etiquetas";
import { etiquetaAlcance, idsEquiposEnAlcance } from "../authz";
import {
  armarResumenReporte,
  contextoDeEquipo,
  mapaEvaluacionesPorReporte,
  mapaPeriodos,
} from "../data/indices";
import { getStore } from "../data/store";
import { obtenerRanking } from "./ranking";

/** Estados que requieren acción del equipo revisor. */
const ESTADOS_POR_REVISAR: readonly EstadoReporte[] = [
  "enviado",
  "reenviado",
  "en_revision",
];

const ORDEN_REVISION: Record<string, number> = {
  enviado: 0,
  reenviado: 1,
  en_revision: 2,
};

export async function obtenerDashboard(sesion: Sesion): Promise<DashboardResumen> {
  const datos = getStore();
  const { usuario } = sesion;
  const idsEquipos = idsEquiposEnAlcance(usuario, datos);
  const periodos = mapaPeriodos(datos);
  const evaluacionesPorReporte = mapaEvaluacionesPorReporte(datos);

  const periodoActual =
    datos.periodos.find((periodo) => periodo.estado === "abierto") ??
    datos.periodos[datos.periodos.length - 1];
  const periodoEvaluado =
    [...datos.periodos]
      .filter((periodo) => periodo.estado === "cerrado")
      .sort((a, b) => b.clave.localeCompare(a.clave))[0] ?? periodoActual;

  const equipos = datos.equipos.filter((equipo) => idsEquipos.has(equipo.id));
  const idsRegiones = new Set<string>();
  const idsZonas = new Set<string>();
  const idsIglesias = new Set<string>();
  for (const equipo of equipos) {
    const contexto = contextoDeEquipo(equipo.id, datos);
    if (!contexto) continue;
    idsRegiones.add(contexto.region.id);
    idsZonas.add(contexto.zona.id);
    idsIglesias.add(contexto.iglesia.id);
  }

  const miembrosActuales = datos.miembros.filter(
    (miembro) => !miembro.fechaSalida && idsEquipos.has(miembro.equipoId),
  );
  const castillistasEnAlcance = new Set(miembrosActuales.map((m) => m.castillistaId));

  // Reportes del período actual
  const reportesActuales = datos.reportes.filter(
    (reporte) => reporte.periodoId === periodoActual.id && idsEquipos.has(reporte.equipoId),
  );
  const totalReportes = reportesActuales.length;
  const presentados = reportesActuales.filter(
    (reporte) => reporte.fechaEnvio || ["enviado", "en_revision", "con_observaciones", "reenviado", "aprobado", "cerrado"].includes(reporte.estado),
  ).length;
  const aprobados = reportesActuales.filter(
    (reporte) => reporte.estado === "aprobado" || reporte.estado === "cerrado",
  ).length;
  const enRevision = reportesActuales.filter(
    (reporte) => reporte.estado === "en_revision" || reporte.estado === "reenviado",
  ).length;
  const conObservaciones = reportesActuales.filter(
    (reporte) => reporte.estado === "con_observaciones",
  ).length;

  // Evaluaciones del período evaluado (último cerrado)
  const evaluacionesEvaluado = datos.evaluaciones.filter(
    (evaluacion) =>
      evaluacion.periodoId === periodoEvaluado.id &&
      idsEquipos.has(evaluacion.equipoId),
  );
  const publicadasEvaluado = evaluacionesEvaluado.filter(
    (evaluacion) => evaluacion.estado === "publicada",
  );
  const promedioEvaluado =
    publicadasEvaluado.length > 0
      ? Math.round(
          publicadasEvaluado.reduce((total, evaluacion) => total + evaluacion.puntajeTotal, 0) /
            publicadasEvaluado.length,
        )
      : null;

  const distribucion: DistribucionCalificacion[] = (
    ["A", "B", "C", "D", "E"] as Calificacion[]
  ).map((calificacion) => ({
    calificacion,
    cantidad: publicadasEvaluado.filter(
      (evaluacion) => evaluacion.calificacion === calificacion,
    ).length,
  }));

  // Evaluaciones del período actual
  const evaluacionesActuales = datos.evaluaciones.filter(
    (evaluacion) =>
      evaluacion.periodoId === periodoActual.id && idsEquipos.has(evaluacion.equipoId),
  );
  const evaluacionesPublicadasPeriodo = evaluacionesActuales.filter(
    (evaluacion) => evaluacion.estado === "publicada",
  ).length;
  const evaluacionesAprobadasPeriodo = evaluacionesActuales.filter(
    (evaluacion) => evaluacion.estado === "aprobada",
  ).length;

  const actividadesPeriodo = datos.actividades.filter(
    (actividad) =>
      actividad.periodoId === periodoActual.id && idsEquipos.has(actividad.equipoId),
  ).length;

  // Equipos por región (solo regiones presentes en el ámbito)
  const equiposPorRegion = datos.regiones
    .filter((region) => idsRegiones.has(region.id))
    .map((region) => {
      const deRegion = equipos.filter((equipo) => {
        const contexto = contextoDeEquipo(equipo.id, datos);
        return contexto?.region.id === region.id;
      });
      return {
        id: region.id,
        nombre: region.nombre,
        equipos: deRegion.length,
        activos: deRegion.filter((equipo) => equipo.estado === "activo").length,
      };
    });

  // Reportes por estado del período actual
  const reportesPorEstado = ESTADOS_REPORTE.map((estado) => ({
    estado,
    cantidad: reportesActuales.filter((reporte) => reporte.estado === estado).length,
  }));

  // Evolución mensual del promedio publicado
  const evolucion: PuntoEvolucion[] = datos.periodos
    .filter((periodo) => periodo.clave <= periodoActual.clave)
    .map((periodo) => {
      const publicadas = datos.evaluaciones.filter(
        (evaluacion) =>
          evaluacion.periodoId === periodo.id &&
          evaluacion.estado === "publicada" &&
          idsEquipos.has(evaluacion.equipoId),
      );
      return {
        periodoId: periodo.id,
        nombre: periodo.nombre.split(" ")[0].slice(0, 3),
        promedio:
          publicadas.length > 0
            ? Math.round(
                publicadas.reduce((total, item) => total + item.puntajeTotal, 0) /
                  publicadas.length,
              )
            : null,
        evaluados: publicadas.length,
      };
    });

  // Ranking top del período evaluado
  const ranking = await obtenerRanking(sesion, { periodoId: periodoEvaluado.id });
  const rankingTop: RankingFila[] = ranking.filas.slice(0, 5);

  // Reportes que requieren atención
  const esLider = usuario.rol === "lider_equipo";
  const reportesResumenActuales = datos.reportes
    .filter(
      (reporte) =>
        reporte.periodoId === periodoActual.id && idsEquipos.has(reporte.equipoId),
    )
    .map((reporte) =>
      armarResumenReporte(reporte, datos, periodos, evaluacionesPorReporte),
    )
    .filter((item): item is ReporteResumen => item !== null);

  const reportePropio = esLider
    ? reportesResumenActuales.find((item) => item.equipo.id === usuario.equipoId)
    : undefined;

  const pendientes = esLider
    ? reportesResumenActuales.filter((item) => item.equipo.id === usuario.equipoId)
    : reportesResumenActuales
        .filter((item) => ESTADOS_POR_REVISAR.includes(item.reporte.estado))
        .sort((a, b) => {
          const prioridad =
            (ORDEN_REVISION[a.reporte.estado] ?? 9) -
            (ORDEN_REVISION[b.reporte.estado] ?? 9);
          if (prioridad !== 0) return prioridad;
          return a.equipo.nombre.localeCompare(b.equipo.nombre, "es");
        });

  return {
    alcance: etiquetaAlcance(usuario, datos),
    esLider,
    totales: {
      regiones: idsRegiones.size,
      zonas: idsZonas.size,
      iglesias: idsIglesias.size,
      equipos: equipos.length,
      equiposActivos: equipos.filter((equipo) => equipo.estado === "activo").length,
      castillistas: castillistasEnAlcance.size,
    },
    periodoActual,
    periodoEvaluado,
    reportes: {
      total: totalReportes,
      presentados,
      pendientes: Math.max(0, totalReportes - presentados),
      aprobados,
      enRevision,
      conObservaciones,
      porcentajePresentados:
        totalReportes > 0 ? Math.round((presentados / totalReportes) * 100) : 0,
    },
    promedioEvaluado,
    evaluadosPeriodo: publicadasEvaluado.length,
    evaluacionesPublicadasPeriodo,
    evaluacionesAprobadasPeriodo,
    actividadesPeriodo,
    distribucion,
    equiposPorRegion,
    reportesPorEstado,
    evolucion,
    rankingTop,
    pendientes,
    reportePropio,
  };
}
