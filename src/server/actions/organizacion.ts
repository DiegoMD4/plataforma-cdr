"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { ResultadoAccion } from "@/lib/acciones";
import { erroresDeCampos } from "@/lib/acciones";
import { crearClienteSupabaseServidor } from "@/lib/supabase/server";
import { requerirSesion } from "../auth";

const codigo = z.string().trim().min(3, "El código debe tener al menos 3 caracteres.").max(30);
const nombre = z.string().trim().min(2).max(160);
const textoOpcional = z.string().trim().max(500).optional().or(z.literal(""));

async function resultadoRpc(error: { code?: string; message: string } | null): Promise<ResultadoAccion | null> {
  if (!error) return null;
  if (error.code === "23505") return { ok: false, message: "Ya existe un registro con ese código." };
  return { ok: false, message: error.message };
}

function actualizarEstructura(): void {
  revalidatePath("/estructura");
  revalidatePath("/equipos");
  revalidatePath("/dashboard");
}

export async function crearRegion(_estado: ResultadoAccion, formData: FormData): Promise<ResultadoAccion> {
  await requerirSesion();
  const parsed = z.object({
    codigo,
    nombre,
    descripcion: textoOpcional,
    responsable: z.string().trim().max(200).optional().or(z.literal("")),
  }).safeParse({
    codigo: formData.get("codigo"), nombre: formData.get("nombre"),
    descripcion: formData.get("descripcion") ?? "", responsable: formData.get("responsable") ?? "",
  });
  if (!parsed.success) return { ok: false, message: "Revisa los campos de la región.", errors: erroresDeCampos(parsed.error.issues) };
  const supabase = await crearClienteSupabaseServidor();
  const { error } = await supabase.rpc("cdr_crear_region", {
    p_codigo: parsed.data.codigo,
    p_nombre: parsed.data.nombre,
    p_descripcion: parsed.data.descripcion ?? "",
    p_responsable_nombre: parsed.data.responsable ?? "",
  });
  const failure = await resultadoRpc(error);
  if (failure) return failure;
  actualizarEstructura();
  redirect("/estructura/configurar");
}

export async function crearZona(_estado: ResultadoAccion, formData: FormData): Promise<ResultadoAccion> {
  await requerirSesion();
  const parsed = z.object({
    regionId: z.uuid("Selecciona una región."), codigo, nombre,
    descripcion: textoOpcional,
    responsable: z.string().trim().max(200).optional().or(z.literal("")),
  }).safeParse({
    regionId: formData.get("regionId"), codigo: formData.get("codigo"), nombre: formData.get("nombre"),
    descripcion: formData.get("descripcion") ?? "", responsable: formData.get("responsable") ?? "",
  });
  if (!parsed.success) return { ok: false, message: "Revisa los campos de la zona.", errors: erroresDeCampos(parsed.error.issues) };
  const supabase = await crearClienteSupabaseServidor();
  const { error } = await supabase.rpc("cdr_crear_zona", {
    p_region_id: parsed.data.regionId,
    p_codigo: parsed.data.codigo,
    p_nombre: parsed.data.nombre,
    p_descripcion: parsed.data.descripcion ?? "",
    p_responsable_nombre: parsed.data.responsable ?? "",
  });
  const failure = await resultadoRpc(error);
  if (failure) return failure;
  actualizarEstructura();
  redirect("/estructura/configurar");
}

export async function crearIglesia(_estado: ResultadoAccion, formData: FormData): Promise<ResultadoAccion> {
  await requerirSesion();
  const parsed = z.object({
    zonaId: z.uuid("Selecciona una zona."), codigo, nombre,
    direccion: z.string().trim().max(500).optional().or(z.literal("")),
    departamento: z.string().trim().max(100).optional().or(z.literal("")),
    municipio: z.string().trim().max(100).optional().or(z.literal("")),
    pastor: z.string().trim().max(200).optional().or(z.literal("")),
    telefono: z.string().trim().max(30).optional().or(z.literal("")),
    email: z.string().trim().max(254).optional().or(z.literal("")).pipe(z.union([z.email(), z.literal("")])),
  }).safeParse({
    zonaId: formData.get("zonaId"), codigo: formData.get("codigo"), nombre: formData.get("nombre"),
    direccion: formData.get("direccion") ?? "", departamento: formData.get("departamento") ?? "",
    municipio: formData.get("municipio") ?? "", pastor: formData.get("pastor") ?? "",
    telefono: formData.get("telefono") ?? "", email: formData.get("email") ?? "",
  });
  if (!parsed.success) return { ok: false, message: "Revisa los campos de la iglesia.", errors: erroresDeCampos(parsed.error.issues) };
  const supabase = await crearClienteSupabaseServidor();
  const { error } = await supabase.rpc("cdr_crear_iglesia", {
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
  redirect("/estructura/configurar");
}
