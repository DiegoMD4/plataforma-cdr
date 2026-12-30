import type { Metadata } from "next";
import Link from "next/link";
import {
  Eye,
  Filter,
  Trophy,
} from "lucide-react";

import { CalificacionBadge, EstadoEvaluacionBadge } from "@/components/ui/badge";
import { estilosBoton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { EnlaceIconoAccion } from "@/components/ui/enlace-icono-accion";
import { PageHeader } from "@/components/ui/page-header";
import { Paginacion } from "@/components/ui/pagination";
import { StatCard } from "@/components/ui/stat-card";
import { Table, Td, Th } from "@/components/ui/table";
import type { EstadoEvaluacion, FiltrosEvaluaciones } from "@/lib/dominio";
import { ETIQUETAS_ESTADO_EVALUACION } from "@/lib/etiquetas";
import { CLASE_ACCION_OVERLAY } from "@/lib/estilos-tabla";
import { formatearFecha } from "@/lib/formato";
import { hrefPagina, paginaValida, REGISTROS_POR_PAGINA } from "@/lib/paginacion";
import { requerirSesion } from "@/server/auth";
import { listarEvaluaciones } from "@/server/queries/evaluaciones";
import { listarPeriodos } from "@/server/queries/reportes";

export const metadata: Metadata = {
  title: "Evaluaciones",
};

interface EvaluacionesPageProps {
  searchParams: Promise<{
    periodoId?: string | string[];
    estado?: string | string[];
    pagina?: string | string[];
  }>;
}

function primerValor(valor: string | string[] | undefined): string | undefined {
  return Array.isArray(valor) ? valor[0] : valor;
}

export default async function EvaluacionesPage({
  searchParams,
}: EvaluacionesPageProps) {
  const sesion = await requerirSesion();
  const params = await searchParams;

  const periodos = await listarPeriodos();
  const periodoMasReciente = periodos[0]?.id;

  const periodoParam = primerValor(params.periodoId);
  const periodoSeleccionado =
    periodoParam === "todos"
      ? "todos"
      : periodos.some((periodo) => periodo.id === periodoParam)
        ? periodoParam
        : periodoMasReciente;

  const estadoParam = primerValor(params.estado);
  const estadoSeleccionado: EstadoEvaluacion | undefined =
    estadoParam === "aprobada" || estadoParam === "publicada"
      ? estadoParam
      : undefined;

  const filtros: FiltrosEvaluaciones = {};
  if (periodoSeleccionado && periodoSeleccionado !== "todos") {
    filtros.periodoId = periodoSeleccionado;
  }
  if (estadoSeleccionado) {
    filtros.estado = estadoSeleccionado;
  }

  const evaluaciones = await listarEvaluaciones(sesion, filtros);

  const total = evaluaciones.length;
  const totalPaginas = Math.max(1, Math.ceil(total / REGISTROS_POR_PAGINA));
  const pagina = paginaValida(primerValor(params.pagina), totalPaginas);
  const evaluacionesPagina = evaluaciones.slice(
    (pagina - 1) * REGISTROS_POR_PAGINA,
    pagina * REGISTROS_POR_PAGINA,
  );
  const publicadas = evaluaciones.filter(
    (item) => item.evaluacion.estado === "publicada",
  ).length;
  const aprobadasSinPublicar = total - publicadas;
  const promedio =
    total > 0
      ? Math.round(
          evaluaciones.reduce(
            (suma, item) => suma + item.evaluacion.puntajeTotal,
            0,
          ) / total,
        )
      : null;

  const periodoActual = periodos.find(
    (periodo) => periodo.id === periodoSeleccionado,
  );
  const periodoTexto =
    periodoSeleccionado === "todos" || !periodoActual
      ? "Todos los períodos"
      : periodoActual.nombre;

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Evaluaciones"
        descripcion="Calificaciones registradas con la rúbrica demo versionada. Las evaluaciones aprobadas aún no son visibles en el ranking hasta que se publican."
        acciones={
          <Link
            href="/ranking"
            className={estilosBoton({ variante: "secondary" })}
          >
            <Trophy className="h-4 w-4" aria-hidden="true" />
            Ver ranking
          </Link>
        }
      />

      <section
        aria-label="Indicadores de evaluaciones"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          etiqueta="Evaluaciones mostradas"
          valor={total}
          detalle={periodoTexto}
        />
        <StatCard
          etiqueta="Publicadas"
          valor={publicadas}
          detalle="Visibles en el ranking"
        />
        <StatCard
          etiqueta="Aprobadas sin publicar"
          valor={aprobadasSinPublicar}
          detalle="Pendientes de publicación"
        />
        <StatCard
          etiqueta="Promedio"
          valor={promedio !== null ? `${promedio}%` : "—"}
          detalle="Puntaje promedio de las evaluaciones mostradas"
        />
      </section>

      <Card>
        <CardBody className="p-5">
          <form
            method="get"
            action="/evaluaciones"
            className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          >
            <div>
              <label htmlFor="filtro-periodo" className="campo-etiqueta">
                Período
              </label>
              <select
                id="filtro-periodo"
                name="periodoId"
                defaultValue={periodoSeleccionado ?? "todos"}
                className="campo"
              >
                <option value="todos">Todos los períodos</option>
                {periodos.map((periodo) => (
                  <option key={periodo.id} value={periodo.id}>
                    {periodo.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filtro-estado" className="campo-etiqueta">
                Estado
              </label>
              <select
                id="filtro-estado"
                name="estado"
                defaultValue={estadoSeleccionado ?? ""}
                className="campo"
              >
                <option value="">Todos</option>
                <option value="aprobada">
                  {ETIQUETAS_ESTADO_EVALUACION.aprobada}
                </option>
                <option value="publicada">
                  {ETIQUETAS_ESTADO_EVALUACION.publicada}
                </option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <button
                type="submit"
                className={estilosBoton({ variante: "primary" })}
              >
                <Filter className="h-4 w-4" aria-hidden="true" />
                Aplicar filtros
              </button>
              <Link
                href="/evaluaciones"
                className={estilosBoton({ variante: "ghost" })}
              >
                Limpiar
              </Link>
            </div>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          titulo="Evaluaciones registradas"
          descripcion={`${total} ${total === 1 ? "evaluación" : "evaluaciones"} · ${periodoTexto}${
            estadoSeleccionado
              ? ` · ${ETIQUETAS_ESTADO_EVALUACION[estadoSeleccionado]}`
              : ""
          }`}
        />
        <CardBody>
          {evaluaciones.length === 0 ? (
            <EmptyState
              titulo="Sin evaluaciones"
              descripcion="No hay evaluaciones registradas que coincidan con los filtros seleccionados."
              accion={
                <Link
                  href="/evaluaciones"
                  className={estilosBoton({ variante: "ghost", tamano: "sm" })}
                >
                  Limpiar filtros
                </Link>
              }
              className="py-8"
            />
          ) : (
            <Table>
              <thead>
                <tr className="border-b border-line">
                  <Th>Equipo</Th>
                  <Th>Período</Th>
                  <Th className="text-right">Puntaje</Th>
                  <Th>Calificación</Th>
                  <Th>Estado</Th>
                  <Th>Evaluador</Th>
                  <Th>Fecha de evaluación</Th>
                  <Th className="text-right">Acciones</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {evaluacionesPagina.map((item) => (
                  <tr
                    key={item.evaluacion.id}
                    className="relative cursor-pointer transition-colors hover:bg-navy-50/40"
                  >
                    <Td>
                      <Link
                        href={`/equipos/${item.equipo.id}`}
                        className="relative z-20 font-semibold text-navy-950 hover:text-navy-700"
                      >
                        {item.equipo.nombre}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {item.equipo.codigo} · {item.iglesia.nombre}
                      </p>
                    </Td>
                    <Td className="whitespace-nowrap">{item.periodo.nombre}</Td>
                    <Td className="text-right font-semibold tabular-nums text-navy-950">
                      {item.evaluacion.puntajeTotal}%
                    </Td>
                    <Td>
                      <CalificacionBadge
                        calificacion={item.evaluacion.calificacion}
                        conEtiqueta
                      />
                    </Td>
                    <Td>
                      <EstadoEvaluacionBadge
                        estado={item.evaluacion.estado}
                      />
                    </Td>
                    <Td className="whitespace-nowrap text-xs text-slate-600">
                      {item.evaluacion.evaluador}
                    </Td>
                    <Td className="whitespace-nowrap text-xs text-slate-600">
                      {formatearFecha(item.evaluacion.fechaEvaluacion)}
                    </Td>
                    <Td className="text-right">
                      <EnlaceIconoAccion
                        href={`/evaluaciones/${item.evaluacion.id}`}
                        icono={Eye}
                        etiqueta={`Ver evaluación de ${item.equipo.nombre} de ${item.periodo.nombre}`}
                        titulo="Ver evaluación"
                        className={CLASE_ACCION_OVERLAY}
                      />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
          <Paginacion
            paginaActual={pagina}
            totalPaginas={totalPaginas}
            crearHref={(numero) => hrefPagina("/evaluaciones", params, numero)}
            etiqueta="Paginación de evaluaciones"
            className="pt-4"
          />
        </CardBody>
      </Card>
    </div>
  );
}
