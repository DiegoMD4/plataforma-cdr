"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, Pencil, Power, PowerOff } from "lucide-react";

import { DialogoCambioEstado } from "@/components/estructura/dialogo-cambio-estado";
import { DialogoModal } from "@/components/estructura/dialogo-modal";
import { FormularioEdicionEquipo } from "@/components/equipos/formulario-equipo";
import { Badge, CalificacionBadge } from "@/components/ui/badge";
import { BotonIconoAccion } from "@/components/ui/tabla-acciones";
import { Table, Td, Th } from "@/components/ui/table";
import type { EquipoResumen, OpcionIglesia } from "@/lib/dominio";
import { ETIQUETAS_ESTADO_EQUIPO } from "@/lib/etiquetas";
import {
  CLASE_FILA,
  manejarTeclaFila,
} from "@/lib/estilos-tabla";
import { formatearNumero } from "@/lib/formato";
import {
  esEquipoConAlerta,
  etiquetaMotivoNoOperativo,
  motivoNoOperativo,
} from "@/lib/seleccion";
import { cambiarEstadoEquipo } from "@/server/actions/equipos";

interface TablaEquiposProps {
  equipos: readonly EquipoResumen[];
  iglesias: readonly OpcionIglesia[];
  puedeEditar: boolean;
}

export function TablaEquipos({
  equipos,
  iglesias,
  puedeEditar,
}: TablaEquiposProps) {
  const router = useRouter();
  const [equipoEdicion, setEquipoEdicion] = useState<EquipoResumen | null>(null);
  const [equipoCambio, setEquipoCambio] = useState<EquipoResumen | null>(null);
  const esDesactivar = equipoCambio?.equipo.estado === "activo";
  const estadoNuevo = esDesactivar ? "inactivo" : "activo";

  function abrirFicha(equipoId: string) {
    router.push(`/equipos/${equipoId}`);
  }

  return (
    <>
      <Table>
        <thead className="bg-slate-50 dark:bg-navy-900/70">
          <tr>
            <Th className="dark:text-navy-300">Equipo</Th>
            <Th className="dark:text-navy-300">Ubicación</Th>
            <Th className="dark:text-navy-300">Líder</Th>
            <Th className="text-right dark:text-navy-300">Miembros</Th>
            <Th className="dark:text-navy-300" />
            <Th className="dark:text-navy-300">Última calificación</Th>
            <Th className="text-right dark:text-navy-300">Acciones</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {equipos.map((item) => {
            const activo = item.equipo.estado === "activo";
            const id = item.equipo.id;
            const motivoEstructura = motivoNoOperativo({
              iglesia: item.iglesia.estado,
              zona: item.zona.estado,
              region: item.region.estado,
            });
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
                  <p className="font-semibold text-navy-950 dark:text-white">
                    {item.equipo.nombre}
                  </p>
                  <p className="text-xs text-slate-500">{item.equipo.codigo}</p>
                </Td>
                <Td>
                  <p className="text-navy-900 dark:text-navy-100">
                    {item.iglesia.nombre}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.zona.nombre} · {item.region.nombre}
                  </p>
                </Td>
                <Td>
                  <span
                    className={
                      item.liderNombre === "Sin asignar"
                        ? "text-slate-500"
                        : undefined
                    }
                  >
                    {item.liderNombre}
                  </span>
                </Td>
                <Td className="text-right font-semibold tabular-nums text-navy-900 dark:text-navy-100">
                  {formatearNumero(item.miembrosActivos)}
                </Td>
                <Td>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {esEquipoConAlerta(item.equipo.estado) ? (
                      <Badge tono="red" punto>
                        {ETIQUETAS_ESTADO_EQUIPO[item.equipo.estado]}
                      </Badge>
                    ) : null}
                    {motivoEstructura ? (
                      <Badge tono="amber">
                        Sin operar · {etiquetaMotivoNoOperativo(motivoEstructura)}
                      </Badge>
                    ) : null}
                  </div>
                </Td>
                <Td>
                  {item.ultimaCalificacion !== undefined &&
                  item.ultimoPuntaje !== undefined ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <CalificacionBadge
                        calificacion={item.ultimaCalificacion}
                      />
                      <span className="text-sm font-semibold tabular-nums text-navy-900 dark:text-navy-100">
                        {item.ultimoPuntaje}%
                      </span>
                      {item.periodoUltimoId ? (
                        <span className="text-xs text-slate-500">
                          {item.periodoUltimoId}
                        </span>
                      ) : null}
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">
                      Sin calificación
                    </span>
                  )}
                </Td>
                <Td className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    {puedeEditar ? (
                      <>
                        <BotonIconoAccion
                          icono={Pencil}
                          etiqueta={`Editar equipo ${item.equipo.nombre}`}
                          titulo="Editar"
                          tono="editar"
                          onClick={() => setEquipoEdicion(item)}
                        />
                        <BotonIconoAccion
                          icono={activo ? PowerOff : Power}
                          etiqueta={
                            activo
                              ? `Desactivar equipo ${item.equipo.nombre}`
                              : `Activar equipo ${item.equipo.nombre}`
                          }
                          titulo={activo ? "Desactivar" : "Activar"}
                          tono={activo ? "desactivar" : "activar"}
                          onClick={() => setEquipoCambio(item)}
                        />
                      </>
                    ) : (
                      <BotonIconoAccion
                        icono={Eye}
                        etiqueta={`Ver ficha de ${item.equipo.nombre}`}
                        titulo="Ver ficha"
                        tono="ver"
                        onClick={() => abrirFicha(id)}
                      />
                    )}
                  </div>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>

      <DialogoModal
        abierto={equipoEdicion !== null}
        onCerrar={() => setEquipoEdicion(null)}
        titulo="Editar equipo"
        subtitulo={
          equipoEdicion
            ? `${equipoEdicion.equipo.nombre} · ${equipoEdicion.equipo.codigo}`
            : undefined
        }
        tituloId="editar-equipo-lista-titulo"
      >
        {equipoEdicion ? (
          <FormularioEdicionEquipo
            key={equipoEdicion.equipo.id}
            equipo={equipoEdicion.equipo}
            iglesias={iglesias}
            onGuardado={() => setEquipoEdicion(null)}
          />
        ) : null}
      </DialogoModal>

      <DialogoCambioEstado
        abierto={equipoCambio !== null}
        onCerrar={() => setEquipoCambio(null)}
        titulo={esDesactivar ? "Desactivar equipo" : "Activar equipo"}
        subtitulo={
          equipoCambio
            ? `${equipoCambio.equipo.nombre} · ${equipoCambio.equipo.codigo}`
            : ""
        }
        tituloId="estado-equipo-lista-titulo"
        campoId="equipoId"
        idValor={equipoCambio?.equipo.id ?? ""}
        estadoNuevo={estadoNuevo}
        accion={cambiarEstadoEquipo}
        textoConfirmar={esDesactivar ? "Desactivar equipo" : "Activar equipo"}
        textoPendiente={esDesactivar ? "Desactivando…" : "Activando…"}
        variante={esDesactivar ? "danger" : "primary"}
        mensaje={
          esDesactivar
            ? `El equipo ${equipoCambio?.equipo.nombre ?? ""} pasará a estado Inactivo. No se elimina ningún registro ni se pierde su historial.`
            : `El equipo ${equipoCambio?.equipo.nombre ?? ""} pasará a estado Activo. Para elegir «En formación» o «Suspendido», usa la opción Editar.`
        }
      />
    </>
  );
}
