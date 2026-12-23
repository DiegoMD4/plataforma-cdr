"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ResultadoAccion } from "@/lib/acciones";
import { erroresDeCampos } from "@/lib/acciones";
import type { Actividad, EstadoReporte } from "@/lib/dominio";
import { requerirSesion } from "../auth";
import {
  ESTADOS_REPORTE_EDITABLES,
  puedeEnviarReporte,
  puedeIniciarRevision,
  puedeObservarReporte,
  puedeRegistrarActividad,
} from "../authz";
import { getStore } from "../data/store";

const fechaISO = /^\d{4}-\d{2}-\d{2}$/;

function fechaValida(valor: string): boolean {
  if (!fechaISO.test(valor)) return false;
  const [anio, mes, dia] = valor.split("-").map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    fecha.getUTCFullYear() === anio &&
    fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia
  );
}

function revalidarReporte(reporteId: string, equipoId: string): void {
  revalidatePath("/dashboard");
  revalidatePath("/reportes");
  revalidatePath(`/reportes/${reporteId}`);
  revalidatePath("/evaluaciones");
  revalidatePath("/ranking");
  revalidatePath("/equipos");
  revalidatePath(`/equipos/${equipoId}`);
}

function siguienteIdActividad(actividades: readonly Actividad[]): string {
  let maximo = 0;
  for (const actividad of actividades) {
    const numero = Number(actividad.id.replace(/^act-/, ""));
    if (Number.isFinite(numero) && numero > maximo) maximo = numero;
  }
  return `act-${String(maximo + 1).padStart(5, "0")}`;
}

const esquemaActividad = z.object({
  reporteId: z.string().trim().min(1),
  categoriaId: z.string().trim().min(1, "Selecciona una categoría."),
  nombre: z
    .string()
    .trim()
    .min(3, "El nombre de la actividad debe tener al menos 3 caracteres.")
    .max(100, "El nombre no puede superar 100 caracteres."),
  descripcion: z
    .string()
    .trim()
    .min(10, "Describe la actividad en al menos 10 caracteres.")
    .max(600, "La descripción no puede superar 600 caracteres."),
  fecha: z
    .string()
    .trim()
    .refine(fechaValida, "Ingresa una fecha válida."),
  lugar: z
    .string()
    .trim()
    .min(3, "Ingresa el lugar donde se realizó la actividad.")
    .max(120, "El lugar no puede superar 120 caracteres."),
  participantes: z
    .number({ error: "Ingresa la cantidad de participantes." })
    .int("La cantidad de participantes debe ser un número entero.")
    .min(1, "Debe haber al menos 1 participante.")
    .max(500, "La cantidad de participantes no puede superar 500."),
  responsable: z
    .string()
    .trim()
    .min(3, "Ingresa el nombre del responsable.")
    .max(100, "El responsable no puede superar 100 caracteres."),
});

/** Registra una actividad en un reporte editable. */
export async function registrarActividad(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  const sesion = await requerirSesion();
  const datos = getStore();
  const reporteId = String(formData.get("reporteId") ?? "");
  const reporte = datos.reportes.find((item) => item.id === reporteId);
  if (!reporte) {
    return { ok: false, message: "El reporte no existe." };
  }

  if (
    !puedeRegistrarActividad(
      sesion.usuario,
      reporte.equipoId,
      reporte.estado,
      datos,
    )
  ) {
    return {
      ok: false,
      message: "No puedes registrar actividades en este reporte en su estado actual.",
    };
  }

  const valorParticipantes = formData.get("participantes");
  const participantes =
    valorParticipantes === null || String(valorParticipantes).trim() === ""
      ? undefined
      : Number(String(valorParticipantes).replace(",", "."));

  const resultado = esquemaActividad.safeParse({
    reporteId,
    categoriaId: formData.get("categoriaId"),
    nombre: formData.get("nombre"),
    descripcion: formData.get("descripcion"),
    fecha: formData.get("fecha"),
    lugar: formData.get("lugar"),
    participantes,
    responsable: formData.get("responsable"),
  });

  if (!resultado.success) {
    return {
      ok: false,
      message: "Revisa los campos marcados antes de guardar la actividad.",
      errors: erroresDeCampos(resultado.error.issues),
    };
  }

  const entrada = resultado.data;
  const periodo = datos.periodos.find((item) => item.id === reporte.periodoId);
  if (!periodo) {
    return { ok: false, message: "El período del reporte no existe." };
  }
  if (!datos.categorias.some((categoria) => categoria.id === entrada.categoriaId)) {
    return { ok: false, message: "La categoría seleccionada no existe." };
  }
  if (entrada.fecha < periodo.fechaApertura || entrada.fecha > periodo.fechaLimite) {
    return {
      ok: false,
      message: "La actividad no corresponde al período del reporte.",
      errors: {
        fecha: `La fecha debe estar entre ${periodo.fechaApertura} y ${periodo.fechaLimite}.`,
      },
    };
  }

  const actividad: Actividad = {
    id: siguienteIdActividad(datos.actividades),
    equipoId: reporte.equipoId,
    periodoId: reporte.periodoId,
    categoriaId: entrada.categoriaId,
    nombre: entrada.nombre,
    descripcion: entrada.descripcion,
    fecha: entrada.fecha,
    lugar: entrada.lugar,
    participantes: entrada.participantes,
    responsable: entrada.responsable,
  };
  datos.actividades.push(actividad);

  if (reporte.estado === "abierto") {
    reporte.estado = "en_proceso";
    reporte.historial.push({
      estado: "en_proceso",
      fecha: new Date().toISOString(),
      usuario: sesion.usuario.nombre,
      comentario: "El equipo comenzó a registrar actividades.",
    });
  }

  revalidarReporte(reporte.id, reporte.equipoId);
  return {
    ok: true,
    message: `Actividad «${actividad.nombre}» registrada correctamente.`,
  };
}

const esquemaSoloReporte = z.object({
  reporteId: z.string().trim().min(1),
});

function validarActividadesCompletas(
  reporteId: string,
  equipoId: string,
  periodoId: string,
): string | null {
  const datos = getStore();
  const actividades = datos.actividades.filter(
    (actividad) =>
      actividad.equipoId === equipoId && actividad.periodoId === periodoId,
  );
  if (actividades.length === 0) {
    return "El reporte debe tener al menos una actividad registrada antes de enviarse.";
  }
  const incompleta = actividades.some(
    (actividad) =>
      !actividad.nombre.trim() ||
      !actividad.descripcion.trim() ||
      !actividad.fecha ||
      !actividad.lugar.trim() ||
      !actividad.responsable.trim() ||
      !Number.isFinite(actividad.participantes) ||
      actividad.participantes < 1,
  );
  if (incompleta) {
    return "El reporte tiene actividades con campos obligatorios pendientes.";
  }
  void reporteId;
  return null;
}

/** Envía (o reenvía, si tenía observaciones) el reporte a revisión. */
export async function enviarReporte(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  const sesion = await requerirSesion();
  const datos = getStore();
  const resultado = esquemaSoloReporte.safeParse({
    reporteId: formData.get("reporteId"),
  });
  if (!resultado.success) {
    return { ok: false, message: "Reporte no válido." };
  }

  const reporte = datos.reportes.find(
    (item) => item.id === resultado.data.reporteId,
  );
  if (!reporte) return { ok: false, message: "El reporte no existe." };

  if (!puedeEnviarReporte(sesion.usuario, reporte.equipoId, reporte.estado)) {
    return {
      ok: false,
      message: "No puedes enviar este reporte en su estado actual.",
    };
  }

  const problema = validarActividadesCompletas(
    reporte.id,
    reporte.equipoId,
    reporte.periodoId,
  );
  if (problema) {
    return { ok: false, message: problema };
  }

  const estabaObservado = reporte.estado === "con_observaciones";
  const nuevoEstado: EstadoReporte = estabaObservado ? "reenviado" : "enviado";
  const ahora = new Date().toISOString();
  reporte.estado = nuevoEstado;
  reporte.fechaEnvio = ahora;
  reporte.responsable = sesion.usuario.nombre;
  reporte.historial.push({
    estado: nuevoEstado,
    fecha: ahora,
    usuario: sesion.usuario.nombre,
    comentario: estabaObservado
      ? "Reporte corregido y reenviado para revisión."
      : "Reporte mensual enviado para revisión.",
  });

  revalidarReporte(reporte.id, reporte.equipoId);
  return {
    ok: true,
    message: estabaObservado
      ? "Reporte reenviado. El equipo revisor lo revisará nuevamente."
      : "Reporte enviado. El equipo revisor iniciará la revisión.",
  };
}

/** Un revisor inicia la revisión de un reporte enviado o reenviado. */
export async function iniciarRevision(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  const sesion = await requerirSesion();
  const datos = getStore();
  const resultado = esquemaSoloReporte.safeParse({
    reporteId: formData.get("reporteId"),
  });
  if (!resultado.success) {
    return { ok: false, message: "Reporte no válido." };
  }

  const reporte = datos.reportes.find(
    (item) => item.id === resultado.data.reporteId,
  );
  if (!reporte) return { ok: false, message: "El reporte no existe." };

  if (
    !puedeIniciarRevision(sesion.usuario, reporte.equipoId, reporte.estado, datos)
  ) {
    return {
      ok: false,
      message: "No puedes iniciar la revisión de este reporte.",
    };
  }

  reporte.estado = "en_revision";
  reporte.historial.push({
    estado: "en_revision",
    fecha: new Date().toISOString(),
    usuario: sesion.usuario.nombre,
    comentario: "Revisión iniciada por el equipo supervisor.",
  });

  revalidarReporte(reporte.id, reporte.equipoId);
  return {
    ok: true,
    message: "Revisión iniciada. Ya puedes registrar la evaluación o devolver el reporte con observaciones.",
  };
}

const esquemaObservacion = z.object({
  reporteId: z.string().trim().min(1),
  observacion: z
    .string()
    .trim()
    .min(10, "Describe las observaciones en al menos 10 caracteres.")
    .max(1000, "Las observaciones no pueden superar 1000 caracteres."),
});

/** Devuelve el reporte al equipo con observaciones para que lo corrija. */
export async function observarReporte(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  const sesion = await requerirSesion();
  const datos = getStore();
  const resultado = esquemaObservacion.safeParse({
    reporteId: formData.get("reporteId"),
    observacion: formData.get("observacion"),
  });
  if (!resultado.success) {
    return {
      ok: false,
      message: "Revisa las observaciones ingresadas.",
      errors: erroresDeCampos(resultado.error.issues),
    };
  }

  const reporte = datos.reportes.find(
    (item) => item.id === resultado.data.reporteId,
  );
  if (!reporte) return { ok: false, message: "El reporte no existe." };

  if (
    !puedeObservarReporte(sesion.usuario, reporte.equipoId, reporte.estado, datos)
  ) {
    return {
      ok: false,
      message: "Solo se pueden observar reportes que están en revisión.",
    };
  }

  reporte.estado = "con_observaciones";
  reporte.observaciones = resultado.data.observacion;
  reporte.historial.push({
    estado: "con_observaciones",
    fecha: new Date().toISOString(),
    usuario: sesion.usuario.nombre,
    comentario: resultado.data.observacion,
  });

  revalidarReporte(reporte.id, reporte.equipoId);
  return {
    ok: true,
    message: "Reporte devuelto al equipo con observaciones.",
  };
}

/** Estados editables exportados para la UI (sin lógica de servidor). */
export async function listarEstadosEditables(): Promise<EstadoReporte[]> {
  return [...ESTADOS_REPORTE_EDITABLES];
}
