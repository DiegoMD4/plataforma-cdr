import "server-only";

import type {
  ArbolRegion,
  Equipo,
  EstadoActivo,
  EstadoEquipo,
  Iglesia,
  IglesiaGestion,
  OpcionEquipo,
  OpcionIglesia,
  Region,
  Sesion,
  Zona,
  ZonaGestion,
} from "@/lib/dominio";
import { crearClienteSupabaseServidor } from "@/lib/supabase/server";

export type OpcionZona = ZonaGestion;

interface FilaRegion {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  responsable_nombre: string | null;
  estado: EstadoActivo;
}

interface FilaZona {
  id: string;
  codigo: string;
  nombre: string;
  region_id: string;
  responsable_nombre: string | null;
  descripcion: string | null;
  estado: EstadoActivo;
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
  estado: EstadoActivo;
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
  estado: EstadoEquipo;
  observaciones: string | null;
}

interface FilaCastillista {
  id: string;
  nombres: string;
  apellidos: string;
}

function errorDeConsulta(tabla: string, mensaje: string): Error {
  return new Error(`No se pudo consultar ${tabla} en Supabase: ${mensaje}`);
}

async function consultar<T>(
  tabla: string,
  consulta: PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const { data, error } = await consulta;
  if (error) throw errorDeConsulta(tabla, error.message);
  return data ?? [];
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

async function cargarRegiones(): Promise<Region[]> {
  const supabase = await crearClienteSupabaseServidor();
  const filas = await consultar<FilaRegion>(
    "regiones",
    supabase.from("regiones").select("*").order("nombre"),
  );
  return filas.map(mapearRegion);
}

async function cargarZonas(): Promise<Zona[]> {
  const supabase = await crearClienteSupabaseServidor();
  const filas = await consultar<FilaZona>(
    "zonas",
    supabase.from("zonas").select("*").order("nombre"),
  );
  return filas.map(mapearZona);
}

async function cargarIglesias(): Promise<Iglesia[]> {
  const supabase = await crearClienteSupabaseServidor();
  const filas = await consultar<FilaIglesia>(
    "iglesias",
    supabase.from("iglesias").select("*").order("nombre"),
  );
  return filas.map(mapearIglesia);
}

async function cargarEquipos(): Promise<Equipo[]> {
  const supabase = await crearClienteSupabaseServidor();
  const filas = await consultar<FilaEquipo>(
    "equipos",
    supabase.from("equipos").select("*").order("nombre"),
  );
  return filas.map(mapearEquipo);
}

export async function listarRegiones(_sesion: Sesion): Promise<Region[]> {
  void _sesion;
  return cargarRegiones();
}

export async function listarZonas(_sesion: Sesion): Promise<ZonaGestion[]> {
  void _sesion;
  const [zonas, regiones] = await Promise.all([cargarZonas(), cargarRegiones()]);
  const regionPorId = new Map(regiones.map((region) => [region.id, region]));
  return zonas
    .map((zona) => {
      const region = regionPorId.get(zona.regionId);
      return {
        ...zona,
        regionNombre: region?.nombre ?? "",
        estadoRegion: region?.estado ?? "inactiva" as const,
      };
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

export async function listarOpcionesEquipos(
  _sesion: Sesion,
): Promise<OpcionEquipo[]> {
  void _sesion;
  const [equipos, iglesias, zonas, regiones] = await Promise.all([
    cargarEquipos(),
    cargarIglesias(),
    cargarZonas(),
    cargarRegiones(),
  ]);
  const iglesiaPorId = new Map(iglesias.map((iglesia) => [iglesia.id, iglesia]));
  const zonaPorId = new Map(zonas.map((zona) => [zona.id, zona]));
  const regionPorId = new Map(regiones.map((region) => [region.id, region]));

  return equipos
    .flatMap((equipo) => {
      const iglesia = iglesiaPorId.get(equipo.iglesiaId);
      const zona = iglesia ? zonaPorId.get(iglesia.zonaId) : undefined;
      const region = zona ? regionPorId.get(zona.regionId) : undefined;
      if (!iglesia || !zona || !region) return [];
      return [{
        id: equipo.id,
        nombre: equipo.nombre,
        codigo: equipo.codigo,
        estado: equipo.estado,
        iglesiaNombre: iglesia.nombre,
        zonaNombre: zona.nombre,
        regionNombre: region.nombre,
        estadoIglesia: iglesia.estado,
        estadoZona: zona.estado,
        estadoRegion: region.estado,
      }];
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

export async function listarIglesiasEnAlcance(
  _sesion: Sesion,
): Promise<OpcionIglesia[]> {
  void _sesion;
  const [iglesias, zonas, regiones] = await Promise.all([
    cargarIglesias(),
    cargarZonas(),
    cargarRegiones(),
  ]);
  const zonaPorId = new Map(zonas.map((zona) => [zona.id, zona]));
  const regionPorId = new Map(regiones.map((region) => [region.id, region]));

  return iglesias
    .flatMap((iglesia) => {
      const zona = zonaPorId.get(iglesia.zonaId);
      const region = zona ? regionPorId.get(zona.regionId) : undefined;
      if (!zona || !region) return [];
      return [{
        id: iglesia.id,
        nombre: iglesia.nombre,
        codigo: iglesia.codigo,
        zonaId: zona.id,
        zonaNombre: zona.nombre,
        regionId: region.id,
        regionNombre: region.nombre,
        estado: iglesia.estado,
        estadoZona: zona.estado,
        estadoRegion: region.estado,
      }];
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

/** Iglesias con su zona y región para la gestión de la estructura. */
export async function listarIglesiasGestion(
  _sesion: Sesion,
): Promise<IglesiaGestion[]> {
  void _sesion;
  const [iglesias, zonas, regiones] = await Promise.all([
    cargarIglesias(),
    cargarZonas(),
    cargarRegiones(),
  ]);
  const zonaPorId = new Map(zonas.map((zona) => [zona.id, zona]));
  const regionPorId = new Map(regiones.map((region) => [region.id, region]));

  return iglesias
    .flatMap((iglesia) => {
      const zona = zonaPorId.get(iglesia.zonaId);
      const region = zona ? regionPorId.get(zona.regionId) : undefined;
      if (!zona || !region) return [];
      return [{
        ...iglesia,
        zonaNombre: zona.nombre,
        regionId: region.id,
        regionNombre: region.nombre,
        estadoZona: zona.estado,
        estadoRegion: region.estado,
      }];
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

/** Árbol organizativo armado con las filas visibles bajo las políticas RLS. */
export async function listarEstructura(_sesion: Sesion): Promise<ArbolRegion[]> {
  void _sesion;
  const supabase = await crearClienteSupabaseServidor();
  const [regiones, zonas, iglesias, equipos, castillistas] = await Promise.all([
    consultar<FilaRegion>("regiones", supabase.from("regiones").select("*")),
    consultar<FilaZona>("zonas", supabase.from("zonas").select("*")),
    consultar<FilaIglesia>("iglesias", supabase.from("iglesias").select("*")),
    consultar<FilaEquipo>("equipos", supabase.from("equipos").select("*")),
    consultar<FilaCastillista>(
      "castillistas",
      supabase.from("castillistas").select("id,nombres,apellidos"),
    ),
  ]);

  const regionesDominio = regiones.map(mapearRegion);
  const zonasDominio = zonas.map(mapearZona);
  const iglesiasDominio = iglesias.map(mapearIglesia);
  const equiposDominio = equipos.map(mapearEquipo);
  const lideres = new Map(
    castillistas.map((castillista) => [
      castillista.id,
      `${castillista.nombres} ${castillista.apellidos}`,
    ]),
  );
  const arbol: ArbolRegion[] = [];

  for (const region of regionesDominio) {
    const zonasArbol = zonasDominio
      .filter((zona) => zona.regionId === region.id)
      .map((zona) => {
        const iglesiasArbol = iglesiasDominio
          .filter((iglesia) => iglesia.zonaId === zona.id)
          .map((iglesia) => {
            const equiposIglesia = equiposDominio
              .filter((equipo) => equipo.iglesiaId === iglesia.id)
              .map((equipo) => ({
                id: equipo.id,
                nombre: equipo.nombre,
                codigo: equipo.codigo,
                estado: equipo.estado,
                liderNombre: equipo.liderId
                  ? lideres.get(equipo.liderId) ?? "Sin asignar"
                  : "Sin asignar",
              }));
            return { iglesia, equipos: equiposIglesia };
          });
        return { zona, iglesias: iglesiasArbol };
      });

    arbol.push({
      region,
      zonas: zonasArbol,
      totalZonas: zonasArbol.length,
      totalIglesias: zonasArbol.reduce((total, zona) => total + zona.iglesias.length, 0),
      totalEquipos: zonasArbol.reduce(
        (total, zona) => total + zona.iglesias.reduce((suma, iglesia) => suma + iglesia.equipos.length, 0),
        0,
      ),
    });
  }

  return arbol;
}
