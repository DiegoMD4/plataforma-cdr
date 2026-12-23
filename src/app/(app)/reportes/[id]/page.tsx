import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  CalendarDays,
  Camera,
  CheckCircle2,
  CircleAlert,
  ClipboardCheck,
  ClipboardList,
  History,
  ListChecks,
  MapPin,
  PlusCircle,
  Send,
  Shield,
  UserRound,
  Users,
} from "lucide-react";

import { ActionForm } from "@/components/ui/action-form";
import { Aviso, AvisoRubricaDemo, type TonoAviso } from "@/components/ui/aviso";
import {
  Badge,
  CalificacionBadge,
  EstadoEvaluacionBadge,
  EstadoReporteBadge,
  type TonoBadge,
} from "@/components/ui/badge";
import { estilosBoton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { DetailItem, DetailList } from "@/components/ui/detail-list";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Table, Td, Th } from "@/components/ui/table";
import { FormularioActividad } from "@/components/reportes/formulario-actividad";
import { FormularioEvaluacion } from "@/components/reportes/formulario-evaluacion";
import { FormularioObservacion } from "@/components/reportes/formulario-observacion";
import { HOY_DEMO, TONOS_EVIDENCIA } from "@/lib/constantes";
import type { EstadoReporte, EstadoValidacion } from "@/lib/dominio";
import {
  ETIQUETAS_ESTADO_REPORTE,
  ETIQUETAS_ESTADO_VALIDACION,
  GUIA_ESTADO_REPORTE,
} from "@/lib/etiquetas";
import {
  formatearFecha,
  formatearFechaHora,
  formatearNumero,
} from "@/lib/formato";
import { publicarEvaluacion } from "@/server/actions/evaluaciones";
import {
  enviarReporte,
  iniciarRevision,
} from "@/server/actions/reportes";
import { requerirSesion } from "@/server/auth";
import {
  puedeEnviarReporte,
  puedeEvaluarReporte,
  puedeIniciarRevision,
  puedeObservarReporte,
  puedePublicarEvaluacion,
  puedeRegistrarActividad,
} from "@/server/authz";
import { listarCategorias, obtenerReporte } from "@/server/queries/reportes";

export const metadata: Metadata = {
  title: "Detalle del reporte",
};

const formatoAporte = new Intl.NumberFormat("es-HN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const TONO_VALIDACION: Record<EstadoValidacion, TonoBadge> = {
  pendiente: "amber",
  validada: "green",
  rechazada: "red",
};

function tonoAvisoEstado(estado: EstadoReporte): TonoAviso {
  if (estado === "con_observaciones") return "amber";
  if (estado === "aprobado" || estado === "cerrado") return "green";
  return "info";
}

export default async function ReporteDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const sesion = await requerirSesion();
  const { usuario } = sesion;
  const { id } = await params;
  const detalle = await obtenerReporte(sesion, id);
  if (!detalle) notFound();

  const {
    reporte,
    equipo,
    iglesia,
    zona,
    region,
    periodo,
    actividades,
    evaluacion,
  } = detalle;

  const puedeActividad = puedeRegistrarActividad(
    usuario,
    equipo.id,
    reporte.estado,
  );
  const puedeEnviar = puedeEnviarReporte(usuario, equipo.id, reporte.estado);
  const puedeIniciar = puedeIniciarRevision(
    usuario,
    equipo.id,
    reporte.estado,
  );
  const puedeObservar = puedeObservarReporte(usuario, equipo.id, reporte.estado);
  const puedeEvaluar = puedeEvaluarReporte(usuario, equipo.id, reporte.estado);
  const puedePublicar = Boolean(
    evaluacion &&
      evaluacion.estado === "aprobada" &&
      puedePublicarEvaluacion(usuario, equipo.id),
  );

  const categorias = puedeActividad ? await listarCategorias() : [];

  const totalParticipantes = actividades.reduce(
    (total, vista) => total + vista.actividad.participantes,
    0,
  );
  const totalEvidencias = actividades.reduce(
    (total, vista) => total + vista.evidencias.length,
    0,
  );
  const actividadesCompletas =
    actividades.length > 0 &&
    actividades.every(
      (vista) =>
        Boolean(vista.actividad.nombre.trim()) &&
        Boolean(vista.actividad.descripcion.trim()) &&
        Boolean(vista.actividad.fecha) &&
        Boolean(vista.actividad.lugar.trim()) &&
        Boolean(vista.actividad.responsable.trim()) &&
        vista.actividad.participantes >= 1,
    );

  const fechaPorDefecto =
    HOY_DEMO >= periodo.fechaApertura && HOY_DEMO <= periodo.fechaLimite
      ? HOY_DEMO
      : periodo.fechaApertura;

  const hayAcciones = puedeEnviar || puedeIniciar || puedeObservar;

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        migas={[
          {
            etiqueta: "Reportes",
            href: `/reportes?periodoId=${periodo.id}`,
          },
          { etiqueta: equipo.nombre },
        ]}
        eyebrow={`Reporte mensual · ${periodo.nombre}`}
        titulo={equipo.nombre}
        descripcion={`${iglesia.nombre} · ${zona.nombre} · ${region.nombre}`}
        acciones={
          <>
            <EstadoReporteBadge estado={reporte.estado} />
            {evaluacion ? (
              <Link
                href={`/evaluaciones/${evaluacion.id}`}
                className={estilosBoton({ variante: "secondary" })}
              >
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                Ver evaluación
              </Link>
            ) : null}
            <Link
              href={`/equipos/${equipo.id}`}
              className={estilosBoton({ variante: "secondary" })}
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
              Ver equipo
            </Link>
          </>
        }
      />

      <Aviso
        tono={tonoAvisoEstado(reporte.estado)}
        titulo={`Estado actual: ${ETIQUETAS_ESTADO_REPORTE[reporte.estado]}`}
      >
        {GUIA_ESTADO_REPORTE[reporte.estado]}
      </Aviso>

      {reporte.observaciones ? (
        <Aviso
          tono="amber"
          titulo={
            reporte.estado === "con_observaciones"
              ? "Observaciones del revisor"
              : "Últimas observaciones del revisor"
          }
          icono={<CircleAlert className="h-5 w-5" />}
        >
          <p className="whitespace-pre-line">{reporte.observaciones}</p>
        </Aviso>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader
              titulo="Resumen del período"
              descripcion="Datos generales del reporte y de su equipo."
              icono={<CalendarDays className="h-5 w-5" />}
            />
            <CardBody className="space-y-5">
              <DetailList>
                <DetailItem etiqueta="Período">{periodo.nombre}</DetailItem>
                <DetailItem etiqueta="Responsable del reporte">
                  {reporte.responsable}
                </DetailItem>
                <DetailItem etiqueta="Fecha de apertura">
                  {formatearFecha(reporte.fechaApertura)}
                </DetailItem>
                <DetailItem etiqueta="Fecha límite">
                  {formatearFecha(reporte.fechaLimite)}
                </DetailItem>
                <DetailItem etiqueta="Fecha de envío">
                  {reporte.fechaEnvio
                    ? formatearFechaHora(reporte.fechaEnvio)
                    : "Aún no enviado"}
                </DetailItem>
                <DetailItem etiqueta="Equipo">
                  <Link
                    href={`/equipos/${equipo.id}`}
                    className="font-medium text-navy-800 underline-offset-2 hover:underline"
                  >
                    {equipo.nombre} ({equipo.codigo})
                  </Link>
                </DetailItem>
                <DetailItem etiqueta="Iglesia">{iglesia.nombre}</DetailItem>
                <DetailItem etiqueta="Ubicación">
                  {zona.nombre} · {region.nombre}
                </DetailItem>
              </DetailList>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-line bg-slate-50/60 p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                    Actividades
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-navy-950">
                    {formatearNumero(actividades.length)}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-slate-50/60 p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    Participantes
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-navy-950">
                    {formatearNumero(totalParticipantes)}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-slate-50/60 p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    Evidencias
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-navy-950">
                    {formatearNumero(totalEvidencias)}
                  </p>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              titulo={`Actividades registradas (${actividades.length})`}
              descripcion={`${formatearNumero(totalEvidencias)} evidencias · ${formatearNumero(totalParticipantes)} participantes acumulados`}
              icono={<ClipboardList className="h-5 w-5" />}
            />
            <CardBody>
              {actividades.length === 0 ? (
                <EmptyState
                  icono={ClipboardList}
                  titulo="Aún no hay actividades registradas"
                  descripcion={
                    puedeActividad
                      ? "Usa el formulario de abajo para registrar la primera actividad del período."
                      : "El equipo todavía no ha registrado actividades para este período."
                  }
                  className="py-8"
                />
              ) : (
                <ol className="space-y-4">
                  {actividades.map((vista) => {
                    const { actividad, categoria, evidencias } = vista;
                    return (
                      <li key={actividad.id}>
                        <article className="rounded-xl border border-line bg-white p-4">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge tono="navy">{categoria.nombre}</Badge>
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                                  <CalendarDays
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  {formatearFecha(actividad.fecha)}
                                </span>
                              </div>
                              <h3 className="mt-1.5 text-sm font-semibold text-navy-950">
                                {actividad.nombre}
                              </h3>
                            </div>
                          </div>

                          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                            {actividad.descripcion}
                          </p>

                          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-600">
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin
                                className="h-3.5 w-3.5 text-slate-400"
                                aria-hidden="true"
                              />
                              {actividad.lugar}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Users
                                className="h-3.5 w-3.5 text-slate-400"
                                aria-hidden="true"
                              />
                              {formatearNumero(actividad.participantes)}{" "}
                              participantes
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <UserRound
                                className="h-3.5 w-3.5 text-slate-400"
                                aria-hidden="true"
                              />
                              {actividad.responsable}
                            </span>
                          </div>

                          {evidencias.length > 0 ? (
                            <div className="mt-4">
                              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                Evidencias fotográficas ({evidencias.length})
                              </p>
                              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                {evidencias.map((evidencia) => {
                                  const tono =
                                    TONOS_EVIDENCIA[
                                      evidencia.tono % TONOS_EVIDENCIA.length
                                    ] ?? TONOS_EVIDENCIA[0];
                                  return (
                                    <figure
                                      key={evidencia.id}
                                      className="overflow-hidden rounded-xl border border-line bg-white"
                                    >
                                      <div
                                        role="img"
                                        aria-label={`Marcador visual de la evidencia ${evidencia.nombreArchivo}`}
                                        className={`relative flex aspect-[4/3] items-center justify-center bg-gradient-to-br ${tono}`}
                                      >
                                        <Camera
                                          className="h-7 w-7 text-white/85"
                                          aria-hidden="true"
                                        />
                                        <span className="absolute left-2 top-2">
                                          <Badge
                                            tono={
                                              TONO_VALIDACION[
                                                evidencia.estadoValidacion
                                              ]
                                            }
                                          >
                                            {
                                              ETIQUETAS_ESTADO_VALIDACION[
                                                evidencia.estadoValidacion
                                              ]
                                            }
                                          </Badge>
                                        </span>
                                        <span className="absolute bottom-2 left-2 right-2 truncate text-[11px] font-semibold text-white/95">
                                          {evidencia.nombreArchivo}
                                        </span>
                                      </div>
                                      <figcaption className="px-2.5 py-2">
                                        <p
                                          className="truncate text-[11px] font-medium text-navy-900"
                                          title={evidencia.descripcion}
                                        >
                                          {evidencia.descripcion}
                                        </p>
                                        <p className="text-[10px] text-slate-500">
                                          Cargada el{" "}
                                          {formatearFecha(evidencia.fechaCarga)}
                                        </p>
                                      </figcaption>
                                    </figure>
                                  );
                                })}
                              </div>
                            </div>
                          ) : (
                            <p className="mt-3 text-xs italic text-slate-400">
                              Sin evidencias fotográficas asociadas.
                            </p>
                          )}
                        </article>
                      </li>
                    );
                  })}
                </ol>
              )}

              {totalEvidencias > 0 ? (
                <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
                  Las miniaturas son marcadores visuales de demostración. En producción
                  las fotografías se almacenan en un servicio privado y la base de datos
                  conserva únicamente sus metadatos.
                </p>
              ) : null}
            </CardBody>
          </Card>

          {puedeActividad ? (
            <Card>
              <CardHeader
                titulo="Registrar actividad"
                descripcion="La actividad quedará asociada a este reporte y período. Al guardar, el reporte pasa a «En proceso» si estaba abierto."
                icono={<PlusCircle className="h-5 w-5" />}
              />
              <CardBody>
                <FormularioActividad
                  reporteId={reporte.id}
                  categorias={categorias}
                  fechaPorDefecto={fechaPorDefecto}
                  fechaMin={periodo.fechaApertura}
                  fechaMax={periodo.fechaLimite}
                />
              </CardBody>
            </Card>
          ) : null}

          {evaluacion ? (
            <Card>
              <CardHeader
                titulo="Evaluación del reporte"
                descripcion={`Registrada por ${evaluacion.evaluador} · ${formatearFechaHora(evaluacion.fechaEvaluacion)}`}
                icono={<ClipboardCheck className="h-5 w-5" />}
                accion={<EstadoEvaluacionBadge estado={evaluacion.estado} />}
              />
              <CardBody className="space-y-5">
                <div className="flex flex-wrap items-center gap-4 rounded-xl bg-navy-50/70 p-4 ring-1 ring-inset ring-navy-100">
                  <p className="text-4xl font-semibold tabular-nums tracking-tight text-navy-950">
                    {evaluacion.puntajeTotal}
                    <span className="ml-0.5 text-lg font-medium text-navy-500">
                      %
                    </span>
                  </p>
                  <div className="min-w-0">
                    <CalificacionBadge
                      calificacion={evaluacion.calificacion}
                      conEtiqueta
                    />
                    <p className="mt-1.5 text-xs text-slate-600">
                      Versión de criterios:{" "}
                      <span className="font-semibold text-navy-800">
                        {evaluacion.versionCriterios}
                      </span>
                    </p>
                  </div>
                  <div className="ml-auto text-right text-xs text-slate-600">
                    {evaluacion.fechaPublicacion ? (
                      <p>
                        Publicada el{" "}
                        <span className="font-semibold text-navy-900">
                          {formatearFechaHora(evaluacion.fechaPublicacion)}
                        </span>
                      </p>
                    ) : (
                      <p className="font-medium text-amber-700">
                        Pendiente de publicación
                      </p>
                    )}
                  </div>
                </div>

                {evaluacion.observaciones ? (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Observaciones del evaluador
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm text-slate-700">
                      {evaluacion.observaciones}
                    </p>
                  </div>
                ) : null}

                <div>
                  <p className="mb-2 text-sm font-semibold text-navy-950">
                    Detalle por criterio
                  </p>
                  <Table>
                    <thead>
                      <tr className="border-b border-line">
                        <Th>Criterio</Th>
                        <Th className="text-right">Ponderación</Th>
                        <Th className="text-right">Puntaje</Th>
                        <Th className="text-right">Aporte</Th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {evaluacion.detalles.map((item) => (
                        <tr key={item.criterioId}>
                          <Td className="font-medium text-navy-900">
                            {item.categoria}
                          </Td>
                          <Td className="text-right tabular-nums">
                            {item.ponderacion}%
                          </Td>
                          <Td className="text-right tabular-nums">
                            {item.puntaje}/100
                          </Td>
                          <Td className="text-right font-medium tabular-nums text-navy-900">
                            {formatoAporte.format(
                              (item.puntaje * item.ponderacion) / 100,
                            )}
                          </Td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t border-line bg-navy-50/60">
                        <Td className="font-semibold text-navy-950">
                          Total ponderado
                        </Td>
                        <Td className="text-right tabular-nums text-slate-600">
                          100%
                        </Td>
                        <Td />
                        <Td className="text-right font-semibold tabular-nums text-navy-950">
                          {evaluacion.puntajeTotal}% ({evaluacion.calificacion})
                        </Td>
                      </tr>
                    </tfoot>
                  </Table>
                </div>

                <AvisoRubricaDemo />

                {evaluacion.estado === "aprobada" && puedePublicar ? (
                  <div className="rounded-xl border border-gold-200 bg-gold-50 p-4">
                    <p className="text-sm font-semibold text-navy-950">
                      Publicar calificación
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                      Al publicar, el reporte pasa a estado «Cerrado» y el equipo
                      participa en el ranking del período. La evaluación conserva la
                      fotografía de la rúbrica con la que fue calculada.
                    </p>
                    <ActionForm
                      accion={publicarEvaluacion}
                      textoEnviar="Publicar calificación"
                      textoPendiente="Publicando…"
                      variante="gold"
                      icono={<BadgeCheck className="h-4 w-4" aria-hidden="true" />}
                      envolverClassName="mt-3 space-y-2"
                    >
                      <input
                        type="hidden"
                        name="evaluacionId"
                        value={evaluacion.id}
                      />
                    </ActionForm>
                  </div>
                ) : null}

                {evaluacion.estado === "publicada" ? (
                  <Aviso
                    tono="green"
                    titulo="Calificación publicada"
                    icono={<CheckCircle2 className="h-5 w-5" />}
                  >
                    La calificación fue publicada el{" "}
                    {formatearFechaHora(evaluacion.fechaPublicacion)}. El reporte está
                    cerrado y el equipo participa en el ranking del período.{" "}
                    <Link
                      href={`/evaluaciones/${evaluacion.id}`}
                      className="font-semibold underline underline-offset-2"
                    >
                      Ver detalle de la evaluación
                    </Link>
                    .
                  </Aviso>
                ) : null}
              </CardBody>
            </Card>
          ) : null}

          {puedeEvaluar ? (
            <Card>
              <CardHeader
                titulo="Registrar evaluación"
                descripcion="Asigna un puntaje de 0 a 100 a cada criterio. La vista previa se calcula con la rúbrica demo vigente."
                icono={<ClipboardCheck className="h-5 w-5" />}
              />
              <CardBody>
                <FormularioEvaluacion reporteId={reporte.id} />
              </CardBody>
            </Card>
          ) : null}
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader
              titulo="Acciones del flujo"
              descripcion={
                hayAcciones || puedePublicar
                  ? "Según tu perfil y el estado actual del reporte."
                  : "Tu perfil no tiene acciones disponibles en este estado."
              }
              icono={<ListChecks className="h-5 w-5" />}
            />
            <CardBody className="space-y-5">
              {puedeEnviar ? (
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-semibold text-navy-950">
                      Lista de verificación
                    </p>
                    <ul className="mt-2 space-y-2 text-xs">
                      <li className="flex items-start gap-2">
                        {actividades.length > 0 ? (
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                            aria-hidden="true"
                          />
                        ) : (
                          <CircleAlert
                            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                            aria-hidden="true"
                          />
                        )}
                        <span className="text-slate-700">
                          {actividades.length > 0
                            ? `El reporte tiene ${actividades.length} ${actividades.length === 1 ? "actividad registrada" : "actividades registradas"}.`
                            : "Registra al menos una actividad antes de enviar."}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        {actividadesCompletas ? (
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                            aria-hidden="true"
                          />
                        ) : (
                          <CircleAlert
                            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                            aria-hidden="true"
                          />
                        )}
                        <span className="text-slate-700">
                          {actividadesCompletas
                            ? "Todas las actividades tienen fecha, lugar, responsable y descripción."
                            : "Completa los campos obligatorios de las actividades."}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2
                          className={`mt-0.5 h-4 w-4 shrink-0 ${totalEvidencias > 0 ? "text-emerald-600" : "text-slate-300"}`}
                          aria-hidden="true"
                        />
                        <span className="text-slate-700">
                          {totalEvidencias > 0
                            ? `El reporte incluye ${totalEvidencias} ${totalEvidencias === 1 ? "evidencia fotográfica" : "evidencias fotográficas"}.`
                            : "Aún no hay evidencias fotográficas (recomendado, no obligatorio en el prototipo)."}
                        </span>
                      </li>
                    </ul>
                  </div>

                  <ActionForm
                    accion={enviarReporte}
                    textoEnviar={
                      reporte.estado === "con_observaciones"
                        ? "Reenviar reporte corregido"
                        : "Enviar reporte a revisión"
                    }
                    textoPendiente="Enviando…"
                    variante="gold"
                    icono={<Send className="h-4 w-4" aria-hidden="true" />}
                    completo
                  >
                    <input type="hidden" name="reporteId" value={reporte.id} />
                  </ActionForm>
                  <p className="text-[11px] leading-relaxed text-slate-500">
                    El reporte no puede enviarse si tiene campos obligatorios pendientes.
                    Mientras está en revisión no se pueden agregar actividades.
                  </p>
                </div>
              ) : null}

              {puedeIniciar ? (
                <div className="space-y-3 border-t border-line pt-4 first:border-t-0 first:pt-0">
                  <p className="text-sm font-semibold text-navy-950">
                    Iniciar revisión
                  </p>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {reporte.estado === "reenviado"
                      ? "El equipo reenvió el reporte corregido. Inicia la revisión para evaluarlo o devolverlo nuevamente."
                      : "El equipo envió su reporte. Inicia la revisión para evaluarlo o devolverlo con observaciones."}
                  </p>
                  <ActionForm
                    accion={iniciarRevision}
                    textoEnviar="Iniciar revisión"
                    textoPendiente="Iniciando…"
                    variante="primary"
                    icono={<ClipboardCheck className="h-4 w-4" aria-hidden="true" />}
                    completo
                  >
                    <input type="hidden" name="reporteId" value={reporte.id} />
                  </ActionForm>
                </div>
              ) : null}

              {puedeObservar ? (
                <div className="space-y-3 border-t border-line pt-4 first:border-t-0 first:pt-0">
                  <p className="text-sm font-semibold text-navy-950">
                    Devolver con observaciones
                  </p>
                  <p className="text-xs leading-relaxed text-slate-600">
                    Si el reporte requiere correcciones, descríbelas aquí. El equipo
                    podrá corregir y reenviar el reporte.
                  </p>
                  <FormularioObservacion reporteId={reporte.id} />
                  <div className="border-t border-dashed border-line pt-3 text-[11px] leading-relaxed text-slate-500">
                    También puedes registrar la evaluación directamente en la sección
                    «Registrar evaluación» sin devolver el reporte.
                  </div>
                </div>
              ) : null}

              {!hayAcciones ? (
                <div className="space-y-2 text-sm text-slate-600">
                  <p>
                    No tienes acciones disponibles sobre este reporte en su estado
                    actual.
                  </p>
                  {puedePublicar ? (
                    <p className="text-xs text-slate-500">
                      La calificación está aprobada y lista para publicarse desde la
                      sección «Evaluación del reporte».
                    </p>
                  ) : null}
                  {reporte.estado === "en_revision" && puedeEvaluar ? (
                    <p className="text-xs text-slate-500">
                      Registra la evaluación o devuelve el reporte con observaciones
                      usando las tarjetas principales.
                    </p>
                  ) : null}
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              titulo="Historial del reporte"
              descripcion="Cambios de estado registrados en orden cronológico."
              icono={<History className="h-5 w-5" />}
            />
            <CardBody>
              <ol className="relative space-y-4 border-l border-line pl-4">
                {reporte.historial.map((item, indice) => (
                  <li
                    key={`${item.estado}-${indice}`}
                    className="relative"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-navy-600"
                    />
                    <EstadoReporteBadge estado={item.estado} />
                    <p className="mt-1 text-[11px] text-slate-500">
                      {formatearFechaHora(item.fecha)} · {item.usuario}
                    </p>
                    {item.comentario ? (
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {item.comentario}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
