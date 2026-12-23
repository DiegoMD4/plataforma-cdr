"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { estilosBoton, type TamanoBoton, type VarianteBoton } from "@/components/ui/button";

export interface BotonEnviarProps {
  textoEnviar: string;
  textoPendiente?: string;
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
  icono?: ReactNode;
  completo?: boolean;
  className?: string;
}

/** Botón de envío con estado pendiente para formularios con useActionState. */
export function BotonEnviar({
  textoEnviar,
  textoPendiente,
  variante = "primary",
  tamano = "md",
  icono,
  completo = false,
  className,
}: BotonEnviarProps) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={cn(estilosBoton({ variante, tamano, completo }), className)}
    >
      {pending ? (
        <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        icono
      )}
      <span>{pending ? (textoPendiente ?? "Procesando…") : textoEnviar}</span>
    </button>
  );
}
