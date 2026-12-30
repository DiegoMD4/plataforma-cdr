import type { Metadata } from "next";
import Link from "next/link";
import {
  ClipboardCheck,
  Eye,
  Filter,
  Send,
  X,
} from "lucide-react";

import {
  CampoSelect,
  CampoTexto,
} from "@/components/forms/campos";
import { CalificacionBadge, EstadoReporteBadge } from "@/components/ui/badge";
import { estilosBoton } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Paginacion } from "@/components/ui/pagination";
import { StatCard } from "@/components/ui/stat-card";
import { Table, Td, Th } from "@/components/ui/table";
import type { FiltrosReportes } from "@/lib/dominio";
import {
  ESTADOS_REPORTE,
  ETIQUETAS_ESTADO_REPORTE,
} from "@/lib/etiquetas";
import { formatearFecha, formatearNumero } from "@/lib/formato";
import { sufijoEstadoOpcion } from "@/lib/seleccion";
import { hrefPagina, paginaValida, REGISTROS_POR_PAGINA } from "@/lib/paginacion";
import { requerirSesion } from "@/server/auth";
import { listarOpcionesEquipos } from "@/server/queries/organizacion";
import { listarPeriodos, listarReportes } from "@/server/queries/reportes";

export const metadata: Metadata = {
  title: "Reportes",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function primerValor(valor: string | string[] | undefined): string | undefined {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return texto && texto.trim() !== "" ? texto.trim() : undefined;
}

const ESTADOS_POR_REVISAR = new Set(["enviado", "reenviado", "en_revision"]);

export default async function ReportesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sesion = await requerirSesion();
  const params = await searchParams;

  const [periodos, equipos] = await Promise.all([
    listarPeriodos(),
    listarOpcionesEquipos(sesion),
  ]);

  const periodoPorDefecto = periodos[0]?.id ?? "todos";
  const rawPeriodo = primerValor(params.periodoId);
  const periodoSeleccionado =
    rawPeriodo === "todos"
      ? "todos"
      : rawPeriodo && periodos.some((periodo) => periodo.id === rawPeriodo)
        ? rawPeriodo
        : periodoPorDefecto;

  const rawEstado = primerValor(params.estado);
  const estadoSeleccionado =
    rawEstado &&
    (rawEstado === "pendientes" ||
      (ESTADOS_REPORTE as readonly string[]).includes(rawEstado))
      ? (rawEstado as FiltrosReportes["estado"])
      : undefined;

  const rawEquipo = primerValor(params.equipoId);
  const equipoSeleccionado =
    rawEquipo && equipos.some((equipo) => equipo.id === rawEquipo)
      ? rawEquipo
      : "";
  const q = primerValor(params.q) ?? "";

  const filtros: FiltrosReportes = {
    periodoId: periodoSeleccionado === "todos" ? undefined : periodoSeleccionado,
    estado: estadoSeleccionado,
    equipoId: equipoSeleccionado || undefined,
    q: q || undefined,
  };

  const reportes = await listarReportes(sesion, filtros);
  const total = reportes.length;
  const totalPaginas = Math.max(1, Math.ceil(total / REGISTROS_POR_PAGINA));
  const pagina = paginaValida(primerValor(params.pagina), totalPaginas);
  const inicio = total === 0 ? 0 : (pagina - 1) * REGISTROS_POR_PAGINA + 1;
  const fin = Math.min(pagina * REGISTROS_POR_PAGINA, total);
  const reportesPagina = reportes.slice(
    (pagina - 1) * REGISTROS_POR_PAGINA,
    pagina * REGISTROS_POR_PAGINA,
  );

  const pendientesRevision = reportes.filter((item) =>
    ESTADOS_POR_REVISAR.has(item.reporte.estado),
  ).length;
  const conObservaciones = reportes.filter(
    (item) => item.reporte.estado === "con_observaciones",
  ).length;
  const aprobadosOCerrados = reportes.filter(
    (item) =>
      item.reporte.estado === "aprobado" || item.reporte.estado === "cerrado",
  ).length;

  const hayFiltros = Boolean(
    q ||
      equipoSeleccionado ||
      estadoSeleccionado ||
      (rawPeriodo !== undefined && rawPeriodo !== periodoPorDefecto),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Reportes"
        acciones={
          <Link
            href="/evaluaciones"
            className={estilosBoton({ variante: "secondary" })}
          >
            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
            Ver evaluaciones
          </Link>
        }
      />

      <section
        aria-label="Resumen de reportes filtrados"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          etiqueta="Reportes listados"
          valor={formatearNumero(reportes.length)}
          detalle={
            periodoSeleccionado === "todos"
              ? "Todos los períodos"
              : (periodos.find((periodo) => periodo.id === periodoSeleccionado)
                  ?.nombre ?? "Período seleccionado")
          }
        />
        <StatCard
          etiqueta="Pendientes de revisión"
          valor={formatearNumero(pendientesRevision)}
          detalle="Enviados, reenviados o en revisión"
        />
        <StatCard
          etiqueta="Con observaciones"
          valor={formatearNumero(conObservaciones)}
          detalle="Devueltos al equipo para corrección"
        />
        <StatCard
          etiqueta="Aprobados o cerrados"
          valor={formatearNumero(aprobadosOCerrados)}
          detalle="Evaluación registrada o publicada"
        />
      </section>

      <Card>
        <CardBody className="p-5">
          <form
            method="get"
            role="search"
            aria-label="Filtrar reportes"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5 xl:items-end"
          >
            <CampoTexto
              nombre="q"
              etiqueta="Buscar"
              type="search"
              placeholder="Equipo, código, iglesia o zona"
              defaultValue={q}
            />
            <CampoSelect
              nombre="periodoId"
              etiqueta="Período"
              defaultValue={periodoSeleccionado}
              opciones={[
                { valor: "todos", etiqueta: "Todos los períodos" },
                ...periodos.map((periodo) => ({
                  valor: periodo.id,
                  etiqueta: periodo.nombre,
                })),
              ]}
            />
            <CampoSelect
              nombre="estado"
              etiqueta="Estado"
              defaultValue={estadoSeleccionado ?? ""}
              opciones={[
                { valor: "", etiqueta: "Todos los estados" },
                { valor: "pendientes", etiqueta: "Pendientes de revisión" },
                ...ESTADOS_REPORTE.map((estado) => ({
                  valor: estado,
                  etiqueta: ETIQUETAS_ESTADO_REPORTE[estado],
                })),
              ]}
            />
            <CampoSelect
              nombre="equipoId"
              etiqueta="Equipo"
              defaultValue={equipoSeleccionado}
              opciones={[
                { valor: "", etiqueta: "Todos los equipos" },
                ...equipos.map((equipo) => ({
                  valor: equipo.id,
                  etiqueta: `${equipo.nombre} · ${equipo.codigo}${sufijoEstadoOpcion(equipo.estado)}`,
                })),
              ]}
            />
            <div className="flex items-end gap-2">
              <button
                type="submit"
                className={estilosBoton({ variante: "primary", completo: true })}
              >
                <Filter className="h-4 w-4" aria-hidden="true" />
                Filtrar
              </button>
              <Link
                href="/reportes"
                className={estilosBoton({ variante: "ghost", tamano: "md" })}
                aria-label="Limpiar filtros"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Limpiar
              </Link>
            </div>
          </form>
        </CardBody>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">
          <span className="font-semibold text-navy-950">
            Mostrando {formatearNumero(inicio)}–{formatearNumero(fin)} de{" "}
            {formatearNumero(total)}
          </span>{" "}
          {total === 1 ? "reporte encontrado" : "reportes encontrados"}
          {periodoSeleccionado !== "todos" ? (
            <>
              {" "}
              en{" "}
              <span className="font-semibold text-navy-950">
                {periodos.find((periodo) => periodo.id === periodoSeleccionado)
                  ?.nombre ?? "el período seleccionado"}
              </span>
            </>
          ) : null}
          .
        </p>
        <Link
          href="/reportes?estado=pendientes"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-700 underline-offset-2 hover:underline"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          Ver pendientes de revisión
        </Link>
      </div>

      {reportes.length === 0 ? (
        <EmptyState
          titulo="No hay reportes con estos filtros"
          descripcion="Prueba con otro período, estado o equipo. También puedes limpiar los filtros para volver a la vista por defecto."
          accion={
            hayFiltros ? (
              <Link
                href="/reportes"
                className={estilosBoton({ variante: "secondary" })}
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Limpiar filtros
              </Link>
            ) : undefined
          }
        />
      ) : (
        <Table>
          <thead>
                <tr className="border-b border-line">
                  <Th>Equipo</Th>
                  <Th>Período</Th>
                  <Th>Estado</Th>
                  <Th>Evaluación</Th>
                  <Th>Enviado</Th>
                  <Th className="text-right">Acción</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {reportesPagina.map((item) => (
                  <tr
                    key={item.reporte.id}
                    className="relative transition-colors hover:bg-navy-50/40"
                  >
                    <Td>
                      <Link
                        href={`/reportes/${item.reporte.id}`}
                        className="z-10 font-semibold text-navy-950 after:absolute after:inset-0 after:z-10 after:content-[''] hover:text-navy-700"
                      >
                        {item.equipo.nombre}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.equipo.codigo} · {item.iglesia.nombre}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.zona.nombre} · {item.region.nombre}
                      </p>
                    </Td>
                    <Td className="whitespace-nowrap">
                      <p className="font-medium text-navy-900">
                        {item.periodo.nombre}
                      </p>
                      <p className="text-xs text-slate-500">
                        Límite {formatearFecha(item.periodo.fechaLimite)}
                      </p>
                    </Td>
                    <Td>
                      <EstadoReporteBadge estado={item.reporte.estado} />
                    </Td>
                    <Td className="whitespace-nowrap">
                      {item.evaluacion ? (
                        <span className="inline-flex items-center gap-1.5">
                          <CalificacionBadge
                            calificacion={item.evaluacion.calificacion}
                          />
                          <span className="text-sm font-semibold tabular-nums text-navy-950">
                            {item.evaluacion.puntajeTotal}%
                          </span>
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap text-xs text-slate-600">
                      {item.reporte.fechaEnvio
                        ? formatearFecha(item.reporte.fechaEnvio)
                        : "—"}
                    </Td>
                    <Td className="text-right">
                      <Link
                        href={`/reportes/${item.reporte.id}`}
                        className="relative z-20 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-navy-700 transition-colors hover:bg-navy-50 hover:text-navy-900"
                        aria-label={`Abrir reporte de ${item.equipo.nombre} de ${item.periodo.nombre}`}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Abrir
                      </Link>
                    </Td>
                  </tr>
                ))}
              </tbody>
        </Table>
      )}
      <Paginacion
        paginaActual={pagina}
        totalPaginas={totalPaginas}
        crearHref={(numero) => hrefPagina("/reportes", params, numero)}
        etiqueta="Paginación de reportes"
      />
    </div>
  );
}
