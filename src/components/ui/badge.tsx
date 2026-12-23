import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type {
  Calificacion,
  EstadoActivo,
  EstadoEquipo,
  EstadoEvaluacion,
  EstadoReporte,
} from "@/lib/dominio";
import {
  ETIQUETAS_CALIFICACION,
  ETIQUETAS_ESTADO_ACTIVO,
  ETIQUETAS_ESTADO_EQUIPO,
  ETIQUETAS_ESTADO_EVALUACION,
  ETIQUETAS_ESTADO_REPORTE,
} from "@/lib/etiquetas";

export type TonoBadge =
  | "neutral"
  | "navy"
  | "gold"
  | "green"
  | "amber"
  | "red"
  | "violet"
  | "sky"
  | "teal"
  | "slate";

const BASE_BADGE =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset";

const TONOS_BADGE: Record<TonoBadge, string> = {
  neutral: "bg-slate-100 text-slate-700 ring-slate-600/20",
  navy: "bg-navy-100 text-navy-800 ring-navy-600/20",
  gold: "bg-gold-100 text-gold-800 ring-gold-600/25",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/20",
  red: "bg-rose-50 text-rose-700 ring-rose-600/20",
  violet: "bg-violet-50 text-violet-700 ring-violet-600/20",
  sky: "bg-sky-50 text-sky-700 ring-sky-600/20",
  teal: "bg-teal-50 text-teal-700 ring-teal-600/20",
  slate: "bg-slate-50 text-slate-600 ring-slate-500/20",
};

interface BadgeBaseProps {
  clases: string;
  children: ReactNode;
  punto?: boolean;
  className?: string;
}

function BadgeBase({ clases, children, punto, className }: BadgeBaseProps) {
  return (
    <span className={cn(BASE_BADGE, clases, className)}>
      {punto ? (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
        />
      ) : null}
      {children}
    </span>
  );
}

export interface BadgeProps {
  children: ReactNode;
  tono?: TonoBadge;
  punto?: boolean;
  className?: string;
}

export function Badge({
  children,
  tono = "neutral",
  punto = false,
  className,
}: BadgeProps) {
  return (
    <BadgeBase clases={TONOS_BADGE[tono]} punto={punto} className={className}>
      {children}
    </BadgeBase>
  );
}

/* -------------------------------------------------------------------------- */
/*                         Badges de estados del dominio                      */
/* -------------------------------------------------------------------------- */

const TONOS_ESTADO_REPORTE: Record<EstadoReporte, string> = {
  abierto: TONOS_BADGE.slate,
  en_proceso: TONOS_BADGE.sky,
  enviado: TONOS_BADGE.navy,
  en_revision: TONOS_BADGE.violet,
  con_observaciones: TONOS_BADGE.amber,
  reenviado: TONOS_BADGE.teal,
  aprobado: TONOS_BADGE.green,
  cerrado: "bg-navy-900 text-white ring-navy-900",
};

export interface EstadoReporteBadgeProps {
  estado: EstadoReporte;
  className?: string;
}

export function EstadoReporteBadge({
  estado,
  className,
}: EstadoReporteBadgeProps) {
  return (
    <BadgeBase
      clases={TONOS_ESTADO_REPORTE[estado]}
      punto
      className={className}
    >
      {ETIQUETAS_ESTADO_REPORTE[estado]}
    </BadgeBase>
  );
}

const TONOS_ESTADO_EQUIPO: Record<EstadoEquipo, string> = {
  activo: TONOS_BADGE.green,
  en_formacion: TONOS_BADGE.sky,
  inactivo: TONOS_BADGE.slate,
  suspendido: TONOS_BADGE.red,
};

export interface EstadoEquipoBadgeProps {
  estado: EstadoEquipo;
  className?: string;
}

export function EstadoEquipoBadge({
  estado,
  className,
}: EstadoEquipoBadgeProps) {
  return (
    <BadgeBase
      clases={TONOS_ESTADO_EQUIPO[estado]}
      punto
      className={className}
    >
      {ETIQUETAS_ESTADO_EQUIPO[estado]}
    </BadgeBase>
  );
}

const TONOS_CALIFICACION: Record<Calificacion, string> = {
  A: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  B: "bg-sky-50 text-sky-700 ring-sky-600/20",
  C: "bg-gold-100 text-gold-800 ring-gold-600/25",
  D: "bg-orange-50 text-orange-700 ring-orange-600/20",
  E: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

export interface CalificacionBadgeProps {
  calificacion: Calificacion;
  conEtiqueta?: boolean;
  className?: string;
}

export function CalificacionBadge({
  calificacion,
  conEtiqueta = false,
  className,
}: CalificacionBadgeProps) {
  return (
    <BadgeBase clases={TONOS_CALIFICACION[calificacion]} className={className}>
      <span className="font-bold">{calificacion}</span>
      {conEtiqueta ? (
        <span className="font-semibold">
          {ETIQUETAS_CALIFICACION[calificacion]}
        </span>
      ) : null}
    </BadgeBase>
  );
}

const TONOS_ESTADO_EVALUACION: Record<EstadoEvaluacion, string> = {
  aprobada: TONOS_BADGE.amber,
  publicada: TONOS_BADGE.green,
};

export interface EstadoEvaluacionBadgeProps {
  estado: EstadoEvaluacion;
  className?: string;
}

export function EstadoEvaluacionBadge({
  estado,
  className,
}: EstadoEvaluacionBadgeProps) {
  return (
    <BadgeBase
      clases={TONOS_ESTADO_EVALUACION[estado]}
      punto
      className={className}
    >
      {ETIQUETAS_ESTADO_EVALUACION[estado]}
    </BadgeBase>
  );
}

const TONOS_ESTADO_ACTIVO: Record<EstadoActivo, string> = {
  activa: TONOS_BADGE.green,
  inactiva: TONOS_BADGE.slate,
};

export interface EstadoActivoBadgeProps {
  estado: EstadoActivo;
  className?: string;
}

export function EstadoActivoBadge({
  estado,
  className,
}: EstadoActivoBadgeProps) {
  return (
    <BadgeBase
      clases={TONOS_ESTADO_ACTIVO[estado]}
      punto
      className={className}
    >
      {ETIQUETAS_ESTADO_ACTIVO[estado]}
    </BadgeBase>
  );
}
