import type {
  Actividad,
  Calificacion,
  Cargo,
  Castillista,
  CategoriaActividad,
  DatosCDR,
  Equipo,
  EstadoEquipo,
  EstadoReporte,
  EstadoValidacion,
  Evaluacion,
  Evidencia,
  Iglesia,
  MiembroEquipo,
  Periodo,
  Region,
  Reporte,
  ReporteHistorialItem,
  Usuario,
  Zona,
} from "@/lib/dominio";
import { HOY_DEMO } from "@/lib/constantes";
import {
  RUBRICA_DEMO,
  VERSION_RUBRICA_DEMO,
  crearDetalles,
  evaluarPuntajes,
} from "@/lib/evaluacion";

/* -------------------------------------------------------------------------- */
/*                         Utilidades deterministas                           */
/* -------------------------------------------------------------------------- */

type Rng = () => number;

function crearRng(semilla: number): Rng {
  let estado = semilla;
  return () => {
    estado |= 0;
    estado = (estado + 0x6d2b79f5) | 0;
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function entero(rng: Rng, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function elegir<T>(rng: Rng, lista: readonly T[]): T {
  return lista[Math.floor(rng() * lista.length)];
}

function barajar<T>(rng: Rng, lista: readonly T[]): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function dosDigitos(n: number): string {
  return String(n).padStart(2, "0");
}

function fechaISO(anio: number, mes: number, dia: number): string {
  return `${anio}-${dosDigitos(mes)}-${dosDigitos(dia)}`;
}

function fechaHora(
  anio: number,
  mes: number,
  dia: number,
  hora: number,
  minuto = 0,
): string {
  return `${fechaISO(anio, mes, dia)}T${dosDigitos(hora)}:${dosDigitos(minuto)}:00-06:00`;
}

function aDias(fecha: string): number {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  return Math.floor(Date.UTC(anio, mes - 1, dia) / 86400000);
}

function deDias(dias: number): string {
  const fecha = new Date(dias * 86400000);
  return `${fecha.getUTCFullYear()}-${dosDigitos(fecha.getUTCMonth() + 1)}-${dosDigitos(fecha.getUTCDate())}`;
}

function fechaAleatoria(rng: Rng, desde: string, hasta: string): string {
  const inicio = aDias(desde);
  const fin = aDias(hasta);
  if (fin <= inicio) return desde;
  return deDias(entero(rng, inicio, fin));
}

function sinAcentos(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".");
}

function nombreCompleto(c: Pick<Castillista, "nombres" | "apellidos">): string {
  return `${c.nombres} ${c.apellidos}`;
}

/* -------------------------------------------------------------------------- */
/*                              Catálogos base                                */
/* -------------------------------------------------------------------------- */

const MESES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const REGIONES_DEF: Array<
  [id: string, codigo: string, nombre: string, descripcion: string, responsable: string, prefijo: string]
> = [
  ["reg-norte", "REG-NOR", "Región Norte", "Cortés, Atlántida y Yoro", "Pr. Samuel Hernández", "NOR"],
  ["reg-centro", "REG-CEN", "Región Centro", "Francisco Morazán y Comayagua", "Pr. Eduardo Lagos", "CEN"],
  ["reg-occidente", "REG-OCC", "Región Occidente", "Copán, Santa Bárbara, Lempira e Intibucá", "Hna. Rebeca Ordóñez", "OCC"],
  ["reg-sur", "REG-SUR", "Región Sur", "Choluteca, Valle y El Paraíso", "Pr. Marcos Aguilera", "SUR"],
  ["reg-oriente", "REG-ORI", "Región Oriente", "Olancho y Colón", "Pr. Wilmer Cáceres", "ORI"],
];

const ZONAS_DEF: Array<
  [id: string, codigo: string, nombre: string, regionId: string, responsable: string, descripcion: string]
> = [
  ["zona-sps", "ZON-SPS", "Zona San Pedro Sula", "reg-norte", "Hna. Karla Turcios", "San Pedro Sula y Choloma"],
  ["zona-costa", "ZON-COS", "Zona Costa Norte", "reg-norte", "Pr. David Núñez", "Tela, La Ceiba y El Progreso"],
  ["zona-tgu", "ZON-TGU", "Zona Tegucigalpa", "reg-centro", "Hna. Sonia Pavón", "Distrito Central"],
  ["zona-comayagua", "ZON-COM", "Zona Comayagua", "reg-centro", "Pr. Jorge Valladares", "Comayagua y Siguatepeque"],
  ["zona-copan", "ZON-COP", "Zona Copán", "reg-occidente", "Hna. Marta Erazo", "Santa Rosa de Copán y Santa Bárbara"],
  ["zona-lempira", "ZON-LEM", "Zona Lempira", "reg-occidente", "Pr. Eliseo Hernández", "Gracias, La Esperanza y Marcala"],
  ["zona-choluteca", "ZON-CHO", "Zona Choluteca", "reg-sur", "Hna. Gladys Munguía", "Choluteca y San Lorenzo"],
  ["zona-danli", "ZON-DAN", "Zona El Paraíso", "reg-sur", "Pr. Óscar Duarte", "Danlí y El Paraíso"],
  ["zona-olancho", "ZON-OLA", "Zona Olancho", "reg-oriente", "Pr. Nelson Fúnez", "Juticalpa y Catacamas"],
  ["zona-colon", "ZON-COL", "Zona Colón", "reg-oriente", "Hna. Lourdes Batiz", "Trujillo y Tocoa"],
];

const IGLESIAS_DEF: Array<
  [id: string, codigo: string, nombre: string, zonaId: string, municipio: string, departamento: string, pastor: string, direccion: string]
> = [
  ["ig-sps-central", "IG-SPS-01", "Parroquia San Pedro Apóstol", "zona-sps", "San Pedro Sula", "Cortés", "P. Roberto Alvarado", "Barrio Los Andes, 3.ª avenida"],
  ["ig-sps-choloma", "IG-SPS-02", "Parroquia San José Obrero", "zona-sps", "Choloma", "Cortés", "P. Francisco Pineda", "Colonia López Arellano"],
  ["ig-tela", "IG-COS-01", "Parroquia San José", "zona-costa", "Tela", "Atlántida", "P. Ricardo Bonilla", "Barrio El Centro"],
  ["ig-ceiba", "IG-COS-02", "Santuario Divina Misericordia", "zona-costa", "La Ceiba", "Atlántida", "P. Miguel Andino", "Colonia El Sauce"],
  ["ig-tgu-calvario", "IG-TGU-01", "Parroquia El Calvario", "zona-tgu", "Tegucigalpa", "Francisco Morazán", "P. Fernando Cáceres", "Barrio El Calvario"],
  ["ig-tgu-miguel", "IG-TGU-02", "Parroquia San Miguel Arcángel", "zona-tgu", "Tegucigalpa", "Francisco Morazán", "P. Alejandro Suazo", "Colonia Humuya"],
  ["ig-comayagua", "IG-COM-01", "Parroquia San Juan Bautista", "zona-comayagua", "Comayagua", "Comayagua", "P. José María Cerrato", "Barrio La Caridad"],
  ["ig-siguatepeque", "IG-COM-02", "Parroquia San Mateo", "zona-comayagua", "Siguatepeque", "Comayagua", "P. Efraín Márquez", "Barrio San Juan"],
  ["ig-src", "IG-COP-01", "Parroquia Santa Rosa de Lima", "zona-copan", "Santa Rosa de Copán", "Copán", "P. Hernán Vásquez", "Barrio El Centro"],
  ["ig-santabarbara", "IG-COP-02", "Parroquia Santa Bárbara", "zona-copan", "Santa Bárbara", "Santa Bárbara", "P. Saúl Banegas", "Barrio El Calvario"],
  ["ig-gracias", "IG-LEM-01", "Parroquia San Cristóbal", "zona-lempira", "Gracias", "Lempira", "P. Alfonso Membreño", "Barrio Belén"],
  ["ig-laesperanza", "IG-LEM-02", "Parroquia Inmaculada Concepción", "zona-lempira", "La Esperanza", "Intibucá", "P. Rafael Trejo", "Barrio El Centro"],
  ["ig-choluteca", "IG-CHO-01", "Parroquia Santa Ana", "zona-choluteca", "Choluteca", "Choluteca", "P. Leonel Cárcamo", "Barrio El Centro"],
  ["ig-danli", "IG-DAN-01", "Parroquia Inmaculada Concepción", "zona-danli", "Danlí", "El Paraíso", "P. Javier Amador", "Barrio El Centro"],
  ["ig-juticalpa", "IG-OLA-01", "Parroquia San Juan Bautista", "zona-olancho", "Juticalpa", "Olancho", "P. Ramón Bueso", "Barrio El Centro"],
  ["ig-catacamas", "IG-OLA-02", "Parroquia San Agustín", "zona-olancho", "Catacamas", "Olancho", "P. Edwin Lagos", "Barrio San Agustín"],
  ["ig-trujillo", "IG-COL-01", "Parroquia San Isidro Labrador", "zona-colon", "Trujillo", "Colón", "P. Antonio Padilla", "Barrio El Centro"],
  ["ig-tocoa", "IG-COL-02", "Parroquia San Pedro Claver", "zona-colon", "Tocoa", "Colón", "P. Mario Castro", "Colonia 23 de Enero"],
];

const EQUIPOS_DEF: Array<{
  id: string;
  nombre: string;
  iglesiaId: string;
  estado: EstadoEquipo;
  fundacion: string;
  observaciones?: string;
}> = [
  { id: "eq-01", nombre: "Equipo Nazaret", iglesiaId: "ig-sps-central", estado: "activo", fundacion: "2019-03-15" },
  { id: "eq-02", nombre: "Equipo Emaús", iglesiaId: "ig-sps-central", estado: "activo", fundacion: "2021-06-05" },
  { id: "eq-03", nombre: "Equipo Galilea", iglesiaId: "ig-sps-choloma", estado: "activo", fundacion: "2020-02-20" },
  { id: "eq-04", nombre: "Equipo Belén", iglesiaId: "ig-tela", estado: "activo", fundacion: "2018-08-12" },
  { id: "eq-05", nombre: "Equipo Betania", iglesiaId: "ig-ceiba", estado: "activo", fundacion: "2022-01-22" },
  { id: "eq-06", nombre: "Equipo Sion", iglesiaId: "ig-tela", estado: "en_formacion", fundacion: "2026-02-10", observaciones: "Equipo en formación acompañado por la Zona Costa Norte." },
  { id: "eq-07", nombre: "Equipo Jerusalén", iglesiaId: "ig-tgu-calvario", estado: "activo", fundacion: "2017-05-14" },
  { id: "eq-08", nombre: "Equipo Getsemaní", iglesiaId: "ig-tgu-calvario", estado: "activo", fundacion: "2019-11-03" },
  { id: "eq-09", nombre: "Equipo Monte Tabor", iglesiaId: "ig-tgu-miguel", estado: "activo", fundacion: "2020-09-27" },
  { id: "eq-10", nombre: "Equipo Damasco", iglesiaId: "ig-tgu-miguel", estado: "activo", fundacion: "2023-04-16" },
  { id: "eq-11", nombre: "Equipo Caná", iglesiaId: "ig-comayagua", estado: "activo", fundacion: "2018-12-08" },
  { id: "eq-12", nombre: "Equipo Sinaí", iglesiaId: "ig-siguatepeque", estado: "activo", fundacion: "2021-03-21" },
  { id: "eq-13", nombre: "Equipo Betesda", iglesiaId: "ig-comayagua", estado: "en_formacion", fundacion: "2026-03-08", observaciones: "Primer año de acompañamiento zonal." },
  { id: "eq-14", nombre: "Equipo Carmelo", iglesiaId: "ig-src", estado: "activo", fundacion: "2016-07-24" },
  { id: "eq-15", nombre: "Equipo Jordán", iglesiaId: "ig-santabarbara", estado: "activo", fundacion: "2022-05-15" },
  { id: "eq-16", nombre: "Equipo Samaria", iglesiaId: "ig-gracias", estado: "activo", fundacion: "2019-08-18" },
  { id: "eq-17", nombre: "Equipo Antioquía", iglesiaId: "ig-laesperanza", estado: "activo", fundacion: "2021-10-10" },
  { id: "eq-18", nombre: "Equipo Jericó", iglesiaId: "ig-choluteca", estado: "activo", fundacion: "2018-04-29" },
  { id: "eq-19", nombre: "Equipo Elim", iglesiaId: "ig-choluteca", estado: "suspendido", fundacion: "2020-06-14", observaciones: "Suspendido temporalmente por falta de liderazgo." },
  { id: "eq-20", nombre: "Equipo Efrata", iglesiaId: "ig-danli", estado: "activo", fundacion: "2023-09-03" },
  { id: "eq-21", nombre: "Equipo Pisga", iglesiaId: "ig-juticalpa", estado: "activo", fundacion: "2017-11-19" },
  { id: "eq-22", nombre: "Equipo Hermón", iglesiaId: "ig-catacamas", estado: "activo", fundacion: "2022-08-28" },
  { id: "eq-23", nombre: "Equipo Siloé", iglesiaId: "ig-trujillo", estado: "activo", fundacion: "2021-01-31" },
  { id: "eq-24", nombre: "Equipo Betel", iglesiaId: "ig-tocoa", estado: "inactivo", fundacion: "2019-02-17", observaciones: "Sin actividad desde 2025. Conserva su historial." },
];

const CATEGORIAS_DEF: Array<[id: string, nombre: string]> = [
  ["cat-reuniones", "Reuniones"],
  ["cat-evangelismo", "Evangelismo"],
  ["cat-discipulado", "Discipulado"],
  ["cat-formacion", "Formación"],
  ["cat-servicio", "Servicio comunitario"],
  ["cat-especiales", "Actividades especiales"],
  ["cat-eventos", "Eventos"],
  ["cat-juveniles", "Reuniones juveniles"],
  ["cat-recreativas", "Actividades recreativas"],
  ["cat-otras", "Otras actividades"],
];

const PLANTILLAS_ACTIVIDAD: Record<string, string[]> = {
  "cat-reuniones": ["Reunión semanal de equipo", "Reunión de planificación mensual", "Vigilia de oración", "Reunión de líderes"],
  "cat-evangelismo": ["Evangelización en la colonia", "Visita a hogares", "Campaña de evangelismo juvenil", "Jornada de oración en las calles"],
  "cat-discipulado": ["Discipulado grupal", "Acompañamiento a nuevos integrantes", "Escuela de discípulos"],
  "cat-formacion": ["Taller de liderazgo", "Capacitación de castillistas", "Retiro de formación"],
  "cat-servicio": ["Servicio comunitario en el barrio", "Limpieza de un parque", "Visita a un hogar de ancianos", "Jornada de salud comunitaria"],
  "cat-especiales": ["Aniversario del equipo", "Festival juvenil", "Noche de alabanza"],
  "cat-eventos": ["Participación en evento zonal", "Encuentro regional de equipos"],
  "cat-juveniles": ["Tarde juvenil", "Torneo deportivo", "Noche de cine y reflexión"],
  "cat-recreativas": ["Paseo de integración", "Convivencia de equipo"],
  "cat-otras": ["Visita a enfermos", "Campaña de recolección de ropa", "Jornada de oración"],
};

const OBSERVACIONES_DEMO = [
  "Faltan fotografías que respalden la actividad de evangelismo. Completa las evidencias y reenvía el reporte.",
  "La actividad «Taller de liderazgo» no describe a los participantes. Corrige la información y reenvía el reporte.",
  "No se registran actividades de discipulado en el mes. Agrega las actividades realizadas antes de reenviar.",
  "Revisa la cantidad de participantes en la reunión semanal: el dato no coincide con el resto del reporte.",
];

const ESTADOS_DICIEMBRE: EstadoReporte[] = [
  "con_observaciones",
  "abierto",
  "en_proceso",
  "enviado",
  "en_revision",
  "aprobado",
  "cerrado",
  "enviado",
  "en_revision",
  "con_observaciones",
  "abierto",
  "en_proceso",
  "reenviado",
  "cerrado",
  "enviado",
  "en_revision",
  "aprobado",
  "en_proceso",
  "abierto",
  "enviado",
  "en_revision",
  "con_observaciones",
  "en_proceso",
  "abierto",
];

/** Calidad base por equipo (0–1) para generar desempeño variado y realista. */
const CALIDAD_EQUIPOS = [
  0.93, 0.87, 0.79, 0.9, 0.83, 0.73, 0.96, 0.89, 0.7, 0.85, 0.77, 0.59, 0.81, 0.92, 0.68, 0.75,
  0.86, 0.63, 0.55, 0.8, 0.9, 0.72, 0.88, 0.56,
];

const NOMBRES_M = [
  "Carlos", "Josué", "Daniel", "Andrés", "Luis", "Jorge", "Miguel", "Fernando", "Kevin", "Brayan",
  "Óscar", "Mario", "Cristian", "Edwin", "Jonathan", "Gabriel", "Samuel", "David", "Emmanuel", "Isaac",
  "Alejandro", "Ricardo", "Wilmer", "Héctor", "René", "Marvin", "Allan", "Francisco", "Jesús", "Antonio",
  "Efraín", "Nelson", "Rafael", "Saúl", "José", "Juan", "Pablo", "Esteban", "Marcos", "Caleb",
];

const NOMBRES_F = [
  "Ana", "Lucía", "María", "Daniela", "Sofía", "Gabriela", "Andrea", "Valeria", "Karla", "Fernanda",
  "Alejandra", "Rebeca", "Estefanía", "Paola", "Miriam", "Nohemí", "Ruth", "Débora", "Ester", "Gloria",
  "Carmen", "Rosa", "Lidia", "Martha", "Diana", "Sara", "Raquel", "Abigail", "Natalia", "Yolanda",
  "Claudia", "Ivonne", "Jenny", "Tatiana", "Elisa", "Hanna", "Moisés", "Sarai", "Doris", "Kenia",
];

const APELLIDOS = [
  "Hernández", "Martínez", "López", "García", "Rodríguez", "Pérez", "Sánchez", "Ramírez", "Cruz", "Flores",
  "Gómez", "Díaz", "Reyes", "Morales", "Ortiz", "Gutiérrez", "Castillo", "Mejía", "Rivas", "Zelaya",
  "Cáceres", "Aguilar", "Padilla", "Suazo", "Castro", "Amador", "Bueso", "Cerrato", "Fúnez", "Pineda",
  "Bonilla", "Andino", "Lagos", "Ordóñez", "Trejo", "Membreño", "Cárcamo", "Márquez", "Vásquez", "Banegas",
];

const BARRIOS = [
  "El Centro", "Los Andes", "La Esperanza", "El Calvario", "San Francisco", "Villa Nueva", "La Colonia",
  "El Pedregal", "Las Flores", "San Miguel", "El Roble", "La Sabana", "Bella Vista", "El Progreso",
  "Nueva Jerusalén", "Los Pinos", "La Pradera", "El Mirador",
];

const HORAS = {
  apertura: [8, 0],
  proceso: [10, 15],
  envio: [17, 30],
  revision: [9, 10],
  observacion: [11, 30],
  reenvio: [16, 40],
  aprobacion: [15, 10],
  cierre: [10, 0],
} as const;

/* -------------------------------------------------------------------------- */
/*                              Flujo del reporte                             */
/* -------------------------------------------------------------------------- */

function itemHistorial(
  estado: EstadoReporte,
  anio: number,
  mes: number,
  dia: number,
  hora: readonly [number, number],
  usuario: string,
  comentario: string,
): ReporteHistorialItem {
  return { estado, fecha: fechaHora(anio, mes, dia, hora[0], hora[1]), usuario, comentario };
}

interface ParametrosFlujo {
  estadoFinal: EstadoReporte;
  anio: number;
  mes: number;
  esActual: boolean;
  lider: string;
  revisor: string;
  observacion: string;
  diaEnvio: number;
  evaluacion?: { puntajeTotal: number; calificacion: Calificacion };
}

function crearHistorial(p: ParametrosFlujo): {
  historial: ReporteHistorialItem[];
  fechaEnvio?: string;
} {
  const { estadoFinal, anio, mes, esActual, lider, revisor, observacion, diaEnvio, evaluacion } = p;
  const textoEvaluacion = evaluacion
    ? `Evaluación registrada: ${evaluacion.puntajeTotal}% (${evaluacion.calificacion}).`
    : "";
  const textoPublicacion = evaluacion
    ? `Calificación publicada: ${evaluacion.puntajeTotal}% (${evaluacion.calificacion}).`
    : "";

  if (!esActual) {
    const historial = [
      itemHistorial("abierto", anio, mes, 1, HORAS.apertura, lider, "Período abierto para el registro de actividades."),
      itemHistorial("en_proceso", anio, mes, 3, HORAS.proceso, lider, "El equipo comenzó a registrar actividades."),
      itemHistorial("enviado", anio, mes, diaEnvio, HORAS.envio, lider, "Reporte mensual enviado para revisión."),
      itemHistorial("en_revision", anio, mes, diaEnvio + 1, HORAS.revision, revisor, "Revisión iniciada por el equipo supervisor."),
      itemHistorial("aprobado", anio, mes, diaEnvio + 3, HORAS.aprobacion, revisor, textoEvaluacion),
      itemHistorial("cerrado", anio, mes, diaEnvio + 4, HORAS.cierre, revisor, textoPublicacion),
    ];
    return { historial, fechaEnvio: historial[2].fecha };
  }

  const historial: ReporteHistorialItem[] = [
    itemHistorial("abierto", anio, mes, 1, HORAS.apertura, lider, "Período abierto para el registro de actividades."),
  ];
  if (estadoFinal === "abierto") return { historial };

  historial.push(itemHistorial("en_proceso", anio, mes, 3, HORAS.proceso, lider, "El equipo comenzó a registrar actividades."));
  if (estadoFinal === "en_proceso") return { historial };

  const esAprobadoOCerrado = estadoFinal === "aprobado" || estadoFinal === "cerrado";
  const diaEnvioActual = esAprobadoOCerrado ? 11 : Math.min(diaEnvio, 14);
  const envio = itemHistorial("enviado", anio, mes, diaEnvioActual, HORAS.envio, lider, "Reporte mensual enviado para revisión.");
  historial.push(envio);
  if (estadoFinal === "enviado") return { historial, fechaEnvio: envio.fecha };

  const diaRevision = diaEnvioActual + 2;
  historial.push(itemHistorial("en_revision", anio, mes, diaRevision, HORAS.revision, revisor, "Revisión iniciada por el equipo supervisor."));
  if (estadoFinal === "en_revision") return { historial, fechaEnvio: envio.fecha };

  if (estadoFinal === "con_observaciones" || estadoFinal === "reenviado") {
    const diaObservacion = diaRevision + 2;
    historial.push(itemHistorial("con_observaciones", anio, mes, diaObservacion, HORAS.observacion, revisor, observacion));
    if (estadoFinal === "con_observaciones") return { historial, fechaEnvio: envio.fecha };
    historial.push(itemHistorial("reenviado", anio, mes, diaObservacion + 3, HORAS.reenvio, lider, "Reporte corregido y reenviado."));
    return { historial, fechaEnvio: envio.fecha };
  }

  // aprobado o cerrado en el período actual
  historial.push(itemHistorial("aprobado", anio, mes, 17, HORAS.aprobacion, revisor, textoEvaluacion));
  if (estadoFinal === "aprobado") return { historial, fechaEnvio: envio.fecha };
  historial.push(itemHistorial("cerrado", anio, mes, 19, HORAS.cierre, revisor, textoPublicacion));
  return { historial, fechaEnvio: envio.fecha };
}

function estadoValidacionDemo(rng: Rng, esActual: boolean): EstadoValidacion {
  const r = rng();
  if (esActual) {
    if (r < 0.5) return "pendiente";
    if (r < 0.95) return "validada";
    return "rechazada";
  }
  return r < 0.92 ? "validada" : "rechazada";
}

/* -------------------------------------------------------------------------- */
/*                            Generación de datos                             */
/* -------------------------------------------------------------------------- */

export function crearDatosDemo(): DatosCDR {
  const rng = crearRng(20261222);

  // Regiones y zonas
  const regiones: Region[] = REGIONES_DEF.map(([id, codigo, nombre, descripcion, responsable]) => ({
    id, codigo, nombre, descripcion, responsable, estado: "activa",
  }));
  const prefijoRegion = new Map(REGIONES_DEF.map(([id, , , , , prefijo]) => [id, prefijo]));
  const zonas: Zona[] = ZONAS_DEF.map(([id, codigo, nombre, regionId, responsable]) => ({
    id, codigo, nombre, regionId, responsable, descripcion: `Zona ${nombre}`, estado: "activa",
  }));
  const mapaZonas = new Map(zonas.map((z) => [z.id, z]));

  // Iglesias
  const iglesias: Iglesia[] = IGLESIAS_DEF.map(
    ([id, codigo, nombre, zonaId, municipio, departamento, pastor, direccion]) => ({
      id,
      codigo,
      nombre,
      zonaId,
      direccion,
      departamento,
      municipio,
      pastor,
      telefono: `+504 2${entero(rng, 500, 599)}-${String(entero(rng, 1000, 9999))}`,
      email: `${sinAcentos(nombre)}@demo.cdr.hn`,
      estado: "activa",
    }),
  );
  const mapaIglesias = new Map(iglesias.map((ig) => [ig.id, ig]));

  // Períodos
  const periodos: Periodo[] = MESES.map((nombre, indice) => {
    const mes = indice + 1;
    return {
      id: `per-2026-${dosDigitos(mes)}`,
      clave: `2026-${dosDigitos(mes)}`,
      nombre: `${nombre} 2026`,
      anio: 2026,
      mes,
      fechaApertura: fechaISO(2026, mes, 1),
      fechaLimite: mes === 12 ? fechaISO(2027, 1, 5) : fechaISO(2026, mes + 1, 5),
      estado: mes === 12 ? "abierto" : "cerrado",
    };
  });

  // Categorías de actividad
  const categorias: CategoriaActividad[] = CATEGORIAS_DEF.map(([id, nombre]) => ({ id, nombre }));
  const idsCategorias = categorias.map((c) => c.id);

  // Equipos, castillistas y membresías
  const equipos: Equipo[] = [];
  const castillistas: Castillista[] = [];
  const miembros: MiembroEquipo[] = [];
  const lideres: Castillista[] = [];
  const contadorRegion = new Map<string, number>();
  let secuenciaCastillista = 0;
  let secuenciaMiembro = 0;

  for (let i = 0; i < EQUIPOS_DEF.length; i++) {
    const def = EQUIPOS_DEF[i];
    const iglesia = mapaIglesias.get(def.iglesiaId)!;
    const zona = mapaZonas.get(iglesia.zonaId)!;
    const prefijo = prefijoRegion.get(zona.regionId)!;
    const numeroEquipo = (contadorRegion.get(zona.regionId) ?? 0) + 1;
    contadorRegion.set(zona.regionId, numeroEquipo);

    const equipo: Equipo = {
      id: def.id,
      codigo: `CDR-${prefijo}-${dosDigitos(numeroEquipo)}`,
      nombre: def.nombre,
      iglesiaId: def.iglesiaId,
      fechaFundacion: def.fundacion,
      telefono: "",
      email: "",
      estado: def.estado,
      observaciones: def.observaciones ?? "",
    };
    equipos.push(equipo);

    const cantidadMiembros =
      def.estado === "en_formacion" ? entero(rng, 6, 9) : entero(rng, 8, 14);

    for (let j = 0; j < cantidadMiembros; j++) {
      const sexo: "M" | "F" = rng() < 0.48 ? "M" : "F";
      const esLiderDemo = i === 0 && j === 0;
      const nombres = esLiderDemo ? "Carlos" : elegir(rng, sexo === "M" ? NOMBRES_M : NOMBRES_F);
      const apellidos = esLiderDemo
        ? "Mejía"
        : `${elegir(rng, APELLIDOS)} ${elegir(rng, APELLIDOS)}`;

      let cargo: Cargo;
      if (j === 0) cargo = "lider";
      else if (j === 1) cargo = "sublider";
      else if (j === 2) cargo = "secretario";
      else if (j === 3) cargo = "tesorero";
      else if (j === 4) cargo = "coordinador";
      else if (j === cantidadMiembros - 1) cargo = "colaborador";
      else cargo = "integrante";

      const inicioMinimoEquipo =
        aDias(def.fundacion) > aDias("2020-02-01") ? def.fundacion : "2020-02-01";
      let inicioActual =
        j === 0
          ? def.fundacion
          : fechaAleatoria(rng, inicioMinimoEquipo, "2026-11-30");

      let equipoAnteriorId: string | undefined;
      let inicioAnterior: string | undefined;
      const puedeTrasladarse = j >= 4 && i > 0 && rng() < 0.12;
      if (puedeTrasladarse) {
        inicioActual = fechaAleatoria(rng, "2025-06-01", "2026-11-30");
        equipoAnteriorId = equipos[entero(rng, 0, i - 1)].id;
        const diasAntes = entero(rng, 240, 620);
        inicioAnterior = deDias(aDias(inicioActual) - diasAntes);
      }

      const fechaIngresoCDR = inicioAnterior ?? inicioActual;
      const fechaNacimiento = fechaISO(
        entero(rng, 1988, 2004),
        entero(rng, 1, 12),
        entero(rng, 1, 28),
      );
      const telefono = `+504 9${entero(rng, 100, 999)}-${String(entero(rng, 0, 9999)).padStart(4, "0")}`;
      const email = `${sinAcentos(nombres)}.${sinAcentos(apellidos.split(" ")[0])}${secuenciaCastillista + 1}@demo.cdr.hn`;

      secuenciaCastillista += 1;
      const castillista: Castillista = {
        id: `cas-${String(secuenciaCastillista).padStart(4, "0")}`,
        codigo: `CAS-${String(secuenciaCastillista).padStart(4, "0")}`,
        nombres,
        apellidos,
        fechaNacimiento,
        sexo,
        telefono,
        email,
        departamento: iglesia.departamento,
        municipio: iglesia.municipio,
        direccion: `Colonia ${elegir(rng, BARRIOS)}, ${iglesia.municipio}`,
        fechaIngreso: fechaIngresoCDR,
        estado: j === 0 ? "activo" : rng() < 0.05 ? "inactivo" : "activo",
      };
      castillistas.push(castillista);
      if (j === 0) {
        lideres.push(castillista);
        equipo.liderId = castillista.id;
      }
      if (j === 1) equipo.liderSecundarioId = castillista.id;

      if (equipoAnteriorId && inicioAnterior) {
        secuenciaMiembro += 1;
        miembros.push({
          id: `mem-${String(secuenciaMiembro).padStart(4, "0")}`,
          castillistaId: castillista.id,
          equipoId: equipoAnteriorId,
          cargo: "integrante",
          fechaIngreso: inicioAnterior,
          fechaSalida: inicioActual,
        });
      }
      secuenciaMiembro += 1;
      miembros.push({
        id: `mem-${String(secuenciaMiembro).padStart(4, "0")}`,
        castillistaId: castillista.id,
        equipoId: equipo.id,
        cargo,
        fechaIngreso: inicioActual,
      });
    }

    const lider = lideres[i];
    equipo.telefono = lider.telefono;
    equipo.email = `${sinAcentos(def.nombre)}@demo.cdr.hn`;
  }

  // Reportes, actividades, evidencias y evaluaciones
  const reportes: Reporte[] = [];
  const actividades: Actividad[] = [];
  const evidencias: Evidencia[] = [];
  const evaluaciones: Evaluacion[] = [];
  let secuenciaActividad = 0;
  let secuenciaEvidencia = 0;

  for (let i = 0; i < equipos.length; i++) {
    const equipo = equipos[i];
    const iglesia = mapaIglesias.get(equipo.iglesiaId)!;
    const zona = mapaZonas.get(iglesia.zonaId)!;
    const region = regiones.find((r) => r.id === zona.regionId)!;
    const lider = lideres[i];
    const nombreLider = nombreCompleto(lider);
    const revisor = region.responsable;
    const calidad = CALIDAD_EQUIPOS[i] ?? 0.8;

    for (const periodo of periodos) {
      const esActual = periodo.estado === "abierto";
      const estadoFinal: EstadoReporte = esActual ? ESTADOS_DICIEMBRE[i] : "cerrado";
      const { anio, mes } = periodo;
      const reporteId = `rep-${equipo.id}-${periodo.clave}`;

      const diaEnvio = esActual ? entero(rng, 10, 12) : entero(rng, 8, 16);

      // Evaluación (períodos cerrados y reportes aprobados/cerrados del período actual)
      let evaluacion: Evaluacion | undefined;
      const requiereEvaluacion = !esActual || estadoFinal === "aprobado" || estadoFinal === "cerrado";
      if (requiereEvaluacion) {
        const avance = esActual ? 1 : (mes - 1) / 11;
        const base = Math.min(0.99, calidad + 0.015 * avance);
        const puntajes: Record<string, number> = {};
        for (const criterio of RUBRICA_DEMO) {
          const ruido = (rng() - 0.5) * 0.11;
          puntajes[criterio.id] = Math.round(
            Math.max(35, Math.min(100, (base + ruido) * 100)),
          );
        }
        const resultado = evaluarPuntajes(puntajes);
        const detalles =
          Object.keys(puntajes).length === RUBRICA_DEMO.length
            ? resultado.detalles
            : crearDetalles(puntajes);
        const publicada = !esActual || estadoFinal === "cerrado";
        const diaEvaluacion = esActual ? 17 : diaEnvio + 3;
        const diaPublicacion = esActual ? 19 : diaEnvio + 4;

        evaluacion = {
          id: `eval-${equipo.id}-${periodo.clave}`,
          reporteId,
          equipoId: equipo.id,
          periodoId: periodo.id,
          puntajeTotal: resultado.puntajeTotal,
          calificacion: resultado.calificacion,
          estado: publicada ? "publicada" : "aprobada",
          fechaEvaluacion: fechaHora(anio, mes, diaEvaluacion, 15, 10),
          fechaPublicacion: publicada
            ? fechaHora(anio, mes, diaPublicacion, 10, 0)
            : undefined,
          evaluador: revisor,
          observaciones: "",
          versionCriterios: VERSION_RUBRICA_DEMO,
          detalles,
        };
        evaluaciones.push(evaluacion);
      }

      const observacionDemo =
        estadoFinal === "con_observaciones" || estadoFinal === "reenviado"
          ? OBSERVACIONES_DEMO[i % OBSERVACIONES_DEMO.length]
          : "";
      const { historial, fechaEnvio } = crearHistorial({
        estadoFinal,
        anio,
        mes,
        esActual,
        lider: nombreLider,
        revisor,
        observacion: observacionDemo,
        diaEnvio,
        evaluacion: evaluacion
          ? { puntajeTotal: evaluacion.puntajeTotal, calificacion: evaluacion.calificacion }
          : undefined,
      });

      reportes.push({
        id: reporteId,
        equipoId: equipo.id,
        periodoId: periodo.id,
        estado: estadoFinal,
        fechaApertura: periodo.fechaApertura,
        fechaLimite: periodo.fechaLimite,
        fechaEnvio,
        responsable: nombreLider,
        observaciones: observacionDemo,
        historial,
      });

      // Actividades
      let cantidadActividades: number;
      if (!esActual) cantidadActividades = entero(rng, 3, 6);
      else if (estadoFinal === "abierto") cantidadActividades = entero(rng, 0, 1);
      else if (estadoFinal === "en_proceso") cantidadActividades = entero(rng, 2, 3);
      else cantidadActividades = entero(rng, 4, 6);

      const editable = ["abierto", "en_proceso", "con_observaciones"].includes(estadoFinal);
      const diaMaximoActividad = esActual ? (editable ? 20 : 9) : 26;
      const categoriasBarajadas = barajar(rng, idsCategorias);

      for (let k = 0; k < cantidadActividades; k++) {
        const categoriaId = categoriasBarajadas[k % categoriasBarajadas.length];
        const nombre = elegir(rng, PLANTILLAS_ACTIVIDAD[categoriaId]);
        const diaActividad = entero(rng, 1, diaMaximoActividad);
        const fechaActividad = fechaISO(anio, mes, diaActividad);
        const participantes = entero(rng, 6, 38);
        secuenciaActividad += 1;
        const actividadId = `act-${String(secuenciaActividad).padStart(5, "0")}`;

        actividades.push({
          id: actividadId,
          equipoId: equipo.id,
          periodoId: periodo.id,
          categoriaId,
          nombre,
          descripcion: `El equipo realizó «${nombre}» con la participación de ${participantes} personas de la comunidad.`,
          fecha: fechaActividad,
          lugar: `${elegir(rng, BARRIOS)}, ${iglesia.municipio}`,
          participantes,
          responsable: k % 3 === 2 && equipo.liderSecundarioId
            ? nombreCompleto(castillistas.find((c) => c.id === equipo.liderSecundarioId)!)
            : nombreLider,
        });

        // Evidencias (metadatos)
        if (rng() < 0.72) {
          const cantidadEvidencias = entero(rng, 1, 2);
          for (let e = 0; e < cantidadEvidencias; e++) {
            secuenciaEvidencia += 1;
            const extension = rng() < 0.8 ? "jpg" : "png";
            const diaCarga = Math.min(diaActividad + entero(rng, 0, 2), esActual ? 21 : 28);
            evidencias.push({
              id: `evi-${String(secuenciaEvidencia).padStart(5, "0")}`,
              actividadId,
              equipoId: equipo.id,
              nombreArchivo: `IMG_${String(entero(rng, 1000, 9999))}.${extension}`,
              descripcion: `Evidencia de la actividad: ${nombre}.`,
              fechaCarga: fechaISO(anio, mes, diaCarga),
              estadoValidacion: estadoValidacionDemo(rng, esActual),
              tono: entero(rng, 0, 5),
            });
          }
        }
      }
    }
  }

  // Usuarios demo
  const liderNazaret = lideres[0];
  const usuarios: Usuario[] = [
    {
      id: "usr-nacional",
      nombre: "Daniela Martínez",
      email: "daniela.martinez@demo.cdrconnect.hn",
      rol: "admin_nacional",
      titulo: "Administradora nacional",
      descripcion: "Acceso total a la estructura, equipos, reportes y evaluaciones del país.",
    },
    {
      id: "usr-regional",
      nombre: "Josué Reyes",
      email: "josue.reyes@demo.cdrconnect.hn",
      rol: "admin_regional",
      titulo: "Administrador regional",
      regionId: "reg-norte",
      descripcion: "Supervisa la Región Norte: zonas, iglesias, equipos y reportes.",
    },
    {
      id: "usr-zonal",
      nombre: "Ana Lucía Flores",
      email: "ana.flores@demo.cdrconnect.hn",
      rol: "admin_zonal",
      titulo: "Administradora zonal",
      zonaId: "zona-sps",
      descripcion: "Da seguimiento a la Zona San Pedro Sula.",
    },
    {
      id: "usr-lider",
      nombre: nombreCompleto(liderNazaret),
      email: "lider.nazaret@demo.cdrconnect.hn",
      rol: "lider_equipo",
      titulo: "Líder de equipo",
      equipoId: "eq-01",
      descripcion: "Administra el Equipo Nazaret y presenta su reporte mensual.",
    },
    {
      id: "usr-supervisor",
      nombre: "Miriam Cruz",
      email: "miriam.cruz@demo.cdrconnect.hn",
      rol: "supervisor_nacional",
      titulo: "Supervisora nacional",
      descripcion: "Consulta la información nacional y supervisa las evaluaciones.",
    },
  ];

  // La fecha de referencia del seed debe seguir siendo válida si se amplía.
  if (aDias(HOY_DEMO) < aDias("2026-12-21")) {
    throw new Error("HOY_DEMO debe ser posterior al 21 de diciembre de 2026.");
  }

  return {
    regiones,
    zonas,
    iglesias,
    equipos,
    castillistas,
    miembros,
    periodos,
    categorias,
    actividades,
    evidencias,
    reportes,
    evaluaciones,
    usuarios,
  };
}
