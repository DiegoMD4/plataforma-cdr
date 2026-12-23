import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Church, Map, MapPin } from "lucide-react";

import { ActionForm } from "@/components/ui/action-form";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { estilosBoton } from "@/components/ui/button";
import { esAdminNacional } from "@/server/authz";
import { requerirSesion } from "@/server/auth";
import { crearIglesia, crearRegion, crearZona } from "@/server/actions/organizacion";
import { listarRegiones, listarZonas } from "@/server/queries/organizacion";

export const metadata: Metadata = { title: "Configurar estructura" };

function Campo({ nombre, etiqueta, tipo = "text", requerido = false, ayuda }: {
  nombre: string;
  etiqueta: string;
  tipo?: string;
  requerido?: boolean;
  ayuda?: string;
}) {
  return (
    <div>
      <label htmlFor={nombre} className="campo-etiqueta">{etiqueta}{requerido ? " *" : ""}</label>
      <input id={nombre} name={nombre} type={tipo} required={requerido} className="campo" />
      {ayuda ? <p className="campo-ayuda">{ayuda}</p> : null}
    </div>
  );
}

export default async function ConfigurarEstructuraPage() {
  const sesion = await requerirSesion();
  if (!esAdminNacional(sesion.usuario)) {
    return (
      <div className="space-y-4">
        <PageHeader titulo="Configuración de estructura" descripcion="Esta sección está reservada al administrador nacional." />
        <Link href="/estructura" className={estilosBoton({ variante: "secondary" })}><ArrowLeft className="h-4 w-4" aria-hidden="true" />Volver a estructura</Link>
      </div>
    );
  }

  const [regiones, zonas] = await Promise.all([listarRegiones(sesion), listarZonas(sesion)]);
  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow="Administración nacional"
        titulo="Configurar estructura"
        descripcion="Registra la jerarquía real de la organización. Los códigos deben ser únicos en la plataforma."
        acciones={<Link href="/estructura" className={estilosBoton({ variante: "secondary" })}><ArrowLeft className="h-4 w-4" aria-hidden="true" />Volver a estructura</Link>}
      />
      <div className="grid gap-5 xl:grid-cols-3">
        <Card>
          <CardHeader titulo="Nueva región" descripcion="Nivel nacional" icono={<MapPin className="h-5 w-5" />} />
          <CardBody>
            <ActionForm accion={crearRegion} textoEnviar="Crear región" envolverClassName="space-y-4">
              <Campo nombre="codigo" etiqueta="Código" requerido ayuda="Ejemplo: REG-NOR" />
              <Campo nombre="nombre" etiqueta="Nombre" requerido />
              <Campo nombre="descripcion" etiqueta="Descripción" />
              <Campo nombre="responsable" etiqueta="Responsable" />
            </ActionForm>
          </CardBody>
        </Card>

        <Card>
          <CardHeader titulo="Nueva zona" descripcion="Dentro de una región" icono={<Map className="h-5 w-5" />} />
          <CardBody>
            {regiones.length ? (
              <ActionForm accion={crearZona} textoEnviar="Crear zona" envolverClassName="space-y-4">
                <div>
                  <label htmlFor="regionId" className="campo-etiqueta">Región *</label>
                  <select id="regionId" name="regionId" required className="campo">
                    <option value="">Selecciona una región</option>
                    {regiones.map((region) => <option key={region.id} value={region.id}>{region.nombre}</option>)}
                  </select>
                </div>
                <Campo nombre="codigo" etiqueta="Código" requerido ayuda="Ejemplo: ZON-SPS" />
                <Campo nombre="nombre" etiqueta="Nombre" requerido />
                <Campo nombre="descripcion" etiqueta="Descripción" />
                <Campo nombre="responsable" etiqueta="Responsable" />
              </ActionForm>
            ) : <p className="text-sm text-slate-600">Crea una región antes de añadir zonas.</p>}
          </CardBody>
        </Card>

        <Card>
          <CardHeader titulo="Nueva iglesia" descripcion="Dentro de una zona" icono={<Church className="h-5 w-5" />} />
          <CardBody>
            {zonas.length ? (
              <ActionForm accion={crearIglesia} textoEnviar="Crear iglesia" envolverClassName="space-y-4">
                <div>
                  <label htmlFor="zonaId" className="campo-etiqueta">Zona *</label>
                  <select id="zonaId" name="zonaId" required className="campo">
                    <option value="">Selecciona una zona</option>
                    {zonas.map((zona) => <option key={zona.id} value={zona.id}>{zona.nombre} · {zona.regionNombre}</option>)}
                  </select>
                </div>
                <Campo nombre="codigo" etiqueta="Código" requerido ayuda="Ejemplo: IG-SPS-01" />
                <Campo nombre="nombre" etiqueta="Nombre" requerido />
                <Campo nombre="municipio" etiqueta="Municipio" />
                <Campo nombre="departamento" etiqueta="Departamento" />
                <Campo nombre="direccion" etiqueta="Dirección" />
                <Campo nombre="pastor" etiqueta="Pastor/a" />
                <Campo nombre="telefono" etiqueta="Teléfono" tipo="tel" />
                <Campo nombre="email" etiqueta="Correo" tipo="email" />
              </ActionForm>
            ) : <p className="text-sm text-slate-600">Crea una zona antes de añadir iglesias.</p>}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
