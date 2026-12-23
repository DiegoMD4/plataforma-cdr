import { cn } from "@/lib/cn";
import { iniciales } from "@/lib/formato";

export type TamanoAvatar = "sm" | "md" | "lg" | "xl";

const TAMANOS: Record<TamanoAvatar, string> = {
  sm: "h-7 w-7 text-[11px]",
  md: "h-9 w-9 text-xs",
  lg: "h-12 w-12 text-sm",
  xl: "h-16 w-16 text-lg",
};

const TONOS = [
  "bg-navy-100 text-navy-800",
  "bg-gold-100 text-gold-800",
  "bg-emerald-100 text-emerald-800",
  "bg-sky-100 text-sky-800",
  "bg-violet-100 text-violet-800",
  "bg-rose-100 text-rose-800",
] as const;

/** Hash determinista y estable para elegir un tono a partir del nombre. */
function hashNombre(nombre: string): number {
  let hash = 0;
  const texto = nombre.trim().toLowerCase();
  for (let i = 0; i < texto.length; i++) {
    hash = (hash * 31 + texto.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export interface AvatarProps {
  nombre: string;
  tamano?: TamanoAvatar;
  className?: string;
}

export function Avatar({ nombre, tamano = "md", className }: AvatarProps) {
  const tono = TONOS[hashNombre(nombre) % TONOS.length];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold uppercase",
        TAMANOS[tamano],
        tono,
        className,
      )}
    >
      {iniciales(nombre, 2)}
    </span>
  );
}
