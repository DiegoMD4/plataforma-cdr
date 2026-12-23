import "server-only";

import type {
  Calificacion,
  FiltrosRanking,
  Periodo,
  RankingFila,
  RankingResultado,
  RankingSinResultado,
  Sesion,
} from "@/lib/dominio";
import { crearClienteSupabaseServidor } from "@/lib/supabase/server";
import { listarEquipos } from "./equipos";

interface FilaPeriodo {
  id: string;
  clave: string;
  nombre: string;
  anio: number;
  mes: number;
  fecha_apertura: string;
  fecha_limite: string;
  estado: Periodo["estado"];
}

interface FilaReporte {
  id: string;
  equipo_id: string;
  periodo_id: string;
  estado: RankingSinResultado["estadoReporte"];
}

interface FilaEvaluacion {
  id: string;
  reporte_id: string;
  equipo_id: string;
  periodo_id: string;
  puntaje_total: number;
  calificacion: Calificacion;
  estado: "aprobada" | "publicada";
  fecha_evaluacion: string;
}

function mapearPeriodo(fila: FilaPeriodo): Periodo {
  return {
    id: fila.id,
    clave: fila.clave,
    nombre: fila.nombre,
    anio: fila.anio,
    mes: fila.mes,
    fechaApertura: fila.fecha_apertura,
    fechaLimite: fila.fecha_limite,
    estado: fila.estado,
  };
}

/** Ranking del período; RLS ya limita equipos/reportes/evaluaciones al perfil. */
export async function obtenerRanking(
  sesion: Sesion,
  filtros: FiltrosRanking = {},
): Promise<RankingResultado> {
  const supabase = await crearClienteSupabaseServidor();
  const [periodosQuery, equipos] = await Promise.all([
    supabase.from("periodos").select("*").order("clave", { ascending: false }),
    listarEquipos(sesion, { regionId: filtros.regionId }),
  ]);
  if (periodosQuery.error) throw new Error(`No se pudieron consultar los períodos: ${periodosQuery.error.message}`);
  const periodos = ((periodosQuery.data ?? []) as unknown as FilaPeriodo[]).map(mapearPeriodo);
  const periodo = periodos.find((item) => item.id === filtros.periodoId)
    ?? periodos.find((item) => item.estado === "cerrado")
    ?? periodos[0];
  if (!periodo) throw new Error("No hay períodos configurados en Supabase.");

  const [reportesQuery, evaluacionesQuery] = await Promise.all([
    supabase.from("reportes").select("id,equipo_id,periodo_id,estado").eq("periodo_id", periodo.id),
    supabase.from("evaluaciones").select("id,reporte_id,equipo_id,periodo_id,puntaje_total,calificacion,estado,fecha_evaluacion").eq("periodo_id", periodo.id),
  ]);
  if (reportesQuery.error) throw new Error(`No se pudieron consultar los reportes del ranking: ${reportesQuery.error.message}`);
  if (evaluacionesQuery.error) throw new Error(`No se pudieron consultar las evaluaciones del ranking: ${evaluacionesQuery.error.message}`);

  const reportes = (reportesQuery.data ?? []) as unknown as FilaReporte[];
  const evaluaciones = (evaluacionesQuery.data ?? []) as unknown as FilaEvaluacion[];
  const reportesPorEquipo = new Map(reportes.map((reporte) => [reporte.equipo_id, reporte]));
  const idsEquipos = new Set(equipos.map((resumen) => resumen.equipo.id));
  const evaluacionesVisibles = evaluaciones.filter((item) => idsEquipos.has(item.equipo_id));
  const publicadasPorEquipo = new Map(
    evaluacionesVisibles.filter((item) => item.estado === "publicada").map((item) => [item.equipo_id, item]),
  );

  const filasSinOrden: Omit<RankingFila, "posicion">[] = [];
  const sinResultado: RankingSinResultado[] = [];
  for (const resumen of equipos) {
    const evaluacion = publicadasPorEquipo.get(resumen.equipo.id);
    const reporte = reportesPorEquipo.get(resumen.equipo.id);
    if (evaluacion) {
      if (filtros.calificacion && evaluacion.calificacion !== filtros.calificacion) continue;
      filasSinOrden.push({
        equipo: resumen.equipo,
        iglesia: resumen.iglesia,
        zona: resumen.zona,
        region: resumen.region,
        puntaje: Number(evaluacion.puntaje_total),
        calificacion: evaluacion.calificacion,
        evaluacionId: evaluacion.id,
        reporteId: evaluacion.reporte_id,
        fechaEvaluacion: evaluacion.fecha_evaluacion,
      });
    } else {
      sinResultado.push({
        equipo: resumen.equipo,
        iglesia: resumen.iglesia,
        zona: resumen.zona,
        region: resumen.region,
        estadoReporte: reporte?.estado,
        reporteId: reporte?.id,
      });
    }
  }

  filasSinOrden.sort((a, b) => b.puntaje - a.puntaje || a.equipo.nombre.localeCompare(b.equipo.nombre, "es-HN"));
  const filas: RankingFila[] = filasSinOrden.map((fila, index) => ({ ...fila, posicion: index + 1 }));
  const promedio = filas.length
    ? Math.round((filas.reduce((total, fila) => total + fila.puntaje, 0) / filas.length) * 10) / 10
    : null;

  return {
    periodo,
    filas,
    sinResultado: sinResultado.sort((a, b) => a.equipo.nombre.localeCompare(b.equipo.nombre, "es-HN")),
    totalEquipos: equipos.length,
    promedio,
    aprobadasSinPublicar: evaluacionesVisibles.filter((item) => item.estado === "aprobada").length,
  };
}
