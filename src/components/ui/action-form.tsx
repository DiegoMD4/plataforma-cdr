"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";
import { RESULTADO_INICIAL, type ResultadoAccion } from "@/lib/acciones";
import { cn } from "@/lib/cn";
import { estilosBoton, type TamanoBoton, type VarianteBoton } from "./button";

interface BotonEnviarProps {
  textoEnviar: string;
  textoPendiente?: string;
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
  completo?: boolean;
  className?: string;
  name?: string;
  value?: string;
  tipo: "principal" | "secundario";
  botonPresionado: "principal" | "secundario" | null;
  onPresionar: () => void;
}

function BotonEnviar({
  textoEnviar,
  textoPendiente,
  variante,
  tamano,
  completo,
  className,
  name,
  value,
  tipo,
  botonPresionado,
  onPresionar,
}: BotonEnviarProps) {
  const { pending } = useFormStatus();
  const esElPresionado =
    pending &&
    (botonPresionado === tipo ||
      (botonPresionado === null && tipo === "principal"));

  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      aria-busy={esElPresionado}
      onClick={onPresionar}
      className={cn(
        estilosBoton({ variante, tamano, completo }),
        className,
      )}
    >
      {esElPresionado ? (
        <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : null}
      <span>
        {esElPresionado ? (textoPendiente ?? "Procesando…") : textoEnviar}
      </span>
    </button>
  );
}

export interface BotonSecundarioForm {
  textoEnviar: string;
  textoPendiente?: string;
  valor: string;
  variante?: VarianteBoton;
}

export interface ActionFormProps {
  accion: (
    estado: ResultadoAccion,
    formData: FormData,
  ) => Promise<ResultadoAccion>;
  textoEnviar: string;
  textoPendiente?: string;
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
  icono?: ReactNode;
  completo?: boolean;
  className?: string;
  envolverClassName?: string;
  children?: ReactNode;
  ocultarExito?: boolean;
  onExito?: () => void;
  botonSecundario?: BotonSecundarioForm;
  conservarCampos?: boolean;
}

export function ActionForm({
  accion,
  textoEnviar,
  textoPendiente,
  variante = "primary",
  tamano = "md",
  completo = false,
  className,
  envolverClassName,
  children,
  ocultarExito = false,
  onExito,
  botonSecundario,
  conservarCampos = false,
}: ActionFormProps) {
  const [state, formAction] = useActionState(accion, RESULTADO_INICIAL);
  const [botonPresionado, setBotonPresionado] = useState<
    "principal" | "secundario" | null
  >(null);
  const onExitoRef = useRef(onExito);

  useEffect(() => {
    onExitoRef.current = onExito;
  });

  useEffect(() => {
    if (state.ok) onExitoRef.current?.();
  }, [state]);

  const mostrarMensaje =
    Boolean(state.message) && (state.ok ? !ocultarExito : true);

  return (
    <form
      action={formAction}
      onReset={
        conservarCampos
          ? (event) => {
              event.preventDefault();
            }
          : undefined
      }
      className={cn("space-y-3", envolverClassName)}
    >
      {children}

      {mostrarMensaje && state.message ? (
        <p
          role={state.ok ? "status" : "alert"}
          className={cn(
            "rounded-xl px-3 py-2 text-sm font-medium ring-1 ring-inset",
            state.ok
              ? "bg-emerald-50 text-emerald-800 ring-emerald-600/20"
              : "bg-rose-50 text-rose-700 ring-rose-600/20",
          )}
        >
          {state.message}
        </p>
      ) : null}

      {botonSecundario ? (
        <div className="flex flex-wrap items-center gap-2">
          <BotonEnviar
            textoEnviar={textoEnviar}
            textoPendiente={textoPendiente}
            variante={variante}
            tamano={tamano}
            completo={completo}
            className={className}
            tipo="principal"
            botonPresionado={botonPresionado}
            onPresionar={() => setBotonPresionado("principal")}
          />
          <BotonEnviar
            textoEnviar={botonSecundario.textoEnviar}
            textoPendiente={botonSecundario.textoPendiente}
            variante={botonSecundario.variante}
            tamano={tamano}
            name="intencion"
            value={botonSecundario.valor}
            tipo="secundario"
            botonPresionado={botonPresionado}
            onPresionar={() => setBotonPresionado("secundario")}
          />
        </div>
      ) : (
        <BotonEnviar
          textoEnviar={textoEnviar}
          textoPendiente={textoPendiente}
          variante={variante}
          tamano={tamano}
          completo={completo}
          className={className}
          tipo="principal"
          botonPresionado={botonPresionado}
          onPresionar={() => setBotonPresionado("principal")}
        />
      )}
    </form>
  );
}
