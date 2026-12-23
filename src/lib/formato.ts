/**
 * Helpers de formato para CDR Connect (puros, sin dependencias de servidor).
 * Fechas y números en es-HN con zona horaria America/Tegucigalpa.
 */

import { HOY_DEMO } from "./constantes";

const ZONA_HORARIA = "America/Tegucigalpa";
const VACIO = "—";

/** Coincide con una fecha sin hora en formato YYYY-MM-DD. */
const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/;
/** Coincide con el prefijo YYYY-MM-DD de una fecha ISO. */
const PREFIJO_FECHA = /^(\d{4})-(\d{2})-(\d{2})/;

const FORMATO_FECHA = new Intl.DateTimeFormat("es-HN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: ZONA_HORARIA,
});

const FORMATO_FECHA_HORA = new Intl.DateTimeFormat("es-HN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
  timeZone: ZONA_HORARIA,
});

const FORMATO_FECHA_LARGA = new Intl.DateTimeFormat("es-HN", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: ZONA_HORARIA,
});

const FORMATO_NUMERO = new Intl.NumberFormat("es-HN");

/** Convierte una fecha ISO (date-only o datetime) en Date; devuelve null si es inválida. */
function parsearFecha(iso?: string | null): Date | null {
  if (!iso) return null;
  const texto = iso.trim();
  if (!texto) return null;
  // Evita desfase por UTC en fechas sin hora: se interpretan al mediodía de Honduras.
  const normalizado = SOLO_FECHA.test(texto)
    ? `${texto}T12:00:00-06:00`
    : texto;
  const fecha = new Date(normalizado);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

/** Formatea una fecha como "22 dic 2026". */
export function formatearFecha(iso?: string | null): string {
  const fecha = parsearFecha(iso);
  if (!fecha) return VACIO;
  return FORMATO_FECHA.format(fecha);
}

/** Formatea una fecha y hora como "22 dic 2026, 10:30 a. m.". */
export function formatearFechaHora(iso?: string | null): string {
  const fecha = parsearFecha(iso);
  if (!fecha) return VACIO;
  return FORMATO_FECHA_HORA.format(fecha);
}

/** Formatea una fecha en formato largo: "22 de diciembre de 2026". */
export function formatearFechaLarga(iso?: string | null): string {
  const fecha = parsearFecha(iso);
  if (!fecha) return VACIO;
  return FORMATO_FECHA_LARGA.format(fecha);
}

/** Formatea un número con separadores de es-HN. */
export function formatearNumero(valor: number): string {
  return FORMATO_NUMERO.format(valor);
}

/** Formatea un porcentaje con los decimales indicados. */
export function formatearPorcentaje(valor: number, decimales = 0): string {
  const formato = new Intl.NumberFormat("es-HN", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });
  return `${formato.format(valor)}%`;
}

/** Iniciales en mayúscula de las primeras `max` palabras; "?" si está vacío. */
export function iniciales(nombre: string, max = 2): string {
  const palabras = nombre.trim().split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return "?";
  return palabras
    .slice(0, Math.max(1, max))
    .map((palabra) => palabra.charAt(0).toUpperCase())
    .join("");
}

/** Nombre completo a partir de nombres y apellidos. */
export function nombreCompleto(persona: {
  nombres: string;
  apellidos: string;
}): string {
  return `${persona.nombres} ${persona.apellidos}`.trim();
}

/** Descompone una fecha ISO en partes UTC de calendario; null si es inválida. */
function partesFechaUTC(
  fechaISO: string,
): { anio: number; mes: number; dia: number } | null {
  const coincidencia = PREFIJO_FECHA.exec(fechaISO.trim());
  if (!coincidencia) return null;
  const anio = Number(coincidencia[1]);
  const mes = Number(coincidencia[2]);
  const dia = Number(coincidencia[3]);
  const prueba = new Date(Date.UTC(anio, mes - 1, dia));
  if (
    prueba.getUTCFullYear() !== anio ||
    prueba.getUTCMonth() !== mes - 1 ||
    prueba.getUTCDate() !== dia
  ) {
    return null;
  }
  return { anio, mes, dia };
}

/** Convierte a timestamp UTC de una fecha YYYY-MM-DD (aritmética de días enteros). */
function timestampUTC(fechaISO: string): number | null {
  const partes = partesFechaUTC(fechaISO);
  if (!partes) return null;
  return Date.UTC(partes.anio, partes.mes - 1, partes.dia);
}

/** Suma (o resta) días a una fecha YYYY-MM-DD usando aritmética UTC. */
export function sumarDias(fechaISO: string, dias: number): string {
  const partes = partesFechaUTC(fechaISO);
  if (!partes) return fechaISO;
  const resultado = new Date(
    Date.UTC(partes.anio, partes.mes - 1, partes.dia + dias),
  );
  const anio = resultado.getUTCFullYear();
  const mes = String(resultado.getUTCMonth() + 1).padStart(2, "0");
  const dia = String(resultado.getUTCDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

/** Días enteros desde `desdeISO` (por defecto HOY_DEMO) hasta `fechaISO`. */
export function diasHasta(fechaISO: string, desdeISO?: string): number {
  const destino = timestampUTC(fechaISO);
  const origen = timestampUTC(desdeISO ?? HOY_DEMO);
  if (destino === null || origen === null) return 0;
  return Math.round((destino - origen) / 86_400_000);
}

/** Fecha actual YYYY-MM-DD en la zona America/Tegucigalpa. */
export function hoyHonduras(): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA_HORARIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const obtener = (tipo: Intl.DateTimeFormatPartTypes) =>
    partes.find((parte) => parte.type === tipo)?.value ?? "";
  return `${obtener("year")}-${obtener("month")}-${obtener("day")}`;
}

/** Marca de tiempo ISO actual. */
export function fechaHoraAhoraISO(): string {
  return new Date().toISOString();
}

/** Años cumplidos entre la fecha de nacimiento y la fecha de referencia. */
export function edad(fechaNacimiento: string, referencia?: string): number {
  const nacimiento = partesFechaUTC(fechaNacimiento);
  const ref = partesFechaUTC(referencia ?? HOY_DEMO);
  if (!nacimiento || !ref) return 0;
  let anios = ref.anio - nacimiento.anio;
  const cumpleAunNo =
    ref.mes < nacimiento.mes ||
    (ref.mes === nacimiento.mes && ref.dia < nacimiento.dia);
  if (cumpleAunNo) anios -= 1;
  return anios;
}

/** Primer nombre de una persona. */
export function primerNombre(nombre: string): string {
  const [primero] = nombre.trim().split(/\s+/);
  return primero ?? "";
}

/** Recorta un texto y añade "…" si supera `max` caracteres. */
export function truncar(texto: string, max: number): string {
  if (texto.length <= max) return texto;
  return `${texto.slice(0, Math.max(0, max)).trimEnd()}…`;
}
