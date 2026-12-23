import "server-only";

import type {
  Calificacion,
  DashboardResumen,
  DistribucionCalificacion,
  EstadoReporte,
  PuntoEvolucion,
  RankingFila,
  Sesion,
} from "@/lib/dominio";
import { ESTADOS_REPORTE } from "@/lib/etiquetas";
import { crearClienteSupabaseServidor } from "@/lib/supabase/server";
import { etiquetaAlcance } from "../authz";
import { listarCastillistas } from "./castillistas";
import { listarEquipos } from "./equipos";
import { listarEvaluaciones } from "./evaluaciones";
import { listarPeriodos, listarReportes } from "./reportes";
import { obtenerRanking } from "./ranking";

const ESTADOS_POR_REVISAR: readonly EstadoReporte[] = ["enviado", "reenviado", "en_revision"];
const ORDEN_REVISION: Record<string, number> = { enviado: 0, reenviado: 1, en_revision: 2 };

/** Construye el dashboard exclusivamente con filas visibles por Supabase RLS. */
export async function obtenerDashboard(sesion: Sesion): Promise<DashboardResumen> {
  const [equipos, castillistas, periodos, reportes, evaluaciones] = await Promise.all([
    listarEquipos(sesion),
    listarCastillistas(sesion),
    listarPeriodos(),
    listarReportes(sesion),
    listarEvaluaciones(sesion),
  ]);
  const periodoActual = periodos.find((periodo) => periodo.estado === "abierto") ?? periodos[0];
  if (!periodoActual) throw new Error("No hay períodos configurados en Supabase.");
  const periodoEvaluado = periodos.find((periodo) => periodo.estado === "cerrado") ?? periodoActual;
  const idsEquipos = new Set(equipos.map((item) => item.equipo.id));
  const regiones = new Set(equipos.map((item) => item.region.id));
  const zonas = new Set(equipos.map((item) => item.zona.id));
  const iglesias = new Set(equipos.map((item) => item.iglesia.id));
  const reportesActuales = reportes.filter((item) => item.periodo.id === periodoActual.id);
  const presentados = reportesActuales.filter((item) =>
    item.reporte.fechaEnvio || ["enviado", "en_revision", "con_observaciones", "reenviado", "aprobado", "cerrado"].includes(item.reporte.estado),
  ).length;
  const aprobados = reportesActuales.filter((item) => item.reporte.estado === "aprobado" || item.reporte.estado === "cerrado").length;
  const enRevision = reportesActuales.filter((item) => item.reporte.estado === "en_revision" || item.reporte.estado === "reenviado").length;
  const conObservaciones = reportesActuales.filter((item) => item.reporte.estado === "con_observaciones").length;
  const evaluacionesPublicadasPeriodo = evaluaciones.filter((item) => item.periodo.id === periodoActual.id && item.evaluacion.estado === "publicada");
  const evaluacionesAprobadasPeriodo = evaluaciones.filter((item) => item.periodo.id === periodoActual.id && item.evaluacion.estado === "aprobada");
  const evaluacionesEvaluado = evaluaciones.filter((item) => item.periodo.id === periodoEvaluado.id && item.evaluacion.estado === "publicada");
  const promedioEvaluado = evaluacionesEvaluado.length
    ? Math.round(evaluacionesEvaluado.reduce((total, item) => total + item.evaluacion.puntajeTotal, 0) / evaluacionesEvaluado.length)
    : null;
  const distribucion: DistribucionCalificacion[] = (["A", "B", "C", "D", "E"] as Calificacion[]).map((calificacion) => ({
    calificacion,
    cantidad: evaluacionesEvaluado.filter((item) => item.evaluacion.calificacion === calificacion).length,
  }));

  let actividadesPeriodo = 0;
  if (idsEquipos.size > 0) {
    const supabase = await crearClienteSupabaseServidor();
    const { count, error } = await supabase.from("actividades")
      .select("id", { count: "exact", head: true })
      .eq("periodo_id", periodoActual.id)
      .in("equipo_id", [...idsEquipos]);
    if (error) throw new Error(`No se pudieron consultar las actividades: ${error.message}`);
    actividadesPeriodo = count ?? 0;
  }

  const equiposPorRegion = [...regiones].flatMap((regionId) => {
    const regionales = equipos.filter((item) => item.region.id === regionId);
    const region = regionales[0]?.region;
    return region ? [{
      id: region.id,
      nombre: region.nombre,
      equipos: regionales.length,
      activos: regionales.filter((item) => item.equipo.estado === "activo").length,
    }] : [];
  });
  const reportesPorEstado = ESTADOS_REPORTE.map((estado) => ({
    estado,
    cantidad: reportesActuales.filter((item) => item.reporte.estado === estado).length,
  }));
  const evolucion: PuntoEvolucion[] = periodos
    .filter((periodo) => periodo.clave <= periodoActual.clave)
    .map((periodo) => {
      const publicadas = evaluaciones.filter((item) => item.periodo.id === periodo.id && item.evaluacion.estado === "publicada");
      return {
        periodoId: periodo.id,
        nombre: periodo.nombre.split(" ")[0].slice(0, 3),
        promedio: publicadas.length
          ? Math.round(publicadas.reduce((total, item) => total + item.evaluacion.puntajeTotal, 0) / publicadas.length)
          : null,
        evaluados: publicadas.length,
      };
    });
  const ranking = await obtenerRanking(sesion, { periodoId: periodoEvaluado.id });
  const rankingTop: RankingFila[] = ranking.filas.slice(0, 5);
  const esLider = sesion.usuario.rol === "lider_equipo";
  const reportesDelUsuario = esLider
    ? reportesActuales.filter((item) => item.equipo.id === sesion.usuario.equipoId)
    : reportesActuales.filter((item) => ESTADOS_POR_REVISAR.includes(item.reporte.estado)).sort((a, b) => {
        const prioridad = (ORDEN_REVISION[a.reporte.estado] ?? 9) - (ORDEN_REVISION[b.reporte.estado] ?? 9);
        return prioridad || a.equipo.nombre.localeCompare(b.equipo.nombre, "es-HN");
      });

  return {
    alcance: etiquetaAlcance(sesion.usuario),
    esLider,
    totales: {
      regiones: regiones.size,
      zonas: zonas.size,
      iglesias: iglesias.size,
      equipos: equipos.length,
      equiposActivos: equipos.filter((item) => item.equipo.estado === "activo").length,
      castillistas: new Set(castillistas.map((item) => item.castillista.id)).size,
    },
    periodoActual,
    periodoEvaluado,
    reportes: {
      total: reportesActuales.length,
      presentados,
      pendientes: Math.max(0, reportesActuales.length - presentados),
      aprobados,
      enRevision,
      conObservaciones,
      porcentajePresentados: reportesActuales.length ? Math.round((presentados / reportesActuales.length) * 100) : 0,
    },
    promedioEvaluado,
    evaluadosPeriodo: evaluacionesEvaluado.length,
    evaluacionesPublicadasPeriodo: evaluacionesPublicadasPeriodo.length,
    evaluacionesAprobadasPeriodo: evaluacionesAprobadasPeriodo.length,
    actividadesPeriodo,
    distribucion,
    equiposPorRegion,
    reportesPorEstado,
    evolucion,
    rankingTop,
    pendientes: reportesDelUsuario,
    reportePropio: esLider ? reportesDelUsuario[0] : undefined,
  };
}
