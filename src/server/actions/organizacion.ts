"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ResultadoAccion, ResultadoCreacion } from "@/lib/acciones";
import { erroresDeCampos } from "@/lib/acciones";
import type { Iglesia, Region, Zona } from "@/lib/dominio";
import { mensajeAsignacionNoPermitida } from "@/lib/seleccion";
import { crearClienteSupabaseServidor } from "@/lib/supabase/server";
import { requerirSesion } from "../auth";
import { puedeGestionarEstructura } from "../authz";
import {
  obtenerMotivoCadenaZona,
  obtenerMotivoReasignacionIglesia,
  obtenerMotivoReasignacionZona,
  obtenerMotivoRegion,
} from "../estructura-operativa";

const codigo = z.string().trim().min(3, "El código debe tener al menos 3 caracteres.").max(30);
const nombre = z.string().trim().min(2).max(160);
const textoOpcional = z.string().trim().max(500).optional().or(z.literal(""));
const responsable = z.string().trim().max(200).optional().or(z.literal(""));
const emailOpcional = z
  .string()
  .trim()
  .max(254)
  .optional()
  .or(z.literal(""))
  .pipe(z.union([z.email(), z.literal("")]));
const estadoActivo = z.enum(["activa", "inactiva"]);
const DENEGADO = "Solo el administrador nacional puede gestionar la estructura.";

async function resultadoRpc(
  error: { code?: string; message: string } | null,
): Promise<{ ok: false; message: string } | null> {
  if (!error) return null;
  if (error.code === "23505") return { ok: false, message: "Ya existe un registro con ese código." };
  return { ok: false, message: error.message };
}

async function requerirGestionEstructura() {
  const sesion = await requerirSesion();
  if (!puedeGestionarEstructura(sesion.usuario)) return null;
  return sesion;
}

function actualizarEstructura(): void {
  revalidatePath("/estructura");
  revalidatePath("/estructura/configurar");
  revalidatePath("/equipos");
  revalidatePath("/dashboard");
  revalidatePath("/ranking");
}

export async function crearRegion(formData: FormData): Promise<ResultadoCreacion<Region>> {
  if (!(await requerirGestionEstructura())) return { ok: false, message: DENEGADO };
  const parsed = z.object({
    codigo,
    nombre,
    descripcion: textoOpcional,
    responsable,
  }).safeParse({
    codigo: formData.get("codigo"), nombre: formData.get("nombre"),
    descripcion: formData.get("descripcion") ?? "", responsable: formData.get("responsable") ?? "",
  });
  if (!parsed.success) return { ok: false, message: "Revisa los campos de la región.", errors: erroresDeCampos(parsed.error.issues) };
  const supabase = await crearClienteSupabaseServidor();
  const { data, error } = await supabase.rpc("cdr_crear_region", {
    p_codigo: parsed.data.codigo,
    p_nombre: parsed.data.nombre,
    p_descripcion: parsed.data.descripcion ?? "",
    p_responsable_nombre: parsed.data.responsable ?? "",
  });
  const failure = await resultadoRpc(error);
  if (failure) return failure;
  const id = typeof data === "string" ? data : "";
  if (!id) return { ok: false, message: "No se pudo obtener la región creada." };
  actualizarEstructura();
  return {
    ok: true,
    message: "Región creada correctamente.",
    item: {
      id,
      codigo: parsed.data.codigo.toUpperCase(),
      nombre: parsed.data.nombre,
      descripcion: parsed.data.descripcion ?? "",
      responsable: parsed.data.responsable ?? "",
      estado: "activa",
    },
  };
}

export async function actualizarRegion(_estado: ResultadoAccion, formData: FormData): Promise<ResultadoAccion> {
  if (!(await requerirGestionEstructura())) return { ok: false, message: DENEGADO };
  const parsed = z.object({
    regionId: z.uuid("Región no válida."),
    codigo,
    nombre,
    descripcion: textoOpcional,
    responsable,
  }).safeParse({
    regionId: formData.get("regionId"), codigo: formData.get("codigo"), nombre: formData.get("nombre"),
    descripcion: formData.get("descripcion") ?? "", responsable: formData.get("responsable") ?? "",
  });
  if (!parsed.success) return { ok: false, message: "Revisa los campos de la región.", errors: erroresDeCampos(parsed.error.issues) };
  const supabase = await crearClienteSupabaseServidor();
  const { error } = await supabase.rpc("cdr_actualizar_region", {
    p_region_id: parsed.data.regionId,
    p_codigo: parsed.data.codigo,
    p_nombre: parsed.data.nombre,
    p_descripcion: parsed.data.descripcion ?? "",
    p_responsable_nombre: parsed.data.responsable ?? "",
  });
  const failure = await resultadoRpc(error);
  if (failure) return failure;
  actualizarEstructura();
  return { ok: true, message: "Región actualizada correctamente." };
}

export async function cambiarEstadoRegion(_estado: ResultadoAccion, formData: FormData): Promise<ResultadoAccion> {
  if (!(await requerirGestionEstructura())) return { ok: false, message: DENEGADO };
  const parsed = z.object({
    regionId: z.uuid("Región no válida."),
    estado: estadoActivo,
  }).safeParse({
    regionId: formData.get("regionId"), estado: formData.get("estado"),
  });
  if (!parsed.success) return { ok: false, message: "Revisa el estado de la región.", errors: erroresDeCampos(parsed.error.issues) };
  const supabase = await crearClienteSupabaseServidor();
  const { error } = await supabase.rpc("cdr_cambiar_estado_region", {
    p_region_id: parsed.data.regionId,
    p_estado: parsed.data.estado,
  });
  const failure = await resultadoRpc(error);
  if (failure) return failure;
  actualizarEstructura();
  return {
    ok: true,
    message: parsed.data.estado === "activa" ? "Región activada correctamente." : "Región desactivada correctamente.",
  };
}

export async function crearZona(formData: FormData): Promise<ResultadoCreacion<Zona>> {
  if (!(await requerirGestionEstructura())) return { ok: false, message: DENEGADO };
  const parsed = z.object({
    regionId: z.uuid("Selecciona una región."), codigo, nombre,
    descripcion: textoOpcional,
    responsable,
  }).safeParse({
    regionId: formData.get("regionId"), codigo: formData.get("codigo"), nombre: formData.get("nombre"),
    descripcion: formData.get("descripcion") ?? "", responsable: formData.get("responsable") ?? "",
  });
  if (!parsed.success) return { ok: false, message: "Revisa los campos de la zona.", errors: erroresDeCampos(parsed.error.issues) };
  const motivo = await obtenerMotivoRegion(parsed.data.regionId);
  if (motivo) return { ok: false, message: mensajeAsignacionNoPermitida(motivo) };
  const supabase = await crearClienteSupabaseServidor();
  const { data, error } = await supabase.rpc("cdr_crear_zona", {
    p_region_id: parsed.data.regionId,
    p_codigo: parsed.data.codigo,
    p_nombre: parsed.data.nombre,
    p_descripcion: parsed.data.descripcion ?? "",
    p_responsable_nombre: parsed.data.responsable ?? "",
  });
  const failure = await resultadoRpc(error);
  if (failure) return failure;
  const id = typeof data === "string" ? data : "";
  if (!id) return { ok: false, message: "No se pudo obtener la zona creada." };
  actualizarEstructura();
  return {
    ok: true,
    message: "Zona creada correctamente.",
    item: {
      id,
      codigo: parsed.data.codigo.toUpperCase(),
      nombre: parsed.data.nombre,
      regionId: parsed.data.regionId,
      responsable: parsed.data.responsable ?? "",
      descripcion: parsed.data.descripcion ?? "",
      estado: "activa",
    },
  };
}

export async function actualizarZona(_estado: ResultadoAccion, formData: FormData): Promise<ResultadoAccion> {
  if (!(await requerirGestionEstructura())) return { ok: false, message: DENEGADO };
  const parsed = z.object({
    zonaId: z.uuid("Zona no válida."),
    regionId: z.uuid("Selecciona una región."),
    codigo,
    nombre,
    descripcion: textoOpcional,
    responsable,
  }).safeParse({
    zonaId: formData.get("zonaId"), regionId: formData.get("regionId"),
    codigo: formData.get("codigo"), nombre: formData.get("nombre"),
    descripcion: formData.get("descripcion") ?? "", responsable: formData.get("responsable") ?? "",
  });
  if (!parsed.success) return { ok: false, message: "Revisa los campos de la zona.", errors: erroresDeCampos(parsed.error.issues) };
  const motivo = await obtenerMotivoReasignacionZona(parsed.data.zonaId, parsed.data.regionId);
  if (motivo) return { ok: false, message: mensajeAsignacionNoPermitida(motivo) };
  const supabase = await crearClienteSupabaseServidor();
  const { error } = await supabase.rpc("cdr_actualizar_zona", {
    p_zona_id: parsed.data.zonaId,
    p_region_id: parsed.data.regionId,
    p_codigo: parsed.data.codigo,
    p_nombre: parsed.data.nombre,
    p_descripcion: parsed.data.descripcion ?? "",
    p_responsable_nombre: parsed.data.responsable ?? "",
  });
  const failure = await resultadoRpc(error);
  if (failure) return failure;
  actualizarEstructura();
  return { ok: true, message: "Zona actualizada correctamente." };
}

export async function cambiarEstadoZona(_estado: ResultadoAccion, formData: FormData): Promise<ResultadoAccion> {
  if (!(await requerirGestionEstructura())) return { ok: false, message: DENEGADO };
  const parsed = z.object({
    zonaId: z.uuid("Zona no válida."),
    estado: estadoActivo,
  }).safeParse({
    zonaId: formData.get("zonaId"), estado: formData.get("estado"),
  });
  if (!parsed.success) return { ok: false, message: "Revisa el estado de la zona.", errors: erroresDeCampos(parsed.error.issues) };
  const supabase = await crearClienteSupabaseServidor();
  const { error } = await supabase.rpc("cdr_cambiar_estado_zona", {
    p_zona_id: parsed.data.zonaId,
    p_estado: parsed.data.estado,
  });
  const failure = await resultadoRpc(error);
  if (failure) return failure;
  actualizarEstructura();
  return {
    ok: true,
    message: parsed.data.estado === "activa" ? "Zona activada correctamente." : "Zona desactivada correctamente.",
  };
}

export async function crearIglesia(formData: FormData): Promise<ResultadoCreacion<Iglesia>> {
  if (!(await requerirGestionEstructura())) return { ok: false, message: DENEGADO };
  const parsed = z.object({
    zonaId: z.uuid("Selecciona una zona."), codigo, nombre,
    direccion: z.string().trim().max(500).optional().or(z.literal("")),
    departamento: z.string().trim().max(100).optional().or(z.literal("")),
    municipio: z.string().trim().max(100).optional().or(z.literal("")),
    pastor: z.string().trim().max(200).optional().or(z.literal("")),
    telefono: z.string().trim().max(30).optional().or(z.literal("")),
    email: emailOpcional,
  }).safeParse({
    zonaId: formData.get("zonaId"), codigo: formData.get("codigo"), nombre: formData.get("nombre"),
    direccion: formData.get("direccion") ?? "", departamento: formData.get("departamento") ?? "",
    municipio: formData.get("municipio") ?? "", pastor: formData.get("pastor") ?? "",
    telefono: formData.get("telefono") ?? "", email: formData.get("email") ?? "",
  });
  if (!parsed.success) return { ok: false, message: "Revisa los campos de la iglesia.", errors: erroresDeCampos(parsed.error.issues) };
  const motivo = await obtenerMotivoCadenaZona(parsed.data.zonaId);
  if (motivo) return { ok: false, message: mensajeAsignacionNoPermitida(motivo) };
  const supabase = await crearClienteSupabaseServidor();
  const { data, error } = await supabase.rpc("cdr_crear_iglesia", {
    p_zona_id: parsed.data.zonaId,
    p_codigo: parsed.data.codigo,
    p_nombre: parsed.data.nombre,
    p_direccion: parsed.data.direccion ?? "",
    p_departamento: parsed.data.departamento ?? "",
    p_municipio: parsed.data.municipio ?? "",
    p_pastor_nombre: parsed.data.pastor ?? "",
    p_telefono: parsed.data.telefono ?? "",
    p_email: parsed.data.email ?? "",
  });
  const failure = await resultadoRpc(error);
  if (failure) return failure;
  const id = typeof data === "string" ? data : "";
  if (!id) return { ok: false, message: "No se pudo obtener la iglesia creada." };
  actualizarEstructura();
  return {
    ok: true,
    message: "Iglesia creada correctamente.",
    item: {
      id,
      codigo: parsed.data.codigo.toUpperCase(),
      nombre: parsed.data.nombre,
      zonaId: parsed.data.zonaId,
      direccion: parsed.data.direccion ?? "",
      departamento: parsed.data.departamento ?? "",
      municipio: parsed.data.municipio ?? "",
      pastor: parsed.data.pastor ?? "",
      telefono: parsed.data.telefono ?? "",
      email: (parsed.data.email ?? "").toLowerCase(),
      estado: "activa",
    },
  };
}

export async function actualizarIglesia(_estado: ResultadoAccion, formData: FormData): Promise<ResultadoAccion> {
  if (!(await requerirGestionEstructura())) return { ok: false, message: DENEGADO };
  const parsed = z.object({
    iglesiaId: z.uuid("Iglesia no válida."),
    zonaId: z.uuid("Selecciona una zona."),
    codigo,
    nombre,
    direccion: z.string().trim().max(500).optional().or(z.literal("")),
    departamento: z.string().trim().max(100).optional().or(z.literal("")),
    municipio: z.string().trim().max(100).optional().or(z.literal("")),
    pastor: z.string().trim().max(200).optional().or(z.literal("")),
    telefono: z.string().trim().max(30).optional().or(z.literal("")),
    email: emailOpcional,
  }).safeParse({
    iglesiaId: formData.get("iglesiaId"), zonaId: formData.get("zonaId"),
    codigo: formData.get("codigo"), nombre: formData.get("nombre"),
    direccion: formData.get("direccion") ?? "", departamento: formData.get("departamento") ?? "",
    municipio: formData.get("municipio") ?? "", pastor: formData.get("pastor") ?? "",
    telefono: formData.get("telefono") ?? "", email: formData.get("email") ?? "",
  });
  if (!parsed.success) return { ok: false, message: "Revisa los campos de la iglesia.", errors: erroresDeCampos(parsed.error.issues) };
  const motivo = await obtenerMotivoReasignacionIglesia(parsed.data.iglesiaId, parsed.data.zonaId);
  if (motivo) return { ok: false, message: mensajeAsignacionNoPermitida(motivo) };
  const supabase = await crearClienteSupabaseServidor();
  const { error } = await supabase.rpc("cdr_actualizar_iglesia", {
    p_iglesia_id: parsed.data.iglesiaId,
    p_zona_id: parsed.data.zonaId,
    p_codigo: parsed.data.codigo,
    p_nombre: parsed.data.nombre,
    p_direccion: parsed.data.direccion ?? "",
    p_departamento: parsed.data.departamento ?? "",
    p_municipio: parsed.data.municipio ?? "",
    p_pastor_nombre: parsed.data.pastor ?? "",
    p_telefono: parsed.data.telefono ?? "",
    p_email: parsed.data.email ?? "",
  });
  const failure = await resultadoRpc(error);
  if (failure) return failure;
  actualizarEstructura();
  return { ok: true, message: "Iglesia actualizada correctamente." };
}

export async function cambiarEstadoIglesia(_estado: ResultadoAccion, formData: FormData): Promise<ResultadoAccion> {
  if (!(await requerirGestionEstructura())) return { ok: false, message: DENEGADO };
  const parsed = z.object({
    iglesiaId: z.uuid("Iglesia no válida."),
    estado: estadoActivo,
  }).safeParse({
    iglesiaId: formData.get("iglesiaId"), estado: formData.get("estado"),
  });
  if (!parsed.success) return { ok: false, message: "Revisa el estado de la iglesia.", errors: erroresDeCampos(parsed.error.issues) };
  const supabase = await crearClienteSupabaseServidor();
  const { error } = await supabase.rpc("cdr_cambiar_estado_iglesia", {
    p_iglesia_id: parsed.data.iglesiaId,
    p_estado: parsed.data.estado,
  });
  const failure = await resultadoRpc(error);
  if (failure) return failure;
  actualizarEstructura();
  return {
    ok: true,
    message: parsed.data.estado === "activa" ? "Iglesia activada correctamente." : "Iglesia desactivada correctamente.",
  };
}
