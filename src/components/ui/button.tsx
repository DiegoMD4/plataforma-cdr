import { cn } from "@/lib/cn";

export type VarianteBoton =
  | "primary"
  | "secondary"
  | "ghost"
  | "gold"
  | "danger"
  | "outline";

export type TamanoBoton = "sm" | "md";

export interface OpcionesBoton {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
  completo?: boolean;
}

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const VARIANTES: Record<VarianteBoton, string> = {
  primary: "boton-primary bg-navy-900 text-white hover:bg-navy-800",
  secondary: "boton-secondary border border-line bg-white text-navy-900 hover:bg-navy-50",
  ghost: "boton-ghost text-navy-700 hover:bg-navy-50",
  gold: "boton-gold bg-gold-400 text-navy-950 hover:bg-gold-300",
  danger: "boton-danger bg-rose-600 text-white hover:bg-rose-700",
  outline: "boton-outline border border-navy-200 text-navy-800 hover:bg-navy-50",
};

const TAMANOS: Record<TamanoBoton, string> = {
  sm: "h-9 px-3 text-xs",
  md: "h-10 px-4 text-sm",
};

/** Devuelve las clases de un botón coherente con la identidad visual del proyecto. */
export function estilosBoton({
  variante = "primary",
  tamano = "md",
  completo = false,
}: OpcionesBoton = {}): string {
  return cn(BASE, VARIANTES[variante], TAMANOS[tamano], completo && "w-full");
}
