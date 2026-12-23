"use client";

import { useActionState } from "react";
import { Plus } from "lucide-react";

import { BotonEnviar } from "@/components/forms/boton-enviar";
import {
  CampoSelect,
  CampoTexto,
  CampoTextarea,
  ResumenErrores,
} from "@/components/forms/campos";
import { RESULTADO_INICIAL } from "@/lib/acciones";
import { HOY_DEMO } from "@/lib/constantes";
import { ESTADOS_EQUIPO, ETIQUETAS_ESTADO_EQUIPO } from "@/lib/etiquetas";
import { crearEquipo } from "@/server/actions/equipos";

type IglesiaOpcion = {
  id: string;
  nombre: string;
  codigo: string;
  zonaId: string;
  zonaNombre: string;
  regionId: string;
  regionNombre: string;
};

export interface FormularioEquipoProps {
  iglesias: IglesiaOpcion[];
}

export function FormularioEquipo({ iglesias }: FormularioEquipoProps) {
  const [state, formAction] = useActionState(crearEquipo, RESULTADO_INICIAL);

  const opcionesIglesias = iglesias.map((iglesia) => ({
    valor: iglesia.id,
    etiqueta: `${iglesia.nombre} · ${iglesia.zonaNombre} — ${iglesia.regionNombre}`,
  }));

  const opcionesEstado = ESTADOS_EQUIPO.map((estado) => ({
    valor: estado,
    etiqueta: ETIQUETAS_ESTADO_EQUIPO[estado],
  }));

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
          icono={<Plus className="h-4 w-4" aria-hidden="true" />}
        />
      </div>
    </form>
  );
}
