import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CampoSelect, CampoTexto, type OpcionSelect } from "@/components/forms/campos";
import { TablaUsuarios } from "@/components/usuarios/TablaUsuarios";
import { estilosBoton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Paginacion } from "@/components/ui/pagination";
import { PageHeader } from "@/components/ui/page-header";
import type { EstadoUsuarioFiltro, FiltrosUsuarios, Rol } from "@/lib/dominio";
import { ETIQUETAS_ROL } from "@/lib/etiquetas";
import { formatearNumero } from "@/lib/formato";
import { requerirSesion } from "@/server/auth";
import { esAdminNacional } from "@/server/authz";
import { activarUsuario, actualizarPerfilUsuario, borrarUsuarioDefinitivamente, eliminarUsuarioLogicamente } from "@/server/actions/usuarios";
import { listarUsuariosAdministrables } from "@/server/queries/usuarios";

export const metadata: Metadata = { title: "Gestión de usuarios" };

const ROLES_GESTIONABLES: readonly Rol[] = [
  "admin_nacional",
  "admin_regional",
  "admin_zonal",
  "lider_equipo",
  "supervisor_nacional",
];

const ESTADOS_USUARIO: readonly EstadoUsuarioFiltro[] = [
  "activo",
  "inactivo",
  "pendiente",
  "eliminado",
];

const OPCIONES_ROL: readonly OpcionSelect[] = [
  ...ROLES_GESTIONABLES.map((rol) => ({
    valor: rol,
    etiqueta: ETIQUETAS_ROL[rol],
  })),
  { valor: "sin_rol", etiqueta: "Pendiente de rol" },
];

const OPCIONES_ESTADO: readonly OpcionSelect[] = [
  { valor: "activo", etiqueta: "Activo" },
  { valor: "inactivo", etiqueta: "Inactivo" },
  { valor: "pendiente", etiqueta: "Pendiente de rol" },
  { valor: "eliminado", etiqueta: "Eliminado lógicamente" },
];

const USUARIOS_POR_PAGINA = 10;

type ParametrosBusqueda = Record<string, string | string[] | undefined>;

function primerValor(valor: string | string[] | undefined): string {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return texto?.trim() ?? "";
}

function esRolGestionable(valor: string): valor is Rol {
  return (ROLES_GESTIONABLES as readonly string[]).includes(valor);
}

function esEstadoUsuario(valor: string): valor is EstadoUsuarioFiltro {
  return (ESTADOS_USUARIO as readonly string[]).includes(valor);
}

function parsearPagina(valor: string): number {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : 1;
}

export default async function UsuariosPage({
  searchParams,
}: {
  searchParams: Promise<ParametrosBusqueda>;
}) {
  const sesion = await requerirSesion();
  if (!esAdminNacional(sesion.usuario)) notFound();

  const params = await searchParams;

  const q = primerValor(params.q);
  const rolRaw = primerValor(params.rol);
  const rolSeleccionado: Rol | "sin_rol" | "" =
    rolRaw === "sin_rol" || esRolGestionable(rolRaw) ? rolRaw : "";
  const estadoRaw = primerValor(params.estado);
  const estadoSeleccionado: EstadoUsuarioFiltro | "" = esEstadoUsuario(
    estadoRaw,
  )
    ? estadoRaw
    : "";

  const filtros: FiltrosUsuarios = {
    q: q || undefined,
    rol: rolSeleccionado || undefined,
    estado: estadoSeleccionado || undefined,
  };
  const hayFiltros = Boolean(q || rolSeleccionado || estadoSeleccionado);

  const datos = await listarUsuariosAdministrables(filtros);
  const totalResultados = datos.usuarios.length;
  const totalPaginas = Math.max(
    1,
    Math.ceil(totalResultados / USUARIOS_POR_PAGINA),
  );
  const paginaActual = Math.min(
    parsearPagina(primerValor(params.pagina)),
    totalPaginas,
  );
  const inicio =
    totalResultados === 0
      ? 0
      : (paginaActual - 1) * USUARIOS_POR_PAGINA + 1;
  const fin = Math.min(
    paginaActual * USUARIOS_POR_PAGINA,
    totalResultados,
  );
  const usuariosPagina = datos.usuarios.slice(
    (paginaActual - 1) * USUARIOS_POR_PAGINA,
    paginaActual * USUARIOS_POR_PAGINA,
  );

  function crearHrefPagina(pagina: number): string {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (rolSeleccionado) query.set("rol", rolSeleccionado);
    if (estadoSeleccionado) query.set("estado", estadoSeleccionado);
    if (pagina > 1) query.set("pagina", String(pagina));
    const cadena = query.toString();
    return cadena ? `/usuarios?${cadena}` : "/usuarios";
  }

  return (
    <div className="space-y-6">
      <PageHeader titulo="Gestión de usuarios" />

      <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm text-slate-600">
        <p>
          <span className="font-semibold tabular-nums text-navy-950">{formatearNumero(datos.totales.activos)}</span>{" "}
          {datos.totales.activos === 1 ? "usuario activo" : "usuarios activos"}
        </p>
        <p>
          <span className="font-semibold tabular-nums text-navy-950">{formatearNumero(datos.totales.pendientes)}</span>{" "}
          {datos.totales.pendientes === 1 ? "pendiente de rol" : "pendientes de rol"}
        </p>
        <p>
          <span className="font-semibold tabular-nums text-navy-950">{formatearNumero(datos.totales.eliminados)}</span>{" "}
          {datos.totales.eliminados === 1 ? "eliminado lógicamente" : "eliminados lógicamente"}
        </p>
      </div>

      <Card className="p-5">
        <form
          method="get"
          action="/usuarios"
          role="search"
          aria-label="Filtrar usuarios"
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <CampoTexto
              nombre="q"
              etiqueta="Buscar"
              type="search"
              placeholder="Nombre o correo electrónico"
              defaultValue={q}
              className="sm:col-span-2"
            />
            <CampoSelect
              nombre="rol"
              etiqueta="Rol"
              placeholder="Todos los roles"
              opciones={OPCIONES_ROL}
              defaultValue={rolSeleccionado}
            />
            <CampoSelect
              nombre="estado"
              etiqueta="Estado"
              placeholder="Todos los estados"
              opciones={OPCIONES_ESTADO}
              defaultValue={estadoSeleccionado}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className={estilosBoton({ variante: "primary" })}>
              Aplicar filtros
            </button>
            <Link href="/usuarios" className={estilosBoton({ variante: "secondary" })}>
              Limpiar
            </Link>
          </div>
        </form>
      </Card>

      {totalResultados === 0 ? (
        <EmptyState
          titulo={
            hayFiltros
              ? "Sin usuarios para estos filtros"
              : "Todavía no hay usuarios registrados"
          }
          descripcion={
            hayFiltros
              ? "Ninguna cuenta coincide con la búsqueda, el rol o el estado seleccionados. Ajusta los filtros o límpialos para ver todas las cuentas."
              : "Cuando se registren nuevas cuentas aparecerán en este listado para asignarles rol y ámbito."
          }
          accion={
            hayFiltros ? (
              <Link href="/usuarios" className={estilosBoton({ variante: "secondary" })}>
                Limpiar filtros
              </Link>
            ) : undefined
          }
        />
      ) : (
        <section aria-label="Resultados" className="space-y-3">
          <p className="text-sm text-slate-600" role="status">
            Mostrando{" "}
            <span className="font-semibold tabular-nums text-navy-950">
              {formatearNumero(inicio)}–{formatearNumero(fin)}
            </span>{" "}
            de{" "}
            <span className="font-semibold tabular-nums text-navy-950">
              {formatearNumero(totalResultados)}
            </span>{" "}
            {totalResultados === 1 ? "usuario" : "usuarios"}
            {hayFiltros
              ? ` que coinciden con los filtros (de ${formatearNumero(datos.totales.total)} en total).`
              : " registrados."}
          </p>

          <TablaUsuarios
            usuarios={usuariosPagina}
            regiones={datos.regiones}
            zonas={datos.zonas}
            equipos={datos.equipos}
            roles={ROLES_GESTIONABLES}
            usuarioActualId={sesion.usuario.id}
            acciones={{
              actualizar: actualizarPerfilUsuario,
              activar: activarUsuario,
              eliminarLogicamente: eliminarUsuarioLogicamente,
              borrarDefinitivamente: borrarUsuarioDefinitivamente,
            }}
          />

          {totalPaginas > 1 ? (
            <Paginacion
              paginaActual={paginaActual}
              totalPaginas={totalPaginas}
              crearHref={crearHrefPagina}
              etiqueta="Paginación de usuarios"
            />
          ) : null}
        </section>
      )}
    </div>
  );
}
