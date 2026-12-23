import "server-only";

import type {
  Calificacion,
  Cargo,
  Equipo,
  EquipoDetalle,
  EquipoResumen,
  EstadoEvaluacion,
  EstadoEquipo,
  EstadoReporte,
  Evaluacion,
  FiltrosEquipos,
  Iglesia,
  MiembroEquipo,
  MiembroVista,
  Periodo,
  Region,
  Reporte,
  ReporteResumen,
  Sesion,
  Zona,
} from "@/lib/dominio";
import { ORDEN_CARGO } from "@/lib/etiquetas";
import { crearClienteSupabaseServidor } from "@/lib/supabase/server";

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
  estado: EstadoEquipo;
  observaciones: string | null;
}

interface FilaRegion {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  responsable_nombre: string | null;
  estado: Region["estado"];
}

interface FilaZona {
  id: string;
  codigo: string;
  nombre: string;
  region_id: string;
  descripcion: string | null;
  responsable_nombre: string | null;
  estado: Zona["estado"];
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

interface FilaCastillista {
  id: string;
  codigo: string;
  nombres: string;
  apellidos: string;
  fecha_nacimiento: string | null;
  sexo: "M" | "F" | null;
  telefono: string;
  email: string;
  departamento: string;
  municipio: string;
  direccion: string;
  fecha_ingreso: string;
  estado: "activo" | "inactivo";
}

interface FilaCargo {
  id: string;
  codigo: Cargo;
  activo: boolean;
  orden: number;
}

interface FilaMiembro {
  id: string;
  castillista_id: string;
  equipo_id: string;
  cargo_id: string;
  fecha_ingreso: string;
  fecha_salida: string | null;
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

interface FilaHistorial {
  reporte_id: string;
  estado: EstadoReporte;
  usuario_nombre: string;
  comentario: string | null;
  ocurrido_en: string;
}

interface FilaEvaluacion {
  id: string;
  reporte_id: string;
  equipo_id: string;
  periodo_id: string;
  puntaje_total: number;
  calificacion: Calificacion;
  estado: EstadoEvaluacion;
  fecha_evaluacion: string;
  fecha_publicacion: string | null;
  evaluador_nombre: string;
  observaciones: string;
  version_criterios: string;
}

interface FilaDetalleEvaluacion {
  evaluacion_id: string;
  codigo_criterio: string;
  categoria: string;
  ponderacion: number;
  puntaje: number;
}

interface DatosEquipo {
  equipos: Equipo[];
  regiones: Region[];
  zonas: Zona[];
  iglesias: Iglesia[];
  castillistas: FilaCastillista[];
  miembros: MiembroEquipo[];
  periodos: Periodo[];
  reportes: Reporte[];
  evaluaciones: Evaluacion[];
}

function mapearError(tabla: string, message: string): Error {
  return new Error(`No se pudieron consultar ${tabla} en Supabase: ${message}`);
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

async function cargarDatosEquipo(): Promise<DatosEquipo> {
  const supabase = await crearClienteSupabaseServidor();
  const [equipos, regiones, zonas, iglesias, castillistas, miembros, cargos, periodos, reportes, historial, evaluaciones, detalles] =
    await Promise.all([
      supabase.from("equipos").select("*"),
      supabase.from("regiones").select("*"),
      supabase.from("zonas").select("*"),
      supabase.from("iglesias").select("*"),
      supabase.from("castillistas").select("*"),
      supabase.from("equipo_miembros").select("*"),
      supabase.from("cargos").select("*"),
      supabase.from("periodos").select("*"),
      supabase.from("reportes").select("*"),
      supabase.from("reporte_historial").select("*"),
      supabase.from("evaluaciones").select("*"),
      supabase.from("evaluacion_detalle").select("*"),
    ]);

  const resultados = [equipos, regiones, zonas, iglesias, castillistas, miembros, cargos, periodos, reportes, historial, evaluaciones, detalles];
  const tablas = ["equipos", "regiones", "zonas", "iglesias", "castillistas", "equipo_miembros", "cargos", "periodos", "reportes", "reporte_historial", "evaluaciones", "evaluacion_detalle"];
  const error = resultados.findIndex((resultado) => resultado.error);
  if (error >= 0) throw mapearError(tablas[error], resultados[error].error!.message);

  const filasEquipos = (equipos.data ?? []) as unknown as FilaEquipo[];
  const filasRegiones = (regiones.data ?? []) as unknown as FilaRegion[];
  const filasZonas = (zonas.data ?? []) as unknown as FilaZona[];
  const filasIglesias = (iglesias.data ?? []) as unknown as FilaIglesia[];
  const filasCastillistas = (castillistas.data ?? []) as unknown as FilaCastillista[];
  const mapaCargos = new Map(
    ((cargos.data ?? []) as unknown as FilaCargo[]).map((cargo) => [cargo.id, cargo]),
  );
  const filasMiembros = (miembros.data ?? []) as unknown as FilaMiembro[];
  const filasPeriodos = (periodos.data ?? []) as unknown as FilaPeriodo[];
  const filasReportes = (reportes.data ?? []) as unknown as FilaReporte[];
  const filasHistorial = (historial.data ?? []) as unknown as FilaHistorial[];
  const filasEvaluaciones = (evaluaciones.data ?? []) as unknown as FilaEvaluacion[];
  const filasDetalles = (detalles.data ?? []) as unknown as FilaDetalleEvaluacion[];

  const evaluacionesMap = new Map<string, Evaluacion>();
  for (const fila of filasEvaluaciones) {
    evaluacionesMap.set(fila.id, {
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
      detalles: [],
    });
  }
  for (const fila of filasDetalles) {
    const evaluacion = evaluacionesMap.get(fila.evaluacion_id);
    evaluacion?.detalles.push({
      criterioId: fila.codigo_criterio,
      categoria: fila.categoria,
      ponderacion: Number(fila.ponderacion),
      puntaje: Number(fila.puntaje),
    });
  }

  const historialPorReporte = new Map<string, FilaHistorial[]>();
  for (const item of filasHistorial) {
    const historialReporte = historialPorReporte.get(item.reporte_id) ?? [];
    historialReporte.push(item);
    historialPorReporte.set(item.reporte_id, historialReporte);
  }

  const reportesMapeados: Reporte[] = filasReportes.map((fila) => ({
    id: fila.id,
    equipoId: fila.equipo_id,
    periodoId: fila.periodo_id,
    estado: fila.estado,
    fechaApertura: fila.fecha_apertura,
    fechaLimite: fila.fecha_limite,
    fechaEnvio: fila.fecha_envio ?? undefined,
    responsable: fila.responsable_nombre,
    observaciones: fila.observaciones,
    historial: (historialPorReporte.get(fila.id) ?? [])
      .sort((a, b) => a.ocurrido_en.localeCompare(b.ocurrido_en))
      .map((item) => ({
        estado: item.estado,
        fecha: item.ocurrido_en,
        usuario: item.usuario_nombre,
        comentario: item.comentario ?? undefined,
      })),
  }));

  return {
    equipos: filasEquipos.map(mapearEquipo),
    regiones: filasRegiones.map(mapearRegion),
    zonas: filasZonas.map(mapearZona),
    iglesias: filasIglesias.map(mapearIglesia),
    castillistas: filasCastillistas,
    miembros: filasMiembros.flatMap((fila) => {
      const cargo = mapaCargos.get(fila.cargo_id);
      return cargo
        ? [{
            id: fila.id,
            castillistaId: fila.castillista_id,
            equipoId: fila.equipo_id,
            cargo: cargo.codigo,
            fechaIngreso: fila.fecha_ingreso,
            fechaSalida: fila.fecha_salida ?? undefined,
          }]
        : [];
    }),
    periodos: filasPeriodos.map(mapearPeriodo),
    reportes: reportesMapeados,
    evaluaciones: [...evaluacionesMap.values()],
  };
}

function contextoDeEquipo(equipoId: string, datos: DatosEquipo) {
  const equipo = datos.equipos.find((item) => item.id === equipoId);
  if (!equipo) return null;
  const iglesia = datos.iglesias.find((item) => item.id === equipo.iglesiaId);
  if (!iglesia) return null;
  const zona = datos.zonas.find((item) => item.id === iglesia.zonaId);
  if (!zona) return null;
  const region = datos.regiones.find((item) => item.id === zona.regionId);
  return region ? { equipo, iglesia, zona, region } : null;
}

function evaluacionesPublicadasDeEquipo(equipoId: string, datos: DatosEquipo): Evaluacion[] {
  const periodos = new Map(datos.periodos.map((periodo) => [periodo.id, periodo]));
  return datos.evaluaciones
    .filter((evaluacion) => evaluacion.equipoId === equipoId && evaluacion.estado === "publicada")
    .sort((a, b) =>
      (periodos.get(b.periodoId)?.clave ?? "").localeCompare(
        periodos.get(a.periodoId)?.clave ?? "",
      ),
    );
}

function resumenReporte(reporte: Reporte, datos: DatosEquipo): ReporteResumen | null {
  const contexto = contextoDeEquipo(reporte.equipoId, datos);
  const periodo = datos.periodos.find((item) => item.id === reporte.periodoId);
  if (!contexto || !periodo) return null;
  return {
    reporte,
    equipo: contexto.equipo,
    iglesia: contexto.iglesia,
    zona: contexto.zona,
    region: contexto.region,
    periodo,
    evaluacion: datos.evaluaciones.find((item) => item.reporteId === reporte.id),
  };
}

function castillistaDeFila(fila: FilaCastillista) {
  return {
    id: fila.id,
    codigo: fila.codigo,
    nombres: fila.nombres,
    apellidos: fila.apellidos,
    fechaNacimiento: fila.fecha_nacimiento ?? "",
    sexo: fila.sexo ?? "M" as const,
    telefono: fila.telefono,
    email: fila.email,
    departamento: fila.departamento,
    municipio: fila.municipio,
    direccion: fila.direccion,
    fechaIngreso: fila.fecha_ingreso,
    estado: fila.estado,
  };
}

export async function listarEquipos(
  sesion: Sesion,
  filtros: FiltrosEquipos = {},
): Promise<EquipoResumen[]> {
  void sesion;
  const datos = await cargarDatosEquipo();
  const q = filtros.q?.trim().toLocaleLowerCase("es") ?? "";
  const periodos = new Map(datos.periodos.map((periodo) => [periodo.id, periodo]));
  const resultados: EquipoResumen[] = [];

  for (const equipo of datos.equipos) {
    const contexto = contextoDeEquipo(equipo.id, datos);
    if (!contexto) continue;
    const { iglesia, zona, region } = contexto;
    if (filtros.regionId && region.id !== filtros.regionId) continue;
    if (filtros.zonaId && zona.id !== filtros.zonaId) continue;
    if (filtros.estado && equipo.estado !== filtros.estado) continue;

    const publicaciones = evaluacionesPublicadasDeEquipo(equipo.id, datos);
    const ultima = publicaciones[0];
    if (filtros.calificacion === "sin" && ultima) continue;
    if (filtros.calificacion && filtros.calificacion !== "sin" && ultima?.calificacion !== filtros.calificacion) continue;

    if (q) {
      const texto = [equipo.nombre, equipo.codigo, iglesia.nombre, zona.nombre, region.nombre, iglesia.municipio]
        .join(" ")
        .toLocaleLowerCase("es");
      if (!texto.includes(q)) continue;
    }

    const lider = equipo.liderId
      ? datos.castillistas.find((item) => item.id === equipo.liderId)
      : undefined;
    resultados.push({
      equipo,
      iglesia,
      zona,
      region,
      liderNombre: lider ? `${lider.nombres} ${lider.apellidos}` : "Sin asignar",
      miembrosActivos: datos.miembros.filter((miembro) => miembro.equipoId === equipo.id && !miembro.fechaSalida).length,
      ultimaCalificacion: ultima?.calificacion,
      ultimoPuntaje: ultima?.puntajeTotal,
      periodoUltimoId: ultima ? periodos.get(ultima.periodoId)?.clave : undefined,
    });
  }

  return resultados.sort((a, b) =>
    a.region.nombre.localeCompare(b.region.nombre, "es") ||
    a.zona.nombre.localeCompare(b.zona.nombre, "es") ||
    a.equipo.nombre.localeCompare(b.equipo.nombre, "es"),
  );
}

export async function obtenerEquipo(sesion: Sesion, equipoId: string): Promise<EquipoDetalle | null> {
  void sesion;
  const datos = await cargarDatosEquipo();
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
      castillista: castillistaDeFila(datos.castillistas.find((item) => item.id === miembro.castillistaId)!),
    }))
    .sort((a, b) => {
      const ordenCargo = ORDEN_CARGO[a.miembro.cargo] - ORDEN_CARGO[b.miembro.cargo];
      return ordenCargo || `${a.castillista.apellidos} ${a.castillista.nombres}`.localeCompare(`${b.castillista.apellidos} ${b.castillista.nombres}`, "es");
    });

  const reportes = datos.reportes
    .filter((reporte) => reporte.equipoId === equipoId)
    .map((reporte) => resumenReporte(reporte, datos))
    .filter((item): item is ReporteResumen => item !== null)
    .sort((a, b) => b.periodo.clave.localeCompare(a.periodo.clave, "es"));
  const periodos = new Map(datos.periodos.map((periodo) => [periodo.id, periodo]));
  const publicaciones = evaluacionesPublicadasDeEquipo(equipoId, datos);
  const ultima = publicaciones[0];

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
    lider: lider ? castillistaDeFila(lider) : undefined,
    liderSecundario: liderSecundario ? castillistaDeFila(liderSecundario) : undefined,
    miembros,
    reportes,
    promedioHistorico: publicaciones.length > 0
      ? Math.round(publicaciones.reduce((total, evaluacion) => total + evaluacion.puntajeTotal, 0) / publicaciones.length)
      : undefined,
    evaluacionesPublicadas: publicaciones.length,
  };
}

/** Devuelve el período abierto o el último período configurado. */
export async function obtenerPeriodoAbierto(): Promise<Periodo> {
  const supabase = await crearClienteSupabaseServidor();
  const { data, error } = await supabase.from("periodos").select("*").order("clave", { ascending: false });
  if (error) throw mapearError("periodos", error.message);
  const periodos = ((data ?? []) as unknown as FilaPeriodo[]).map(mapearPeriodo);
  const periodo = periodos.find((item) => item.estado === "abierto") ?? periodos[0];
  if (!periodo) throw new Error("No hay períodos configurados en Supabase.");
  return periodo;
}
