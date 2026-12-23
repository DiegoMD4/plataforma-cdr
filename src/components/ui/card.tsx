import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-line bg-white shadow-card",
        className,
      )}
    >
      {children}
    </div>
  );
}

export interface CardHeaderProps {
  titulo: string;
  descripcion?: string;
  accion?: ReactNode;
  icono?: ReactNode;
  className?: string;
}

export function CardHeader({
  titulo,
  descripcion,
  accion,
  icono,
  className,
}: CardHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-start justify-between gap-3 p-5",
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        {icono ? (
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700"
          >
            {icono}
          </span>
        ) : null}
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-navy-950">{titulo}</h2>
          {descripcion ? (
            <p className="mt-1 text-sm text-slate-500">{descripcion}</p>
          ) : null}
        </div>
      </div>
      {accion ? (
        <div className="flex shrink-0 items-center gap-2">{accion}</div>
      ) : null}
    </div>
  );
}

export interface CardBodyProps {
  children: ReactNode;
  className?: string;
}

export function CardBody({ children, className }: CardBodyProps) {
  return (
    <div className={cn("px-5 pb-5 pt-0 first:pt-5", className)}>
      {children}
    </div>
  );
}
