import type { Metadata } from "next";
import Link from "next/link";
import { UserPlus } from "lucide-react";

import { TablaCastillistas } from "@/components/castillistas/tabla-castillistas";
import {
  CampoSelect,
  CampoTexto,
  type OpcionSelect,
} from "@/components/forms/campos";
import { estilosBoton } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Paginacion } from "@/components/ui/pagination";
import type { Cargo, FiltrosCastillistas } from "@/lib/dominio";
import { CARGOS, ETIQUETAS_CARGO } from "@/lib/etiquetas";
import { formatearNumero } from "@/lib/formato";
import { hrefPagina, paginaValida, REGISTROS_POR_PAGINA } from "@/lib/paginacion";
import { sufijoEstadoOpcion } from "@/lib/seleccion";
import { requerirSesion } from "@/server/auth";
import { esAdminOrganizacional } from "@/server/authz";
import { listarCastillistas } from "@/server/queries/castillistas";
import { listarOpcionesEquipos } from "@/server/queries/organizacion";

export const metadata: Metadata = {
  title: "Castillistas",
};

type ParametrosBusqueda = Record<string, string | string[] | undefined>;

const OPCIONES_ESTADO: readonly OpcionSelect[] = [
  { valor: "activo", etiqueta: "Activo" },
  { valor: "inactivo", etiqueta: "Inactivo" },
];

const OPCIONES_CARGO: readonly OpcionSelect[] = CARGOS.map((cargo) => ({
  valor: cargo,
  etiqueta: ETIQUETAS_CARGO[cargo],
}));

function primerValor(valor: string | string[] | undefined): string | undefined {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  const limpio = texto?.trim();
  return limpio ? limpio : undefined;
}

function esCargo(valor: string | undefined): valor is Cargo {
  return valor !== undefined && (CARGOS as readonly string[]).includes(valor);
}

function esEstado(valor: string | undefined): valor is "activo" | "inactivo" {
  return valor === "activo" || valor === "inactivo";
}

export default async function CastillistasPage({
  searchParams,
}: {
  searchParams: Promise<ParametrosBusqueda>;
}) {
  const sesion = await requerirSesion();
  const { usuario } = sesion;
  const params = await searchParams;

  const q = primerValor(params.q);
  const equipoId = primerValor(params.equipoId);
  const cargoParam = primerValor(params.cargo);
  const estadoParam = primerValor(params.estado);
  const cargo = esCargo(cargoParam) ? cargoParam : undefined;
  const estado = esEstado(estadoParam) ? estadoParam : undefined;

  const filtros: FiltrosCastillistas = { q, equipoId, cargo, estado };
  const hayFiltros = Boolean(q || equipoId || cargo || estado);

  const [castillistas, equipos] = await Promise.all([
    listarCastillistas(sesion, filtros),
    listarOpcionesEquipos(sesion),
  ]);

  const puedeCrear = usuario.rol !== "supervisor_nacional";
  const puedeGestionar =
    esAdminOrganizacional(usuario) || usuario.rol === "lider_equipo";

  const opcionesEquipo: readonly OpcionSelect[] = equipos.map((equipo) => ({
    valor: equipo.id,
    etiqueta: `${equipo.nombre} · ${equipo.codigo}${sufijoEstadoOpcion(equipo.estado)}`,
  }));

  const total = castillistas.length;
  const totalPaginas = Math.max(1, Math.ceil(total / REGISTROS_POR_PAGINA));
  const pagina = paginaValida(primerValor(params.pagina), totalPaginas);
  const inicio = total === 0 ? 0 : (pagina - 1) * REGISTROS_POR_PAGINA + 1;
  const fin = Math.min(pagina * REGISTROS_POR_PAGINA, total);
  const castillistasPagina = castillistas.slice(
    (pagina - 1) * REGISTROS_POR_PAGINA,
    pagina * REGISTROS_POR_PAGINA,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Castillistas"
        acciones={
          puedeCrear ? (
            <Link
              href="/castillistas/nuevo"
              className={estilosBoton({ variante: "primary" })}
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Nuevo castillista
            </Link>
          ) : null
        }
      />

      <Card>
        <CardBody className="p-5">
          <form className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <CampoTexto
                nombre="q"
                etiqueta="Buscar"
                type="search"
                placeholder="Nombre, código, correo o equipo"
                defaultValue={q ?? ""}
                className="sm:col-span-2"
              />
              <CampoSelect
                nombre="equipoId"
                etiqueta="Equipo"
                placeholder="Todos los equipos"
                opciones={opcionesEquipo}
                defaultValue={equipoId ?? ""}
              />
              <CampoSelect
                nombre="cargo"
                etiqueta="Cargo"
                placeholder="Todos los cargos"
                opciones={OPCIONES_CARGO}
                defaultValue={cargo ?? ""}
              />
              <CampoSelect
                nombre="estado"
                etiqueta="Estado"
                placeholder="Todos los estados"
                opciones={OPCIONES_ESTADO}
                defaultValue={estado ?? ""}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className={estilosBoton({ variante: "primary" })}
              >
                Aplicar filtros
              </button>
              <Link
                href="/castillistas"
                className={estilosBoton({ variante: "ghost" })}
              >
                Limpiar
              </Link>
            </div>
          </form>
        </CardBody>
      </Card>

      <section aria-label="Resultados" className="space-y-3">
        <p className="text-sm text-slate-600" role="status">
          Mostrando {formatearNumero(inicio)}–{formatearNumero(fin)} de {formatearNumero(total)}{" "}
          {total === 1 ? "castillista" : "castillistas"}
          {hayFiltros ? " que coinciden con los filtros." : " en tu ámbito."}
        </p>

        {total === 0 ? (
          <EmptyState
            titulo="No se encontraron castillistas"
            descripcion={
              hayFiltros
                ? "Prueba con otros criterios de búsqueda o limpia los filtros para ver a todos los castillistas de tu ámbito."
                : "Aún no hay castillistas registrados en los equipos de tu ámbito."
            }
            accion={
              hayFiltros ? (
                <Link
                  href="/castillistas"
                  className={estilosBoton({ variante: "secondary" })}
                >
                  Limpiar filtros
                </Link>
              ) : undefined
            }
          />
        ) : (
          <TablaCastillistas
            castillistas={castillistasPagina}
            puedeGestionar={puedeGestionar}
          />
        )}
        <Paginacion
          paginaActual={pagina}
          totalPaginas={totalPaginas}
          crearHref={(numero) => hrefPagina("/castillistas", params, numero)}
          etiqueta="Paginación de castillistas"
        />
      </section>
    </div>
  );
}
