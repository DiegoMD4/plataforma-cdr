"use client";

import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/cn";
import { claseBotonAccion, type TonoAccionTabla } from "@/lib/estilos-tabla";

interface BotonIconoAccionProps {
  icono: LucideIcon;
  etiqueta: string;
  titulo?: string;
  tono?: TonoAccionTabla;
  deshabilitado?: boolean;
  className?: string;
  onClick: () => void;
}

/** Botón de icono para acciones de fila; no propaga el clic a la fila. */
export function BotonIconoAccion({
  icono: Icono,
  etiqueta,
  titulo,
  tono = "editar",
  deshabilitado = false,
  className,
  onClick,
}: BotonIconoAccionProps) {
  return (
    <button
      type="button"
      disabled={deshabilitado}
      aria-label={etiqueta}
      title={titulo ?? etiqueta}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className={cn(claseBotonAccion(tono), className)}
    >
      <Icono className="h-[18px] w-[18px]" aria-hidden="true" />
    </button>
  );
}
