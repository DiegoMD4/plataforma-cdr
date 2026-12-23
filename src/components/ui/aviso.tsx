import type { ReactNode } from "react";
import {
  CheckCircle2,
  CircleAlert,
  Info,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";

export type TonoAviso = "info" | "amber" | "green" | "red";

const ESTILOS: Record<
  TonoAviso,
  { caja: string; icono: string; defecto: LucideIcon }
> = {
  info: {
    caja: "border-sky-200 bg-sky-50 text-sky-900",
    icono: "text-sky-600",
    defecto: Info,
  },
  amber: {
    caja: "border-amber-200 bg-amber-50 text-amber-900",
    icono: "text-amber-600",
    defecto: TriangleAlert,
  },
  green: {
    caja: "border-emerald-200 bg-emerald-50 text-emerald-900",
    icono: "text-emerald-600",
    defecto: CheckCircle2,
  },
  red: {
    caja: "border-rose-200 bg-rose-50 text-rose-900",
    icono: "text-rose-600",
    defecto: CircleAlert,
  },
};

export interface AvisoProps {
  tono?: TonoAviso;
  titulo?: string;
  children: ReactNode;
  icono?: ReactNode;
  className?: string;
}

export function Aviso({
  tono = "info",
  titulo,
  children,
  icono,
  className,
}: AvisoProps) {
  const estilo = ESTILOS[tono];
  const IconoPorDefecto = estilo.defecto;

  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border p-4 text-sm",
        estilo.caja,
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("mt-0.5 flex shrink-0 items-center", estilo.icono)}
      >
        {icono ?? <IconoPorDefecto className="h-5 w-5" />}
      </span>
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
