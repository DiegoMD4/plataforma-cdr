import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { FormularioEquipo } from "@/components/equipos/formulario-equipo";
import { Aviso } from "@/components/ui/aviso";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { motivoNoOperativo } from "@/lib/seleccion";
import { requerirSesion } from "@/server/auth";
import { puedeCrearEquipos } from "@/server/authz";
import { listarIglesiasEnAlcance } from "@/server/queries/organizacion";

export const metadata: Metadata = {
  title: "Nuevo equipo",
};

export default async function NuevoEquipoPage() {
  const sesion = await requerirSesion();

  if (!puedeCrearEquipos(sesion.usuario)) {
    redirect("/equipos");
  }

  const iglesias = (await listarIglesiasEnAlcance(sesion)).filter(
    (iglesia) =>
      motivoNoOperativo({
        iglesia: iglesia.estado,
        zona: iglesia.estadoZona,
        region: iglesia.estadoRegion,
      }) === null,
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        migas={[{ etiqueta: "Equipos", href: "/equipos" }, { etiqueta: "Nuevo equipo" }]}
        titulo="Nuevo equipo"
        descripcion="Registra un equipo CDR dentro de las iglesias de tu ámbito. El equipo contará con código único y un reporte mensual desde su creación."
      />

      <Aviso tono="info" titulo="Código automático y reporte inicial">
        El código del equipo se genera automáticamente según su región (por
        ejemplo CDR-NOR-05). Al crearlo se abre su reporte del período actual.
      </Aviso>

      {iglesias.length === 0 ? (
        <EmptyState
          titulo="No hay iglesias disponibles en tu ámbito"
          descripcion="Para registrar un equipo necesitas al menos una iglesia activa cuya zona y región también estén activas dentro de tu ámbito organizativo. Solicita la configuración al administrador nacional."
        />
      ) : (
        <Card>
          <CardHeader
            titulo="Datos del equipo"
            descripcion="Los campos marcados con * son obligatorios."
          />
          <CardBody>
            <FormularioEquipo iglesias={iglesias} />
          </CardBody>
        </Card>
      )}
    </div>
  );
}
