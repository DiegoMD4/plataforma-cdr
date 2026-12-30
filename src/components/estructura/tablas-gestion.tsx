"use client";

import { useState, type KeyboardEvent } from "react";
import { Pencil, Power, PowerOff } from "lucide-react";

import { FormularioEdicionEquipo } from "@/components/equipos/formulario-equipo";
import { DialogoCambioEstado } from "@/components/estructura/dialogo-cambio-estado";
import { DialogoModal } from "@/components/estructura/dialogo-modal";
import {
  FormularioIglesia,
  FormularioRegion,
  FormularioZona,
} from "@/components/estructura/formularios-edicion";
import { Badge } from "@/components/ui/badge";
import { Table, Td, Th } from "@/components/ui/table";
import type {
  EquipoResumen,
  IglesiaGestion,
  OpcionIglesia,
  Region,
  ZonaGestion,
} from "@/lib/dominio";
import {
  ETIQUETAS_ESTADO_ACTIVO,
  ETIQUETAS_ESTADO_EQUIPO,
} from "@/lib/etiquetas";
import { esEquipoConAlerta } from "@/lib/seleccion";
import {
  cambiarEstadoIglesia,
  cambiarEstadoRegion,
  cambiarEstadoZona,
} from "@/server/actions/organizacion";
import { cambiarEstadoEquipo } from "@/server/actions/equipos";

const BOTON_ACCION =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40";
const BOTON_EDITAR = `${BOTON_ACCION} text-navy-800 hover:bg-navy-50 hover:text-navy-950`;
const BOTON_ACTIVAR = `${BOTON_ACCION} text-emerald-700 hover:bg-navy-50`;
const BOTON_DESACTIVAR = `${BOTON_ACCION} text-rose-600 hover:bg-rose-50 hover:text-rose-700`;

export interface ImpactoDesactivacion {
  zonas?: number;
  iglesias?: number;
  equipos?: number;
}

type NivelImpacto = "zonas" | "iglesias" | "equipos";

function pluralizarNivel(nivel: NivelImpacto, cantidad: number): string {
  if (nivel === "zonas") {
    return `${cantidad} ${cantidad === 1 ? "zona activa" : "zonas activas"}`;
  }
  if (nivel === "iglesias") {
    return `${cantidad} ${cantidad === 1 ? "iglesia activa" : "iglesias activas"}`;
  }
  return `${cantidad} ${
    cantidad === 1
      ? "equipo activo o en formación"
      : "equipos activos o en formación"
  }`;
}

function textoImpacto(
  impacto: ImpactoDesactivacion | undefined,
  niveles: readonly NivelImpacto[],
): string {
  if (!impacto) return "";
  const partes = niveles
    .map((nivel) => ({ nivel, cantidad: impacto[nivel] ?? 0 }))
    .filter(({ cantidad }) => cantidad > 0)
    .map(({ nivel, cantidad }) => pluralizarNivel(nivel, cantidad));
  if (partes.length === 0) {
    return "No hay descendientes activos que dependan de este registro.";
  }
  const listado =
    partes.length === 1
      ? partes[0]
      : `${partes.slice(0, -1).join(", ")} y ${partes[partes.length - 1]}`;
  return `Quedarán sin operar ${listado}.`;
}

const CLASE_FILA =
  "cursor-pointer transition-colors hover:bg-navy-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold-500 dark:hover:bg-navy-900/50";

function manejarTeclaFila(
  event: KeyboardEvent<HTMLTableRowElement>,
  abrir: () => void,
) {
  if (event.target !== event.currentTarget) return;
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    abrir();
  }
}

export function TablaRegionesGestion({
  regiones,
  impacto = {},
}: {
  regiones: Region[];
  impacto?: Record<string, ImpactoDesactivacion>;
}) {
  const [regionEdicion, setRegionEdicion] = useState<Region | null>(null);
  const [regionCambio, setRegionCambio] = useState<Region | null>(null);
  const esDesactivar = regionCambio?.estado === "activa";
  const impactoRegion = regionCambio
    ? textoImpacto(impacto[regionCambio.id], ["zonas", "iglesias", "equipos"])
    : "";

  return (
    <>
      <Table>
        <thead className="bg-slate-50 dark:bg-navy-900/70">
          <tr>
            <Th className="dark:text-navy-300">Región</Th>
            <Th className="dark:text-navy-300">Descripción</Th>
            <Th className="dark:text-navy-300">Responsable</Th>
            <Th className="dark:text-navy-300" />
            <Th className="text-right dark:text-navy-300">Acciones</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {regiones.map((region) => {
            const activa = region.estado === "activa";
            return (
              <tr
                key={region.id}
                tabIndex={0}
                onClick={() => setRegionEdicion(region)}
                onKeyDown={(event) =>
                  manejarTeclaFila(event, () => setRegionEdicion(region))
                }
                className={CLASE_FILA}
              >
                <Td>
                  <p className="font-semibold text-navy-950">
                    {region.nombre}
                  </p>
                  <p className="text-xs text-slate-500">{region.codigo}</p>
                </Td>
                <Td className="max-w-64 text-sm text-slate-600">
                  {region.descripcion || "—"}
                </Td>
                <Td className="text-sm text-slate-700">
                  {region.responsable || (
                    <span className="text-slate-500">Sin asignar</span>
                  )}
                </Td>
                <Td>
                  {region.estado === "inactiva" ? (
                    <Badge tono="red" punto>
                      {ETIQUETAS_ESTADO_ACTIVO[region.estado]}
                    </Badge>
                  ) : null}
                </Td>
                <Td className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setRegionEdicion(region);
                      }}
                      aria-label={`Editar región ${region.nombre}`}
                      title="Editar"
                      className={BOTON_EDITAR}
                    >
                      <Pencil
                        className="h-[18px] w-[18px]"
                        aria-hidden="true"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setRegionCambio(region);
                      }}
                      aria-label={
                        activa
                          ? `Desactivar región ${region.nombre}`
                          : `Activar región ${region.nombre}`
                      }
                      title={activa ? "Desactivar" : "Activar"}
                      className={activa ? BOTON_DESACTIVAR : BOTON_ACTIVAR}
                    >
                      {activa ? (
                        <PowerOff
                          className="h-[18px] w-[18px]"
                          aria-hidden="true"
                        />
                      ) : (
                        <Power
                          className="h-[18px] w-[18px]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </div>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>

      <DialogoModal
        abierto={regionEdicion !== null}
        onCerrar={() => setRegionEdicion(null)}
        titulo="Editar región"
        subtitulo={
          regionEdicion
            ? `${regionEdicion.nombre} · ${regionEdicion.codigo}`
            : undefined
        }
        tituloId="editar-region-titulo"
      >
        {regionEdicion ? (
          <FormularioRegion
            key={regionEdicion.id}
            region={regionEdicion}
            onGuardado={() => setRegionEdicion(null)}
          />
        ) : null}
      </DialogoModal>

      <DialogoCambioEstado
        abierto={regionCambio !== null}
        onCerrar={() => setRegionCambio(null)}
        titulo={esDesactivar ? "Desactivar región" : "Activar región"}
        subtitulo={
          regionCambio
            ? `${regionCambio.nombre} · ${regionCambio.codigo}`
            : ""
        }
        tituloId="estado-region-titulo"
        campoId="regionId"
        idValor={regionCambio?.id ?? ""}
        estadoNuevo={esDesactivar ? "inactiva" : "activa"}
        accion={cambiarEstadoRegion}
        textoConfirmar={esDesactivar ? "Desactivar región" : "Activar región"}
        textoPendiente={esDesactivar ? "Desactivando…" : "Activando…"}
        variante={esDesactivar ? "danger" : "primary"}
        mensaje={
          esDesactivar
            ? `La región ${regionCambio?.nombre ?? ""} pasará a estado inactiva. No se elimina ningún registro ni se pierde su historial. Sus zonas, iglesias y equipos conservarán su estado actual, pero no podrán operar mientras la región esté inactiva.`
            : `La región ${regionCambio?.nombre ?? ""} pasará a estado activa y podrá recibir nuevas zonas o reasignaciones.`
        }
        ayuda={
          esDesactivar ? (
            <>
              {impactoRegion ? <p>{impactoRegion}</p> : null}
              <p className={impactoRegion ? "mt-1" : undefined}>
                Mientras esté inactiva no se podrá crear ni reasignar zonas a
                esta región.
              </p>
            </>
          ) : undefined
        }
      />
    </>
  );
}

export function TablaZonasGestion({
  zonas,
  regiones,
  impacto = {},
}: {
  zonas: ZonaGestion[];
  regiones: readonly Region[];
  impacto?: Record<string, ImpactoDesactivacion>;
}) {
  const [zonaEdicion, setZonaEdicion] = useState<ZonaGestion | null>(null);
  const [zonaCambio, setZonaCambio] = useState<ZonaGestion | null>(null);
  const esDesactivar = zonaCambio?.estado === "activa";
  const impactoZona = zonaCambio
    ? textoImpacto(impacto[zonaCambio.id], ["iglesias", "equipos"])
    : "";

  return (
    <>
      <Table>
        <thead className="bg-slate-50 dark:bg-navy-900/70">
          <tr>
            <Th className="dark:text-navy-300">Zona</Th>
            <Th className="dark:text-navy-300">Región</Th>
            <Th className="dark:text-navy-300">Responsable</Th>
            <Th className="dark:text-navy-300" />
            <Th className="text-right dark:text-navy-300">Acciones</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {zonas.map((zona) => {
            const activa = zona.estado === "activa";
            return (
              <tr
                key={zona.id}
                tabIndex={0}
                onClick={() => setZonaEdicion(zona)}
                onKeyDown={(event) =>
                  manejarTeclaFila(event, () => setZonaEdicion(zona))
                }
                className={CLASE_FILA}
              >
                <Td>
                  <p className="font-semibold text-navy-950">{zona.nombre}</p>
                  <p className="text-xs text-slate-500">{zona.codigo}</p>
                </Td>
                <Td className="text-sm text-slate-700">{zona.regionNombre}</Td>
                <Td className="text-sm text-slate-700">
                  {zona.responsable || (
                    <span className="text-slate-500">Sin asignar</span>
                  )}
                </Td>
                <Td>
                  {zona.estado === "inactiva" ? (
                    <Badge tono="red" punto>
                      {ETIQUETAS_ESTADO_ACTIVO[zona.estado]}
                    </Badge>
                  ) : null}
                </Td>
                <Td className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setZonaEdicion(zona);
                      }}
                      aria-label={`Editar zona ${zona.nombre}`}
                      title="Editar"
                      className={BOTON_EDITAR}
                    >
                      <Pencil
                        className="h-[18px] w-[18px]"
                        aria-hidden="true"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setZonaCambio(zona);
                      }}
                      aria-label={
                        activa
                          ? `Desactivar zona ${zona.nombre}`
                          : `Activar zona ${zona.nombre}`
                      }
                      title={activa ? "Desactivar" : "Activar"}
                      className={activa ? BOTON_DESACTIVAR : BOTON_ACTIVAR}
                    >
                      {activa ? (
                        <PowerOff
                          className="h-[18px] w-[18px]"
                          aria-hidden="true"
                        />
                      ) : (
                        <Power
                          className="h-[18px] w-[18px]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </div>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>

      <DialogoModal
        abierto={zonaEdicion !== null}
        onCerrar={() => setZonaEdicion(null)}
        titulo="Editar zona"
        subtitulo={
          zonaEdicion
            ? `${zonaEdicion.nombre} · ${zonaEdicion.codigo}`
            : undefined
        }
        tituloId="editar-zona-titulo"
      >
        {zonaEdicion ? (
          <FormularioZona
            key={zonaEdicion.id}
            zona={zonaEdicion}
            regiones={regiones}
            onGuardado={() => setZonaEdicion(null)}
          />
        ) : null}
      </DialogoModal>

      <DialogoCambioEstado
        abierto={zonaCambio !== null}
        onCerrar={() => setZonaCambio(null)}
        titulo={esDesactivar ? "Desactivar zona" : "Activar zona"}
        subtitulo={
          zonaCambio ? `${zonaCambio.nombre} · ${zonaCambio.codigo}` : ""
        }
        tituloId="estado-zona-titulo"
        campoId="zonaId"
        idValor={zonaCambio?.id ?? ""}
        estadoNuevo={esDesactivar ? "inactiva" : "activa"}
        accion={cambiarEstadoZona}
        textoConfirmar={esDesactivar ? "Desactivar zona" : "Activar zona"}
        textoPendiente={esDesactivar ? "Desactivando…" : "Activando…"}
        variante={esDesactivar ? "danger" : "primary"}
        mensaje={
          esDesactivar
            ? `La zona ${zonaCambio?.nombre ?? ""} pasará a estado inactiva. No se elimina ningún registro ni se pierde su historial. Sus iglesias y equipos conservarán su estado actual, pero no podrán operar mientras la zona esté inactiva.`
            : `La zona ${zonaCambio?.nombre ?? ""} pasará a estado activa. Solo podrá operar y recibir iglesias cuando su región también esté activa.`
        }
        ayuda={
          esDesactivar ? (
            <>
              {impactoZona ? <p>{impactoZona}</p> : null}
              <p className={impactoZona ? "mt-1" : undefined}>
                Mientras esté inactiva no se podrá crear ni reasignar iglesias a
                esta zona.
              </p>
            </>
          ) : undefined
        }
      />
    </>
  );
}

export function TablaIglesiasGestion({
  iglesias,
  zonas,
  impacto = {},
}: {
  iglesias: IglesiaGestion[];
  zonas: readonly ZonaGestion[];
  impacto?: Record<string, ImpactoDesactivacion>;
}) {
  const [iglesiaEdicion, setIglesiaEdicion] =
    useState<IglesiaGestion | null>(null);
  const [iglesiaCambio, setIglesiaCambio] =
    useState<IglesiaGestion | null>(null);
  const esDesactivar = iglesiaCambio?.estado === "activa";
  const impactoIglesia = iglesiaCambio
    ? textoImpacto(impacto[iglesiaCambio.id], ["equipos"])
    : "";

  return (
    <>
      <Table>
        <thead className="bg-slate-50 dark:bg-navy-900/70">
          <tr>
            <Th className="dark:text-navy-300">Iglesia</Th>
            <Th className="dark:text-navy-300">Zona y región</Th>
            <Th className="dark:text-navy-300">Pastor/a</Th>
            <Th className="dark:text-navy-300">Ubicación</Th>
            <Th className="dark:text-navy-300" />
            <Th className="text-right dark:text-navy-300">Acciones</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {iglesias.map((iglesia) => {
            const activa = iglesia.estado === "activa";
            return (
              <tr
                key={iglesia.id}
                tabIndex={0}
                onClick={() => setIglesiaEdicion(iglesia)}
                onKeyDown={(event) =>
                  manejarTeclaFila(event, () => setIglesiaEdicion(iglesia))
                }
                className={CLASE_FILA}
              >
                <Td>
                  <p className="font-semibold text-navy-950">
                    {iglesia.nombre}
                  </p>
                  <p className="text-xs text-slate-500">{iglesia.codigo}</p>
                </Td>
                <Td className="text-sm text-slate-700">
                  <p>{iglesia.zonaNombre}</p>
                  <p className="text-xs text-slate-500">
                    {iglesia.regionNombre}
                  </p>
                </Td>
                <Td className="text-sm text-slate-700">
                  {iglesia.pastor || (
                    <span className="text-slate-500">Sin asignar</span>
                  )}
                </Td>
                <Td className="text-sm text-slate-600">
                  {[iglesia.municipio, iglesia.departamento]
                    .filter(Boolean)
                    .join(", ") || "—"}
                </Td>
                <Td>
                  {iglesia.estado === "inactiva" ? (
                    <Badge tono="red" punto>
                      {ETIQUETAS_ESTADO_ACTIVO[iglesia.estado]}
                    </Badge>
                  ) : null}
                </Td>
                <Td className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setIglesiaEdicion(iglesia);
                      }}
                      aria-label={`Editar iglesia ${iglesia.nombre}`}
                      title="Editar"
                      className={BOTON_EDITAR}
                    >
                      <Pencil
                        className="h-[18px] w-[18px]"
                        aria-hidden="true"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setIglesiaCambio(iglesia);
                      }}
                      aria-label={
                        activa
                          ? `Desactivar iglesia ${iglesia.nombre}`
                          : `Activar iglesia ${iglesia.nombre}`
                      }
                      title={activa ? "Desactivar" : "Activar"}
                      className={activa ? BOTON_DESACTIVAR : BOTON_ACTIVAR}
                    >
                      {activa ? (
                        <PowerOff
                          className="h-[18px] w-[18px]"
                          aria-hidden="true"
                        />
                      ) : (
                        <Power
                          className="h-[18px] w-[18px]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </div>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>

      <DialogoModal
        abierto={iglesiaEdicion !== null}
        onCerrar={() => setIglesiaEdicion(null)}
        titulo="Editar iglesia"
        subtitulo={
          iglesiaEdicion
            ? `${iglesiaEdicion.nombre} · ${iglesiaEdicion.codigo}`
            : undefined
        }
        tituloId="editar-iglesia-titulo"
      >
        {iglesiaEdicion ? (
          <FormularioIglesia
            key={iglesiaEdicion.id}
            iglesia={iglesiaEdicion}
            zonas={zonas}
            onGuardado={() => setIglesiaEdicion(null)}
          />
        ) : null}
      </DialogoModal>

      <DialogoCambioEstado
        abierto={iglesiaCambio !== null}
        onCerrar={() => setIglesiaCambio(null)}
        titulo={esDesactivar ? "Desactivar iglesia" : "Activar iglesia"}
        subtitulo={
          iglesiaCambio
            ? `${iglesiaCambio.nombre} · ${iglesiaCambio.codigo}`
            : ""
        }
        tituloId="estado-iglesia-titulo"
        campoId="iglesiaId"
        idValor={iglesiaCambio?.id ?? ""}
        estadoNuevo={esDesactivar ? "inactiva" : "activa"}
        accion={cambiarEstadoIglesia}
        textoConfirmar={esDesactivar ? "Desactivar iglesia" : "Activar iglesia"}
        textoPendiente={esDesactivar ? "Desactivando…" : "Activando…"}
        variante={esDesactivar ? "danger" : "primary"}
        mensaje={
          esDesactivar
            ? `La iglesia ${iglesiaCambio?.nombre ?? ""} pasará a estado inactiva. No se elimina ningún registro ni se pierde su historial. Sus equipos conservarán su estado actual, pero no podrán operar mientras la iglesia esté inactiva.`
            : `La iglesia ${iglesiaCambio?.nombre ?? ""} pasará a estado activa. Solo podrá operar y recibir equipos cuando su zona y región también estén activas.`
        }
        ayuda={
          esDesactivar ? (
            <>
              {impactoIglesia ? <p>{impactoIglesia}</p> : null}
              <p className={impactoIglesia ? "mt-1" : undefined}>
                Mientras esté inactiva no se podrá crear ni reasignar equipos a
                esta iglesia.
              </p>
            </>
          ) : undefined
        }
      />
    </>
  );
}

export function TablaEquiposGestion({
  equipos,
  iglesias,
}: {
  equipos: EquipoResumen[];
  iglesias: readonly OpcionIglesia[];
}) {
  const [equipoEdicion, setEquipoEdicion] = useState<EquipoResumen | null>(
    null,
  );
  const [equipoCambio, setEquipoCambio] = useState<EquipoResumen | null>(null);
  const esDesactivar = equipoCambio?.equipo.estado === "activo";
  const estadoNuevo = esDesactivar ? "inactivo" : "activo";

  return (
    <>
      <Table>
        <thead className="bg-slate-50 dark:bg-navy-900/70">
          <tr>
            <Th className="dark:text-navy-300">Equipo</Th>
            <Th className="dark:text-navy-300">Iglesia y ubicación</Th>
            <Th className="dark:text-navy-300">Líder</Th>
            <Th className="dark:text-navy-300" />
            <Th className="text-right dark:text-navy-300">Acciones</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {equipos.map((item) => {
            const activo = item.equipo.estado === "activo";
            return (
              <tr
                key={item.equipo.id}
                tabIndex={0}
                onClick={() => setEquipoEdicion(item)}
                onKeyDown={(event) =>
                  manejarTeclaFila(event, () => setEquipoEdicion(item))
                }
                className={CLASE_FILA}
              >
                <Td>
                  <p className="font-semibold text-navy-950">
                    {item.equipo.nombre}
                  </p>
                  <p className="text-xs text-slate-500">{item.equipo.codigo}</p>
                </Td>
                <Td className="text-sm text-slate-700">
                  <p>{item.iglesia.nombre}</p>
                  <p className="text-xs text-slate-500">
                    {item.zona.nombre} · {item.region.nombre}
                  </p>
                </Td>
                <Td className="text-sm text-slate-700">
                  {item.liderNombre === "Sin asignar" ? (
                    <span className="text-slate-500">Sin asignar</span>
                  ) : (
                    item.liderNombre
                  )}
                </Td>
                <Td>
                  {esEquipoConAlerta(item.equipo.estado) ? (
                    <Badge tono="red" punto>
                      {ETIQUETAS_ESTADO_EQUIPO[item.equipo.estado]}
                    </Badge>
                  ) : null}
                </Td>
                <Td className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setEquipoEdicion(item);
                      }}
                      aria-label={`Editar equipo ${item.equipo.nombre}`}
                      title="Editar"
                      className={BOTON_EDITAR}
                    >
                      <Pencil
                        className="h-[18px] w-[18px]"
                        aria-hidden="true"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setEquipoCambio(item);
                      }}
                      aria-label={
                        activo
                          ? `Desactivar equipo ${item.equipo.nombre}`
                          : `Activar equipo ${item.equipo.nombre}`
                      }
                      title={activo ? "Desactivar" : "Activar"}
                      className={activo ? BOTON_DESACTIVAR : BOTON_ACTIVAR}
                    >
                      {activo ? (
                        <PowerOff
                          className="h-[18px] w-[18px]"
                          aria-hidden="true"
                        />
                      ) : (
                        <Power
                          className="h-[18px] w-[18px]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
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
        tituloId="editar-equipo-gestion-titulo"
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
        tituloId="estado-equipo-titulo"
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
