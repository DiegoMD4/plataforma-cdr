"use client";

import { useActionState } from "react";

import { BotonEnviar } from "@/components/forms/boton-enviar";
import {
  CampoSelect,
  CampoTexto,
  CampoTextarea,
  ResumenErrores,
} from "@/components/forms/campos";
import { ActionForm } from "@/components/ui/action-form";
import { RESULTADO_INICIAL } from "@/lib/acciones";
import { HOY_DEMO } from "@/lib/constantes";
import type { Equipo, OpcionIglesia } from "@/lib/dominio";
import { ESTADOS_EQUIPO, ETIQUETAS_ESTADO_EQUIPO } from "@/lib/etiquetas";
import {
  motivoNoOperativo,
  sufijoEstadoOpcion,
} from "@/lib/seleccion";
import { actualizarEquipo, crearEquipo } from "@/server/actions/equipos";

export interface FormularioEquipoProps {
  iglesias: OpcionIglesia[];
}

function motivoDeIglesia(iglesia: OpcionIglesia) {
  return motivoNoOperativo({
    iglesia: iglesia.estado,
    zona: iglesia.estadoZona,
    region: iglesia.estadoRegion,
  });
}

function sufijoDeIglesia(iglesia: OpcionIglesia): string {
  const motivo = motivoDeIglesia(iglesia);
  switch (motivo) {
    case null:
      return "";
    case "iglesia_inactiva":
      return sufijoEstadoOpcion("inactiva");
    case "zona_inactiva":
      return " (zona inactiva)";
    case "region_inactiva":
      return " (región inactiva)";
    default:
      return "";
  }
}

function opcionesDeIglesias(
  iglesias: readonly OpcionIglesia[],
  iglesiaActualId?: string,
) {
  return iglesias
    .filter(
      (iglesia) =>
        motivoDeIglesia(iglesia) === null || iglesia.id === iglesiaActualId,
    )
    .map((iglesia) => ({
      valor: iglesia.id,
      etiqueta: `${iglesia.nombre} · ${iglesia.zonaNombre} — ${iglesia.regionNombre}${sufijoDeIglesia(iglesia)}`,
    }));
}

function opcionesDeEstados() {
  return ESTADOS_EQUIPO.map((estado) => ({
    valor: estado,
    etiqueta: ETIQUETAS_ESTADO_EQUIPO[estado],
  }));
}

export function FormularioEquipo({ iglesias }: FormularioEquipoProps) {
  const [state, formAction] = useActionState(crearEquipo, RESULTADO_INICIAL);
  const opcionesIglesias = opcionesDeIglesias(iglesias);
  const opcionesEstado = opcionesDeEstados();

  return (
    <form action={formAction} className="space-y-6">
      {!state.ok ? <ResumenErrores mensaje={state.message} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <CampoTexto
          nombre="nombre"
          etiqueta="Nombre del equipo"
          requerido
          placeholder="Ej. Equipo Nazaret"
          maxLength={80}
          autoComplete="off"
          error={state.errors?.nombre}
          className="sm:col-span-2"
        />

        <CampoSelect
          nombre="iglesiaId"
          etiqueta="Iglesia"
          requerido
          placeholder="Selecciona una iglesia"
          opciones={opcionesIglesias}
          ayuda="El equipo pertenecerá a la zona y región de esta iglesia."
          error={state.errors?.iglesiaId}
          className="sm:col-span-2"
        />

        <CampoTexto
          nombre="fechaFundacion"
          etiqueta="Fecha de fundación"
          type="date"
          requerido
          max={HOY_DEMO}
          defaultValue={HOY_DEMO}
          error={state.errors?.fechaFundacion}
        />

        <CampoSelect
          nombre="estado"
          etiqueta="Estado"
          requerido
          opciones={opcionesEstado}
          defaultValue="activo"
          error={state.errors?.estado}
        />

        <CampoTexto
          nombre="telefono"
          etiqueta="Teléfono"
          type="tel"
          maxLength={25}
          autoComplete="off"
          ayuda="Opcional. Si se deja vacío se usará el teléfono de la iglesia."
          error={state.errors?.telefono}
        />

        <CampoTexto
          nombre="email"
          etiqueta="Correo electrónico"
          type="email"
          maxLength={120}
          autoComplete="off"
          ayuda="Opcional."
          error={state.errors?.email}
        />

        <CampoTextarea
          nombre="observaciones"
          etiqueta="Observaciones"
          maxLength={500}
          ayuda="Opcional. Máximo 500 caracteres."
          error={state.errors?.observaciones}
          className="sm:col-span-2"
        />
      </div>

      <div className="flex justify-end">
        <BotonEnviar
          textoEnviar="Crear equipo"
          textoPendiente="Creando…"
          variante="primary"
        />
      </div>
    </form>
  );
}

export interface FormularioEdicionEquipoProps {
  equipo: Equipo;
  iglesias: readonly OpcionIglesia[];
  onGuardado: () => void;
}

/** Formulario de edición compartido entre la gestión y el detalle del equipo. */
export function FormularioEdicionEquipo({
  equipo,
  iglesias,
  onGuardado,
}: FormularioEdicionEquipoProps) {
  const opcionesIglesias = opcionesDeIglesias(iglesias, equipo.iglesiaId);
  const opcionesEstado = opcionesDeEstados();
  const iglesiaActual = iglesias.find(
    (iglesia) => iglesia.id === equipo.iglesiaId,
  );
  const motivoIglesiaActual = iglesiaActual
    ? motivoDeIglesia(iglesiaActual)
    : null;

  return (
    <ActionForm
      accion={actualizarEquipo}
      textoEnviar="Guardar cambios"
      textoPendiente="Guardando…"
      envolverClassName="space-y-4"
      conservarCampos
      onExito={onGuardado}
    >
      <input type="hidden" name="equipoId" value={equipo.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoTexto
          id="editar-equipo-nombre"
          nombre="nombre"
          etiqueta="Nombre del equipo"
          requerido
          maxLength={80}
          autoComplete="off"
          defaultValue={equipo.nombre}
          className="sm:col-span-2"
        />

        <CampoSelect
          id="editar-equipo-iglesia"
          nombre="iglesiaId"
          etiqueta="Iglesia"
          requerido
          opciones={opcionesIglesias}
          defaultValue={equipo.iglesiaId}
          ayuda={
            motivoIglesiaActual === "iglesia_inactiva"
              ? "La iglesia actual está inactiva. Se conserva mientras no la cambies; para reasignarla elige una iglesia activa en una zona y región activas."
              : motivoIglesiaActual === "zona_inactiva"
                ? "La zona de la iglesia actual está inactiva. Se conserva mientras no la cambies; para reasignarla elige una iglesia activa en una zona y región activas."
                : motivoIglesiaActual === "region_inactiva"
                  ? "La región de la iglesia actual está inactiva. Se conserva mientras no la cambies; para reasignarla elige una iglesia activa en una zona y región activas."
                  : "El equipo pertenecerá a la zona y región de esta iglesia."
          }
          className="sm:col-span-2"
        />

        <CampoTexto
          id="editar-equipo-fecha"
          nombre="fechaFundacion"
          etiqueta="Fecha de fundación"
          type="date"
          requerido
          max={HOY_DEMO}
          defaultValue={equipo.fechaFundacion}
        />

        <CampoSelect
          id="editar-equipo-estado"
          nombre="estado"
          etiqueta="Estado"
          requerido
          opciones={opcionesEstado}
          defaultValue={equipo.estado}
        />

        <CampoTexto
          id="editar-equipo-telefono"
          nombre="telefono"
          etiqueta="Teléfono"
          type="tel"
          maxLength={25}
          autoComplete="off"
          defaultValue={equipo.telefono}
          ayuda="Opcional. Si se deja vacío se usará el teléfono de la iglesia."
        />

        <CampoTexto
          id="editar-equipo-email"
          nombre="email"
          etiqueta="Correo electrónico"
          type="email"
          maxLength={120}
          autoComplete="off"
          defaultValue={equipo.email}
          ayuda="Opcional."
        />

        <CampoTextarea
          id="editar-equipo-observaciones"
          nombre="observaciones"
          etiqueta="Observaciones"
          maxLength={500}
          defaultValue={equipo.observaciones}
          ayuda="Opcional. Máximo 500 caracteres."
          className="sm:col-span-2"
        />
      </div>
    </ActionForm>
  );
}
