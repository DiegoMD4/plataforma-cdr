"use client";

import { useActionState } from "react";
import { TriangleAlert } from "lucide-react";

import { BotonEnviar } from "@/components/forms/boton-enviar";
import {
  CampoTextarea,
  ResumenErrores,
  ResumenExito,
} from "@/components/forms/campos";
import { RESULTADO_INICIAL } from "@/lib/acciones";
import { observarReporte } from "@/server/actions/reportes";

export interface FormularioObservacionProps {
  reporteId: string;
}

/** Formulario del revisor para devolver el reporte con observaciones. */
export function FormularioObservacion({ reporteId }: FormularioObservacionProps) {
  const [state, formAction] = useActionState(
    observarReporte,
    RESULTADO_INICIAL,
  );

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="reporteId" value={reporteId} />
      <CampoTextarea
        nombre="observacion"
        etiqueta="Observaciones para el equipo"
        rows={4}
        maxLength={1000}
        placeholder="Explica qué debe corregir o completar el equipo antes de reenviar el reporte."
        ayuda="Mínimo 10 caracteres. El equipo verá este texto al ingresar al reporte."
        requerido
        error={state.errors?.observacion}
      />
      {!state.ok && state.message ? (
        <ResumenErrores mensaje={state.message} />
      ) : null}
      {state.ok && state.message ? (
        <ResumenExito mensaje={state.message} />
      ) : null}
      <BotonEnviar
        textoEnviar="Devolver con observaciones"
        textoPendiente="Devolviendo…"
        icono={<TriangleAlert className="h-4 w-4" aria-hidden="true" />}
        variante="secondary"
        completo
      />
    </form>
  );
}
