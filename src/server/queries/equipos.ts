import "server-only";

import type {
  Calificacion,
  EquipoDetalle,
  EquipoResumen,
  Evaluacion,
  FiltrosEquipos,
  MiembroVista,
  Periodo,
  ReporteResumen,
  Sesion,
} from "@/lib/dominio";
import { ORDEN_CARGO } from "@/lib/etiquetas";
import { equipoEnAlcance, idsEquiposEnAlcance } from "../authz";
import {
  armarResumenReporte,
  contextoDeEquipo,
  mapaEvaluacionesPorReporte,
  mapaPeriodos,
  periodoAbierto,
} from "../data/indices";
import { getStore } from "../data/store";

function evaluacionesPublicadasDeEquipo(
  equipoId: string,
  datos: ReturnType<typeof getStore>,
): Evaluacion[] {
  const periodos = mapaPeriodos(datos);
  return datos.evaluaciones
    .filter(
      (evaluacion) =>
        evaluacion.equipoId === equipoId && evaluacion.estado === "publicada",
    )
    .sort((a, b) => {
      const claveA = periodos.get(a.periodoId)?.clave ?? "";
      const claveB = periodos.get(b.periodoId)?.clave ?? "";
      return claveB.localeCompare(claveA);
    });
}

function ultimaEvaluacionPublicada(
  equipoId: string,
  datos: ReturnType<typeof getStore>,
): Evaluacion | undefined {
  return evaluacionesPublicadasDeEquipo(equipoId, datos)[0];
}

export async function listarEquipos(
  sesion: Sesion,
  filtros: FiltrosEquipos = {},
): Promise<EquipoResumen[]> {
  const datos = getStore();
  const ids = idsEquiposEnAlcance(sesion.usuario, datos);
  const q = filtros.q?.trim().toLowerCase() ?? "";
  const periodos = mapaPeriodos(datos);

  const resultados: EquipoResumen[] = [];

  for (const equipo of datos.equipos) {
    if (!ids.has(equipo.id)) continue;
    const contexto = contextoDeEquipo(equipo.id, datos);
    if (!contexto) continue;
    const { iglesia, zona, region } = contexto;

    if (filtros.regionId && region.id !== filtros.regionId) continue;
    if (filtros.zonaId && zona.id !== filtros.zonaId) continue;
    if (filtros.estado && equipo.estado !== filtros.estado) continue;

    const ultima = ultimaEvaluacionPublicada(equipo.id, datos);
    const calificacion = ultima?.calificacion;

    if (filtros.calificacion) {
      if (filtros.calificacion === "sin") {
        if (calificacion) continue;
      } else if (calificacion !== filtros.calificacion) {
        continue;
      }
    }

    if (q) {
      const texto = [
        equipo.nombre,
        equipo.codigo,
        iglesia.nombre,
        zona.nombre,
        region.nombre,
        iglesia.municipio,
      ]
        .join(" ")
        .toLowerCase();
      if (!texto.includes(q)) continue;
    }

    const lider = equipo.liderId
      ? datos.castillistas.find((item) => item.id === equipo.liderId)
      : undefined;
    const miembrosActivos = datos.miembros.filter(
      (miembro) => miembro.equipoId === equipo.id && !miembro.fechaSalida,
    ).length;

    resultados.push({
      equipo,
      iglesia,
      zona,
      region,
      liderNombre: lider ? `${lider.nombres} ${lider.apellidos}` : "Sin asignar",
      miembrosActivos,
      ultimaCalificacion: ultima?.calificacion,
      ultimoPuntaje: ultima?.puntajeTotal,
      periodoUltimoId: ultima
        ? periodos.get(ultima.periodoId)?.clave
        : undefined,
    });
  }

  return resultados.sort((a, b) => {
    const region = a.region.nombre.localeCompare(b.region.nombre, "es");
    if (region !== 0) return region;
    const zona = a.zona.nombre.localeCompare(b.zona.nombre, "es");
    if (zona !== 0) return zona;
    return a.equipo.nombre.localeCompare(b.equipo.nombre, "es");
  });
}

export async function obtenerEquipo(
  sesion: Sesion,
  equipoId: string,
): Promise<EquipoDetalle | null> {
  const datos = getStore();
  if (!equipoEnAlcance(sesion.usuario, equipoId, datos)) return null;
  const contexto = contextoDeEquipo(equipoId, datos);
  if (!contexto) return null;

  const { equipo, iglesia, zona, region } = contexto;
  const lider = equipo.liderId
    ? datos.castillistas.find((item) => item.id === equipo.liderId)
    : undefined;
  const liderSecundario = equipo.liderSecundarioId
    ? datos.castillistas.find((item) => item.id === equipo.liderSecundarioId)
    : undefined;

  const miembros: MiembroVista[] = datos.miembros
    .filter((miembro) => miembro.equipoId === equipoId && !miembro.fechaSalida)
    .map((miembro) => ({
      miembro,
      castillista: datos.castillistas.find(
        (item) => item.id === miembro.castillistaId,
      )!,
    }))
    .filter((vista) => Boolean(vista.castillista))
    .sort((a, b) => {
      const cargo = ORDEN_CARGO[a.miembro.cargo] - ORDEN_CARGO[b.miembro.cargo];
      if (cargo !== 0) return cargo;
      return `${a.castillista.apellidos} ${a.castillista.nombres}`.localeCompare(
        `${b.castillista.apellidos} ${b.castillista.nombres}`,
        "es",
      );
    });

  const periodos = mapaPeriodos(datos);
  const evaluacionesPorReporte = mapaEvaluacionesPorReporte(datos);
  const reportes: ReporteResumen[] = datos.reportes
    .filter((reporte) => reporte.equipoId === equipoId)
    .map((reporte) =>
      armarResumenReporte(reporte, datos, periodos, evaluacionesPorReporte),
    )
    .filter((item): item is ReporteResumen => item !== null)
    .sort((a, b) => b.periodo.clave.localeCompare(a.periodo.clave));

  const publicadas = evaluacionesPublicadasDeEquipo(equipoId, datos);
  const ultima = publicadas[0];
  const promedioHistorico =
    publicadas.length > 0
      ? Math.round(
          publicadas.reduce((total, evaluacion) => total + evaluacion.puntajeTotal, 0) /
            publicadas.length,
        )
      : undefined;

  return {
    equipo,
    iglesia,
    zona,
    region,
    liderNombre: lider ? `${lider.nombres} ${lider.apellidos}` : "Sin asignar",
    miembrosActivos: miembros.length,
    ultimaCalificacion: ultima?.calificacion as Calificacion | undefined,
    ultimoPuntaje: ultima?.puntajeTotal,
    periodoUltimoId: ultima ? periodos.get(ultima.periodoId)?.clave : undefined,
    lider,
    liderSecundario,
    miembros,
    reportes,
    promedioHistorico,
    evaluacionesPublicadas: publicadas.length,
  };
}

/** Reporte del período abierto de un equipo (si existe). */
export async function obtenerPeriodoAbierto(): Promise<Periodo> {
  return periodoAbierto(getStore());
}
