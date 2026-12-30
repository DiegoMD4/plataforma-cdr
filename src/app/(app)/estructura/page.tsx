import type { Metadata } from "next";
import Link from "next/link";
import { Church, Plus } from "lucide-react";

import {
  Badge,
  EstadoActivoBadge,
  EstadoEquipoBadge,
} from "@/components/ui/badge";
import { estilosBoton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { cn } from "@/lib/cn";
import { formatearNumero } from "@/lib/formato";
import { requerirSesion } from "@/server/auth";
import { esAdminNacional, puedeCrearEquipos } from "@/server/authz";
import { listarEstructura } from "@/server/queries/organizacion";

export const metadata: Metadata = {
  title: "Estructura organizativa",
};

export default async function EstructuraPage() {
  const sesion = await requerirSesion();
  const { usuario } = sesion;
  const arbol = await listarEstructura(sesion);
  const puedeCrear = puedeCrearEquipos(usuario);

  const totalRegiones = arbol.length;
  const totalZonas = arbol.reduce((total, region) => total + region.totalZonas, 0);
  const totalIglesias = arbol.reduce(
    (total, region) => total + region.totalIglesias,
    0,
  );
  const totalEquipos = arbol.reduce(
    (total, region) => total + region.totalEquipos,
    0,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Estructura organizativa"
        descripcion="Nacional → Región → Zona → Iglesia → Equipo CDR. El árbol se filtra según tu ámbito y rol."
        acciones={
          <>
            {esAdminNacional(usuario) ? (
              <Link
                href="/estructura/configurar"
                className={estilosBoton({ variante: "secondary" })}
              >
                Administrar estructura
              </Link>
            ) : null}
            {puedeCrear ? (
              <Link
                href="/equipos/nuevo"
                className={estilosBoton({ variante: "primary" })}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Nuevo equipo
              </Link>
            ) : null}
          </>
        }
      />

      <section
        aria-label="Totales de la estructura"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          etiqueta="Regiones"
          valor={formatearNumero(totalRegiones)}
          detalle="En tu ámbito"
        />
        <StatCard
          etiqueta="Zonas"
          valor={formatearNumero(totalZonas)}
          detalle="En tu ámbito"
        />
        <StatCard
          etiqueta="Iglesias"
          valor={formatearNumero(totalIglesias)}
          detalle="En tu ámbito"
        />
        <StatCard
          etiqueta="Equipos CDR"
          valor={formatearNumero(totalEquipos)}
          detalle="En tu ámbito"
        />
      </section>

      {arbol.length === 0 ? (
        <EmptyState
          titulo="Sin estructura visible"
          descripcion="Tu perfil no tiene regiones, zonas, iglesias ni equipos dentro del ámbito asignado. Verifica tu ámbito con el administrador nacional."
        />
      ) : (
        <section aria-label="Árbol organizativo" className="space-y-6">
          {arbol.map((region) => (
            <Card
              key={region.region.id}
              className={cn(
                region.region.estado === "inactiva" && "opacity-75",
              )}
            >
              <CardHeader
                titulo={region.region.nombre}
                descripcion={`${region.region.codigo}${
                  region.region.descripcion
                    ? ` · ${region.region.descripcion}`
                    : ""
                }`}
                accion={
                  <>
                    <EstadoActivoBadge estado={region.region.estado} />
                    <Badge tono="navy">
                      {region.region.responsable || "Sin responsable"}
                    </Badge>
                    <Badge tono="gold">
                      {`${region.totalEquipos} equipos · ${region.totalZonas} zonas · ${region.totalIglesias} iglesias`}
                    </Badge>
                  </>
                }
              />
              <CardBody>
                {region.zonas.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-slate-500">
                    Sin zonas registradas
                  </p>
                ) : (
                  <ul className="space-y-5">
                    {region.zonas.map(({ zona, iglesias }) => {
                      const equiposZona = iglesias.reduce(
                        (total, item) => total + item.equipos.length,
                        0,
                      );
                      return (
                        <li
                          key={zona.id}
                          className={cn(
                            "overflow-hidden rounded-xl border border-line",
                            zona.estado === "inactiva" && "opacity-75",
                          )}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 bg-navy-50/60 px-4 py-3">
                            <div className="min-w-0">
                              <p className="font-semibold text-navy-950">
                                {zona.nombre}
                              </p>
                              <p className="text-xs text-slate-500">
                                {zona.codigo} · Responsable:{" "}
                                {zona.responsable || "Sin asignar"}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <EstadoActivoBadge estado={zona.estado} />
                              <Badge tono="sky">{`${equiposZona} equipos`}</Badge>
                            </div>
                          </div>
                          {iglesias.length === 0 ? (
                            <p className="p-4 text-sm text-slate-500">
                              Sin iglesias registradas
                            </p>
                          ) : (
                            <ul className="grid gap-4 p-4 md:grid-cols-2">
                              {iglesias.map(({ iglesia, equipos }) => (
                                <li
                                  key={iglesia.id}
                                  className={cn(
                                    "rounded-xl border border-line bg-white p-4",
                                    iglesia.estado === "inactiva" &&
                                      "opacity-75",
                                  )}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-start gap-2.5">
                                      <span
                                        aria-hidden="true"
                                        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold-50 text-gold-700"
                                      >
                                        <Church className="h-4 w-4" />
                                      </span>
                                      <div className="min-w-0">
                                        <p className="font-semibold text-navy-950">
                                          {iglesia.nombre}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                          {iglesia.codigo}
                                        </p>
                                        <p className="mt-0.5 text-xs text-slate-600">
                                          {[
                                            iglesia.municipio,
                                            iglesia.departamento,
                                          ]
                                            .filter(Boolean)
                                            .join(", ") ||
                                            "Ubicación sin registrar"}{" "}
                                          ·{" "}
                                          {iglesia.pastor ||
                                            "Sin pastor asignado"}
                                        </p>
                                      </div>
                                    </div>
                                    <EstadoActivoBadge
                                      estado={iglesia.estado}
                                    />
                                  </div>
                                  {equipos.length === 0 ? (
                                    <p className="mt-3 border-t border-line pt-3 text-sm text-slate-500">
                                      Sin equipos registrados
                                    </p>
                                  ) : (
                                    <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
                                      {equipos.map((equipo) => (
                                        <li key={equipo.id}>
                                          <Link
                                            href={`/equipos/${equipo.id}`}
                                            className="group flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-navy-50"
                                          >
                                            <span className="min-w-0">
                                              <span className="block truncate text-sm font-semibold text-navy-900 group-hover:text-navy-700">
                                                {equipo.nombre}
                                              </span>
                                              <span className="block text-xs text-slate-500">
                                                {equipo.codigo}
                                              </span>
                                            </span>
                                            <EstadoEquipoBadge
                                              estado={equipo.estado}
                                            />
                                          </Link>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardBody>
            </Card>
          ))}
        </section>
      )}
    </div>
  );
}
