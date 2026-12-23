import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { UserPlus, Users } from "lucide-react";

import { FormularioCastillista } from "@/components/castillistas/formulario-castillista";
import { Aviso } from "@/components/ui/aviso";
import { estilosBoton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requerirSesion } from "@/server/auth";
import { listarOpcionesEquipos } from "@/server/queries/organizacion";

export const metadata: Metadata = {
  title: "Nuevo castillista",
};

type ParametrosBusqueda = Record<string, string | string[] | undefined>;

function primerValor(valor: string | string[] | undefined): string | undefined {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  const limpio = texto?.trim();
  return limpio ? limpio : undefined;
}

export default async function NuevoCastillistaPage({
  searchParams,
}: {
  searchParams: Promise<ParametrosBusqueda>;
}) {
  const sesion = await requerirSesion();
  const { usuario } = sesion;

  if (usuario.rol === "supervisor_nacional") {
    redirect("/castillistas");
  }

  const params = await searchParams;
  const equipoIdParam = primerValor(params.equipoId);

  const opciones = await listarOpcionesEquipos(sesion);
  const equipos =
    usuario.rol === "lider_equipo"
      ? opciones.filter((opcion) => opcion.id === usuario.equipoId)
      : opciones;

  const equipoInicial =
    equipoIdParam && equipos.some((equipo) => equipo.id === equipoIdParam)
      ? equipoIdParam
      : usuario.rol === "lider_equipo"
        ? usuario.equipoId
        : undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-up">
      <PageHeader
        migas={[
          { etiqueta: "Castillistas", href: "/castillistas" },
          { etiqueta: "Nuevo castillista" },
        ]}
        eyebrow="Personas"
        titulo="Nuevo castillista"
        descripcion="Registra los datos personales, de contacto y la pertenencia inicial del castillista a un equipo CDR."
      />

      <Aviso tono="info" titulo="Historial de pertenencia">
        El castillista conserva su historial de pertenencia si se traslada a otro
        equipo o iglesia, y nunca se elimina físicamente. El cargo se registra en
        la pertenencia al equipo.
      </Aviso>

      {equipos.length === 0 ? (
        <EmptyState
          icono={Users}
          titulo="No hay equipos disponibles"
          descripcion="No hay equipos CDR dentro de tu ámbito donde puedas registrar castillistas. Solicita a un administrador que revise tu alcance organizativo."
          accion={
            <Link
              href="/castillistas"
              className={estilosBoton({ variante: "secondary" })}
            >
              Volver a castillistas
            </Link>
          }
        />
      ) : (
        <Card>
          <CardHeader
            titulo="Datos del castillista"
            descripcion="Los campos marcados con * son obligatorios."
            icono={<UserPlus className="h-5 w-5" />}
          />
          <CardBody>
            <FormularioCastillista
              equipos={equipos}
              equipoInicial={equipoInicial}
            />
          </CardBody>
        </Card>
      )}
    </div>
  );
}
