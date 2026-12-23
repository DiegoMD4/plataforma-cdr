import "server-only";

import type {
  Cargo,
  Castillista,
  CastillistaDetalle,
  CastillistaResumen,
  Equipo,
  FiltrosCastillistas,
  HistorialPertenencia,
  Iglesia,
  MiembroEquipo,
  Region,
  Sesion,
  Zona,
} from "@/lib/dominio";
import { crearClienteSupabaseServidor } from "@/lib/supabase/server";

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
  estado: Castillista["estado"];
}

interface FilaMiembro {
  id: string;
  castillista_id: string;
  equipo_id: string;
  cargo_id: string;
  fecha_ingreso: string;
  fecha_salida: string | null;
}

interface FilaCargo {
  id: string;
  codigo: string;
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

interface DatosCastillistas {
  castillistas: Castillista[];
  miembros: MiembroEquipo[];
  equipos: Equipo[];
  iglesias: Iglesia[];
  zonas: Zona[];
  regiones: Region[];
}

function errorDeConsulta(tabla: string, mensaje: string): Error {
  return new Error(`No se pudo consultar ${tabla} en Supabase: ${mensaje}`);
}

function mapearCastillista(fila: FilaCastillista): Castillista {
  return {
    id: fila.id,
    codigo: fila.codigo,
    nombres: fila.nombres,
    apellidos: fila.apellidos,
    fechaNacimiento: fila.fecha_nacimiento ?? "",
    // Los registros creados por el formulario siempre incluyen sexo. El
    // fallback mantiene compatibilidad si hay registros antiguos incompletos.
    sexo: fila.sexo ?? "M",
    telefono: fila.telefono,
    email: fila.email,
    departamento: fila.departamento,
    municipio: fila.municipio,
    direccion: fila.direccion,
    fechaIngreso: fila.fecha_ingreso,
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

async function cargarDatos(sesion: Sesion): Promise<DatosCastillistas> {
  // sesion forma parte de la firma pública del query. El cliente SSR adjunta
  // su token y RLS aplica el ámbito; no se confía en IDs de perfil enviados.
  void sesion;
  const supabase = await crearClienteSupabaseServidor();
  const [castillistas, miembros, cargos, equipos, iglesias, zonas, regiones] =
    await Promise.all([
      supabase.from("castillistas").select("*").returns<FilaCastillista[]>(),
      supabase.from("equipo_miembros").select("*").returns<FilaMiembro[]>(),
      supabase.from("cargos").select("id,codigo").returns<FilaCargo[]>(),
      supabase.from("equipos").select("*").returns<FilaEquipo[]>(),
      supabase.from("iglesias").select("*").returns<FilaIglesia[]>(),
      supabase.from("zonas").select("*").returns<FilaZona[]>(),
      supabase.from("regiones").select("*").returns<FilaRegion[]>(),
    ]);

  if (castillistas.error) throw errorDeConsulta("castillistas", castillistas.error.message);
  if (miembros.error) throw errorDeConsulta("equipo_miembros", miembros.error.message);
  if (cargos.error) throw errorDeConsulta("cargos", cargos.error.message);
  if (equipos.error) throw errorDeConsulta("equipos", equipos.error.message);
  if (iglesias.error) throw errorDeConsulta("iglesias", iglesias.error.message);
  if (zonas.error) throw errorDeConsulta("zonas", zonas.error.message);
  if (regiones.error) throw errorDeConsulta("regiones", regiones.error.message);

  const cargosPorId = new Map(cargos.data.map((cargo) => [cargo.id, cargo.codigo as Cargo]));
  const miembrosDominio: MiembroEquipo[] = miembros.data.map((fila) => {
    const cargo = cargosPorId.get(fila.cargo_id);
    if (!cargo) throw errorDeConsulta("cargos", `no se encontró el cargo ${fila.cargo_id}`);
    return {
      id: fila.id,
      castillistaId: fila.castillista_id,
      equipoId: fila.equipo_id,
      cargo,
      fechaIngreso: fila.fecha_ingreso,
      fechaSalida: fila.fecha_salida ?? undefined,
    };
  });

  return {
    castillistas: castillistas.data.map(mapearCastillista),
    miembros: miembrosDominio,
    equipos: equipos.data.map(mapearEquipo),
    iglesias: iglesias.data.map(mapearIglesia),
    zonas: zonas.data.map(mapearZona),
    regiones: regiones.data.map(mapearRegion),
  };
}

function miembroActual(miembros: readonly MiembroEquipo[], castillistaId: string) {
  return miembros.find(
    (miembro) => miembro.castillistaId === castillistaId && !miembro.fechaSalida,
  );
}

function contextoEquipo(equipoId: string, datos: DatosCastillistas) {
  const equipo = datos.equipos.find((item) => item.id === equipoId);
  const iglesia = equipo
    ? datos.iglesias.find((item) => item.id === equipo.iglesiaId)
    : undefined;
  const zona = iglesia ? datos.zonas.find((item) => item.id === iglesia.zonaId) : undefined;
  const region = zona ? datos.regiones.find((item) => item.id === zona.regionId) : undefined;
  return equipo && iglesia && zona && region ? { equipo, iglesia, zona, region } : null;
}

export async function listarCastillistas(
  sesion: Sesion,
  filtros: FiltrosCastillistas = {},
): Promise<CastillistaResumen[]> {
  const datos = await cargarDatos(sesion);
  const q = filtros.q?.trim().toLocaleLowerCase("es-HN") ?? "";
  const resultados: CastillistaResumen[] = [];

  for (const castillista of datos.castillistas) {
    const actual = miembroActual(datos.miembros, castillista.id);
    if (!actual) continue;
    if (filtros.equipoId && actual.equipoId !== filtros.equipoId) continue;
    if (filtros.cargo && actual.cargo !== filtros.cargo) continue;
    if (filtros.estado && castillista.estado !== filtros.estado) continue;

    const contexto = contextoEquipo(actual.equipoId, datos);
    if (!contexto) continue;

    if (q) {
      const texto = [
        castillista.nombres,
        castillista.apellidos,
        castillista.codigo,
        castillista.email,
        castillista.telefono,
        contexto.equipo.nombre,
      ].join(" ").toLocaleLowerCase("es-HN");
      if (!texto.includes(q)) continue;
    }

    resultados.push({
      castillista,
      equipo: contexto.equipo,
      iglesia: contexto.iglesia,
      zona: contexto.zona,
      region: contexto.region,
      cargo: actual.cargo,
      fechaIngresoEquipo: actual.fechaIngreso,
    });
  }

  return resultados.sort((a, b) =>
    `${a.castillista.apellidos} ${a.castillista.nombres}`.localeCompare(
      `${b.castillista.apellidos} ${b.castillista.nombres}`,
      "es",
    ),
  );
}

export async function obtenerCastillista(
  sesion: Sesion,
  castillistaId: string,
): Promise<CastillistaDetalle | null> {
  const datos = await cargarDatos(sesion);
  const castillista = datos.castillistas.find((item) => item.id === castillistaId);
  if (!castillista) return null;

  const membresias = datos.miembros
    .filter((miembro) => miembro.castillistaId === castillistaId)
    .sort((a, b) => b.fechaIngreso.localeCompare(a.fechaIngreso));
  const referencia = miembroActual(membresias, castillistaId) ?? membresias[0];
  if (!referencia) return null;

  const historial: HistorialPertenencia[] = [];
  for (const miembro of membresias) {
    const contexto = contextoEquipo(miembro.equipoId, datos);
    if (!contexto) continue;
    historial.push({ miembro, ...contexto });
  }

  const contextoActual = contextoEquipo(referencia.equipoId, datos);
  if (!contextoActual) return null;

  return {
    castillista,
    equipo: contextoActual.equipo,
    iglesia: contextoActual.iglesia,
    zona: contextoActual.zona,
    region: contextoActual.region,
    cargo: referencia.cargo,
    fechaIngresoEquipo: referencia.fechaIngreso,
    historial,
  };
}
