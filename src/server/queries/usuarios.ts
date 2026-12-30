import "server-only";

import type {
  EstadoUsuarioFiltro,
  FiltrosUsuarios,
  OpcionAmbitoUsuario,
  Rol,
  UsuarioAdministrable,
} from "@/lib/dominio";
import { crearClienteSupabaseAdmin } from "@/lib/supabase/admin";

function estadoDeUsuario(usuario: UsuarioAdministrable): EstadoUsuarioFiltro {
  if (usuario.eliminadoLogico) return "eliminado";
  if (usuario.activo) return "activo";
  return usuario.rol ? "inactivo" : "pendiente";
}

interface FilaUsuarioAdministrable {
  id: string;
  nombre: string;
  email: string;
  rol: string | null;
  titulo: string;
  descripcion: string;
  region_id: string | null;
  zona_id: string | null;
  equipo_id: string | null;
  activo: boolean;
  eliminado_logico: boolean;
  created_at: string;
}

const COLUMNAS_USUARIO_ADMINISTRABLE =
  "id,nombre,email,rol,titulo,descripcion,region_id,zona_id,equipo_id,activo,eliminado_logico,created_at";

function mapearUsuarioAdministrable(
  fila: FilaUsuarioAdministrable,
): UsuarioAdministrable {
  return {
    id: fila.id,
    nombre: fila.nombre,
    email: fila.email,
    rol: fila.rol as Rol | null,
    titulo: fila.titulo,
    descripcion: fila.descripcion,
    regionId: fila.region_id,
    zonaId: fila.zona_id,
    equipoId: fila.equipo_id,
    activo: fila.activo,
    eliminadoLogico: fila.eliminado_logico,
    creadoEn: fila.created_at,
  };
}

export async function obtenerUsuarioAdministrable(
  usuarioId: string,
): Promise<UsuarioAdministrable | null> {
  const admin = crearClienteSupabaseAdmin();
  const { data, error } = await admin
    .from("usuarios")
    .select(COLUMNAS_USUARIO_ADMINISTRABLE)
    .eq("id", usuarioId)
    .maybeSingle();
  if (error) {
    throw new Error(`No se pudo cargar el usuario: ${error.message}`);
  }
  if (!data) return null;
  return mapearUsuarioAdministrable(data as FilaUsuarioAdministrable);
}

export async function listarUsuariosAdministrables(
  filtros: FiltrosUsuarios = {},
) {
  const admin = crearClienteSupabaseAdmin();
  const [usuarios, regiones, zonas, equipos, iglesias] = await Promise.all([
    admin
      .from("usuarios")
      .select(COLUMNAS_USUARIO_ADMINISTRABLE)
      .order("nombre"),
    admin.from("regiones").select("id,codigo,nombre,estado").order("nombre"),
    admin.from("zonas").select("id,codigo,nombre,region_id,estado").order("nombre"),
    admin.from("equipos").select("id,codigo,nombre,iglesia_id,estado").order("nombre"),
    admin.from("iglesias").select("id,zona_id,estado"),
  ]);

  const error = usuarios.error ?? regiones.error ?? zonas.error ?? equipos.error ?? iglesias.error;
  if (error) throw new Error(`No se pudieron cargar los usuarios: ${error.message}`);

  const estadoRegionPorId = new Map(
    (regiones.data ?? []).map((fila) => [fila.id, fila.estado]),
  );
  const zonaCrudaPorId = new Map(
    (zonas.data ?? []).map((fila) => [fila.id, fila]),
  );
  const iglesiaPorId = new Map(
    (iglesias.data ?? []).map((fila) => [fila.id, fila]),
  );

  const todos: UsuarioAdministrable[] = (
    usuarios.data as FilaUsuarioAdministrable[] | null ?? []
  ).map(mapearUsuarioAdministrable);

  const q = filtros.q?.trim().toLocaleLowerCase("es-HN") ?? "";
  const usuariosFiltrados = todos.filter((usuario) => {
    if (filtros.rol === "sin_rol") {
      if (usuario.rol !== null) return false;
    } else if (filtros.rol && usuario.rol !== filtros.rol) {
      return false;
    }
    if (filtros.estado && estadoDeUsuario(usuario) !== filtros.estado) {
      return false;
    }
    if (q) {
      const texto = `${usuario.nombre} ${usuario.email}`.toLocaleLowerCase("es-HN");
      if (!texto.includes(q)) return false;
    }
    return true;
  });

  return {
    usuarios: usuariosFiltrados,
    totales: {
      total: todos.length,
      activos: todos.filter((usuario) => usuario.activo).length,
      pendientes: todos.filter(
        (usuario) => !usuario.eliminadoLogico && !usuario.rol,
      ).length,
      eliminados: todos.filter((usuario) => usuario.eliminadoLogico).length,
    },
    regiones: (regiones.data ?? []).map((fila) => ({
      id: fila.id,
      codigo: fila.codigo,
      nombre: fila.nombre,
      estado: fila.estado as OpcionAmbitoUsuario["estado"],
    })) satisfies OpcionAmbitoUsuario[],
    zonas: (zonas.data ?? []).map((fila) => ({
      id: fila.id,
      codigo: fila.codigo,
      nombre: fila.nombre,
      padreId: fila.region_id,
      estado: fila.estado as OpcionAmbitoUsuario["estado"],
      estadoRegion: (estadoRegionPorId.get(fila.region_id) ?? "inactiva") as OpcionAmbitoUsuario["estadoRegion"],
    })) satisfies OpcionAmbitoUsuario[],
    equipos: (equipos.data ?? []).map((fila) => {
      const iglesia = iglesiaPorId.get(fila.iglesia_id);
      const zona = iglesia ? zonaCrudaPorId.get(iglesia.zona_id) : undefined;
      const estadoRegion = zona
        ? estadoRegionPorId.get(zona.region_id) ?? "inactiva"
        : "inactiva";
      return {
        id: fila.id,
        codigo: fila.codigo,
        nombre: fila.nombre,
        estado: fila.estado as OpcionAmbitoUsuario["estado"],
        estadoIglesia: (iglesia?.estado ?? "inactiva") as OpcionAmbitoUsuario["estadoIglesia"],
        estadoZona: (zona?.estado ?? "inactiva") as OpcionAmbitoUsuario["estadoZona"],
        estadoRegion: estadoRegion as OpcionAmbitoUsuario["estadoRegion"],
      };
    }) satisfies OpcionAmbitoUsuario[],
  };
}
