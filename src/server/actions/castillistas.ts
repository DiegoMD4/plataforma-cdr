"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { ResultadoAccion } from "@/lib/acciones";
import { erroresDeCampos } from "@/lib/acciones";
import { HOY_DEMO } from "@/lib/constantes";
import { CARGOS } from "@/lib/etiquetas";
import { edad } from "@/lib/formato";
import type { Cargo, Castillista, MiembroEquipo } from "@/lib/dominio";
import { requerirSesion } from "../auth";
import { puedeCrearCastillista } from "../authz";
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

const esquemaCastillista = z.object({
  nombres: z
    .string()
    .trim()
    .min(2, "Ingresa al menos un nombre.")
    .max(60, "Los nombres no pueden superar 60 caracteres."),
  apellidos: z
    .string()
    .trim()
    .min(2, "Ingresa al menos un apellido.")
    .max(60, "Los apellidos no pueden superar 60 caracteres."),
  fechaNacimiento: z
    .string()
    .trim()
    .refine(fechaValida, "Ingresa una fecha de nacimiento válida.")
    .refine(
      (valor) => valor <= HOY_DEMO,
      "La fecha de nacimiento no puede ser futura.",
    )
    .refine(
      (valor) => edad(valor, HOY_DEMO) >= 10,
      "El castillista debe tener al menos 10 años.",
    ),
  sexo: z.enum(["M", "F"], {
    error: "Selecciona el sexo.",
  }),
  telefono: z
    .string()
    .trim()
    .min(7, "Ingresa un teléfono válido.")
    .max(25, "El teléfono no puede superar 25 caracteres.")
    .refine(
      (valor) => /^[0-9+()\-\s]+$/.test(valor),
      "El teléfono solo puede contener números y los signos + ( ) -.",
    ),
  email: z
    .string()
    .trim()
    .min(1, "Ingresa un correo electrónico.")
    .max(120, "El correo no puede superar 120 caracteres.")
    .refine(
      (valor) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor),
      "Ingresa un correo electrónico válido.",
    ),
  departamento: z
    .string()
    .trim()
    .min(2, "Ingresa el departamento.")
    .max(60, "El departamento no puede superar 60 caracteres."),
  municipio: z
    .string()
    .trim()
    .min(2, "Ingresa el municipio.")
    .max(60, "El municipio no puede superar 60 caracteres."),
  direccion: z
    .string()
    .trim()
    .min(5, "Ingresa la dirección.")
    .max(160, "La dirección no puede superar 160 caracteres."),
  fechaIngreso: z
    .string()
    .trim()
    .refine(fechaValida, "Ingresa una fecha de ingreso válida.")
    .refine(
      (valor) => valor <= HOY_DEMO,
      "La fecha de ingreso no puede ser futura.",
    ),
  equipoId: z.string().trim().min(1, "Selecciona el equipo al que se integra."),
  cargo: z.enum(CARGOS as unknown as [Cargo, ...Cargo[]], {
    error: "Selecciona el cargo que ocupará en el equipo.",
  }),
});

function siguienteSecuencia(existentes: readonly string[], prefijo: string): number {
  let maximo = 0;
  for (const id of existentes) {
    if (!id.startsWith(prefijo)) continue;
    const numero = Number(id.slice(prefijo.length));
    if (Number.isFinite(numero) && numero > maximo) maximo = numero;
  }
  return maximo + 1;
}

/** Registra un castillista y su pertenencia inicial a un equipo CDR. */
export async function crearCastillista(
  _estado: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  const sesion = await requerirSesion();
  const datos = getStore();

  const resultado = esquemaCastillista.safeParse({
    nombres: formData.get("nombres"),
    apellidos: formData.get("apellidos"),
    fechaNacimiento: formData.get("fechaNacimiento"),
    sexo: formData.get("sexo"),
    telefono: formData.get("telefono"),
    email: formData.get("email"),
    departamento: formData.get("departamento"),
    municipio: formData.get("municipio"),
    direccion: formData.get("direccion"),
    fechaIngreso: formData.get("fechaIngreso"),
    equipoId: formData.get("equipoId"),
    cargo: formData.get("cargo"),
  });

  if (!resultado.success) {
    return {
      ok: false,
      message: "Revisa los campos marcados antes de guardar al castillista.",
      errors: erroresDeCampos(resultado.error.issues),
    };
  }

  const entrada = resultado.data;
  const equipo = datos.equipos.find((item) => item.id === entrada.equipoId);
  if (!equipo) {
    return { ok: false, message: "El equipo seleccionado no existe." };
  }

  if (!puedeCrearCastillista(sesion.usuario, entrada.equipoId, datos)) {
    return {
      ok: false,
      message: "No tienes permisos para agregar castillistas a este equipo.",
    };
  }

  if (entrada.fechaIngreso < entrada.fechaNacimiento) {
    return {
      ok: false,
      message: "La fecha de ingreso no puede ser anterior a la fecha de nacimiento.",
      errors: { fechaIngreso: "La fecha de ingreso es anterior al nacimiento." },
    };
  }

  const duplicado = datos.castillistas.some(
    (item) =>
      item.email.toLowerCase() === entrada.email.toLowerCase() ||
      (item.nombres.toLowerCase() === entrada.nombres.toLowerCase() &&
        item.apellidos.toLowerCase() === entrada.apellidos.toLowerCase() &&
        item.fechaNacimiento === entrada.fechaNacimiento),
  );
  if (duplicado) {
    return {
      ok: false,
      message: "Ya existe un castillista registrado con esos datos.",
      errors: {
        email: "El correo o la identidad ya están registrados en el sistema.",
      },
    };
  }

  const secuenciaCastillista = siguienteSecuencia(
    datos.castillistas.map((item) => item.id),
    "cas-",
  );
  const id = `cas-${String(secuenciaCastillista).padStart(4, "0")}`;

  const castillista: Castillista = {
    id,
    codigo: `CAS-${String(secuenciaCastillista).padStart(4, "0")}`,
    nombres: entrada.nombres,
    apellidos: entrada.apellidos,
    fechaNacimiento: entrada.fechaNacimiento,
    sexo: entrada.sexo,
    telefono: entrada.telefono,
    email: entrada.email,
    departamento: entrada.departamento,
    municipio: entrada.municipio,
    direccion: entrada.direccion,
    fechaIngreso: entrada.fechaIngreso,
    estado: "activo",
  };
  datos.castillistas.push(castillista);

  const secuenciaMiembro = siguienteSecuencia(
    datos.miembros.map((item) => item.id),
    "mem-",
  );
  const nuevoMiembro: MiembroEquipo = {
    id: `mem-${String(secuenciaMiembro).padStart(4, "0")}`,
    castillistaId: id,
    equipoId: equipo.id,
    cargo: entrada.cargo,
    fechaIngreso: entrada.fechaIngreso,
  };
  datos.miembros.push(nuevoMiembro);

  // Mantener coherentes los cargos de liderazgo del equipo.
  const miembrosActivosEquipo = datos.miembros.filter(
    (miembro) => miembro.equipoId === equipo.id && !miembro.fechaSalida,
  );

  if (entrada.cargo === "lider") {
    const liderAnteriorId = equipo.liderId;
    const secundarioAnteriorId = equipo.liderSecundarioId;
    for (const miembro of miembrosActivosEquipo) {
      if (miembro.id === nuevoMiembro.id || miembro.cargo !== "lider") continue;
      const conservaSecundario =
        Boolean(secundarioAnteriorId) &&
        secundarioAnteriorId !== id &&
        secundarioAnteriorId !== miembro.castillistaId;
      miembro.cargo = conservaSecundario ? "integrante" : "sublider";
    }
    if (liderAnteriorId && liderAnteriorId !== id) {
      const anterior = miembrosActivosEquipo.find(
        (miembro) => miembro.castillistaId === liderAnteriorId,
      );
      if (anterior && anterior.cargo === "sublider") {
        for (const miembro of miembrosActivosEquipo) {
          if (miembro.id !== anterior.id && miembro.cargo === "sublider") {
            miembro.cargo = "integrante";
          }
        }
        equipo.liderSecundarioId = liderAnteriorId;
      }
    }
    equipo.liderId = id;
    if (equipo.liderSecundarioId === id) equipo.liderSecundarioId = undefined;
  }

  if (entrada.cargo === "sublider") {
    for (const miembro of miembrosActivosEquipo) {
      if (miembro.id !== nuevoMiembro.id && miembro.cargo === "sublider") {
        miembro.cargo = "integrante";
      }
    }
    equipo.liderSecundarioId = id;
    if (equipo.liderId === id) equipo.liderId = undefined;
  }

  revalidatePath("/dashboard");
  revalidatePath("/castillistas");
  revalidatePath("/equipos");
  revalidatePath(`/equipos/${equipo.id}`);
  revalidatePath("/estructura");

  redirect(`/castillistas/${id}`);
}
