"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Power, PowerOff } from "lucide-react";

import { DialogoCambioEstado } from "@/components/estructura/dialogo-cambio-estado";
import { Avatar } from "@/components/ui/avatar";
import { Badge, type TonoBadge } from "@/components/ui/badge";
import { BotonIconoAccion } from "@/components/ui/tabla-acciones";
import { Table, Td, Th } from "@/components/ui/table";
import type { Cargo, CastillistaResumen } from "@/lib/dominio";
import { ETIQUETAS_CARGO } from "@/lib/etiquetas";
import { CLASE_FILA, manejarTeclaFila } from "@/lib/estilos-tabla";
import { formatearFecha, nombreCompleto } from "@/lib/formato";
import { cambiarEstadoCastillista } from "@/server/actions/castillistas";

interface TablaCastillistasProps {
  castillistas: readonly CastillistaResumen[];
  puedeGestionar: boolean;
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

export function TablaCastillistas({
  castillistas,
  puedeGestionar,
}: TablaCastillistasProps) {
  const router = useRouter();
  const [castillistaCambio, setCastillistaCambio] =
    useState<CastillistaResumen | null>(null);
  const esDesactivar = castillistaCambio?.castillista.estado === "activo";

  function abrirFicha(castillistaId: string) {
    router.push(`/castillistas/${castillistaId}`);
  }

  return (
    <>
      <Table>
        <thead className="bg-slate-50 dark:bg-navy-900/70">
          <tr>
            <Th className="dark:text-navy-300">Castillista</Th>
            <Th className="dark:text-navy-300">Equipo</Th>
            <Th className="dark:text-navy-300">Cargo</Th>
            <Th className="dark:text-navy-300" />
            <Th className="dark:text-navy-300">Ingreso</Th>
            <Th className="text-right dark:text-navy-300">Acciones</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {castillistas.map((item) => {
            const id = item.castillista.id;
            const nombre = nombreCompleto(item.castillista);
            const activo = item.castillista.estado === "activo";
            return (
              <tr
                key={id}
                tabIndex={0}
                onClick={() => abrirFicha(id)}
                onKeyDown={(event) =>
                  manejarTeclaFila(event, () => abrirFicha(id))
                }
                className={CLASE_FILA}
              >
                <Td>
                  <div className="flex items-center gap-3">
                    <Avatar nombre={nombre} tamano="sm" />
                    <div className="min-w-0">
                      <p className="font-semibold text-navy-950 dark:text-white">
                        {nombre}
                      </p>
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
                        onClick={(event) => event.stopPropagation()}
                        className="font-medium text-navy-800 underline-offset-2 hover:text-navy-600 hover:underline dark:text-navy-100"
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
                  {!activo ? (
                    <Badge tono="red" punto>
                      Inactivo
                    </Badge>
                  ) : null}
                </Td>
                <Td className="whitespace-nowrap text-xs text-slate-600">
                  {formatearFecha(
                    item.fechaIngresoEquipo ?? item.castillista.fechaIngreso,
                  )}
                </Td>
                <Td className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <BotonIconoAccion
                      icono={Eye}
                      etiqueta={`Ver ficha de ${nombre}`}
                      titulo="Ver ficha"
                      tono="ver"
                      onClick={() => abrirFicha(id)}
                    />
                    {puedeGestionar ? (
                      <BotonIconoAccion
                        icono={activo ? PowerOff : Power}
                        etiqueta={
                          activo
                            ? `Desactivar a ${nombre}`
                            : `Activar a ${nombre}`
                        }
                        titulo={activo ? "Desactivar" : "Activar"}
                        tono={activo ? "desactivar" : "activar"}
                        onClick={() => setCastillistaCambio(item)}
                      />
                    ) : null}
                  </div>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>

      <DialogoCambioEstado
        abierto={castillistaCambio !== null}
        onCerrar={() => setCastillistaCambio(null)}
        titulo={esDesactivar ? "Desactivar castillista" : "Activar castillista"}
        subtitulo={
          castillistaCambio
            ? `${nombreCompleto(castillistaCambio.castillista)} · ${castillistaCambio.castillista.codigo}`
            : ""
        }
        tituloId="estado-castillista-titulo"
        campoId="castillistaId"
        idValor={castillistaCambio?.castillista.id ?? ""}
        estadoNuevo={esDesactivar ? "inactivo" : "activo"}
        camposExtra={[
          {
            nombre: "equipoId",
            valor: castillistaCambio?.equipo?.id ?? "",
          },
        ]}
        accion={cambiarEstadoCastillista}
        textoConfirmar={
          esDesactivar ? "Desactivar castillista" : "Activar castillista"
        }
        textoPendiente={esDesactivar ? "Desactivando…" : "Activando…"}
        variante={esDesactivar ? "danger" : "primary"}
        mensaje={
          esDesactivar
            ? `El castillista ${castillistaCambio ? nombreCompleto(castillistaCambio.castillista) : ""} pasará a estado Inactivo. No se elimina ningún registro ni se pierde su historial o sus membresías.`
            : `El castillista ${castillistaCambio ? nombreCompleto(castillistaCambio.castillista) : ""} pasará a estado Activo y conservará su historial y membresías actuales.`
        }
      />
    </>
  );
}
