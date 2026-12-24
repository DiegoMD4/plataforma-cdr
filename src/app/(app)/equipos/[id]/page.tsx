import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Award,
  Building2,
  FileText,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";

import {
  Badge,
  CalificacionBadge,
  EstadoEquipoBadge,
  EstadoEvaluacionBadge,
  EstadoReporteBadge,
  type TonoBadge,
} from "@/components/ui/badge";
import { estilosBoton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { DetailItem, DetailList } from "@/components/ui/detail-list";
import { EmptyState } from "@/components/ui/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Table, Td, Th } from "@/components/ui/table";
import type { Cargo } from "@/lib/dominio";
import { ETIQUETAS_CARGO } from "@/lib/etiquetas";
import {
  formatearFecha,
  formatearNumero,
  nombreCompleto,
} from "@/lib/formato";
import { requerirSesion } from "@/server/auth";
import { puedeCrearCastillista } from "@/server/authz";
import { obtenerEquipo } from "@/server/queries/equipos";

export const metadata: Metadata = {
  title: "Detalle del equipo",
};

function tonoCargo(cargo: Cargo): TonoBadge {
  switch (cargo) {
    case "lider":
      return "gold";
    case "sublider":
    case "secretario":
    case "tesorero":
    case "coordinador":
      return "navy";
    default:
      return "neutral";
  }
}

export default async function EquipoDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const sesion = await requerirSesion();
  const { id } = await params;
  const detalle = await obtenerEquipo(sesion, id);

  if (!detalle) {
    notFound();
  }

  const {
    equipo,
    iglesia,
    zona,
    region,
    lider,
    liderSecundario,
    miembros,
    reportes,
  } = detalle;

  const puedeAgregarCastillista = puedeCrearCastillista(sesion.usuario, equipo.id);

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        migas={[
          { etiqueta: "Equipos", href: "/equipos" },
          { etiqueta: equipo.nombre },
        ]}
        eyebrow={equipo.codigo}
        titulo={equipo.nombre}
        descripcion={`${iglesia.nombre} · ${zona.nombre} · ${region.nombre}`}
        acciones={
          <>
            <EstadoEquipoBadge estado={equipo.estado} />
            {puedeAgregarCastillista ? (
              <Link
                href={`/castillistas/nuevo?equipoId=${equipo.id}`}
                className={estilosBoton({ variante: "secondary" })}
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Nuevo castillista
              </Link>
            ) : null}
          </>
        }
      />

      <section
        aria-label="Indicadores del equipo"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        <StatCard
          etiqueta="Miembros activos"
          valor={formatearNumero(detalle.miembrosActivos)}
          detalle="Integrantes sin fecha de salida"
          icono={Users}
          tono="navy"
        />
        <StatCard
          etiqueta="Promedio histórico"
          valor={
            detalle.promedioHistorico !== undefined
              ? `${detalle.promedioHistorico}%`
              : "—"
          }
          detalle={`${formatearNumero(detalle.evaluacionesPublicadas)} ${
            detalle.evaluacionesPublicadas === 1
              ? "evaluación publicada"
              : "evaluaciones publicadas"
          }`}
          icono={TrendingUp}
          tono="gold"
        />
        <StatCard
          etiqueta="Última calificación"
          valor={
            detalle.ultimaCalificacion !== undefined &&
            detalle.ultimoPuntaje !== undefined ? (
              <span className="inline-flex flex-wrap items-center gap-2">
                <CalificacionBadge
                  calificacion={detalle.ultimaCalificacion}
                  conEtiqueta
                />
                <span>{detalle.ultimoPuntaje}%</span>
              </span>
            ) : (
              "—"
            )
          }
          detalle={
            detalle.periodoUltimoId
              ? `Período ${detalle.periodoUltimoId}`
              : "Sin evaluaciones publicadas"
          }
          icono={Award}
          tono="sky"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <CardHeader
            titulo="Información del equipo"
            descripcion="Datos generales y responsables actuales."
            icono={<Building2 className="h-5 w-5" />}
          />
          <CardBody>
            <DetailList className="detail-list-single">
              <DetailItem etiqueta="Código">
                <span className="font-semibold">{equipo.codigo}</span>
              </DetailItem>
              <DetailItem etiqueta="Iglesia">
                {iglesia.nombre}{" "}
                <span className="text-xs text-slate-500">({iglesia.codigo})</span>
              </DetailItem>
              <DetailItem etiqueta="Zona">{zona.nombre}</DetailItem>
              <DetailItem etiqueta="Región">{region.nombre}</DetailItem>
              <DetailItem etiqueta="Fecha de fundación">
                {formatearFecha(equipo.fechaFundacion)}
              </DetailItem>
              <DetailItem etiqueta="Estado">
                <EstadoEquipoBadge estado={equipo.estado} />
              </DetailItem>
              <DetailItem etiqueta="Líder">
                {lider ? (
                  <Link
                    href={`/castillistas/${lider.id}`}
                    className="font-semibold text-navy-700 underline-offset-2 hover:underline"
                  >
                    {nombreCompleto(lider)}
                  </Link>
                ) : (
                  <span className="text-slate-500">Sin asignar</span>
                )}
              </DetailItem>
              {liderSecundario ? (
                <DetailItem etiqueta="Sublíder">
                  <Link
                    href={`/castillistas/${liderSecundario.id}`}
                    className="font-semibold text-navy-700 underline-offset-2 hover:underline"
                  >
                    {nombreCompleto(liderSecundario)}
                  </Link>
                </DetailItem>
              ) : null}
              <DetailItem etiqueta="Teléfono">
                {equipo.telefono || (
                  <span className="text-slate-500">—</span>
                )}
              </DetailItem>
              <DetailItem etiqueta="Correo electrónico">
                {equipo.email || (
                  <span className="text-slate-500">—</span>
                )}
              </DetailItem>
              {equipo.observaciones ? (
                <DetailItem etiqueta="Observaciones" className="sm:col-span-2">
                  {equipo.observaciones}
                </DetailItem>
              ) : null}
            </DetailList>
          </CardBody>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader
            titulo="Integrantes activos"
            descripcion={`${formatearNumero(miembros.length)} ${
              miembros.length === 1
                ? "castillista activo"
                : "castillistas activos"
            } en el equipo.`}
            icono={<Users className="h-5 w-5" />}
          />
          <CardBody>
            {miembros.length === 0 ? (
              <EmptyState
                icono={Users}
                titulo="Sin integrantes activos"
                descripcion="Este equipo todavía no tiene castillistas registrados como miembros activos."
                className="py-8"
              />
            ) : (
              <Table>
                <thead>
                  <tr className="border-b border-line">
                    <Th className="min-w-52">Castillista</Th>
                    <Th>Cargo</Th>
                    <Th>Estado</Th>
                    <Th>Teléfono</Th>
                    <Th>Ingreso</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {miembros.map(({ miembro, castillista }) => (
                    <tr key={miembro.id} className="hover:bg-navy-50/40">
                      <Td className="min-w-52">
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            nombre={nombreCompleto(castillista)}
                            tamano="sm"
                          />
                          <div className="min-w-0">
                            <Link
                              href={`/castillistas/${castillista.id}`}
                              className="block font-semibold text-navy-950 hover:text-navy-700"
                            >
                              {nombreCompleto(castillista)}
                            </Link>
                            <span className="block text-xs text-slate-500">
                              {castillista.codigo}
                            </span>
                          </div>
                        </div>
                      </Td>
                      <Td>
                        <Badge tono={tonoCargo(miembro.cargo)}>
                          {ETIQUETAS_CARGO[miembro.cargo]}
                        </Badge>
                      </Td>
                      <Td>
                        {castillista.estado === "activo" ? (
                          <Badge tono="green" punto>
                            Activo
                          </Badge>
                        ) : (
                          <Badge tono="slate" punto>
                            Inactivo
                          </Badge>
                        )}
                      </Td>
                      <Td className="whitespace-nowrap text-sm text-slate-600">
                        {castillista.telefono || "—"}
                      </Td>
                      <Td className="whitespace-nowrap text-sm text-slate-600">
                        {formatearFecha(miembro.fechaIngreso)}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </CardBody>
        </Card>
      </section>

      <Card>
        <CardHeader
          titulo="Historial de reportes"
          descripcion="Reportes mensuales del equipo, ordenados del más reciente al más antiguo."
          icono={<FileText className="h-5 w-5" />}
        />
        <CardBody>
          {reportes.length === 0 ? (
            <EmptyState
              icono={FileText}
              titulo="Sin reportes registrados"
              descripcion="Cuando se genere el primer reporte mensual del equipo aparecerá aquí."
              className="py-8"
            />
          ) : (
            <Table>
              <thead>
                <tr className="border-b border-line">
                  <Th>Período</Th>
                  <Th>Estado</Th>
                  <Th>Evaluación</Th>
                  <Th>Fecha de envío</Th>
                  <Th className="text-right">Acción</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {reportes.map((reporte) => (
                  <tr key={reporte.reporte.id} className="hover:bg-navy-50/40">
                    <Td>
                      <p className="font-medium text-navy-950">
                        {reporte.periodo.nombre}
                      </p>
                    </Td>
                    <Td>
                      <EstadoReporteBadge estado={reporte.reporte.estado} />
                    </Td>
                    <Td>
                      {reporte.evaluacion ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <CalificacionBadge
                            calificacion={reporte.evaluacion.calificacion}
                          />
                          <span className="text-sm font-semibold tabular-nums text-navy-900">
                            {reporte.evaluacion.puntajeTotal}%
                          </span>
                          <EstadoEvaluacionBadge
                            estado={reporte.evaluacion.estado}
                          />
                        </div>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap text-sm text-slate-600">
                      {reporte.reporte.fechaEnvio
                        ? formatearFecha(reporte.reporte.fechaEnvio)
                        : "—"}
                    </Td>
                    <Td className="text-right">
                      <Link
                        href={`/reportes/${reporte.reporte.id}`}
                        className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-navy-700 hover:text-navy-900"
                      >
                        Ver reporte
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
