import type { Metadata } from "next";
import Link from "next/link";
import {
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";

import { TablaEquipos } from "@/components/equipos/tabla-equipos";
import { CampoSelect, CampoTexto } from "@/components/forms/campos";
import { estilosBoton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Paginacion } from "@/components/ui/pagination";
import type {
  Calificacion,
  EstadoEquipo,
  FiltrosEquipos,
  OpcionIglesia,
} from "@/lib/dominio";
import {
  ESTADOS_EQUIPO,
  ETIQUETAS_CALIFICACION,
  ETIQUETAS_ESTADO_EQUIPO,
} from "@/lib/etiquetas";
import { formatearNumero } from "@/lib/formato";
import { sufijoEstadoOpcion } from "@/lib/seleccion";
import { hrefPagina, paginaValida, REGISTROS_POR_PAGINA } from "@/lib/paginacion";
import { requerirSesion } from "@/server/auth";
import { puedeCrearEquipos, puedeEditarEquipos } from "@/server/authz";
import { listarEquipos } from "@/server/queries/equipos";
import {
  listarIglesiasEnAlcance,
  listarRegiones,
  listarZonas,
} from "@/server/queries/organizacion";

export const metadata: Metadata = {
  title: "Equipos CDR",
};

const CALIFICACIONES_FILTRO: readonly (Calificacion | "sin")[] = [
  "A",
  "B",
  "C",
  "D",
  "E",
  "sin",
];

function esCalificacionFiltro(valor: string): valor is Calificacion | "sin" {
  return (CALIFICACIONES_FILTRO as readonly string[]).includes(valor);
}

function esEstadoEquipo(valor: string): valor is EstadoEquipo {
  return (ESTADOS_EQUIPO as readonly string[]).includes(valor);
}

function primerValor(valor: string | string[] | undefined): string {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return texto?.trim() ?? "";
}

export default async function EquiposPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sesion = await requerirSesion();
  const { usuario } = sesion;
  const params = await searchParams;

  const q = primerValor(params.q);
  const regionIdRaw = primerValor(params.regionId);
  const zonaIdRaw = primerValor(params.zonaId);
  const estadoRaw = primerValor(params.estado);
  const calificacionRaw = primerValor(params.calificacion);

  const puedeEditar = puedeEditarEquipos(usuario);
  const [regiones, zonas, iglesias] = await Promise.all([
    listarRegiones(sesion),
    listarZonas(sesion),
    puedeEditar
      ? listarIglesiasEnAlcance(sesion)
      : Promise.resolve<OpcionIglesia[]>([]),
  ]);

  const regionSeleccionada = regiones.some((region) => region.id === regionIdRaw)
    ? regionIdRaw
    : "";
  const zonaSeleccionada = zonas.some((zona) => zona.id === zonaIdRaw)
    ? zonaIdRaw
    : "";
  const estadoSeleccionado: EstadoEquipo | "" = esEstadoEquipo(estadoRaw)
    ? estadoRaw
    : "";
  const calificacionSeleccionada: Calificacion | "sin" | "" =
    esCalificacionFiltro(calificacionRaw) ? calificacionRaw : "";

  const filtros: FiltrosEquipos = {
    q: q || undefined,
    regionId: regionSeleccionada || undefined,
    zonaId: zonaSeleccionada || undefined,
    estado: estadoSeleccionado || undefined,
    calificacion: calificacionSeleccionada || undefined,
  };

  const equipos = await listarEquipos(sesion, filtros);
  const total = equipos.length;
  const totalPaginas = Math.max(1, Math.ceil(total / REGISTROS_POR_PAGINA));
  const pagina = paginaValida(primerValor(params.pagina), totalPaginas);
  const inicio = total === 0 ? 0 : (pagina - 1) * REGISTROS_POR_PAGINA + 1;
  const fin = Math.min(pagina * REGISTROS_POR_PAGINA, total);
  const equiposPagina = equipos.slice(
    (pagina - 1) * REGISTROS_POR_PAGINA,
    pagina * REGISTROS_POR_PAGINA,
  );
  const puedeCrear = puedeCrearEquipos(usuario);

  const opcionesRegiones = regiones.map((region) => ({
    valor: region.id,
    etiqueta: `${region.nombre}${sufijoEstadoOpcion(region.estado)}`,
  }));
  const opcionesZonas = zonas.map((zona) => ({
    valor: zona.id,
    etiqueta: `${zona.nombre} · ${zona.regionNombre}${sufijoEstadoOpcion(zona.estado)}`,
  }));
  const opcionesEstados = ESTADOS_EQUIPO.map((estado) => ({
    valor: estado,
    etiqueta: ETIQUETAS_ESTADO_EQUIPO[estado],
  }));
  const opcionesCalificaciones = [
    ...CALIFICACIONES_FILTRO.filter(
      (valor): valor is Calificacion => valor !== "sin",
    ).map((calificacion) => ({
      valor: calificacion,
      etiqueta: `${calificacion} · ${ETIQUETAS_CALIFICACION[calificacion]}`,
    })),
    { valor: "sin", etiqueta: "Sin calificación publicada" },
  ];

  const hayFiltros = Boolean(
    q ||
      regionSeleccionada ||
      zonaSeleccionada ||
      estadoSeleccionado ||
      calificacionSeleccionada,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Equipos CDR"
        acciones={
          puedeCrear ? (
            <Link
              href="/equipos/nuevo"
              className={estilosBoton({ variante: "primary" })}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nuevo equipo
            </Link>
          ) : null
        }
      />

      <Card>
        <CardHeader
          titulo="Filtros de búsqueda"
        />
        <CardBody>
          <form method="get" action="/equipos" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              <CampoTexto
                nombre="q"
                etiqueta="Buscar"
                type="search"
                placeholder="Nombre, código, iglesia o municipio"
                defaultValue={q}
              />
              <CampoSelect
                nombre="regionId"
                etiqueta="Región"
                placeholder="Todas las regiones"
                opciones={opcionesRegiones}
                defaultValue={regionSeleccionada}
              />
              <CampoSelect
                nombre="zonaId"
                etiqueta="Zona"
                placeholder="Todas las zonas"
                opciones={opcionesZonas}
                defaultValue={zonaSeleccionada}
              />
              <CampoSelect
                nombre="estado"
                etiqueta="Estado"
                placeholder="Todos los estados"
                opciones={opcionesEstados}
                defaultValue={estadoSeleccionado}
              />
              <CampoSelect
                nombre="calificacion"
                etiqueta="Última calificación"
                placeholder="Todas las calificaciones"
                opciones={opcionesCalificaciones}
                defaultValue={calificacionSeleccionada}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className={estilosBoton({ variante: "primary" })}
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                Aplicar filtros
              </button>
              <Link
                href="/equipos"
                className={estilosBoton({ variante: "secondary" })}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Limpiar
              </Link>
            </div>
          </form>
        </CardBody>
      </Card>

      <p className="text-sm text-slate-600" role="status">
        <span className="font-semibold tabular-nums text-navy-950">
          Mostrando {formatearNumero(inicio)}–{formatearNumero(fin)} de{" "}
          {formatearNumero(total)}
        </span>{" "}
        {total === 1 ? "equipo encontrado" : "equipos encontrados"}
        {hayFiltros ? " con los filtros aplicados." : " en tu ámbito."}
      </p>

      {equipos.length === 0 ? (
        <EmptyState
          titulo={
            hayFiltros
              ? "Sin equipos para estos filtros"
              : "Todavía no hay equipos en tu ámbito"
          }
          descripcion={
            hayFiltros
              ? "Ningún equipo de tu ámbito coincide con los criterios seleccionados. Ajusta los filtros o límpialos para ver todos los equipos."
              : "Cuando se registren equipos CDR dentro de tu ámbito aparecerán en este listado."
          }
          accion={
            hayFiltros ? (
              <Link
                href="/equipos"
                className={estilosBoton({ variante: "secondary" })}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Limpiar filtros
              </Link>
            ) : null
          }
        />
      ) : (
        <TablaEquipos
          equipos={equiposPagina}
          iglesias={iglesias}
          puedeEditar={puedeEditar}
        />
      )}
      <Paginacion
        paginaActual={pagina}
        totalPaginas={totalPaginas}
        crearHref={(numero) => hrefPagina("/equipos", params, numero)}
        etiqueta="Paginación de equipos"
      />
    </div>
  );
}
