import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface StatCardProps {
  etiqueta: string;
  valor: ReactNode;
  detalle?: string;
  className?: string;
}

export function StatCard({
  etiqueta,
  valor,
  detalle,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-line bg-white p-5 shadow-card",
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-500">{etiqueta}</p>
        <p className="mt-2 text-2xl font-semibold tracking-tight text-navy-950 tabular-nums sm:text-3xl">
          {valor}
        </p>
        {detalle ? (
          <p className="mt-1 text-xs text-slate-500">{detalle}</p>
        ) : null}
      </div>
    </div>
  );
}
