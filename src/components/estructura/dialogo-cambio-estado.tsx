"use client";

import type { ReactNode } from "react";

import { ActionForm, type ActionFormProps } from "@/components/ui/action-form";
import { estilosBoton, type VarianteBoton } from "@/components/ui/button";
import { DialogoModal } from "./dialogo-modal";

interface DialogoCambioEstadoProps {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  subtitulo: string;
  tituloId: string;
  campoId: string;
  idValor: string;
  estadoNuevo: string;
  camposExtra?: readonly { nombre: string; valor: string }[];
  accion: ActionFormProps["accion"];
  textoConfirmar: string;
  textoPendiente: string;
  variante: VarianteBoton;
  mensaje: ReactNode;
  ayuda?: ReactNode;
}

export function DialogoCambioEstado({
  abierto,
  onCerrar,
  titulo,
  subtitulo,
  tituloId,
  campoId,
  idValor,
  estadoNuevo,
  camposExtra,
  accion,
  textoConfirmar,
  textoPendiente,
  variante,
  mensaje,
  ayuda,
}: DialogoCambioEstadoProps) {
  return (
    <DialogoModal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={titulo}
      subtitulo={subtitulo}
      tituloId={tituloId}
      tamano="sm"
    >
      <div className="space-y-4">
        <div className="space-y-2 text-sm text-slate-600 dark:text-navy-200">
          <p>{mensaje}</p>
          {ayuda ? <div className="text-xs text-slate-500">{ayuda}</div> : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionForm
            accion={accion}
            textoEnviar={textoConfirmar}
            textoPendiente={textoPendiente}
            variante={variante}
            envolverClassName="inline-flex"
            onExito={onCerrar}
            ocultarExito
          >
            <input type="hidden" name={campoId} value={idValor} />
            <input type="hidden" name="estado" value={estadoNuevo} />
            {camposExtra?.map((campo) => (
              <input
                key={campo.nombre}
                type="hidden"
                name={campo.nombre}
                value={campo.valor}
              />
            ))}
          </ActionForm>
          <button
            type="button"
            onClick={onCerrar}
            autoFocus
            className={estilosBoton({ variante: "secondary" })}
          >
            Cancelar
          </button>
        </div>
      </div>
    </DialogoModal>
  );
}
