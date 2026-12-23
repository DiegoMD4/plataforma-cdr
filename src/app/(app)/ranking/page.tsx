import type { Metadata } from "next";
import Link from "next/link";
import {
  Award,
  ClipboardCheck,
  Clock,
  Filter,
  TrendingUp,
  Trophy,
} from "lucide-react";

import { Aviso } from "@/components/ui/aviso";
import {
  Badge,
  CalificacionBadge,
  EstadoReporteBadge,
} from "@/components/ui/badge";
import { estilosBoton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Table, Td, Th } from "@/components/ui/table";
import { cn } from "@/lib/cn";
import type { Calificacion, FiltrosRanking } from "@/lib/dominio";
import { ETIQUETAS_CALIFICACION } from "@/lib/etiquetas";
import { formatearFecha } from "@/lib/formato";
import { requerirSesion } from "@/server/auth";
import { listarRegiones } from "@/server/queries/organizacion";
import { obtenerRanking } from "@/server/queries/ranking";
import { listarPeriodos } from "@/server/queries/reportes";

export const metadata: Metadata = {
  title: "Ranking",
};

interface RankingPageProps {
  searchParams: Promise<{
    periodoId?: string | string[];
    calificacion?: string | string[];
    regionId?: string | string[];
  }>;
}

const CALIFICACIONES: readonly Calificacion[] = ["A", "B", "C", "D", "E"];

const ESTILO_PODIO_BASE =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold";

/** Clases estáticas (no construidas dinámicamente) para el círculo de posición. */
const ESTILO_PODIO: Record<number, string> = {
  1: "bg-gold-400 text-navy-950",
  2: "bg-slate-300 text-navy-900",
  3: "bg-amber-600 text-white",
};

function primerValor(valor: string | string[] | undefined): string | undefined {
  return Array.isArray(valor) ? valor[0] : valor;
}

function esCalificacion(valor: string | undefined): valor is Calificacion {
  return CALIFICACIONES.some((calificacion) => calificacion === valor);
}

export default async function RankingPage({ searchParams }: RankingPageProps) {
  const sesion = await requerirSesion();
  const params = await searchParams;

  const [periodos, regiones] = await Promise.all([
    listarPeriodos(),
    listarRegiones(sesion),
  ]);

  const periodoParam = primerValor(params.periodoId);
  const periodoId = periodos.some((periodo) => periodo.id === periodoParam)
    ? periodoParam
    : undefined;

  const calificacionParam = primerValor(params.calificacion);
  const calificacion = esCalificacion(calificacionParam)
    ? calificacionParam
    : undefined;

  const regionParam = primerValor(params.regionId);
  const regionId = regiones.some((region) => region.id === regionParam)
    ? regionParam
    : undefined;

  const filtros: FiltrosRanking = {};
  if (periodoId) filtros.periodoId = periodoId;
  if (calificacion) filtros.calificacion = calificacion;
  if (regionId) filtros.regionId = regionId;

  const ranking = await obtenerRanking(sesion, filtros);
  const { periodo, filas, sinResultado, totalEquipos, promedio, aprobadasSinPublicar } =
    ranking;

  const hayFiltros = Boolean(calificacion || regionId || periodoId);
  const podio = filas.slice(0, 3);

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow="Reconocimiento"
        titulo="Ranking de equipos"
        descripcion="Clasificación por período según las evaluaciones publicadas. Los equipos con evaluaciones aprobadas sin publicar todavía no participan."
        acciones={
          filas.length > 0 ? (
            <Link
              href="/evaluaciones"
              className={estilosBoton({ variante: "secondary" })}
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              Ver evaluaciones
            </Link>
          ) : undefined
        }
      />

      {aprobadasSinPublicar > 0 ? (
        <Aviso tono="amber" titulo="Hay evaluaciones aprobadas sin publicar">
          <p>
            {aprobadasSinPublicar} evaluación(es) de {periodo.nombre} están
            aprobadas pero aún no se publican, por lo que no aparecen en el
            ranking.
          </p>
          <p className="mt-1">
            <Link
              href={`/evaluaciones?periodoId=${periodo.id}&estado=aprobada`}
              className="font-semibold underline underline-offset-2 hover:text-amber-950"
            >
              Revisar evaluaciones
            </Link>
          </p>
        </Aviso>
      ) : null}

      <Card>
        <CardBody className="p-5">
          <form
            method="get"
            action="/ranking"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end"
          >
            <div>
              <label htmlFor="filtro-periodo" className="campo-etiqueta">
                Período
              </label>
              <select
                id="filtro-periodo"
                name="periodoId"
                defaultValue={periodo.id}
                className="campo"
              >
                {periodos.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filtro-calificacion" className="campo-etiqueta">
                Calificación
              </label>
              <select
                id="filtro-calificacion"
                name="calificacion"
                defaultValue={calificacion ?? ""}
                className="campo"
              >
                <option value="">Todas las calificaciones</option>
                {CALIFICACIONES.map((valor) => (
                  <option key={valor} value={valor}>
                    {valor} · {ETIQUETAS_CALIFICACION[valor]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filtro-region" className="campo-etiqueta">
                Región
              </label>
              <select
                id="filtro-region"
                name="regionId"
                defaultValue={regionId ?? ""}
                className="campo"
              >
                <option value="">Todas las regiones</option>
                {regiones.map((region) => (
                  <option key={region.id} value={region.id}>
                    {region.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-1 lg:justify-end">
              <button
                type="submit"
                className={estilosBoton({ variante: "primary" })}
              >
                <Filter className="h-4 w-4" aria-hidden="true" />
                Aplicar filtros
              </button>
              <Link
                href="/ranking"
                className={estilosBoton({ variante: "ghost" })}
              >
                Limpiar
              </Link>
            </div>
          </form>
        </CardBody>
      </Card>

      <section
        aria-label="Indicadores del ranking"
        className="grid gap-4 sm:grid-cols-3"
      >
        <StatCard
          etiqueta="Equipos en el ranking"
          valor={filas.length}
          detalle={`de ${totalEquipos} equipos del ámbito`}
          icono={Trophy}
          tono="gold"
        />
        <StatCard
          etiqueta="Promedio del período"
          valor={promedio !== null ? `${promedio}%` : "—"}
          detalle={periodo.nombre}
          icono={TrendingUp}
          tono="navy"
        />
        <StatCard
          etiqueta="Mejor puntaje"
          valor={filas[0] ? `${filas[0].puntaje}%` : "—"}
          detalle={filas[0]?.equipo.nombre}
          icono={Award}
          tono="green"
        />
      </section>

      {filas.length > 0 ? (
        <>
          <section aria-label="Podio del ranking" className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">
              Podio · {periodo.nombre}
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              {podio.map((fila) => (
                <Card
                  key={fila.evaluacionId}
                  className={cn(fila.posicion === 1 && "border-gold-300")}
                >
                  <CardBody className="flex h-full flex-col gap-4 p-5">
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={cn(
                          ESTILO_PODIO_BASE,
                          ESTILO_PODIO[fila.posicion] ??
                            "bg-navy-100 text-navy-700",
                        )}
                      >
                        {fila.posicion}.º
                      </span>
                      <CalificacionBadge calificacion={fila.calificacion} />
                    </div>

                    <div className="min-w-0">
                      <Link
                        href={`/equipos/${fila.equipo.id}`}
                        className="text-base font-semibold text-navy-950 hover:text-navy-700"
                      >
                        {fila.equipo.nombre}
                      </Link>
                      <p className="mt-1 text-xs text-slate-500">
                        {fila.zona.nombre} · {fila.region.nombre}
                      </p>
                    </div>

                    <div className="mt-auto flex flex-wrap items-baseline gap-2">
                      <span className="text-3xl font-semibold tracking-tight text-navy-950 tabular-nums">
                        {fila.puntaje}%
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {ETIQUETAS_CALIFICACION[fila.calificacion]}
                      </span>
                    </div>
                  </CardBody>
                </Card>
              ))}
            </div>
          </section>

          <Card>
            <CardHeader
              titulo="Clasificación completa"
              descripcion={`${filas.length} ${
                filas.length === 1 ? "equipo" : "equipos"
              } con calificación publicada en ${periodo.nombre}.`}
              icono={<Trophy className="h-5 w-5" />}
            />
            <CardBody>
              <Table>
                <thead>
                  <tr className="border-b border-line">
                    <Th>Posición</Th>
                    <Th>Equipo</Th>
                    <Th>Zona / Región</Th>
                    <Th className="text-right">Puntaje</Th>
                    <Th>Calificación</Th>
                    <Th>Fecha de evaluación</Th>
                    <Th className="text-right">Acción</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filas.map((fila) => (
                    <tr key={fila.evaluacionId}>
                      <Td>
                        <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums text-navy-950">
                          {fila.posicion === 1 ? (
                            <Trophy
                              className="h-4 w-4 text-gold-600"
                              aria-hidden="true"
                            />
                          ) : null}
                          {fila.posicion}
                        </span>
                      </Td>
                      <Td>
                        <Link
                          href={`/equipos/${fila.equipo.id}`}
                          className="font-semibold text-navy-950 hover:text-navy-700"
                        >
                          {fila.equipo.nombre}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {fila.equipo.codigo} · {fila.iglesia.nombre}
                        </p>
                      </Td>
                      <Td>
                        <p className="text-sm text-navy-900">
                          {fila.zona.nombre}
                        </p>
                        <p className="text-xs text-slate-500">
                          {fila.region.nombre}
                        </p>
                      </Td>
                      <Td className="text-right font-semibold tabular-nums text-navy-950">
                        {fila.puntaje}%
                      </Td>
                      <Td>
                        <CalificacionBadge
                          calificacion={fila.calificacion}
                          conEtiqueta
                        />
                      </Td>
                      <Td className="whitespace-nowrap text-xs text-slate-600">
                        {formatearFecha(fila.fechaEvaluacion)}
                      </Td>
                      <Td className="text-right">
                        <Link
                          href={`/evaluaciones/${fila.evaluacionId}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:text-navy-900"
                        >
                          Ver evaluación
                        </Link>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </CardBody>
          </Card>
        </>
      ) : (
        <EmptyState
          icono={Trophy}
          titulo="Sin calificaciones publicadas"
          descripcion={`Todavía no hay evaluaciones publicadas para los filtros seleccionados en ${periodo.nombre}.`}
          accion={
            hayFiltros ? (
              <Link
                href="/ranking"
                className={estilosBoton({ variante: "ghost", tamano: "sm" })}
              >
                Limpiar filtros
              </Link>
            ) : undefined
          }
        />
      )}

      {sinResultado.length > 0 ? (
        <Card>
          <CardHeader
            titulo="Equipos sin calificación publicada"
            descripcion="Equipos que todavía no tienen una evaluación publicada en este período."
            icono={<Clock className="h-5 w-5" />}
          />
          <CardBody>
            <Table>
              <thead>
                <tr className="border-b border-line">
                  <Th>Equipo</Th>
                  <Th>Ubicación</Th>
                  <Th>Estado del reporte</Th>
                  <Th className="text-right">Acción</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sinResultado.map((item) => (
                  <tr key={item.equipo.id}>
                    <Td>
                      <Link
                        href={`/equipos/${item.equipo.id}`}
                        className="font-semibold text-navy-950 hover:text-navy-700"
                      >
                        {item.equipo.nombre}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {item.equipo.codigo}
                      </p>
                    </Td>
                    <Td>
                      <p className="text-sm text-navy-900">
                        {item.iglesia.nombre}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.zona.nombre} · {item.region.nombre}
                      </p>
                    </Td>
                    <Td>
                      {item.estadoReporte ? (
                        <EstadoReporteBadge estado={item.estadoReporte} />
                      ) : (
                        <Badge tono="slate">Sin reporte</Badge>
                      )}
                    </Td>
                    <Td className="text-right">
                      {item.reporteId ? (
                        <Link
                          href={`/reportes/${item.reporteId}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:text-navy-900"
                        >
                          Ver reporte
                        </Link>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}
