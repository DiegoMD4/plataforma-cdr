import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type TonoAviso = "info" | "amber" | "green" | "red";

const ESTILOS: Record<TonoAviso, { caja: string }> = {
  info: {
    caja: "border-sky-200 bg-sky-50 text-sky-900",
  },
  amber: {
    caja: "border-amber-200 bg-amber-50 text-amber-900",
  },
  green: {
    caja: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  red: {
    caja: "border-rose-200 bg-rose-50 text-rose-900",
  },
};

export interface AvisoProps {
  tono?: TonoAviso;
  titulo?: string;
  children: ReactNode;
  className?: string;
}

export function Aviso({
  tono = "info",
  titulo,
  children,
  className,
}: AvisoProps) {
  const estilo = ESTILOS[tono];
  return (
    <div
      className={cn(
        "rounded-xl border p-4 text-sm",
        estilo.caja,
        className,
      )}
    >
      <div className="min-w-0 flex-1 space-y-1">
        {titulo ? (
          <p className="font-semibold leading-5">{titulo}</p>
        ) : null}
        <div className="leading-relaxed opacity-90">{children}</div>
      </div>
    </div>
  );
}

export interface AvisoRubricaDemoProps {
  className?: string;
}

export function AvisoRubricaDemo({ className }: AvisoRubricaDemoProps) {
  return (
    <Aviso
      tono="amber"
      titulo="Rúbrica de demostración"
      className={className}
    >
      Los criterios, ponderaciones y la escala A–E son ilustrativos. El formato
      oficial de Castillo del Rey Honduras está pendiente de definición.
    </Aviso>
  );
}
