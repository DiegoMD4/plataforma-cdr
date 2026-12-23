import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { History, MapPin, Shield, User } from "lucide-react";

import { Badge, type TonoBadge } from "@/components/ui/badge";
import { estilosBoton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { DetailItem, DetailList } from "@/components/ui/detail-list";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Table, Td, Th } from "@/components/ui/table";
import type { Cargo } from "@/lib/dominio";
import { ETIQUETAS_CARGO } from "@/lib/etiquetas";
import {
  edad,
  formatearFecha,
  formatearFechaLarga,
  nombreCompleto,
} from "@/lib/formato";
import { requerirSesion } from "@/server/auth";
import { obtenerCastillista } from "@/server/queries/castillistas";

export const metadata: Metadata = {
  title: "Ficha del castillista",
};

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

export default async function CastillistaDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const sesion = await requerirSesion();
  const { id } = await params;
  const detalle = await obtenerCastillista(sesion, id);

  if (!detalle) notFound();

  const { castillista, historial } = detalle;
  const equipo = detalle.equipo;
  const iglesia = detalle.iglesia;
  const zona = detalle.zona;
  const region = detalle.region;
  const cargo = detalle.cargo;

  if (!equipo || !iglesia || !zona || !region || !cargo) {
    notFound();
  }

  const nombre = nombreCompleto(castillista);
  const anios = edad(castillista.fechaNacimiento);
  const edadTexto = `${anios} ${anios === 1 ? "año" : "años"}`;
  const fechaIngresoEquipo =
    detalle.fechaIngresoEquipo ?? castillista.fechaIngreso;
  const estadoActivo = castillista.estado === "activo";
  const badgeEstado = (
    <Badge tono={estadoActivo ? "green" : "slate"} punto>
      {estadoActivo ? "Activo" : "Inactivo"}
    </Badge>
  );

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        migas={[
          { etiqueta: "Castillistas", href: "/castillistas" },
          { etiqueta: nombre },
        ]}
        eyebrow="Ficha del castillista"
        titulo={nombre}
        descripcion={`${castillista.codigo} · ${ETIQUETAS_CARGO[cargo]} · ${equipo.nombre}`}
        acciones={
          <>
            {badgeEstado}
            <Link
              href={`/equipos/${equipo.id}`}
              className={estilosBoton({ variante: "secondary" })}
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
              Ver equipo
            </Link>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader
            titulo="Datos personales"
            icono={<User className="h-5 w-5" />}
          />
          <CardBody>
            <DetailList>
              <DetailItem etiqueta="Nombres">{castillista.nombres}</DetailItem>
              <DetailItem etiqueta="Apellidos">
                {castillista.apellidos}
              </DetailItem>
              <DetailItem etiqueta="Fecha de nacimiento">
                <span title={formatearFechaLarga(castillista.fechaNacimiento)}>
                  {formatearFecha(castillista.fechaNacimiento)} ({edadTexto})
                </span>
              </DetailItem>
              <DetailItem etiqueta="Sexo">
                {castillista.sexo === "M" ? "Masculino" : "Femenino"}
              </DetailItem>
              <DetailItem etiqueta="Estado">{badgeEstado}</DetailItem>
              <DetailItem etiqueta="Ingreso a CDR">
                {formatearFechaLarga(castillista.fechaIngreso)}
              </DetailItem>
            </DetailList>
          </CardBody>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader
            titulo="Contacto y residencia"
            icono={<MapPin className="h-5 w-5" />}
          />
          <CardBody>
            <DetailList>
              <DetailItem etiqueta="Teléfono">
                <a
                  href={`tel:${castillista.telefono.replace(/[^\d+]/g, "")}`}
                  className="text-navy-700 underline-offset-2 hover:underline"
                >
                  {castillista.telefono}
                </a>
              </DetailItem>
              <DetailItem etiqueta="Correo electrónico">
                <a
                  href={`mailto:${castillista.email}`}
                  className="break-all text-navy-700 underline-offset-2 hover:underline"
                >
                  {castillista.email}
                </a>
              </DetailItem>
              <DetailItem etiqueta="Departamento">
                {castillista.departamento}
              </DetailItem>
              <DetailItem etiqueta="Municipio">
                {castillista.municipio}
              </DetailItem>
              <DetailItem etiqueta="Dirección" className="sm:col-span-2">
                <span className="whitespace-pre-line">
                  {castillista.direccion}
                </span>
              </DetailItem>
            </DetailList>
          </CardBody>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader
            titulo="Pertenencia actual"
            icono={<Shield className="h-5 w-5" />}
          />
          <CardBody>
            <DetailList>
              <DetailItem etiqueta="Equipo">
                <Link
                  href={`/equipos/${equipo.id}`}
                  className="font-semibold text-navy-800 underline-offset-2 hover:text-navy-600 hover:underline"
                >
                  {equipo.nombre}
                </Link>
                <span className="block text-xs text-slate-500">
                  {equipo.codigo}
                </span>
              </DetailItem>
              <DetailItem etiqueta="Iglesia">{iglesia.nombre}</DetailItem>
              <DetailItem etiqueta="Zona">{zona.nombre}</DetailItem>
              <DetailItem etiqueta="Región">{region.nombre}</DetailItem>
              <DetailItem etiqueta="Cargo">
                <Badge tono={tonoCargo(cargo)}>{ETIQUETAS_CARGO[cargo]}</Badge>
              </DetailItem>
              <DetailItem etiqueta="Ingreso al equipo">
                {formatearFecha(fechaIngresoEquipo)}
              </DetailItem>
            </DetailList>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          titulo="Historial de pertenencia"
          descripcion="Todas las pertenencias del castillista; las trasladadas conservan su registro histórico."
          icono={<History className="h-5 w-5" />}
        />
        <CardBody>
          {historial.length === 0 ? (
            <EmptyState
              icono={History}
              titulo="Sin historial de pertenencia"
              descripcion="El castillista aún no tiene pertenencias registradas."
              className="py-8"
            />
          ) : (
            <Table>
              <thead>
                <tr className="border-b border-line">
                  <Th>Equipo</Th>
                  <Th>Ubicación</Th>
                  <Th>Cargo</Th>
                  <Th>Desde</Th>
                  <Th>Hasta</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {historial.map((item) => (
                  <tr key={item.miembro.id}>
                    <Td>
                      <p className="font-semibold text-navy-950">
                        {item.equipo.nombre}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.equipo.codigo}
                      </p>
                    </Td>
                    <Td>
                      <p className="text-navy-900">{item.iglesia.nombre}</p>
                      <p className="text-xs text-slate-500">
                        {item.zona.nombre} · {item.region.nombre}
                      </p>
                    </Td>
                    <Td>{ETIQUETAS_CARGO[item.miembro.cargo]}</Td>
                    <Td className="whitespace-nowrap text-xs text-slate-600">
                      {formatearFecha(item.miembro.fechaIngreso)}
                    </Td>
                    <Td className="whitespace-nowrap">
                      {item.miembro.fechaSalida ? (
                        <span className="text-xs text-slate-600">
                          {formatearFecha(item.miembro.fechaSalida)}
                        </span>
                      ) : (
                        <Badge tono="green" punto>
                          Actual
                        </Badge>
                      )}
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
