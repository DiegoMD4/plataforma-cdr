import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  MapPin,
  Plus,
  Shield,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";

import { BarrasHorizontales } from "@/components/charts/barras-horizontales";
import { GraficaDona } from "@/components/charts/dona";
import { GraficaTendencia } from "@/components/charts/tendencia";
import { Aviso, AvisoRubricaDemo } from "@/components/ui/aviso";
import { CalificacionBadge, EstadoReporteBadge } from "@/components/ui/badge";
import { estilosBoton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { ProgressBar } from "@/components/ui/progress-bar";
import { StatCard } from "@/components/ui/stat-card";
import { Table, Td, Th } from "@/components/ui/table";
import { COLORES_CALIFICACION, HOY_DEMO } from "@/lib/constantes";
import type { EstadoReporte } from "@/lib/dominio";
import { ETIQUETAS_CALIFICACION, ETIQUETAS_ESTADO_REPORTE, GUIA_ESTADO_REPORTE } from "@/lib/etiquetas";
import { formatearFecha, formatearFechaLarga, formatearNumero, primerNombre } from "@/lib/formato";
import { requerirSesion } from "@/server/auth";
import { puedeCrearEquipos } from "@/server/authz";
import { obtenerDashboard } from "@/server/queries/dashboard";

export const metadata: Metadata = {
  title: "Dashboard",
};

const COLOR_ESTADO: Record<EstadoReporte, string> = {
  abierto: "#94a3b8",
  en_proceso: "#0ea5e9",
  enviado: "#1f335c",
  en_revision: "#8b5cf6",
  con_observaciones: "#f59e0b",
  reenviado: "#14b8a6",
  aprobado: "#10b981",
  cerrado: "#0e1b33",
};

export default async function DashboardPage() {
  const sesion = await requerirSesion();
  const { usuario } = sesion;
  const dashboard = await obtenerDashboard(sesion);
  const {
    totales,
    periodoActual,
    periodoEvaluado,
    reportes,
    distribucion,
    equiposPorRegion,
    reportesPorEstado,
    evolucion,
    rankingTop,
    pendientes,
    reportePropio,
    esLider,
  } = dashboard;

  const puedeCrear = puedeCrearEquipos(usuario);
  const reportesConDatos = reportesPorEstado.filter((item) => item.cantidad > 0);
  const promedioTexto =
    dashboard.promedioEvaluado !== null ? `${dashboard.promedioEvaluado}%` : "—";

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow="Panel de control"
        titulo={`Hola, ${primerNombre(usuario.nombre)}`}
        descripcion={`Resumen de tu ámbito (${dashboard.alcance}). Período actual: ${periodoActual.nombre}, con fecha límite ${formatearFecha(periodoActual.fechaLimite)}.`}
        acciones={
          <>
            {puedeCrear ? (
              <Link
                href="/equipos/nuevo"
                className={estilosBoton({ variante: "secondary" })}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Nuevo equipo
              </Link>
            ) : null}
            <Link
              href="/reportes"
              className={estilosBoton({ variante: "primary" })}
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              Ver reportes
            </Link>
          </>
        }
      />

      {esLider && reportePropio ? (
        <Card className="overflow-hidden border-navy-800 bg-navy-950 text-navy-100">
          <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-400/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-gold-200 ring-1 ring-inset ring-gold-400/30">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Tu reporte mensual
                </span>
                <EstadoReporteBadge estado={reportePropio.reporte.estado} />
              </div>
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
                  {reportePropio.equipo.nombre} · {reportePropio.periodo.nombre}
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-navy-200">
                  {GUIA_ESTADO_REPORTE[reportePropio.reporte.estado]}
                </p>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-navy-300">
                <span>
                  Fecha límite:{" "}
                  <span className="font-semibold text-navy-100">
                    {formatearFecha(reportePropio.reporte.fechaLimite)}
                  </span>
                </span>
                {reportePropio.reporte.fechaEnvio ? (
                  <span>
                    Enviado:{" "}
                    <span className="font-semibold text-navy-100">
                      {formatearFecha(reportePropio.reporte.fechaEnvio)}
                    </span>
                  </span>
                ) : (
                  <span>Aún no ha sido enviado.</span>
                )}
                {reportePropio.evaluacion ? (
                  <span>
                    Calificación:{" "}
                    <span className="font-semibold text-gold-200">
                      {reportePropio.evaluacion.puntajeTotal}% (
                      {reportePropio.evaluacion.calificacion})
                    </span>
                  </span>
                ) : null}
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link
                href={`/reportes/${reportePropio.reporte.id}`}
                className={estilosBoton({ variante: "gold" })}
              >
                Abrir mi reporte
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Card>
      ) : null}

      <section
        aria-label="Indicadores principales"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          etiqueta="Reportes presentados"
          valor={`${reportes.porcentajePresentados}%`}
          detalle={`${reportes.presentados} de ${reportes.total} equipos · ${periodoActual.nombre}`}
          icono={FileText}
          tono="navy"
        />
        <StatCard
          etiqueta="Promedio evaluado"
          valor={promedioTexto}
          detalle={`${periodoEvaluado.nombre} · ${formatearNumero(dashboard.evaluadosPeriodo)} equipos evaluados`}
          icono={TrendingUp}
          tono="gold"
        />
        <StatCard
          etiqueta="Equipos CDR"
          valor={formatearNumero(totales.equipos)}
          detalle={`${totales.equiposActivos} activos · ${totales.regiones} regiones · ${totales.zonas} zonas · ${totales.iglesias} iglesias`}
          icono={Shield}
          tono="sky"
        />
        <StatCard
          etiqueta="Actividades del período"
          valor={formatearNumero(dashboard.actividadesPeriodo)}
          detalle={`${periodoActual.nombre} · ${formatearNumero(totales.castillistas)} castillistas en ámbito`}
          icono={Users}
          tono="green"
        />
      </section>

      {!esLider ? (
        <Card>
          <CardBody className="space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-navy-950">
                  Avance de presentación · {periodoActual.nombre}
                </p>
                <p className="text-xs text-slate-500">
                  {reportes.presentados} reportes recibidos de {reportes.total} equipos en tu
                  ámbito.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs font-medium">
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                  {reportes.aprobados} aprobados o cerrados
                </span>
                <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-violet-700 ring-1 ring-inset ring-violet-600/20">
                  {reportes.enRevision} en revisión
                </span>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-amber-700 ring-1 ring-inset ring-amber-600/20">
                  {reportes.conObservaciones} con observaciones
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700 ring-1 ring-inset ring-slate-600/20">
                  {reportes.pendientes} sin enviar
                </span>
              </div>
            </div>
            <ProgressBar
              valor={reportes.porcentajePresentados}
              tono="navy"
              etiqueta={`Avance de presentación: ${reportes.porcentajePresentados}%`}
            />
          </CardBody>
        </Card>
      ) : null}

      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            titulo="Evolución del promedio evaluado"
            descripcion="Promedio de las calificaciones publicadas por período (escala 0–100). Los períodos sin publicaciones quedan vacíos."
            icono={<TrendingUp className="h-5 w-5" />}
          />
          <CardBody>
            <GraficaTendencia
              puntos={evolucion.map((punto) => ({
                etiqueta: punto.nombre,
                valor: punto.promedio,
              }))}
              id="evolucion-dashboard"
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            titulo="Calificaciones publicadas"
            descripcion={`${periodoEvaluado.nombre} · ${formatearNumero(dashboard.evaluadosPeriodo)} equipos`}
            icono={<Award className="h-5 w-5" />}
          />
          <CardBody>
            <GraficaDona
              datos={distribucion.map((item) => ({
                etiqueta: `${item.calificacion} · ${ETIQUETAS_CALIFICACION[item.calificacion]}`,
                valor: item.cantidad,
                color: COLORES_CALIFICACION[item.calificacion],
              }))}
              tituloCentro="Equipos"
              valorCentro={dashboard.evaluadosPeriodo}
              tamano={168}
            />
          </CardBody>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            titulo="Reportes por estado"
            descripcion={`Distribución de los ${reportes.total} reportes de ${periodoActual.nombre}.`}
            icono={<FileText className="h-5 w-5" />}
            accion={
              <Link
                href={`/reportes?periodoId=${periodoActual.id}`}
                className="text-xs font-semibold text-navy-700 underline-offset-2 hover:underline"
              >
                Ver detalle
              </Link>
            }
          />
          <CardBody>
            <BarrasHorizontales
              items={reportesConDatos.map((item) => ({
                etiqueta: ETIQUETAS_ESTADO_REPORTE[item.estado],
                valor: item.cantidad,
                detalle: `${item.cantidad} ${item.cantidad === 1 ? "reporte" : "reportes"}`,
                color: COLOR_ESTADO[item.estado],
              }))}
              vacio="Todavía no hay reportes generados para este período."
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            titulo="Equipos por región"
            descripcion={
              equiposPorRegion.length === 1
                ? "Equipos de tu ámbito organizativo."
                : "Cantidad de equipos CDR y equipos activos en cada región de tu ámbito."
            }
            icono={<MapPin className="h-5 w-5" />}
          />
          <CardBody>
            <BarrasHorizontales
              items={equiposPorRegion.map((region) => ({
                etiqueta: region.nombre,
                valor: region.equipos,
                detalle: `${region.activos} activos de ${region.equipos}`,
              }))}
              vacio="No hay equipos en tu ámbito."
            />
          </CardBody>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            titulo={esLider ? "Tu reporte del período" : "Reportes por atender"}
            descripcion={
              esLider
                ? `Reporte de ${reportePropio?.equipo.nombre ?? "tu equipo"} en ${periodoActual.nombre}.`
                : "Reportes enviados, reenviados o en revisión que esperan acción del equipo supervisor."
            }
            icono={<ClipboardCheck className="h-5 w-5" />}
            accion={
              <Link
                href={
                  esLider
                    ? "/reportes"
                    : "/reportes?estado=pendientes"
                }
                className="text-xs font-semibold text-navy-700 underline-offset-2 hover:underline"
              >
                Ver todos
              </Link>
            }
          />
          <CardBody>
            {pendientes.length === 0 ? (
              <EmptyState
                icono={CheckCircle2}
                titulo={esLider ? "Sin reporte en este período" : "Todo al día"}
                descripcion={
                  esLider
                    ? "Aún no se ha generado el reporte de tu equipo para el período actual."
                    : "No hay reportes pendientes de revisión en tu ámbito para este período."
                }
                className="py-8"
              />
            ) : (
              <Table>
                <thead>
                  <tr className="border-b border-line">
                    <Th>Equipo</Th>
                    <Th>Estado</Th>
                    <Th>Enviado</Th>
                    <Th className="text-right">Acción</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {(esLider ? pendientes : pendientes.slice(0, 8)).map((item) => (
                    <tr key={item.reporte.id}>
                      <Td>
                        <p className="font-semibold text-navy-950">
                          {item.equipo.nombre}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.equipo.codigo} · {item.iglesia.municipio}
                        </p>
                      </Td>
                      <Td>
                        <EstadoReporteBadge estado={item.reporte.estado} />
                      </Td>
                      <Td className="whitespace-nowrap text-xs text-slate-600">
                        {item.reporte.fechaEnvio
                          ? formatearFecha(item.reporte.fechaEnvio)
                          : "—"}
                      </Td>
                      <Td className="text-right">
                        <Link
                          href={`/reportes/${item.reporte.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:text-navy-900"
                        >
                          {esLider ? "Abrir reporte" : "Revisar"}
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
            {!esLider && pendientes.length > 8 ? (
              <p className="mt-3 text-xs text-slate-500">
                Mostrando 8 de {pendientes.length} reportes.{" "}
                <Link
                  href="/reportes?estado=pendientes"
                  className="font-semibold text-navy-700 underline-offset-2 hover:underline"
                >
                  Ver todos
                </Link>
              </p>
            ) : null}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            titulo="Top del ranking"
            descripcion={`Mejores equipos de ${periodoEvaluado.nombre} con calificación publicada.`}
            icono={<Trophy className="h-5 w-5" />}
          />
          <CardBody>
            {rankingTop.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line bg-slate-50/60 px-4 py-6 text-center text-sm text-slate-500">
                Aún no hay calificaciones publicadas en {periodoEvaluado.nombre} para tu
                ámbito.
              </p>
            ) : (
              <ol className="space-y-3">
                {rankingTop.map((fila) => (
                  <li
                    key={fila.evaluacionId}
                    className="flex items-center gap-3 rounded-xl border border-line bg-slate-50/50 px-3 py-2.5"
                  >
                    <span
                      className={
                        fila.posicion <= 3
                          ? "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold-400 text-sm font-bold text-navy-950"
                          : "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm font-bold text-navy-700"
                      }
                    >
                      {fila.posicion}
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/equipos/${fila.equipo.id}`}
                        className="block truncate text-sm font-semibold text-navy-950 hover:text-navy-700"
                      >
                        {fila.equipo.nombre}
                      </Link>
                      <p className="truncate text-xs text-slate-500">
                        {fila.zona.nombre} · {fila.region.nombre}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-sm font-semibold tabular-nums text-navy-950">
                        {fila.puntaje}%
                      </span>
                      <CalificacionBadge calificacion={fila.calificacion} />
                    </div>
                  </li>
                ))}
              </ol>
            )}
            <div className="mt-4">
              <Link
                href="/ranking"
                className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 underline-offset-2 hover:underline"
              >
                Ver ranking completo
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </CardBody>
        </Card>
      </section>

      <AvisoRubricaDemo />

      <Aviso
        tono="info"
        titulo="Datos de demostración"
        icono={<Sparkles className="h-5 w-5" />}
      >
        Fecha de referencia del prototipo: {formatearFechaLarga(HOY_DEMO)}. Los datos
        son ficticios y los cambios realizados viven en memoria hasta reiniciar el
        servidor.
      </Aviso>
    </div>
  );
}
