/**
 * Etiquetas legibles y catálogos de estados, cargos, roles y calificaciones.
 * Módulo puro: puede importarse en cliente y servidor.
 */

import type {
  Calificacion,
  Cargo,
  EstadoActivo,
  EstadoEquipo,
  EstadoEvaluacion,
  EstadoReporte,
  EstadoValidacion,
  Rol,
} from "./dominio";

/** Estados del reporte en el orden del flujo. */
export const ESTADOS_REPORTE: readonly EstadoReporte[] = [
  "abierto",
  "en_proceso",
  "enviado",
  "en_revision",
  "con_observaciones",
  "reenviado",
  "aprobado",
  "cerrado",
];

export const ETIQUETAS_ESTADO_REPORTE: Record<EstadoReporte, string> = {
  abierto: "Abierto",
  en_proceso: "En proceso",
  enviado: "Enviado",
  en_revision: "En revisión",
  con_observaciones: "Con observaciones",
  reenviado: "Reenviado",
  aprobado: "Aprobado",
  cerrado: "Cerrado",
};

/** Guía breve por estado para orientar al usuario dentro del flujo del reporte. */
export const GUIA_ESTADO_REPORTE: Record<EstadoReporte, string> = {
  abierto:
    "El reporte está abierto. Registra las actividades del mes y envíalo cuando esté completo.",
  en_proceso:
    "El reporte está en proceso. Puedes seguir agregando actividades.",
  enviado:
    "El reporte fue enviado y espera que el equipo revisor inicie la revisión.",
  en_revision: "El equipo revisor está evaluando el reporte.",
  con_observaciones:
    "El revisor devolvió el reporte con observaciones. Corrige y reenvíalo.",
  reenviado: "El reporte corregido fue reenviado y espera revisión.",
  aprobado: "La evaluación fue aprobada. Falta publicar la calificación.",
  cerrado: "El reporte está cerrado y la calificación fue publicada.",
};

/** Estados posibles de un equipo CDR. */
export const ESTADOS_EQUIPO: readonly EstadoEquipo[] = [
  "activo",
  "en_formacion",
  "inactivo",
  "suspendido",
];

export const ETIQUETAS_ESTADO_EQUIPO: Record<EstadoEquipo, string> = {
  activo: "Activo",
  en_formacion: "En formación",
  inactivo: "Inactivo",
  suspendido: "Suspendido",
};

/** Cargos dentro de un equipo, ordenados de mayor a menor responsabilidad. */
export const CARGOS: readonly Cargo[] = [
  "lider",
  "sublider",
  "secretario",
  "tesorero",
  "coordinador",
  "integrante",
  "colaborador",
];

export const ETIQUETAS_CARGO: Record<Cargo, string> = {
  lider: "Líder",
  sublider: "Sublíder",
  secretario: "Secretario",
  tesorero: "Tesorero",
  coordinador: "Coordinador",
  integrante: "Integrante",
  colaborador: "Colaborador",
};

export const ORDEN_CARGO: Record<Cargo, number> = {
  lider: 0,
  sublider: 1,
  secretario: 2,
  tesorero: 3,
  coordinador: 4,
  integrante: 5,
  colaborador: 6,
};

/** Perfiles de usuario de la plataforma. */
export const ROLES: readonly Rol[] = [
  "admin_nacional",
  "admin_regional",
  "admin_zonal",
  "lider_equipo",
  "supervisor_nacional",
];

export const ETIQUETAS_ROL: Record<Rol, string> = {
  admin_nacional: "Administrador nacional",
  admin_regional: "Administrador regional",
  admin_zonal: "Administrador zonal",
  lider_equipo: "Líder de equipo",
  supervisor_nacional: "Supervisor nacional",
};

/** Descripciones breves para las tarjetas de selección de perfil. */
export const DESCRIPCION_ROL: Record<Rol, string> = {
  admin_nacional:
    "Acceso total a la plataforma y a la configuración nacional.",
  admin_regional:
    "Consulta y supervisión de su región, zonas, iglesias y equipos.",
  admin_zonal: "Consulta y supervisión de su zona, iglesias y equipos.",
  lider_equipo:
    "Administra su equipo, registra actividades y presenta sus reportes mensuales.",
  supervisor_nacional:
    "Consulta información nacional y supervisa las evaluaciones.",
};

export const ETIQUETAS_ESTADO_EVALUACION: Record<EstadoEvaluacion, string> = {
  aprobada: "Aprobada · sin publicar",
  publicada: "Publicada",
};

export const ETIQUETAS_ESTADO_ACTIVO: Record<EstadoActivo, string> = {
  activa: "Activa",
  inactiva: "Inactiva",
};

export const ETIQUETAS_ESTADO_VALIDACION: Record<EstadoValidacion, string> = {
  pendiente: "Pendiente",
  validada: "Validada",
  rechazada: "Rechazada",
};

export const ETIQUETAS_CALIFICACION: Record<Calificacion, string> = {
  A: "Excelente",
  B: "Muy bueno",
  C: "Bueno",
  D: "En desarrollo",
  E: "Requiere apoyo",
};
