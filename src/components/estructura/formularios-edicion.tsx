"use client";

import { CampoSelect, CampoTexto, CampoTextarea } from "@/components/forms/campos";
import { ActionForm } from "@/components/ui/action-form";
import type { IglesiaGestion, Region, ZonaGestion } from "@/lib/dominio";
import {
  esEstadoSeleccionable,
  motivoNoOperativo,
  sufijoEstadoOpcion,
} from "@/lib/seleccion";
import {
  actualizarIglesia,
  actualizarRegion,
  actualizarZona,
} from "@/server/actions/organizacion";

interface FormularioRegionProps {
  region: Region;
  onGuardado: () => void;
}

export function FormularioRegion({ region, onGuardado }: FormularioRegionProps) {
  return (
    <ActionForm
      accion={actualizarRegion}
      textoEnviar="Guardar cambios"
      textoPendiente="Guardando…"
      envolverClassName="space-y-4"
      conservarCampos
      onExito={onGuardado}
    >
      <input type="hidden" name="regionId" value={region.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoTexto
          id="editar-region-codigo"
          nombre="codigo"
          etiqueta="Código"
          requerido
          maxLength={30}
          autoComplete="off"
          defaultValue={region.codigo}
          ayuda="Ejemplo: REG-NOR"
        />
        <CampoTexto
          id="editar-region-nombre"
          nombre="nombre"
          etiqueta="Nombre"
          requerido
          maxLength={120}
          autoComplete="off"
          defaultValue={region.nombre}
        />
        <CampoTextarea
          id="editar-region-descripcion"
          nombre="descripcion"
          etiqueta="Descripción"
          maxLength={500}
          defaultValue={region.descripcion}
          className="sm:col-span-2"
        />
        <CampoTexto
          id="editar-region-responsable"
          nombre="responsable"
          etiqueta="Responsable"
          maxLength={200}
          autoComplete="off"
          defaultValue={region.responsable}
          className="sm:col-span-2"
        />
      </div>
    </ActionForm>
  );
}

interface FormularioZonaProps {
  zona: ZonaGestion;
  regiones: readonly Region[];
  onGuardado: () => void;
}

export function FormularioZona({
  zona,
  regiones,
  onGuardado,
}: FormularioZonaProps) {
  const opcionesRegiones = regiones
    .filter(
      (region) =>
        esEstadoSeleccionable(region.estado) || region.id === zona.regionId,
    )
    .map((region) => ({
      valor: region.id,
      etiqueta: `${region.nombre}${sufijoEstadoOpcion(region.estado)}`,
    }));
  const regionActualInactiva = regiones.some(
    (region) =>
      region.id === zona.regionId && !esEstadoSeleccionable(region.estado),
  );

  return (
    <ActionForm
      accion={actualizarZona}
      textoEnviar="Guardar cambios"
      textoPendiente="Guardando…"
      envolverClassName="space-y-4"
      conservarCampos
      onExito={onGuardado}
    >
      <input type="hidden" name="zonaId" value={zona.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoSelect
          id="editar-zona-region"
          nombre="regionId"
          etiqueta="Región"
          requerido
          opciones={opcionesRegiones}
          defaultValue={zona.regionId}
          ayuda={
            regionActualInactiva
              ? "La región actual está inactiva. Se conserva mientras no la cambies; para reasignarla elige una región activa."
              : undefined
          }
          className="sm:col-span-2"
        />
        <CampoTexto
          id="editar-zona-codigo"
          nombre="codigo"
          etiqueta="Código"
          requerido
          maxLength={30}
          autoComplete="off"
          defaultValue={zona.codigo}
          ayuda="Ejemplo: ZON-SPS"
        />
        <CampoTexto
          id="editar-zona-nombre"
          nombre="nombre"
          etiqueta="Nombre"
          requerido
          maxLength={120}
          autoComplete="off"
          defaultValue={zona.nombre}
        />
        <CampoTextarea
          id="editar-zona-descripcion"
          nombre="descripcion"
          etiqueta="Descripción"
          maxLength={500}
          defaultValue={zona.descripcion}
          className="sm:col-span-2"
        />
        <CampoTexto
          id="editar-zona-responsable"
          nombre="responsable"
          etiqueta="Responsable"
          maxLength={200}
          autoComplete="off"
          defaultValue={zona.responsable}
          className="sm:col-span-2"
        />
      </div>
    </ActionForm>
  );
}

interface FormularioIglesiaProps {
  iglesia: IglesiaGestion;
  zonas: readonly ZonaGestion[];
  onGuardado: () => void;
}

export function FormularioIglesia({
  iglesia,
  zonas,
  onGuardado,
}: FormularioIglesiaProps) {
  const opcionesZonas = zonas
    .filter(
      (zona) =>
        motivoNoOperativo({
          zona: zona.estado,
          region: zona.estadoRegion,
        }) === null || zona.id === iglesia.zonaId,
    )
    .map((zona) => {
      const motivo = motivoNoOperativo({
        zona: zona.estado,
        region: zona.estadoRegion,
      });
      const sufijo =
        motivo === "zona_inactiva"
          ? sufijoEstadoOpcion("inactiva")
          : motivo === "region_inactiva"
            ? " (región inactiva)"
            : "";
      return {
        valor: zona.id,
        etiqueta: `${zona.nombre} · ${zona.regionNombre}${sufijo}`,
      };
    });
  const zonaActual = zonas.find((zona) => zona.id === iglesia.zonaId);
  const motivoZonaActual = zonaActual
    ? motivoNoOperativo({
        zona: zonaActual.estado,
        region: zonaActual.estadoRegion,
      })
    : null;

  return (
    <ActionForm
      accion={actualizarIglesia}
      textoEnviar="Guardar cambios"
      textoPendiente="Guardando…"
      envolverClassName="space-y-4"
      conservarCampos
      onExito={onGuardado}
    >
      <input type="hidden" name="iglesiaId" value={iglesia.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoSelect
          id="editar-iglesia-zona"
          nombre="zonaId"
          etiqueta="Zona"
          requerido
          opciones={opcionesZonas}
          defaultValue={iglesia.zonaId}
          ayuda={
            motivoZonaActual === "zona_inactiva"
              ? "La zona actual está inactiva. Se conserva mientras no la cambies; para reasignarla elige una zona activa en una región activa."
              : motivoZonaActual === "region_inactiva"
                ? "La región de la zona actual está inactiva. Se conserva mientras no la cambies; para reasignarla elige una zona activa en una región activa."
                : undefined
          }
          className="sm:col-span-2"
        />
        <CampoTexto
          id="editar-iglesia-codigo"
          nombre="codigo"
          etiqueta="Código"
          requerido
          maxLength={30}
          autoComplete="off"
          defaultValue={iglesia.codigo}
          ayuda="Ejemplo: IG-SPS-01"
        />
        <CampoTexto
          id="editar-iglesia-nombre"
          nombre="nombre"
          etiqueta="Nombre"
          requerido
          maxLength={160}
          autoComplete="off"
          defaultValue={iglesia.nombre}
        />
        <CampoTexto
          id="editar-iglesia-municipio"
          nombre="municipio"
          etiqueta="Municipio"
          maxLength={100}
          autoComplete="off"
          defaultValue={iglesia.municipio}
        />
        <CampoTexto
          id="editar-iglesia-departamento"
          nombre="departamento"
          etiqueta="Departamento"
          maxLength={100}
          autoComplete="off"
          defaultValue={iglesia.departamento}
        />
        <CampoTexto
          id="editar-iglesia-direccion"
          nombre="direccion"
          etiqueta="Dirección"
          maxLength={500}
          autoComplete="off"
          defaultValue={iglesia.direccion}
          className="sm:col-span-2"
        />
        <CampoTexto
          id="editar-iglesia-pastor"
          nombre="pastor"
          etiqueta="Pastor/a"
          maxLength={200}
          autoComplete="off"
          defaultValue={iglesia.pastor}
        />
        <CampoTexto
          id="editar-iglesia-telefono"
          nombre="telefono"
          etiqueta="Teléfono"
          type="tel"
          maxLength={30}
          autoComplete="off"
          defaultValue={iglesia.telefono}
        />
        <CampoTexto
          id="editar-iglesia-email"
          nombre="email"
          etiqueta="Correo electrónico"
          type="email"
          maxLength={254}
          autoComplete="off"
          defaultValue={iglesia.email}
          className="sm:col-span-2"
        />
      </div>
    </ActionForm>
  );
}
