import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export interface EmptyStateProps {
  icono: LucideIcon;
  titulo: string;
  descripcion?: string;
  accion?: ReactNode;
  className?: string;
}

export function EmptyState({
  icono: Icono,
  titulo,
  descripcion,
  accion,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-navy-200 bg-white/70 px-6 py-12 text-center",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-50 text-navy-500"
      >
        <Icono className="h-5 w-5" />
      </span>
      <h3 className="mt-4 text-base font-semibold text-navy-950">{titulo}</h3>
      {descripcion ? (
        <p className="mt-1 max-w-md text-sm text-slate-500">{descripcion}</p>
      ) : null}
      {accion ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {accion}
        </div>
      ) : null}
    </div>
  );
}
