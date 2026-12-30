import type { KeyboardEvent } from "react";

import { cn } from "@/lib/cn";

/** Clase compartida para filas de tabla que abren un detalle o modal. */
export const CLASE_FILA =
  "cursor-pointer transition-colors hover:bg-navy-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold-500 dark:hover:bg-navy-900/50";

/** Clase para el icono de acción que además hace clickeable toda la fila. */
export const CLASE_ACCION_OVERLAY =
  "after:absolute after:inset-0 after:z-10 after:content-['']";

const BOTON_ACCION =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40";

export type TonoAccionTabla = "editar" | "ver" | "activar" | "desactivar";

const TONOS_ACCION: Record<TonoAccionTabla, string> = {
  editar: "text-navy-800 hover:bg-navy-50 hover:text-navy-950",
  ver: "text-navy-800 hover:bg-navy-50 hover:text-navy-950",
  activar: "text-emerald-700 hover:bg-navy-50",
  desactivar: "text-rose-600 hover:bg-rose-50 hover:text-rose-700",
};

/** Clases de los botones de icono de la columna «Acciones». */
export function claseBotonAccion(tono: TonoAccionTabla): string {
  return cn(BOTON_ACCION, TONOS_ACCION[tono]);
}

/** Abre la acción de la fila con Enter o Espacio cuando el foco está en la fila. */
export function manejarTeclaFila(
  event: KeyboardEvent<HTMLTableRowElement>,
  abrir: () => void,
): void {
  if (event.target !== event.currentTarget) return;
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    abrir();
  }
}
