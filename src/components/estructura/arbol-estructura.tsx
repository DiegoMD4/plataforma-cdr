"use client";

import { useId, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Church,
  MapPin,
  User,
  Users,
} from "lucide-react";

import { cn } from "@/lib/cn";
import type {
  ArbolRegion,
  EstadoActivo,
  EstadoEquipo,
  IglesiasEnZona,
  Iglesia,
  Zona,
} from "@/lib/dominio";
import {
  ETIQUETAS_ESTADO_ACTIVO,
  ETIQUETAS_ESTADO_EQUIPO,
} from "@/lib/etiquetas";
import { formatearNumero, iniciales } from "@/lib/formato";

const CLASES_ESTADO_ACTIVO: Record<EstadoActivo, string> = {
  activa: "arbol-pill-activa",
  inactiva: "arbol-pill-inactiva",
};

const CLASES_ESTADO_EQUIPO: Record<EstadoEquipo, string> = {
  activo: "arbol-pill-activa",
  en_formacion: "arbol-pill-conteo",
  inactivo: "arbol-pill-inactiva",
  suspendido: "arbol-pill-peligro",
};

function pluralizar(
  cantidad: number,
  singular: string,
  plural: string,
): string {
  return `${formatearNumero(cantidad)} ${cantidad === 1 ? singular : plural}`;
}

function PillEstadoActivo({ estado }: { estado: EstadoActivo }) {
  return (
    <span className={cn("arbol-pill", CLASES_ESTADO_ACTIVO[estado])}>
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
      />
      {ETIQUETAS_ESTADO_ACTIVO[estado]}
    </span>
  );
}

function PillPadreInactivo() {
  return (
    <span
      className="arbol-pill arbol-pill-aviso"
      title="Este registro depende de un nivel superior inactivo y no es operativo"
    >
      Padre inactivo
    </span>
  );
}

function PillEstadoEquipo({ estado }: { estado: EstadoEquipo }) {
  return (
    <span className={cn("arbol-pill", CLASES_ESTADO_EQUIPO[estado])}>
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
      />
      {ETIQUETAS_ESTADO_EQUIPO[estado]}
    </span>
  );
}

function PillPersona({ nombre }: { nombre: string }) {
  const limpio = nombre.trim();
  return (
    <span className="arbol-pill arbol-pill-persona max-w-full">
      <span aria-hidden="true" className="arbol-avatar shrink-0">
        {iniciales(limpio || "?", 1)}
      </span>
      <span className="truncate">{limpio || "Sin responsable"}</span>
    </span>
  );
}

function BotonColapso({
  abierto,
  etiqueta,
  controls,
  onClick,
}: {
  abierto: boolean;
  etiqueta: string;
  controls: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={abierto}
      aria-controls={controls}
      aria-label={abierto ? `Colapsar ${etiqueta}` : `Expandir ${etiqueta}`}
      className="arbol-boton-colapso"
    >
      <ChevronDown
        aria-hidden="true"
        className={cn(
          "h-4 w-4 transition-transform duration-200 motion-reduce:transition-none",
          abierto && "rotate-180",
        )}
      />
    </button>
  );
}

function VacioNivel({ texto }: { texto: string }) {
  return <p className="arbol-vacio">{texto}</p>;
}

function TarjetaEquipo({
  equipo,
  padreInactivo,
}: {
  equipo: IglesiasEnZona["equipos"][number];
  padreInactivo: boolean;
}) {
  const lider =
    equipo.liderNombre && equipo.liderNombre !== "Sin asignar"
      ? `Líder: ${equipo.liderNombre}`
      : "Sin líder asignado";
  return (
    <Link
      href={`/equipos/${equipo.id}`}
      className="arbol-equipo arbol-equipo-enlace flex items-center gap-3 rounded-xl border px-3.5 py-3 sm:gap-3.5 sm:px-4"
    >
      <span
        aria-hidden="true"
        className="arbol-icono-equipo flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11"
      >
        <Users className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-navy-950 sm:text-base">
          {equipo.nombre}
        </span>
        <span className="mt-0.5 block truncate text-xs text-slate-500 sm:text-sm">
          {equipo.codigo} · {lider}
        </span>
      </span>
      <span className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
        {padreInactivo ? <PillPadreInactivo /> : null}
        <PillEstadoEquipo estado={equipo.estado} />
      </span>
    </Link>
  );
}

function TarjetaIglesia({
  iglesia,
  padreInactivo,
}: {
  iglesia: Iglesia;
  padreInactivo: boolean;
}) {
  const ubicacion =
    [iglesia.municipio, iglesia.departamento].filter(Boolean).join(", ") ||
    "Ubicación sin registrar";
  return (
    <article className="arbol-iglesia flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-3 sm:px-4 sm:py-3.5">
      <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
        <span
          aria-hidden="true"
          className="arbol-icono-iglesia flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12"
        >
          <Church className="h-5 w-5 sm:h-6 sm:w-6" />
        </span>
        <div className="min-w-0">
          <h4 className="truncate text-sm font-semibold text-navy-950 sm:text-base">
            {iglesia.nombre}
          </h4>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 sm:text-sm">
            <span>Código: {iglesia.codigo}</span>
            <span aria-hidden="true" className="text-slate-400">
              ·
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              {ubicacion}
            </span>
            <span aria-hidden="true" className="text-slate-400">
              ·
            </span>
            <span className="inline-flex items-center gap-1">
              <User aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              Responsable: {iglesia.pastor || "Sin asignar"}
            </span>
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {padreInactivo ? <PillPadreInactivo /> : null}
        <PillEstadoActivo estado={iglesia.estado} />
      </div>
    </article>
  );
}

function TarjetaZona({
  zona,
  iglesias,
  regionInactiva,
}: {
  zona: Zona;
  iglesias: IglesiasEnZona[];
  regionInactiva: boolean;
}) {
  const [abierta, setAbierta] = useState(true);
  const idCuerpo = useId();
  const totalEquipos = iglesias.reduce(
    (total, item) => total + item.equipos.length,
    0,
  );

  return (
    <article className="arbol-zona overflow-hidden rounded-xl border">
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-navy-950 sm:text-lg">
            {zona.nombre}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            {zona.codigo} · Responsable: {zona.responsable || "Sin asignar"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {regionInactiva ? <PillPadreInactivo /> : null}
          <PillEstadoActivo estado={zona.estado} />
          <span className="arbol-pill arbol-pill-conteo">
            {pluralizar(totalEquipos, "equipo", "equipos")}
          </span>
          <BotonColapso
            abierto={abierta}
            etiqueta={`la zona ${zona.nombre}`}
            controls={idCuerpo}
            onClick={() => setAbierta((valor) => !valor)}
          />
        </div>
      </div>
      {abierta ? (
        <div
          id={idCuerpo}
          className="arbol-cuerpo border-t px-4 pb-4 pt-4 sm:px-5"
        >
          {iglesias.length === 0 ? (
            <VacioNivel texto="Sin iglesias registradas" />
          ) : (
            <ul className="arbol-ramas">
              {iglesias.map(({ iglesia, equipos }) => {
                const iglesiaPadreInactivo =
                  zona.estado !== "activa" || regionInactiva;
                return (
                  <li key={iglesia.id}>
                    <TarjetaIglesia
                      iglesia={iglesia}
                      padreInactivo={iglesiaPadreInactivo}
                    />
                    {equipos.length === 0 ? (
                      <p className="arbol-vacio arbol-subvacio">
                        Sin equipos registrados
                      </p>
                    ) : (
                      <ul className="arbol-ramas arbol-sublista">
                        {equipos.map((equipo) => (
                          <li key={equipo.id}>
                            <TarjetaEquipo
                              equipo={equipo}
                              padreInactivo={
                                iglesia.estado !== "activa" ||
                                iglesiaPadreInactivo
                              }
                            />
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </article>
  );
}

function TarjetaRegion({ region }: { region: ArbolRegion }) {
  const [abierta, setAbierta] = useState(true);
  const idCuerpo = useId();
  const { region: datos, zonas } = region;
  const resumen = [
    pluralizar(region.totalEquipos, "equipo", "equipos"),
    pluralizar(region.totalZonas, "zona", "zonas"),
    pluralizar(region.totalIglesias, "iglesia", "iglesias"),
  ].join(" · ");

  return (
    <article className="arbol-region overflow-hidden rounded-2xl border shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
        <div className="min-w-0">
          <h2 className="text-lg font-bold tracking-tight text-navy-950 sm:text-2xl">
            {datos.nombre}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            {datos.codigo}
            {datos.descripcion ? ` · ${datos.descripcion}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PillEstadoActivo estado={datos.estado} />
          <PillPersona nombre={datos.responsable} />
          <span className="arbol-pill arbol-pill-resumen">{resumen}</span>
          <BotonColapso
            abierto={abierta}
            etiqueta={`la región ${datos.nombre}`}
            controls={idCuerpo}
            onClick={() => setAbierta((valor) => !valor)}
          />
        </div>
      </div>
      {abierta ? (
        <div
          id={idCuerpo}
          className="arbol-cuerpo border-t px-4 pb-5 pt-4 sm:px-6"
        >
          {zonas.length === 0 ? (
            <VacioNivel texto="Sin zonas registradas" />
          ) : (
            <ul className="arbol-ramas">
              {zonas.map(({ zona, iglesias }) => (
                <li key={zona.id}>
                  <TarjetaZona
                    zona={zona}
                    iglesias={iglesias}
                    regionInactiva={datos.estado !== "activa"}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </article>
  );
}

export function ArbolEstructura({ arbol }: { arbol: ArbolRegion[] }) {
  return (
    <section aria-label="Árbol organizativo" className="space-y-6">
      {arbol.map((region) => (
        <TarjetaRegion key={region.region.id} region={region} />
      ))}
    </section>
  );
}
