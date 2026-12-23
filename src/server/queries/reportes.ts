import "server-only";

import type {
  Actividad,
  ActividadVista,
  Calificacion,
  CategoriaActividad,
  Equipo,
  EstadoEquipo,
  EstadoEvaluacion,
  EstadoReporte,
  Evaluacion,
  Evidencia,
  FiltrosReportes,
  Iglesia,
  Periodo,
  Region,
  Reporte,
  ReporteDetalle,
  ReporteResumen,
  ReporteHistorialItem,
  Sesion,
  Zona,
} from "@/lib/dominio";
import { crearClienteSupabaseServidor } from "@/lib/supabase/server";

const ESTADOS_PENDIENTES_REVISION: readonly EstadoReporte[] = ["enviado", "en_revision", "reenviado"];

interface FilaPeriodo {
  id: string; clave: string; nombre: string; anio: number; mes: number;
  fecha_apertura: string; fecha_limite: string; estado: Periodo["estado"];
}
interface FilaRegion {
  id: string; codigo: string; nombre: string; descripcion: string | null;
  responsable_nombre: string | null; estado: Region["estado"];
}
interface FilaZona {
  id: string; codigo: string; nombre: string; region_id: string;
  responsable_nombre: string | null; descripcion: string | null; estado: Zona["estado"];
}
interface FilaIglesia {
  id: string; codigo: string; nombre: string; zona_id: string; direccion: string | null;
  departamento: string | null; municipio: string | null; pastor_nombre: string | null;
  telefono: string | null; email: string | null; estado: Iglesia["estado"];
}
interface FilaEquipo {
  id: string; codigo: string; nombre: string; iglesia_id: string; fecha_fundacion: string | null;
  lider_id: string | null; lider_secundario_id: string | null; telefono: string | null;
  email: string | null; estado: EstadoEquipo; observaciones: string | null;
}
interface FilaReporte {
  id: string; equipo_id: string; periodo_id: string; estado: EstadoReporte;
  fecha_apertura: string; fecha_limite: string; fecha_envio: string | null;
  responsable_nombre: string; observaciones: string;
}
interface FilaHistorial {
  reporte_id: string; estado: EstadoReporte; usuario_nombre: string;
  comentario: string | null; ocurrido_en: string;
}
interface FilaActividad {
  id: string; equipo_id: string; periodo_id: string; reporte_id: string; categoria_id: string;
  nombre: string; descripcion: string; fecha: string; lugar: string; participantes: number;
  responsable_nombre: string;
}
interface FilaCategoria { id: string; nombre: string; }
interface FilaEvidencia {
  id: string; equipo_id: string; actividad_id: string | null; reporte_id: string;
  nombre_original: string; descripcion: string; fecha_carga: string;
  estado_validacion: Evidencia["estadoValidacion"];
}
interface FilaEvaluacion {
  id: string; reporte_id: string; equipo_id: string; periodo_id: string; puntaje_total: number;
  calificacion: Calificacion; estado: EstadoEvaluacion; fecha_evaluacion: string;
  fecha_publicacion: string | null; evaluador_nombre: string; observaciones: string;
  version_criterios: string;
}
interface FilaDetalleEvaluacion {
  evaluacion_id: string; codigo_criterio: string; categoria: string;
  ponderacion: number; puntaje: number;
}

interface DatosReportes {
  periodos: Periodo[];
  regiones: Region[];
  zonas: Zona[];
  iglesias: Iglesia[];
  equipos: Equipo[];
  reportes: Reporte[];
  actividades: Actividad[];
  categorias: CategoriaActividad[];
  evidencias: Evidencia[];
  evaluaciones: Evaluacion[];
}

function errorConsulta(tabla: string, mensaje: string): Error {
  return new Error(`No se pudo consultar ${tabla} en Supabase: ${mensaje}`);
}

function mapearPeriodo(fila: FilaPeriodo): Periodo {
  return { id: fila.id, clave: fila.clave, nombre: fila.nombre, anio: fila.anio, mes: fila.mes,
    fechaApertura: fila.fecha_apertura, fechaLimite: fila.fecha_limite, estado: fila.estado };
}
function mapearRegion(fila: FilaRegion): Region {
  return { id: fila.id, codigo: fila.codigo, nombre: fila.nombre, descripcion: fila.descripcion ?? "",
    responsable: fila.responsable_nombre ?? "", estado: fila.estado };
}
function mapearZona(fila: FilaZona): Zona {
  return { id: fila.id, codigo: fila.codigo, nombre: fila.nombre, regionId: fila.region_id,
    responsable: fila.responsable_nombre ?? "", descripcion: fila.descripcion ?? "", estado: fila.estado };
}
function mapearIglesia(fila: FilaIglesia): Iglesia {
  return { id: fila.id, codigo: fila.codigo, nombre: fila.nombre, zonaId: fila.zona_id,
    direccion: fila.direccion ?? "", departamento: fila.departamento ?? "", municipio: fila.municipio ?? "",
    pastor: fila.pastor_nombre ?? "", telefono: fila.telefono ?? "", email: fila.email ?? "", estado: fila.estado };
}
function mapearEquipo(fila: FilaEquipo): Equipo {
  return { id: fila.id, codigo: fila.codigo, nombre: fila.nombre, iglesiaId: fila.iglesia_id,
    fechaFundacion: fila.fecha_fundacion ?? "", liderId: fila.lider_id ?? undefined,
    liderSecundarioId: fila.lider_secundario_id ?? undefined, telefono: fila.telefono ?? "",
    email: fila.email ?? "", estado: fila.estado, observaciones: fila.observaciones ?? "" };
}
function mapearActividad(fila: FilaActividad): Actividad {
  return { id: fila.id, equipoId: fila.equipo_id, periodoId: fila.periodo_id, categoriaId: fila.categoria_id,
    nombre: fila.nombre, descripcion: fila.descripcion, fecha: fila.fecha, lugar: fila.lugar,
    participantes: fila.participantes, responsable: fila.responsable_nombre };
}
function mapearEvidencia(fila: FilaEvidencia): Evidencia {
  return { id: fila.id, actividadId: fila.actividad_id ?? undefined, equipoId: fila.equipo_id,
    nombreArchivo: fila.nombre_original, descripcion: fila.descripcion, fechaCarga: fila.fecha_carga,
    estadoValidacion: fila.estado_validacion, tono: 0 };
}

async function cargarDatosReportes(): Promise<DatosReportes> {
  const supabase = await crearClienteSupabaseServidor();
  const [periodos, regiones, zonas, iglesias, equipos, reportes, historial, actividades, categorias, evidencias, evaluaciones, detalles] = await Promise.all([
    supabase.from("periodos").select("*").returns<FilaPeriodo[]>(),
    supabase.from("regiones").select("*").returns<FilaRegion[]>(),
    supabase.from("zonas").select("*").returns<FilaZona[]>(),
    supabase.from("iglesias").select("*").returns<FilaIglesia[]>(),
    supabase.from("equipos").select("*").returns<FilaEquipo[]>(),
    supabase.from("reportes").select("*").returns<FilaReporte[]>(),
    supabase.from("reporte_historial").select("*").returns<FilaHistorial[]>(),
    supabase.from("actividades").select("*").returns<FilaActividad[]>(),
    supabase.from("categorias_actividad").select("*").returns<FilaCategoria[]>(),
    supabase.from("evidencias").select("*").returns<FilaEvidencia[]>(),
    supabase.from("evaluaciones").select("*").returns<FilaEvaluacion[]>(),
    supabase.from("evaluacion_detalle").select("*").returns<FilaDetalleEvaluacion[]>(),
  ]);
  const consultas = [periodos, regiones, zonas, iglesias, equipos, reportes, historial, actividades, categorias, evidencias, evaluaciones, detalles];
  const tablas = ["periodos", "regiones", "zonas", "iglesias", "equipos", "reportes", "reporte_historial", "actividades", "categorias_actividad", "evidencias", "evaluaciones", "evaluacion_detalle"];
  const indiceError = consultas.findIndex((consulta) => consulta.error);
  if (indiceError >= 0) throw errorConsulta(tablas[indiceError], consultas[indiceError].error!.message);

  const filasHistorial = historial.data ?? [];
  const historialPorReporte = new Map<string, ReporteHistorialItem[]>();
  for (const fila of filasHistorial) {
    const items = historialPorReporte.get(fila.reporte_id) ?? [];
    items.push({ estado: fila.estado, fecha: fila.ocurrido_en, usuario: fila.usuario_nombre, comentario: fila.comentario ?? undefined });
    historialPorReporte.set(fila.reporte_id, items);
  }

  const evaluacionesPorId = new Map<string, Evaluacion>();
  for (const fila of evaluaciones.data ?? []) {
    evaluacionesPorId.set(fila.id, {
      id: fila.id, reporteId: fila.reporte_id, equipoId: fila.equipo_id, periodoId: fila.periodo_id,
      puntajeTotal: Number(fila.puntaje_total), calificacion: fila.calificacion, estado: fila.estado,
      fechaEvaluacion: fila.fecha_evaluacion, fechaPublicacion: fila.fecha_publicacion ?? undefined,
      evaluador: fila.evaluador_nombre, observaciones: fila.observaciones,
      versionCriterios: fila.version_criterios, detalles: [],
    });
  }
  for (const fila of detalles.data ?? []) {
    evaluacionesPorId.get(fila.evaluacion_id)?.detalles.push({
      criterioId: fila.codigo_criterio, categoria: fila.categoria,
      ponderacion: Number(fila.ponderacion), puntaje: Number(fila.puntaje),
    });
  }
  const evaluacionesDominio = [...evaluacionesPorId.values()];
  const evaluacionMasReciente = new Map<string, Evaluacion>();
  for (const evaluacion of evaluacionesDominio) {
    const actual = evaluacionMasReciente.get(evaluacion.reporteId);
    if (!actual || actual.fechaEvaluacion < evaluacion.fechaEvaluacion) evaluacionMasReciente.set(evaluacion.reporteId, evaluacion);
  }

  const reportesDominio: Reporte[] = (reportes.data ?? []).map((fila) => ({
    id: fila.id, equipoId: fila.equipo_id, periodoId: fila.periodo_id, estado: fila.estado,
    fechaApertura: fila.fecha_apertura, fechaLimite: fila.fecha_limite,
    fechaEnvio: fila.fecha_envio ?? undefined, responsable: fila.responsable_nombre,
    observaciones: fila.observaciones,
    historial: (historialPorReporte.get(fila.id) ?? []).sort((a, b) => a.fecha.localeCompare(b.fecha)),
  }));

  return {
    periodos: (periodos.data ?? []).map(mapearPeriodo),
    regiones: (regiones.data ?? []).map(mapearRegion),
    zonas: (zonas.data ?? []).map(mapearZona),
    iglesias: (iglesias.data ?? []).map(mapearIglesia),
    equipos: (equipos.data ?? []).map(mapearEquipo),
    reportes: reportesDominio,
    actividades: (actividades.data ?? []).map(mapearActividad),
    categorias: (categorias.data ?? []).map((fila) => ({ id: fila.id, nombre: fila.nombre })),
    evidencias: (evidencias.data ?? []).map(mapearEvidencia),
    evaluaciones: evaluacionesDominio,
  };
}

function resumenReporte(reporte: Reporte, datos: DatosReportes): ReporteResumen | null {
  const equipo = datos.equipos.find((item) => item.id === reporte.equipoId);
  const iglesia = equipo ? datos.iglesias.find((item) => item.id === equipo.iglesiaId) : undefined;
  const zona = iglesia ? datos.zonas.find((item) => item.id === iglesia.zonaId) : undefined;
  const region = zona ? datos.regiones.find((item) => item.id === zona.regionId) : undefined;
  const periodo = datos.periodos.find((item) => item.id === reporte.periodoId);
  if (!equipo || !iglesia || !zona || !region || !periodo) return null;
  const evaluacion = datos.evaluaciones
    .filter((item) => item.reporteId === reporte.id)
    .sort((a, b) => b.fechaEvaluacion.localeCompare(a.fechaEvaluacion))[0];
  return { reporte, equipo, iglesia, zona, region, periodo, evaluacion };
}

/** Períodos del más reciente al más antiguo, visibles para la sesión Supabase. */
export async function listarPeriodos(): Promise<Periodo[]> {
  const supabase = await crearClienteSupabaseServidor();
  const { data, error } = await supabase.from("periodos").select("*").order("clave", { ascending: false }).returns<FilaPeriodo[]>();
  if (error) throw errorConsulta("periodos", error.message);
  return (data ?? []).map(mapearPeriodo);
}

/** Categorías configuradas para clasificar actividades. */
export async function listarCategorias(): Promise<CategoriaActividad[]> {
  const supabase = await crearClienteSupabaseServidor();
  const { data, error } = await supabase.from("categorias_actividad").select("id,nombre").eq("activa", true).order("nombre").returns<FilaCategoria[]>();
  if (error) throw errorConsulta("categorias_actividad", error.message);
  return data ?? [];
}

export async function listarReportes(
  sesion: Sesion,
  filtros: FiltrosReportes = {},
): Promise<ReporteResumen[]> {
  void sesion; // El cliente SSR adjunta la sesión; RLS limita las filas.
  const datos = await cargarDatosReportes();
  const q = filtros.q?.trim().toLocaleLowerCase("es-HN") ?? "";
  return datos.reportes
    .filter((reporte) => !filtros.periodoId || reporte.periodoId === filtros.periodoId)
    .filter((reporte) => !filtros.equipoId || reporte.equipoId === filtros.equipoId)
    .filter((reporte) => filtros.estado === "pendientes"
      ? ESTADOS_PENDIENTES_REVISION.includes(reporte.estado)
      : !filtros.estado || reporte.estado === filtros.estado)
    .map((reporte) => resumenReporte(reporte, datos))
    .filter((item): item is ReporteResumen => item !== null)
    .filter((item) => !q || [item.equipo.nombre, item.equipo.codigo, item.iglesia.nombre, item.zona.nombre, item.region.nombre]
      .join(" ").toLocaleLowerCase("es-HN").includes(q))
    .sort((a, b) => b.periodo.clave.localeCompare(a.periodo.clave) || a.equipo.nombre.localeCompare(b.equipo.nombre, "es"));
}

export async function obtenerReporte(
  sesion: Sesion,
  reporteId: string,
): Promise<ReporteDetalle | null> {
  void sesion;
  const datos = await cargarDatosReportes();
  const reporte = datos.reportes.find((item) => item.id === reporteId);
  if (!reporte) return null;
  const resumen = resumenReporte(reporte, datos);
  if (!resumen) return null;
  const actividades: ActividadVista[] = datos.actividades
    .filter((actividad) => actividad.equipoId === reporte.equipoId && actividad.periodoId === reporte.periodoId)
    .map((actividad) => ({
      actividad,
      categoria: datos.categorias.find((item) => item.id === actividad.categoriaId) ?? { id: actividad.categoriaId, nombre: "Sin categoría" },
      evidencias: datos.evidencias
        .filter((evidencia) => evidencia.actividadId === actividad.id)
        .sort((a, b) => a.fechaCarga.localeCompare(b.fechaCarga)),
    }))
    .sort((a, b) => b.actividad.fecha.localeCompare(a.actividad.fecha));
  return { ...resumen, actividades };
}
