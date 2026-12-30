import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye, UserPlus } from "lucide-react";

import {
  Badge,
  CalificacionBadge,
  EstadoEquipoBadge,
  EstadoEvaluacionBadge,
  EstadoReporteBadge,
  type TonoBadge,
} from "@/components/ui/badge";
import { AvisoEquipoNoOperativo } from "@/components/equipos/aviso-equipo-no-operativo";
import { DialogoEditarEquipo } from "@/components/equipos/dialogo-editar-equipo";
import { estilosBoton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { DetailItem, DetailList } from "@/components/ui/detail-list";
import { EmptyState } from "@/components/ui/empty-state";
import { EnlaceIconoAccion } from "@/components/ui/enlace-icono-accion";
import { Avatar } from "@/components/ui/avatar";
import { PageHeader } from "@/components/ui/page-header";
import { Paginacion } from "@/components/ui/pagination";
import { StatCard } from "@/components/ui/stat-card";
import { Table, Td, Th } from "@/components/ui/table";
import type { Cargo } from "@/lib/dominio";
import { ETIQUETAS_CARGO } from "@/lib/etiquetas";
import { CLASE_ACCION_OVERLAY } from "@/lib/estilos-tabla";
import { motivoNoOperativo } from "@/lib/seleccion";
import {
  formatearFecha,
  formatearNumero,
  nombreCompleto,
} from "@/lib/formato";
import { hrefPagina, paginaValida, REGISTROS_POR_PAGINA } from "@/lib/paginacion";
import { requerirSesion } from "@/server/auth";
import { puedeCrearCastillista, puedeEditarEquipos } from "@/server/authz";
import { obtenerEquipo } from "@/server/queries/equipos";
import { listarIglesiasEnAlcance } from "@/server/queries/organizacion";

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
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pagina?: string | string[] }>;
}) {
  const sesion = await requerirSesion();
  const [{ id }, query] = await Promise.all([params, searchParams]);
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

  const motivoEquipo = motivoNoOperativo({
    equipo: equipo.estado,
    iglesia: iglesia.estado,
    zona: zona.estado,
    region: region.estado,
  });
  const puedeAgregarCastillista =
    motivoEquipo === null &&
    puedeCrearCastillista(sesion.usuario, equipo.id);
  const puedeEditar = puedeEditarEquipos(sesion.usuario);
  const iglesiasOpciones = puedeEditar
    ? await listarIglesiasEnAlcance(sesion)
    : [];
  const totalPaginasMiembros = Math.max(
    1,
    Math.ceil(miembros.length / REGISTROS_POR_PAGINA),
  );
  const valorPagina = Array.isArray(query.pagina)
    ? query.pagina[0]
    : query.pagina;
  const paginaMiembros = paginaValida(valorPagina, totalPaginasMiembros);
  const miembrosPagina = miembros.slice(
    (paginaMiembros - 1) * REGISTROS_POR_PAGINA,
    paginaMiembros * REGISTROS_POR_PAGINA,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        migas={[
          { etiqueta: "Equipos", href: "/equipos" },
          { etiqueta: equipo.nombre },
        ]}
        titulo={equipo.nombre}
        descripcion={`${iglesia.nombre} · ${zona.nombre} · ${region.nombre}`}
        acciones={
          <>
            <EstadoEquipoBadge estado={equipo.estado} />
            {puedeEditar ? (
              <DialogoEditarEquipo
                equipo={equipo}
                iglesias={iglesiasOpciones}
              />
            ) : null}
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

      {motivoEquipo ? (
        <AvisoEquipoNoOperativo
          motivo={motivoEquipo}
          equipo={equipo.nombre}
          iglesia={iglesia.nombre}
          zona={zona.nombre}
          region={region.nombre}
        >
          Mientras el equipo no sea operativo, no se pueden registrar nuevos
          castillistas ni operar con actividades y reportes nuevos. El
          historial y los reportes existentes siguen consultándose.
        </AvisoEquipoNoOperativo>
      ) : null}

      <section
        aria-label="Indicadores del equipo"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        <StatCard
          etiqueta="Miembros activos"
          valor={formatearNumero(detalle.miembrosActivos)}
          detalle="Integrantes sin fecha de salida"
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
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <CardHeader
            titulo="Información del equipo"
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
          />
          <CardBody>
            {miembros.length === 0 ? (
              <EmptyState
                titulo="Sin integrantes activos"
                descripcion="Este equipo todavía no tiene castillistas registrados como miembros activos."
                className="py-8"
              />
            ) : (
              <div>
                <Table>
                <thead className="bg-slate-50 dark:bg-navy-900/70">
                  <tr className="border-b border-line">
                    <Th className="min-w-52 dark:text-navy-300">
                      Castillista
                    </Th>
                    <Th className="dark:text-navy-300">Cargo</Th>
                    <Th className="dark:text-navy-300" />
                    <Th className="dark:text-navy-300">Teléfono</Th>
                    <Th className="dark:text-navy-300">Ingreso</Th>
                    <Th className="text-right dark:text-navy-300">Acciones</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {miembrosPagina.map(({ miembro, castillista }) => (
                    <tr
                      key={miembro.id}
                      className="relative cursor-pointer transition-colors hover:bg-navy-50/40"
                    >
                      <Td className="min-w-52">
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            nombre={nombreCompleto(castillista)}
                            tamano="sm"
                          />
                          <div className="min-w-0">
                            <Link
                              href={`/castillistas/${castillista.id}`}
                              className="relative z-20 block font-semibold text-navy-950 hover:text-navy-700"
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
                        {castillista.estado === "inactivo" ? (
                          <Badge tono="red" punto>
                            Inactivo
                          </Badge>
                        ) : null}
                      </Td>
                      <Td className="whitespace-nowrap text-sm text-slate-600">
                        {castillista.telefono || "—"}
                      </Td>
                      <Td className="whitespace-nowrap text-sm text-slate-600">
                        {formatearFecha(miembro.fechaIngreso)}
                      </Td>
                      <Td className="text-right">
                        <EnlaceIconoAccion
                          href={`/castillistas/${castillista.id}`}
                          icono={Eye}
                          etiqueta={`Ver ficha de ${nombreCompleto(castillista)}`}
                          titulo="Ver ficha"
                          className={CLASE_ACCION_OVERLAY}
                        />
                      </Td>
                    </tr>
                  ))}
                </tbody>
                </Table>
                <Paginacion
                  paginaActual={paginaMiembros}
                  totalPaginas={totalPaginasMiembros}
                  crearHref={(numero) =>
                    hrefPagina(`/equipos/${equipo.id}`, query, numero)
                  }
                  etiqueta="Paginación de integrantes"
                  className="pt-4"
                />
              </div>
            )}
          </CardBody>
        </Card>
      </section>

      <Card>
        <CardHeader
          titulo="Historial de reportes"
          descripcion="Reportes mensuales del equipo, ordenados del más reciente al más antiguo."
        />
        <CardBody>
          {reportes.length === 0 ? (
            <EmptyState
              titulo="Sin reportes registrados"
              descripcion="Cuando se genere el primer reporte mensual del equipo aparecerá aquí."
              className="py-8"
            />
          ) : (
            <Table>
              <thead className="bg-slate-50 dark:bg-navy-900/70">
                <tr className="border-b border-line">
                  <Th className="dark:text-navy-300">Período</Th>
                  <Th className="dark:text-navy-300">Estado</Th>
                  <Th className="dark:text-navy-300">Evaluación</Th>
                  <Th className="dark:text-navy-300">Fecha de envío</Th>
                  <Th className="text-right dark:text-navy-300">Acciones</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {reportes.map((reporte) => (
                  <tr
                    key={reporte.reporte.id}
                    className="relative cursor-pointer transition-colors hover:bg-navy-50/40"
                  >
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
                      <EnlaceIconoAccion
                        href={`/reportes/${reporte.reporte.id}`}
                        icono={Eye}
                        etiqueta={`Ver reporte de ${reporte.periodo.nombre}`}
                        titulo="Ver reporte"
                        className={CLASE_ACCION_OVERLAY}
                      />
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
