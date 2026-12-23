import { cn } from "@/lib/cn";

export type TonoProgreso = "navy" | "gold" | "green" | "amber" | "red" | "sky";

const TONOS: Record<TonoProgreso, string> = {
  navy: "bg-navy-700",
  gold: "bg-gold-400",
  green: "bg-emerald-500",
  amber: "bg-amber-500",
  red: "bg-rose-500",
  sky: "bg-sky-500",
};

export interface ProgressBarProps {
  valor: number;
  tono?: TonoProgreso;
  className?: string;
  etiqueta?: string;
}

export function ProgressBar({
  valor,
  tono = "navy",
  className,
  etiqueta,
}: ProgressBarProps) {
  const porcentaje = Number.isFinite(valor)
    ? Math.min(100, Math.max(0, valor))
    : 0;
  const redondeado = Math.round(porcentaje);

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={redondeado}
      aria-valuetext={`${redondeado}%`}
      aria-label={etiqueta ?? "Progreso"}
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-navy-100",
        className,
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500 ease-out",
          TONOS[tono],
        )}
        style={{ width: `${porcentaje}%` }}
      />
    </div>
  );
}
