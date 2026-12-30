import "server-only";

import type { EstadoActivo, EstadoEquipo } from "@/lib/dominio";
import {
  esEstadoSeleccionable,
  motivoNoOperativo,
  type MotivoNoOperativo,
} from "@/lib/seleccion";
import { crearClienteSupabaseAdmin } from "@/lib/supabase/admin";

interface FilaRegionEstado {
  id: string;
  estado: EstadoActivo;
}

interface FilaZonaCadena {
  id: string;
  region_id: string;
  estado: EstadoActivo;
}

interface FilaIglesiaCadena {
  id: string;
  zona_id: string;
  estado: EstadoActivo;
}

interface FilaEquipoCadena {
  id: string;
  iglesia_id: string;
  estado: EstadoEquipo;
}

function falloConsulta(tabla: string, mensaje: string): Error {
  return new Error(`No se pudo consultar ${tabla} en Supabase: ${mensaje}`);
}

async function cargarRegionEstado(regionId: string): Promise<FilaRegionEstado | null> {
  const admin = crearClienteSupabaseAdmin();
  const { data, error } = await admin
    .from("regiones")
    .select("id,estado")
    .eq("id", regionId)
    .maybeSingle<FilaRegionEstado>();
  if (error) throw falloConsulta("regiones", error.message);
  return data;
}

async function cargarZonaCadena(zonaId: string): Promise<FilaZonaCadena | null> {
  const admin = crearClienteSupabaseAdmin();
  const { data, error } = await admin
    .from("zonas")
    .select("id,region_id,estado")
    .eq("id", zonaId)
    .maybeSingle<FilaZonaCadena>();
  if (error) throw falloConsulta("zonas", error.message);
  return data;
}

async function cargarIglesiaCadena(iglesiaId: string): Promise<FilaIglesiaCadena | null> {
  const admin = crearClienteSupabaseAdmin();
  const { data, error } = await admin
    .from("iglesias")
    .select("id,zona_id,estado")
    .eq("id", iglesiaId)
    .maybeSingle<FilaIglesiaCadena>();
  if (error) throw falloConsulta("iglesias", error.message);
  return data;
}

async function cargarEquipoCadena(equipoId: string): Promise<FilaEquipoCadena | null> {
  const admin = crearClienteSupabaseAdmin();
  const { data, error } = await admin
    .from("equipos")
    .select("id,iglesia_id,estado")
    .eq("id", equipoId)
    .maybeSingle<FilaEquipoCadena>();
  if (error) throw falloConsulta("equipos", error.message);
  return data;
}

/** Devuelve la cadena iglesia → zona → región, o null si falta algún eslabón. */
async function cargarCadenaIglesia(
  iglesiaId: string,
): Promise<{ iglesia: EstadoActivo; zona: EstadoActivo; region: EstadoActivo } | null> {
  const iglesia = await cargarIglesiaCadena(iglesiaId);
  if (!iglesia) return null;
  if (iglesia.estado !== "activa") {
    return { iglesia: iglesia.estado, zona: "inactiva", region: "inactiva" };
  }
  const zona = await cargarZonaCadena(iglesia.zona_id);
  if (!zona) return null;
  if (zona.estado !== "activa") {
    return { iglesia: iglesia.estado, zona: zona.estado, region: "inactiva" };
  }
  const region = await cargarRegionEstado(zona.region_id);
  if (!region) return null;
  return { iglesia: iglesia.estado, zona: zona.estado, region: region.estado };
}

export async function obtenerMotivoRegion(
  regionId: string,
): Promise<MotivoNoOperativo | null> {
  const region = await cargarRegionEstado(regionId);
  if (!region) return null;
  return motivoNoOperativo({ region: region.estado });
}

export async function obtenerMotivoCadenaZona(
  zonaId: string,
): Promise<MotivoNoOperativo | null> {
  const zona = await cargarZonaCadena(zonaId);
  if (!zona) return null;
  if (zona.estado !== "activa") return "zona_inactiva";
  const region = await cargarRegionEstado(zona.region_id);
  if (!region) return null;
  return motivoNoOperativo({ zona: zona.estado, region: region.estado });
}

export async function obtenerMotivoCadenaIglesia(
  iglesiaId: string,
): Promise<MotivoNoOperativo | null> {
  const cadena = await cargarCadenaIglesia(iglesiaId);
  if (!cadena) return null;
  return motivoNoOperativo({
    iglesia: cadena.iglesia,
    zona: cadena.zona,
    region: cadena.region,
  });
}

export async function obtenerMotivoEquipo(
  equipoId: string,
): Promise<MotivoNoOperativo | null> {
  const equipo = await cargarEquipoCadena(equipoId);
  if (!equipo) return null;
  if (!esEstadoSeleccionable(equipo.estado)) return "equipo_inactivo";
  const cadena = await cargarCadenaIglesia(equipo.iglesia_id);
  if (!cadena) return null;
  return motivoNoOperativo({
    equipo: equipo.estado,
    iglesia: cadena.iglesia,
    zona: cadena.zona,
    region: cadena.region,
  });
}

/** Valida la región solo cuando una zona cambia de región. */
export async function obtenerMotivoReasignacionZona(
  zonaId: string,
  regionIdDestino: string,
): Promise<MotivoNoOperativo | null> {
  const zona = await cargarZonaCadena(zonaId);
  if (!zona) return null;
  if (zona.region_id === regionIdDestino) return null;
  return obtenerMotivoRegion(regionIdDestino);
}

/** Valida la cadena de la zona solo cuando una iglesia cambia de zona. */
export async function obtenerMotivoReasignacionIglesia(
  iglesiaId: string,
  zonaIdDestino: string,
): Promise<MotivoNoOperativo | null> {
  const iglesia = await cargarIglesiaCadena(iglesiaId);
  if (!iglesia) return null;
  if (iglesia.zona_id === zonaIdDestino) return null;
  return obtenerMotivoCadenaZona(zonaIdDestino);
}

/** Valida la cadena de la iglesia solo cuando un equipo cambia de iglesia. */
export async function obtenerMotivoReasignacionEquipo(
  equipoId: string,
  iglesiaIdDestino: string,
): Promise<MotivoNoOperativo | null> {
  const equipo = await cargarEquipoCadena(equipoId);
  if (!equipo) return null;
  if (equipo.iglesia_id === iglesiaIdDestino) return null;
  return obtenerMotivoCadenaIglesia(iglesiaIdDestino);
}

/** Motivo de no operatividad del equipo dueño de un reporte. */
export async function obtenerMotivoEquipoDeReporte(
  reporteId: string,
): Promise<MotivoNoOperativo | null> {
  const admin = crearClienteSupabaseAdmin();
  const { data, error } = await admin
    .from("reportes")
    .select("equipo_id")
    .eq("id", reporteId)
    .maybeSingle<{ equipo_id: string }>();
  if (error) throw falloConsulta("reportes", error.message);
  if (!data) return null;
  return obtenerMotivoEquipo(data.equipo_id);
}
