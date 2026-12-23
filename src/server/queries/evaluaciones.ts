import "server-only";

import type {
  Calificacion,
  EstadoEvaluacion,
  EstadoReporte,
  Evaluacion,
  EvaluacionResumen,
  FiltrosEvaluaciones,
  Iglesia,
  Periodo,
  Region,
  Reporte,
  Sesion,
  Equipo,
  Zona,
} from "@/lib/dominio";
import { crearClienteSupabaseServidor } from "@/lib/supabase/server";

interface FilaEvaluacion {
  id: string;
  reporte_id: string;
  equipo_id: string;
  periodo_id: string;
  puntaje_total: number | string;
  calificacion: Calificacion;
  estado: EstadoEvaluacion;
  fecha_evaluacion: string;
  fecha_publicacion: string | null;
  evaluador_nombre: string;
  observaciones: string;
  version_criterios: string;
}

interface FilaDetalle {
  evaluacion_id: string;
  codigo_criterio: string;
  categoria: string;
  ponderacion: number | string;
  puntaje: number | string;
}

interface FilaReporte {
  id: string;
  equipo_id: string;
  periodo_id: string;
  estado: EstadoReporte;
  fecha_apertura: string;
  fecha_limite: string;
  fecha_envio: string | null;
  responsable_nombre: string;
  observaciones: string;
}

interface FilaEquipo {
  id: string;
  codigo: string;
  nombre: string;
  iglesia_id: string;
  fecha_fundacion: string | null;
  lider_id: string | null;
  lider_secundario_id: string | null;
  telefono: string | null;
  email: string | null;
  estado: Equipo["estado"];
  observaciones: string | null;
}

interface FilaIglesia {
  id: string;
  codigo: string;
  nombre: string;
  zona_id: string;
  direccion: string | null;
  departamento: string | null;
  municipio: string | null;
  pastor_nombre: string | null;
  telefono: string | null;
  email: string | null;
  estado: Iglesia["estado"];
}

interface FilaZona {
  id: string;
  codigo: string;
  nombre: string;
  region_id: string;
  responsable_nombre: string | null;
  descripcion: string | null;
  estado: Zona["estado"];
}

interface FilaRegion {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  responsable_nombre: string | null;
  estado: Region["estado"];
}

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

interface DatosEvaluacion {
  evaluaciones: Evaluacion[];
  reportes: Reporte[];
  equipos: Equipo[];
  iglesias: Iglesia[];
  zonas: Zona[];
  regiones: Region[];
  periodos: Periodo[];
}

function mapearError(tabla: string, mensaje: string): Error {
  return new Error(`No se pudieron consultar ${tabla} en Supabase: ${mensaje}`);
}

function mapearEvaluacion(fila: FilaEvaluacion, detalles: FilaDetalle[]): Evaluacion {
  return {
    id: fila.id,
    reporteId: fila.reporte_id,
    equipoId: fila.equipo_id,
    periodoId: fila.periodo_id,
    puntajeTotal: Number(fila.puntaje_total),
    calificacion: fila.calificacion,
    estado: fila.estado,
    fechaEvaluacion: fila.fecha_evaluacion,
    fechaPublicacion: fila.fecha_publicacion ?? undefined,
    evaluador: fila.evaluador_nombre,
    observaciones: fila.observaciones,
    versionCriterios: fila.version_criterios,
    detalles: detalles
      .filter((detalle) => detalle.evaluacion_id === fila.id)
      .sort((a, b) => a.codigo_criterio.localeCompare(b.codigo_criterio))
      .map((detalle) => ({
        criterioId: detalle.codigo_criterio,
        categoria: detalle.categoria,
        ponderacion: Number(detalle.ponderacion),
        puntaje: Number(detalle.puntaje),
      })),
  };
}

function mapearReporte(fila: FilaReporte): Reporte {
  return {
    id: fila.id,
    equipoId: fila.equipo_id,
    periodoId: fila.periodo_id,
    estado: fila.estado,
    fechaApertura: fila.fecha_apertura,
    fechaLimite: fila.fecha_limite,
    fechaEnvio: fila.fecha_envio ?? undefined,
    responsable: fila.responsable_nombre,
    observaciones: fila.observaciones,
    historial: [],
  };
}

function mapearEquipo(fila: FilaEquipo): Equipo {
  return {
    id: fila.id,
    codigo: fila.codigo,
    nombre: fila.nombre,
    iglesiaId: fila.iglesia_id,
    fechaFundacion: fila.fecha_fundacion ?? "",
    liderId: fila.lider_id ?? undefined,
    liderSecundarioId: fila.lider_secundario_id ?? undefined,
    telefono: fila.telefono ?? "",
    email: fila.email ?? "",
    estado: fila.estado,
    observaciones: fila.observaciones ?? "",
  };
}

function mapearIglesia(fila: FilaIglesia): Iglesia {
  return {
    id: fila.id,
    codigo: fila.codigo,
    nombre: fila.nombre,
    zonaId: fila.zona_id,
    direccion: fila.direccion ?? "",
    departamento: fila.departamento ?? "",
    municipio: fila.municipio ?? "",
    pastor: fila.pastor_nombre ?? "",
    telefono: fila.telefono ?? "",
    email: fila.email ?? "",
    estado: fila.estado,
  };
}

function mapearZona(fila: FilaZona): Zona {
  return {
    id: fila.id,
    codigo: fila.codigo,
    nombre: fila.nombre,
    regionId: fila.region_id,
    responsable: fila.responsable_nombre ?? "",
    descripcion: fila.descripcion ?? "",
    estado: fila.estado,
  };
}

function mapearRegion(fila: FilaRegion): Region {
  return {
    id: fila.id,
    codigo: fila.codigo,
    nombre: fila.nombre,
    descripcion: fila.descripcion ?? "",
    responsable: fila.responsable_nombre ?? "",
    estado: fila.estado,
  };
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

async function cargarDatosEvaluaciones(): Promise<DatosEvaluacion> {
  const supabase = await crearClienteSupabaseServidor();
  const [evaluaciones, detalles, reportes, equipos, iglesias, zonas, regiones, periodos] =
    await Promise.all([
      supabase.from("evaluaciones").select("*"),
      supabase.from("evaluacion_detalle").select("*"),
      supabase.from("reportes").select("*"),
      supabase.from("equipos").select("*"),
      supabase.from("iglesias").select("*"),
      supabase.from("zonas").select("*"),
      supabase.from("regiones").select("*"),
      supabase.from("periodos").select("*"),
    ]);
  const resultados = [evaluaciones, detalles, reportes, equipos, iglesias, zonas, regiones, periodos];
  const nombres = ["evaluaciones", "evaluacion_detalle", "reportes", "equipos", "iglesias", "zonas", "regiones", "periodos"];
  const indiceError = resultados.findIndex((resultado) => resultado.error);
  if (indiceError >= 0) {
    throw mapearError(nombres[indiceError], resultados[indiceError].error!.message);
  }

  const filasEvaluaciones = (evaluaciones.data ?? []) as unknown as FilaEvaluacion[];
  const filasDetalles = (detalles.data ?? []) as unknown as FilaDetalle[];
  return {
    evaluaciones: filasEvaluaciones.map((fila) => mapearEvaluacion(fila, filasDetalles)),
    reportes: ((reportes.data ?? []) as unknown as FilaReporte[]).map(mapearReporte),
    equipos: ((equipos.data ?? []) as unknown as FilaEquipo[]).map(mapearEquipo),
    iglesias: ((iglesias.data ?? []) as unknown as FilaIglesia[]).map(mapearIglesia),
    zonas: ((zonas.data ?? []) as unknown as FilaZona[]).map(mapearZona),
    regiones: ((regiones.data ?? []) as unknown as FilaRegion[]).map(mapearRegion),
    periodos: ((periodos.data ?? []) as unknown as FilaPeriodo[]).map(mapearPeriodo),
  };
}

function resumenEvaluacion(evaluacion: Evaluacion, datos: DatosEvaluacion): EvaluacionResumen | null {
  const reporte = datos.reportes.find((item) => item.id === evaluacion.reporteId);
  const periodo = datos.periodos.find((item) => item.id === evaluacion.periodoId);
  const equipo = datos.equipos.find((item) => item.id === evaluacion.equipoId);
  const iglesia = equipo ? datos.iglesias.find((item) => item.id === equipo.iglesiaId) : undefined;
  const zona = iglesia ? datos.zonas.find((item) => item.id === iglesia.zonaId) : undefined;
  const region = zona ? datos.regiones.find((item) => item.id === zona.regionId) : undefined;
  if (!reporte || !periodo || !equipo || !iglesia || !zona || !region) return null;
  return { evaluacion, reporte, periodo, equipo, iglesia, zona, region };
}

export async function listarEvaluaciones(
  sesion: Sesion,
  filtros: FiltrosEvaluaciones = {},
): Promise<EvaluacionResumen[]> {
  void sesion;
  const datos = await cargarDatosEvaluaciones();
  return datos.evaluaciones
    .filter((evaluacion) => !filtros.periodoId || evaluacion.periodoId === filtros.periodoId)
    .filter((evaluacion) => !filtros.estado || evaluacion.estado === filtros.estado)
    .map((evaluacion) => resumenEvaluacion(evaluacion, datos))
    .filter((resumen): resumen is EvaluacionResumen => resumen !== null)
    .sort((a, b) => {
      const fecha = b.evaluacion.fechaEvaluacion.localeCompare(a.evaluacion.fechaEvaluacion);
      return fecha || a.equipo.nombre.localeCompare(b.equipo.nombre, "es");
    });
}

export async function obtenerEvaluacion(
  sesion: Sesion,
  evaluacionId: string,
): Promise<EvaluacionResumen | null> {
  void sesion;
  const datos = await cargarDatosEvaluaciones();
  const evaluacion = datos.evaluaciones.find((item) => item.id === evaluacionId);
  return evaluacion ? resumenEvaluacion(evaluacion, datos) : null;
}
