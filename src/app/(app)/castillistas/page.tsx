import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, UserPlus } from "lucide-react";

import {
  CampoSelect,
  CampoTexto,
  type OpcionSelect,
} from "@/components/forms/campos";
import { Avatar } from "@/components/ui/avatar";
import { Badge, type TonoBadge } from "@/components/ui/badge";
import { estilosBoton } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Paginacion } from "@/components/ui/pagination";
import { Table, Td, Th } from "@/components/ui/table";
import type { Cargo, FiltrosCastillistas } from "@/lib/dominio";
import { CARGOS, ETIQUETAS_CARGO } from "@/lib/etiquetas";
import {
  formatearFecha,
  formatearNumero,
  nombreCompleto,
} from "@/lib/formato";
import { hrefPagina, paginaValida, REGISTROS_POR_PAGINA } from "@/lib/paginacion";
import { sufijoEstadoOpcion } from "@/lib/seleccion";
import { requerirSesion } from "@/server/auth";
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

function tonoCargo(cargo: Cargo): TonoBadge {
  if (cargo === "lider") return "gold";
  if (
    cargo === "sublider" ||
    cargo === "secretario" ||
    cargo === "tesorero" ||
    cargo === "coordinador"
  ) {
    return "navy";
  }
  return "neutral";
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
          <Table>
            <thead>
              <tr className="border-b border-line">
                <Th>Castillista</Th>
                <Th>Equipo</Th>
                <Th>Cargo</Th>
                <Th>Estado</Th>
                <Th>Ingreso</Th>
                <Th className="text-right">Acción</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {castillistasPagina.map((item) => {
                const nombre = nombreCompleto(item.castillista);
                return (
                  <tr
                    key={item.castillista.id}
                    className="relative transition-colors hover:bg-navy-50/40"
                  >
                    <Td>
                      <div className="flex items-center gap-3">
                        <Avatar nombre={nombre} tamano="sm" />
                        <div className="min-w-0">
                          <Link
                            href={`/castillistas/${item.castillista.id}`}
                            className="z-10 font-semibold text-navy-950 underline-offset-2 after:absolute after:inset-0 after:z-10 after:content-[''] hover:text-navy-700 hover:underline"
                          >
                            {nombre}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {item.castillista.codigo}
                          </p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      {item.equipo ? (
                        <>
                          <Link
                            href={`/equipos/${item.equipo.id}`}
                            className="relative z-20 font-medium text-navy-800 underline-offset-2 hover:text-navy-600 hover:underline"
                          >
                            {item.equipo.nombre}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {item.iglesia?.nombre ?? "—"}
                          </p>
                        </>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </Td>
                    <Td>
                      {item.cargo ? (
                        <Badge tono={tonoCargo(item.cargo)}>
                          {ETIQUETAS_CARGO[item.cargo]}
                        </Badge>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </Td>
                    <Td>
                      <Badge
                        tono={
                          item.castillista.estado === "activo"
                            ? "green"
                            : "slate"
                        }
                        punto
                      >
                        {item.castillista.estado === "activo"
                          ? "Activo"
                          : "Inactivo"}
                      </Badge>
                    </Td>
                    <Td className="whitespace-nowrap text-xs text-slate-600">
                      {formatearFecha(
                        item.fechaIngresoEquipo ?? item.castillista.fechaIngreso,
                      )}
                    </Td>
                    <Td className="text-right">
                      <Link
                        href={`/castillistas/${item.castillista.id}`}
                        className="relative z-20 inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:text-navy-900"
                      >
                        Ver ficha
                        <ArrowRight
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </Link>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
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
