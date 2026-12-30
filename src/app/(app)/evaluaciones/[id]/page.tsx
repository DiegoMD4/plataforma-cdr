import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  FileText,
} from "lucide-react";

import { AvisoEquipoNoOperativo } from "@/components/equipos/aviso-equipo-no-operativo";
import { ActionForm } from "@/components/ui/action-form";
import { Aviso, AvisoRubricaDemo } from "@/components/ui/aviso";
import {
  Badge,
  CalificacionBadge,
  EstadoEvaluacionBadge,
  EstadoReporteBadge,
} from "@/components/ui/badge";
import { estilosBoton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { DetailItem, DetailList } from "@/components/ui/detail-list";
import { PageHeader } from "@/components/ui/page-header";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Table, Td, Th } from "@/components/ui/table";
import { GUIA_ESTADO_REPORTE } from "@/lib/etiquetas";
import { formatearFechaLarga, formatearFechaHora } from "@/lib/formato";
import { motivoNoOperativo } from "@/lib/seleccion";
import { requerirSesion } from "@/server/auth";
import { puedePublicarEvaluacion } from "@/server/authz";
import { publicarEvaluacion } from "@/server/actions/evaluaciones";
import { obtenerEvaluacion } from "@/server/queries/evaluaciones";

export const metadata: Metadata = {
  title: "Detalle de evaluación",
};

interface EvaluacionDetallePageProps {
  params: Promise<{ id: string }>;
}

const FORMATO_APORTE = new Intl.NumberFormat("es-HN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatearAporte(puntaje: number, ponderacion: number): string {
  return FORMATO_APORTE.format(Math.round(puntaje * ponderacion) / 100);
}

export default async function EvaluacionDetallePage({
  params,
}: EvaluacionDetallePageProps) {
  const sesion = await requerirSesion();
  const { usuario } = sesion;
  const { id } = await params;

  const evaluacionResumen = await obtenerEvaluacion(sesion, id);
  if (!evaluacionResumen) notFound();

  const { evaluacion, reporte, equipo, iglesia, zona, region, periodo } =
    evaluacionResumen;

  const puedePublicar = puedePublicarEvaluacion(usuario, evaluacion.equipoId);
  const observaciones = evaluacion.observaciones.trim();
  const motivoEquipo = motivoNoOperativo({
    equipo: equipo.estado,
    iglesia: iglesia.estado,
    zona: zona.estado,
    region: region.estado,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        migas={[
          { etiqueta: "Evaluaciones", href: "/evaluaciones" },
          { etiqueta: "Detalle" },
        ]}
        titulo={equipo.nombre}
        descripcion={`${iglesia.nombre} · ${zona.nombre} · ${region.nombre}`}
        acciones={
          <>
            <EstadoEvaluacionBadge estado={evaluacion.estado} />
            <Link
              href={`/reportes/${reporte.id}`}
              className={estilosBoton({ variante: "secondary" })}
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              Ver reporte
            </Link>
            <Link
              href={`/equipos/${equipo.id}`}
              className={estilosBoton({ variante: "ghost" })}
            >
              Ver equipo
            </Link>
          </>
        }
      />

      {motivoEquipo ? (
        <AvisoEquipoNoOperativo
          motivo={motivoEquipo}
          equipo={equipo.nombre}
          iglesia={iglesia.nombre}
          zona={zona.nombre}
          region={region.nombre}
        >
          La revisión y publicación de evaluaciones existentes siguen
          disponibles.
        </AvisoEquipoNoOperativo>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader
              titulo="Resultado general"
              descripcion={`Evaluación registrada el ${formatearFechaLarga(evaluacion.fechaEvaluacion)}.`}
            />
            <CardBody className="space-y-5">
              <div className="flex flex-wrap items-center gap-4 rounded-xl bg-navy-50/70 p-4 ring-1 ring-inset ring-navy-100">
                <p className="text-4xl font-semibold tracking-tight text-navy-950 tabular-nums">
                  {evaluacion.puntajeTotal}%
                </p>
                <CalificacionBadge
                  calificacion={evaluacion.calificacion}
                  conEtiqueta
                />
              </div>

              <ProgressBar
                valor={evaluacion.puntajeTotal}
                tono="gold"
                etiqueta={`Puntaje total de la evaluación: ${evaluacion.puntajeTotal}%`}
              />

              <DetailList>
                <DetailItem etiqueta="Equipo">
                  <Link
                    href={`/equipos/${equipo.id}`}
                    className="font-semibold text-navy-800 hover:underline"
                  >
                    {equipo.nombre}
                  </Link>
                  <span className="block text-xs text-slate-500">
                    {equipo.codigo}
                  </span>
                </DetailItem>
                <DetailItem etiqueta="Período">{periodo.nombre}</DetailItem>
                <DetailItem etiqueta="Evaluador">
                  {evaluacion.evaluador}
                </DetailItem>
                <DetailItem etiqueta="Fecha de evaluación">
                  {formatearFechaLarga(evaluacion.fechaEvaluacion)}
                </DetailItem>
                <DetailItem etiqueta="Fecha de publicación">
                  {evaluacion.fechaPublicacion
                    ? formatearFechaHora(evaluacion.fechaPublicacion)
                    : "Pendiente de publicación"}
                </DetailItem>
                <DetailItem etiqueta="Versión de criterios">
                  <Badge tono="neutral">{evaluacion.versionCriterios}</Badge>
                </DetailItem>
                <DetailItem
                  etiqueta="Observaciones"
                  className="sm:col-span-2"
                >
                  {observaciones ? (
                    <span className="whitespace-pre-line">{observaciones}</span>
                  ) : (
                    <span className="text-slate-500">Sin observaciones</span>
                  )}
                </DetailItem>
              </DetailList>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              titulo="Detalle por criterio"
              descripcion="Puntaje obtenido en cada criterio de la rúbrica y su aporte ponderado al total."
            />
            <CardBody className="space-y-4">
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
                  {evaluacion.detalles.map((detalle) => (
                    <tr key={detalle.criterioId}>
                      <Td className="font-medium text-navy-950">
                        {detalle.categoria}
                      </Td>
                      <Td className="text-right tabular-nums">
                        {detalle.ponderacion}%
                      </Td>
                      <Td className="text-right tabular-nums">
                        {detalle.puntaje}
                      </Td>
                      <Td className="text-right tabular-nums">
                        {formatearAporte(detalle.puntaje, detalle.ponderacion)}
                      </Td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-line bg-slate-50/70">
                    <td
                      colSpan={3}
                      className="px-4 py-3 text-right text-sm font-semibold text-navy-950"
                    >
                      Total ponderado
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-semibold tabular-nums text-navy-950">
                      {evaluacion.puntajeTotal}% ({evaluacion.calificacion})
                    </td>
                  </tr>
                </tfoot>
              </Table>

              <AvisoRubricaDemo />

              <p className="text-xs leading-relaxed text-slate-500">
                Versión de criterios: {evaluacion.versionCriterios}. Esta
                evaluación conserva la fotografía de la rúbrica con la que fue
                calculada; cambios futuros no la alteran.
              </p>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-1">
          <Card>
            <CardHeader
              titulo="Publicación"
            />
            <CardBody className="space-y-4">
              {evaluacion.estado === "aprobada" ? (
                puedePublicar ? (
                  <>
                    <ActionForm
                      accion={publicarEvaluacion}
                      textoEnviar="Publicar calificación"
                      textoPendiente="Publicando…"
                      variante="gold"
                      completo
                    >
                      <input
                        type="hidden"
                        name="evaluacionId"
                        value={evaluacion.id}
                      />
                    </ActionForm>
                    <p className="text-xs leading-relaxed text-slate-500">
                      Al publicar, el reporte pasa a cerrado y el equipo aparece
                      en el ranking del período.
                    </p>
                  </>
                ) : (
                  <Aviso tono="amber" titulo="Pendiente de publicación">
                    La evaluación está aprobada pero pendiente de publicación.
                  </Aviso>
                )
              ) : (
                <Aviso tono="green" titulo="Calificación publicada">
                  <p>
                    {evaluacion.fechaPublicacion
                      ? `Publicada el ${formatearFechaHora(evaluacion.fechaPublicacion)}.`
                      : "La calificación ya está publicada."}
                  </p>
                  <p className="mt-1">
                    <Link
                      href={`/ranking?periodoId=${periodo.id}`}
                      className="font-semibold underline underline-offset-2 hover:text-emerald-950"
                    >
                      Ver en el ranking
                    </Link>
                  </p>
                </Aviso>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              titulo="Flujo del reporte"
            />
            <CardBody className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <EstadoReporteBadge estado={reporte.estado} />
                <span className="text-xs text-slate-500">
                  {periodo.nombre}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-600">
                {GUIA_ESTADO_REPORTE[reporte.estado]}
              </p>
              <Link
                href={`/reportes/${reporte.id}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:text-navy-900"
              >
                Abrir reporte
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              titulo="Resumen del equipo"
            />
            <CardBody>
              <DetailList className="sm:grid-cols-1">
                <DetailItem etiqueta="Código">{equipo.codigo}</DetailItem>
                <DetailItem etiqueta="Iglesia">{iglesia.nombre}</DetailItem>
                <DetailItem etiqueta="Zona">{zona.nombre}</DetailItem>
                <DetailItem etiqueta="Región">{region.nombre}</DetailItem>
              </DetailList>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
