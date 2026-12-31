import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";

import { ArbolEstructura } from "@/components/estructura/arbol-estructura";
import { estilosBoton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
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
  const totalZonas = arbol.reduce(
    (total, region) => total + region.totalZonas,
    0,
  );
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

    {/*   <section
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
      </section> */}

      {arbol.length === 0 ? (
        <EmptyState
          titulo="Sin estructura visible"
          descripcion="Tu perfil no tiene regiones, zonas, iglesias ni equipos dentro del ámbito asignado. Verifica tu ámbito con el administrador nacional."
        />
      ) : (
        <ArbolEstructura arbol={arbol} />
      )}
    </div>
  );
}
