import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/cn";
import { claseBotonAccion, type TonoAccionTabla } from "@/lib/estilos-tabla";

interface EnlaceIconoAccionProps {
  href: string;
  icono: LucideIcon;
  etiqueta: string;
  titulo?: string;
  tono?: TonoAccionTabla;
  className?: string;
}

/** Enlace de icono para acciones de fila en tablas renderizadas en servidor. */
export function EnlaceIconoAccion({
  href,
  icono: Icono,
  etiqueta,
  titulo,
  tono = "ver",
  className,
}: EnlaceIconoAccionProps) {
  return (
    <Link
      href={href}
      aria-label={etiqueta}
      title={titulo ?? etiqueta}
      className={cn(claseBotonAccion(tono), className)}
    >
      <Icono className="h-[18px] w-[18px]" aria-hidden="true" />
    </Link>
  );
}
