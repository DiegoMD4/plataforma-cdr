"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { ResultadoAccion } from "@/lib/acciones";
import { erroresDeCampos } from "@/lib/acciones";
import { HOY_DEMO } from "@/lib/constantes";
import { ESTADOS_EQUIPO } from "@/lib/etiquetas";
import type { Equipo, EstadoEquipo, Reporte } from "@/lib/dominio";
import { requerirSesion } from "../auth";
import { puedeCrearEquipo } from "../authz";
import { contextoDeIglesia, periodoAbierto } from "../data/indices";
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

const esquemaEquipo = z.object({
  nombre: z
    .string()
    .trim()
    .min(3, "El nombre debe tener al menos 3 caracteres.")
    .max(80, "El nombre no puede superar 80 caracteres."),
  iglesiaId: z.string().trim().min(1, "Selecciona la iglesia a la que pertenece el equipo."),
  fechaFundacion: z
    .string()
    .trim()
    .refine(fechaValida, "Ingresa una fecha de fundación válida.")
    .refine(
      (valor) => valor <= HOY_DEMO,
      "La fecha de fundación no puede ser posterior a la fecha actual.",
    ),
  estado: z.enum(ESTADOS_EQUIPO as unknown as [EstadoEquipo, ...EstadoEquipo[]]),
  telefono: z
    .string()
    .trim()
    .max(25, "El teléfono no puede superar 25 caracteres.")
    .optional()
    .or(z.literal("")),
  email: z
    .string()
    .trim()
    .max(120, "El correo no puede superar 120 caracteres.")
    .optional()
    .or(z.literal(""))
    .refine(
      (valor) => !valor || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor),
      "Ingresa un correo electrónico válido.",
    ),
  observaciones: z
    .string()
    .trim()
    .max(500, "Las observaciones no pueden superar 500 caracteres.")
    .optional()
    .or(z.literal("")),
});

function prefijoRegion(codigoRegion: string, nombreRegion: string): string {
  const porCodigo = codigoRegion.split("-")[1];
  if (porCodigo) return porCodigo.toUpperCase();
  const limpio = nombreRegion
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z]/g, "")
    .toUpperCase();
  return limpio.slice(0, 3) || "CDR";
}

function siguienteCodigoEquipo(
  equipos: readonly Equipo[],
  prefijo: string,
  idsRegiones: (equipoId: string) => string | undefined,
): string {
  let maximo = 0;
  for (const equipo of equipos) {
    if (idsRegiones(equipo.id) !== prefijo) continue;
    const partes = equipo.codigo.split("-");
    const numero = Number(partes[partes.length - 1]);
    if (Number.isFinite(numero) && numero > maximo) maximo = numero;
  }
  let siguiente = maximo + 1;
  const existentes = new Set(equipos.map((equipo) => equipo.codigo));
  let codigo = `CDR-${prefijo}-${String(siguiente).padStart(2, "0")}`;
  while (existentes.has(codigo)) {
    siguiente += 1;
    codigo = `CDR-${prefijo}-${String(siguiente).padStart(2, "0")}`;
  }
  return codigo;
}

function idUnicoEquipo(equipos: readonly Equipo[]): string {
  const usados = new Set(equipos.map((equipo) => equipo.id));
  let n = equipos.length + 1;
  let id = `eq-${String(n).padStart(2, "0")}`;
  while (usados.has(id)) {
    n += 1;
    id = `eq-${String(n).padStart(2, "0")}`;
  }
  return id;
}

/** Crea un equipo CDR dentro del ámbito del usuario y abre su reporte del período actual. */
export async function crearEquipo(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  const sesion = await requerirSesion();
  const datos = getStore();

  const resultado = esquemaEquipo.safeParse({
    nombre: formData.get("nombre"),
    iglesiaId: formData.get("iglesiaId"),
    fechaFundacion: formData.get("fechaFundacion"),
    estado: formData.get("estado"),
    telefono: formData.get("telefono") ?? "",
    email: formData.get("email") ?? "",
    observaciones: formData.get("observaciones") ?? "",
  });

  if (!resultado.success) {
    return {
      ok: false,
      message: "Revisa los campos marcados antes de guardar el equipo.",
      errors: erroresDeCampos(resultado.error.issues),
    };
  }

  const entrada = resultado.data;
  const contexto = contextoDeIglesia(entrada.iglesiaId, datos);
  if (!contexto) {
    return { ok: false, message: "La iglesia seleccionada no existe." };
  }

  if (!puedeCrearEquipo(sesion.usuario, entrada.iglesiaId, datos)) {
    return {
      ok: false,
      message: "No tienes permisos para crear equipos en esta iglesia.",
    };
  }

  const duplicado = datos.equipos.some(
    (equipo) =>
      equipo.iglesiaId === entrada.iglesiaId &&
      equipo.nombre.toLowerCase() === entrada.nombre.toLowerCase(),
  );
  if (duplicado) {
    return {
      ok: false,
      message: "Ya existe un equipo con ese nombre en la iglesia seleccionada.",
      errors: { nombre: "Ya existe un equipo con ese nombre en esta iglesia." },
    };
  }

  const id = idUnicoEquipo(datos.equipos);
  const prefijo = prefijoRegion(contexto.region.codigo, contexto.region.nombre);
  const codigo = siguienteCodigoEquipo(datos.equipos, prefijo, (equipoId) => {
    const eq = datos.equipos.find((item) => item.id === equipoId);
    if (!eq) return undefined;
    const ctx = contextoDeIglesia(eq.iglesiaId, datos);
    return ctx
      ? prefijoRegion(ctx.region.codigo, ctx.region.nombre)
      : undefined;
  });

  const equipo: Equipo = {
    id,
    codigo,
    nombre: entrada.nombre,
    iglesiaId: entrada.iglesiaId,
    fechaFundacion: entrada.fechaFundacion,
    telefono: entrada.telefono ?? "",
    email: entrada.email ?? "",
    estado: entrada.estado,
    observaciones: entrada.observaciones ?? "",
  };
  datos.equipos.push(equipo);
  if (!equipo.telefono && contexto.iglesia.telefono) {
    equipo.telefono = contexto.iglesia.telefono;
  }

  // Reporte principal del período abierto para el nuevo equipo.
  const periodo = periodoAbierto(datos);
  const ahora = new Date().toISOString();
  const reporteId = `rep-${equipo.id}-${periodo.clave}`;
  if (!datos.reportes.some((reporte) => reporte.id === reporteId)) {
    const reporte: Reporte = {
      id: reporteId,
      equipoId: equipo.id,
      periodoId: periodo.id,
      estado: "abierto",
      fechaApertura: periodo.fechaApertura,
      fechaLimite: periodo.fechaLimite,
      responsable: sesion.usuario.nombre,
      observaciones: "",
      historial: [
        {
          estado: "abierto",
          fecha: ahora,
          usuario: sesion.usuario.nombre,
          comentario: "Equipo creado y período abierto para el registro de actividades.",
        },
      ],
    };
    datos.reportes.push(reporte);
  }

  revalidatePath("/dashboard");
  revalidatePath("/estructura");
  revalidatePath("/equipos");
  revalidatePath("/castillistas");
  revalidatePath("/reportes");
  revalidatePath("/ranking");

  redirect(`/equipos/${equipo.id}`);
}
