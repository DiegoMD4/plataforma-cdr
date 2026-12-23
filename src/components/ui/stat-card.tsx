import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export type TonoStat = "navy" | "gold" | "green" | "amber" | "red" | "sky";

const TONOS_ICONO: Record<TonoStat, string> = {
  navy: "bg-navy-50 text-navy-700 ring-navy-100",
  gold: "bg-gold-100 text-gold-700 ring-gold-200",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  amber: "bg-amber-50 text-amber-700 ring-amber-100",
  red: "bg-rose-50 text-rose-700 ring-rose-100",
  sky: "bg-sky-50 text-sky-700 ring-sky-100",
};

export interface StatCardProps {
  etiqueta: string;
  valor: ReactNode;
  detalle?: string;
  icono: LucideIcon;
  tono?: TonoStat;
  className?: string;
}

export function StatCard({
  etiqueta,
  valor,
  detalle,
  icono: Icono,
  tono = "navy",
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-line bg-white p-5 shadow-card",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {etiqueta}
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-navy-950 tabular-nums sm:text-3xl">
            {valor}
          </p>
          {detalle ? (
            <p className="mt-1 text-xs text-slate-500">{detalle}</p>
          ) : null}
        </div>
        <span
          aria-hidden="true"
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset",
            TONOS_ICONO[tono],
          )}
        >
          <Icono className="h-5 w-5" />
        </span>
      </div>
    </div>
  );
}
