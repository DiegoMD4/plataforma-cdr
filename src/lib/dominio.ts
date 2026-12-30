/**
 * Tipos del dominio de CDR Connect.
 * Nomenclatura en español alineada con la terminología de Castillo del Rey Honduras.
 */

export type EstadoActivo = "activa" | "inactiva";

export interface Region {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string;
  responsable: string;
  estado: EstadoActivo;
}

export interface Zona {
  id: string;
  codigo: string;
  nombre: string;
  regionId: string;
  responsable: string;
  descripcion: string;
  estado: EstadoActivo;
}

export interface Iglesia {
  id: string;
  codigo: string;
  nombre: string;
  zonaId: string;
  direccion: string;
  departamento: string;
  municipio: string;
  pastor: string;
  telefono: string;
  email: string;
  estado: EstadoActivo;
}

export type EstadoEquipo = "activo" | "en_formacion" | "inactivo" | "suspendido";

export interface Equipo {
  id: string;
  codigo: string;
  nombre: string;
  iglesiaId: string;
  fechaFundacion: string;
  liderId?: string;
  liderSecundarioId?: string;
  telefono: string;
  email: string;
  estado: EstadoEquipo;
  observaciones: string;
}

export type Cargo =
  | "lider"
  | "sublider"
  | "secretario"
  | "tesorero"
  | "coordinador"
  | "integrante"
  | "colaborador";

export interface Castillista {
  id: string;
  codigo: string;
  nombres: string;
  apellidos: string;
  fechaNacimiento: string;
  sexo: "M" | "F";
  telefono: string;
  email: string;
  departamento: string;
  municipio: string;
  direccion: string;
  fechaIngreso: string;
  estado: "activo" | "inactivo";
}

export interface MiembroEquipo {
  id: string;
  castillistaId: string;
  equipoId: string;
  cargo: Cargo;
  fechaIngreso: string;
  fechaSalida?: string;
}

export interface Periodo {
  id: string;
  clave: string;
  nombre: string;
  anio: number;
  mes: number;
  fechaApertura: string;
  fechaLimite: string;
  estado: "abierto" | "cerrado";
}

export interface CategoriaActividad {
  id: string;
  nombre: string;
}

export interface Actividad {
  id: string;
  equipoId: string;
  periodoId: string;
  categoriaId: string;
  nombre: string;
  descripcion: string;
  fecha: string;
  lugar: string;
  participantes: number;
  responsable: string;
}

export type EstadoValidacion = "pendiente" | "validada" | "rechazada";

export interface Evidencia {
  id: string;
  /** Null/undefined mientras la evidencia se mantiene simulada o se adjunta al reporte general. */
  actividadId?: string;
  equipoId: string;
  nombreArchivo: string;
  descripcion: string;
  fechaCarga: string;
  estadoValidacion: EstadoValidacion;
  /** Tono visual del placeholder (0-5). No representa la fotografía real. */
}

export type EstadoReporte =
  | "abierto"
  | "en_proceso"
  | "enviado"
  | "en_revision"
  | "con_observaciones"
  | "reenviado"
  | "aprobado"
  | "cerrado";

export interface ReporteHistorialItem {
  estado: EstadoReporte;
  fecha: string;
  usuario: string;
  comentario?: string;
}

export interface Reporte {
  id: string;
  equipoId: string;
  periodoId: string;
  estado: EstadoReporte;
  fechaApertura: string;
  fechaLimite: string;
  fechaEnvio?: string;
  responsable: string;
  observaciones: string;
  historial: ReporteHistorialItem[];
}

export type Calificacion = "A" | "B" | "C" | "D" | "E";

export interface DetalleEvaluacion {
  criterioId: string;
  categoria: string;
  ponderacion: number;
  /** Puntaje obtenido en el criterio, de 0 a 100. */
  puntaje: number;
}

export type EstadoEvaluacion = "aprobada" | "publicada";

export interface Evaluacion {
  id: string;
  reporteId: string;
  equipoId: string;
  periodoId: string;
  puntajeTotal: number;
  calificacion: Calificacion;
  estado: EstadoEvaluacion;
  fechaEvaluacion: string;
  fechaPublicacion?: string;
  evaluador: string;
  observaciones: string;
  versionCriterios: string;
  detalles: DetalleEvaluacion[];
}

export type Rol =
  | "admin_nacional"
  | "admin_regional"
  | "admin_zonal"
  | "lider_equipo"
  | "supervisor_nacional";

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  titulo: string;
  regionId?: string;
  zonaId?: string;
  equipoId?: string;
  /** Resumen del ámbito de responsabilidad para mostrar en la interfaz. */
  descripcion: string;
}

/** Perfil completo que el administrador nacional puede administrar. */
export interface UsuarioAdministrable extends Omit<Usuario, "rol" | "regionId" | "zonaId" | "equipoId"> {
  rol: Rol | null;
  regionId: string | null;
  zonaId: string | null;
  equipoId: string | null;
  activo: boolean;
  eliminadoLogico: boolean;
  creadoEn: string;
}

export type ResultadoUsuarioEdicion =
  | { ok: true; usuario: UsuarioAdministrable }
  | { ok: false; message: string };

export interface OpcionAmbitoUsuario {
  id: string;
  nombre: string;
  codigo: string;
  padreId?: string;
  estado: EstadoActivo | EstadoEquipo;
  estadoIglesia?: EstadoActivo;
  estadoZona?: EstadoActivo;
  estadoRegion?: EstadoActivo;
}

export type EstadoUsuarioFiltro =
  | "activo"
  | "inactivo"
  | "pendiente"
  | "eliminado";

export interface FiltrosUsuarios {
  q?: string;
  rol?: Rol | "sin_rol";
  estado?: EstadoUsuarioFiltro;
}

export interface Sesion {
  usuario: Usuario;
}

/** Estado completo del prototipo en memoria. */
export interface DatosCDR {
  regiones: Region[];
  zonas: Zona[];
  iglesias: Iglesia[];
  equipos: Equipo[];
  castillistas: Castillista[];
  miembros: MiembroEquipo[];
  periodos: Periodo[];
  categorias: CategoriaActividad[];
  actividades: Actividad[];
  evidencias: Evidencia[];
  reportes: Reporte[];
  evaluaciones: Evaluacion[];
  usuarios: Usuario[];
}

/* -------------------------------------------------------------------------- */
/*                              Modelos de lectura                            */
/* -------------------------------------------------------------------------- */

export interface EquipoResumen {
  equipo: Equipo;
  iglesia: Iglesia;
  zona: Zona;
  region: Region;
  liderNombre: string;
  miembrosActivos: number;
  ultimaCalificacion?: Calificacion;
  ultimoPuntaje?: number;
  periodoUltimoId?: string;
}

export interface MiembroVista {
  miembro: MiembroEquipo;
  castillista: Castillista;
}

export interface EquipoDetalle extends EquipoResumen {
  lider?: Castillista;
  liderSecundario?: Castillista;
  miembros: MiembroVista[];
  reportes: ReporteResumen[];
  promedioHistorico?: number;
  evaluacionesPublicadas: number;
}

export interface CastillistaResumen {
  castillista: Castillista;
  equipo?: Equipo;
  iglesia?: Iglesia;
  zona?: Zona;
  region?: Region;
  cargo?: Cargo;
  fechaIngresoEquipo?: string;
}

export interface HistorialPertenencia {
  miembro: MiembroEquipo;
  equipo: Equipo;
  iglesia: Iglesia;
  zona: Zona;
  region: Region;
}

export interface CastillistaDetalle extends CastillistaResumen {
  historial: HistorialPertenencia[];
}

export interface OpcionEquipo {
  id: string;
  nombre: string;
  codigo: string;
  estado: EstadoEquipo;
  iglesiaNombre: string;
  zonaNombre: string;
  regionNombre: string;
  estadoIglesia: EstadoActivo;
  estadoZona: EstadoActivo;
  estadoRegion: EstadoActivo;
}

export interface ZonaGestion extends Zona {
  regionNombre: string;
  estadoRegion: EstadoActivo;
}

export interface IglesiaGestion extends Iglesia {
  zonaNombre: string;
  regionId: string;
  regionNombre: string;
  estadoZona: EstadoActivo;
  estadoRegion: EstadoActivo;
}

export interface OpcionIglesia {
  id: string;
  nombre: string;
  codigo: string;
  zonaId: string;
  zonaNombre: string;
  regionId: string;
  regionNombre: string;
  estado: EstadoActivo;
  estadoZona: EstadoActivo;
  estadoRegion: EstadoActivo;
}

export interface ReporteResumen {
  reporte: Reporte;
  equipo: Equipo;
  iglesia: Iglesia;
  zona: Zona;
  region: Region;
  periodo: Periodo;
  evaluacion?: Evaluacion;
}

export interface ActividadVista {
  actividad: Actividad;
  categoria: CategoriaActividad;
  evidencias: Evidencia[];
}

export interface ReporteDetalle extends ReporteResumen {
  actividades: ActividadVista[];
  evaluacion?: Evaluacion;
}

export interface EvaluacionResumen {
  evaluacion: Evaluacion;
  reporte: Reporte;
  equipo: Equipo;
  iglesia: Iglesia;
  zona: Zona;
  region: Region;
  periodo: Periodo;
}

export interface RankingFila {
  posicion: number;
  equipo: Equipo;
  iglesia: Iglesia;
  zona: Zona;
  region: Region;
  puntaje: number;
  calificacion: Calificacion;
  evaluacionId: string;
  reporteId: string;
  fechaEvaluacion: string;
}

export interface RankingSinResultado {
  equipo: Equipo;
  iglesia: Iglesia;
  zona: Zona;
  region: Region;
  estadoReporte?: EstadoReporte;
  reporteId?: string;
}

export interface RankingResultado {
  periodo: Periodo;
  filas: RankingFila[];
  sinResultado: RankingSinResultado[];
  totalEquipos: number;
  promedio: number | null;
  aprobadasSinPublicar: number;
}

export interface FiltrosEquipos {
  q?: string;
  regionId?: string;
  zonaId?: string;
  estado?: EstadoEquipo;
  calificacion?: Calificacion | "sin";
}

export interface FiltrosCastillistas {
  q?: string;
  equipoId?: string;
  cargo?: Cargo;
  estado?: "activo" | "inactivo";
}

export interface FiltrosReportes {
  periodoId?: string;
  estado?: EstadoReporte | "pendientes";
  equipoId?: string;
  q?: string;
}

export interface FiltrosEvaluaciones {
  periodoId?: string;
  estado?: EstadoEvaluacion;
}

export interface FiltrosRanking {
  periodoId?: string;
  calificacion?: Calificacion;
  regionId?: string;
}

export interface IglesiasEnZona {
  iglesia: Iglesia;
  equipos: Array<{
    id: string;
    nombre: string;
    codigo: string;
    estado: EstadoEquipo;
    liderNombre: string;
  }>;
}

export interface ZonasEnRegion {
  zona: Zona;
  iglesias: IglesiasEnZona[];
}

export interface ArbolRegion {
  region: Region;
  zonas: ZonasEnRegion[];
  totalZonas: number;
  totalIglesias: number;
  totalEquipos: number;
}

export interface DistribucionCalificacion {
  calificacion: Calificacion;
  cantidad: number;
}

export interface PuntoEvolucion {
  periodoId: string;
  nombre: string;
  promedio: number | null;
  evaluados: number;
}

export interface DashboardResumen {
  alcance: string;
  esLider: boolean;
  totales: {
    regiones: number;
    zonas: number;
    iglesias: number;
    equipos: number;
    equiposActivos: number;
    castillistas: number;
  };
  periodoActual: Periodo;
  periodoEvaluado: Periodo;
  reportes: {
    total: number;
    presentados: number;
    pendientes: number;
    aprobados: number;
    enRevision: number;
    conObservaciones: number;
    porcentajePresentados: number;
  };
  promedioEvaluado: number | null;
  evaluadosPeriodo: number;
  evaluacionesPublicadasPeriodo: number;
  evaluacionesAprobadasPeriodo: number;
  actividadesPeriodo: number;
  distribucion: DistribucionCalificacion[];
  equiposPorRegion: Array<{
    id: string;
    nombre: string;
    equipos: number;
    activos: number;
  }>;
  reportesPorEstado: Array<{ estado: EstadoReporte; cantidad: number }>;
  evolucion: PuntoEvolucion[];
  rankingTop: RankingFila[];
  pendientes: ReporteResumen[];
  reportePropio?: ReporteResumen;
}

export interface EvaluacionEntrada {
  puntajes: Record<string, number>;
  observaciones: string;
}
