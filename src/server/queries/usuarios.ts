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

export async function listarUsuariosAdministrables(
  filtros: FiltrosUsuarios = {},
) {
  const admin = crearClienteSupabaseAdmin();
  const [usuarios, regiones, zonas, equipos] = await Promise.all([
    admin
      .from("usuarios")
      .select(
        "id,nombre,email,rol,titulo,descripcion,region_id,zona_id,equipo_id,activo,eliminado_logico,created_at",
      )
      .order("nombre"),
    admin.from("regiones").select("id,codigo,nombre").order("nombre"),
    admin.from("zonas").select("id,codigo,nombre,region_id").order("nombre"),
    admin.from("equipos").select("id,codigo,nombre").order("nombre"),
  ]);

  const error = usuarios.error ?? regiones.error ?? zonas.error ?? equipos.error;
  if (error) throw new Error(`No se pudieron cargar los usuarios: ${error.message}`);

  const todos: UsuarioAdministrable[] = (usuarios.data ?? []).map((fila) => ({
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
  }));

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
    })) satisfies OpcionAmbitoUsuario[],
    zonas: (zonas.data ?? []).map((fila) => ({
      id: fila.id,
      codigo: fila.codigo,
      nombre: fila.nombre,
      padreId: fila.region_id,
    })) satisfies OpcionAmbitoUsuario[],
    equipos: (equipos.data ?? []).map((fila) => ({
      id: fila.id,
      codigo: fila.codigo,
      nombre: fila.nombre,
    })) satisfies OpcionAmbitoUsuario[],
  };
}
