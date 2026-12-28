"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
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
}

function BotonEnviar({
  textoEnviar,
  textoPendiente,
  variante,
  tamano,
  completo,
  className,
}: BotonEnviarProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={cn(
        estilosBoton({ variante, tamano, completo }),
        className,
      )}
    >
      {pending ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      <span>{pending ? (textoPendiente ?? "Procesando…") : textoEnviar}</span>
    </button>
  );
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
}: ActionFormProps) {
  const [state, formAction] = useActionState(accion, RESULTADO_INICIAL);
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
    <form action={formAction} className={cn("space-y-3", envolverClassName)}>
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

      <BotonEnviar
        textoEnviar={textoEnviar}
        textoPendiente={textoPendiente}
        variante={variante}
        tamano={tamano}
        completo={completo}
        className={className}
      />
    </form>
  );
}
