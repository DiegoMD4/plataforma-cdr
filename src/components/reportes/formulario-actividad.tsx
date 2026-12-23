"use client";

import { useActionState, useEffect, useRef } from "react";
import { PlusCircle } from "lucide-react";

import { BotonEnviar } from "@/components/forms/boton-enviar";
import {
  CampoSelect,
  CampoTexto,
  CampoTextarea,
  ResumenErrores,
  ResumenExito,
} from "@/components/forms/campos";
import { RESULTADO_INICIAL } from "@/lib/acciones";
import type { CategoriaActividad } from "@/lib/dominio";
import { registrarActividad } from "@/server/actions/reportes";

export interface FormularioActividadProps {
  reporteId: string;
  categorias: CategoriaActividad[];
  fechaPorDefecto: string;
  fechaMin: string;
  fechaMax: string;
}

/** Formulario para registrar una actividad en un reporte editable. */
export function FormularioActividad({
  reporteId,
  categorias,
  fechaPorDefecto,
  fechaMin,
  fechaMax,
}: FormularioActividadProps) {
  const [state, formAction] = useActionState(
    registrarActividad,
    RESULTADO_INICIAL,
  );
  const formRef = useRef<HTMLFormElement>(null);

  // Limpia el formulario después de un registro exitoso.
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <input type="hidden" name="reporteId" value={reporteId} />

      <div className="grid gap-4 sm:grid-cols-2">
        <CampoSelect
          nombre="categoriaId"
          etiqueta="Categoría"
          placeholder="Selecciona una categoría"
          opciones={categorias.map((categoria) => ({
            valor: categoria.id,
            etiqueta: categoria.nombre,
          }))}
          defaultValue=""
          requerido
          error={state.errors?.categoriaId}
        />
        <CampoTexto
          nombre="nombre"
          etiqueta="Nombre de la actividad"
          placeholder="Ej. Reunión semanal de equipo"
          maxLength={100}
          requerido
          error={state.errors?.nombre}
        />
        <CampoTexto
          nombre="fecha"
          etiqueta="Fecha de realización"
          type="date"
          min={fechaMin}
          max={fechaMax}
          defaultValue={fechaPorDefecto}
          ayuda={`Debe estar entre el ${fechaMin} y el ${fechaMax}.`}
          requerido
          error={state.errors?.fecha}
        />
        <CampoTexto
          nombre="lugar"
          etiqueta="Lugar"
          placeholder="Colonia o barrio, municipio"
          maxLength={120}
          requerido
          error={state.errors?.lugar}
        />
        <CampoTexto
          nombre="participantes"
          etiqueta="Participantes"
          type="number"
          inputMode="numeric"
          min={1}
          max={500}
          step={1}
          defaultValue={10}
          requerido
          error={state.errors?.participantes}
        />
        <CampoTexto
          nombre="responsable"
          etiqueta="Responsable"
          placeholder="Nombre de quien dirigió la actividad"
          maxLength={100}
          requerido
          error={state.errors?.responsable}
        />
      </div>

      <CampoTextarea
        nombre="descripcion"
        etiqueta="Descripción"
        rows={3}
        maxLength={600}
        placeholder="Describe brevemente qué se realizó y quiénes participaron."
        ayuda="Mínimo 10 caracteres. Este texto aparecerá en el reporte y en la evaluación."
        requerido
        error={state.errors?.descripcion}
      />

      {!state.ok && state.message ? (
        <ResumenErrores mensaje={state.message} />
      ) : null}
      {state.ok && state.message ? (
        <ResumenExito mensaje={state.message} />
      ) : null}

      <div className="flex justify-end">
        <BotonEnviar
          textoEnviar="Registrar actividad"
          textoPendiente="Registrando…"
          icono={<PlusCircle className="h-4 w-4" aria-hidden="true" />}
          completo
          className="sm:w-auto"
        />
      </div>
    </form>
  );
}
