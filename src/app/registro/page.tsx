import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ActionForm } from "@/components/ui/action-form";
import { CampoContrasena } from "@/components/auth/CampoContrasena";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { NOMBRE_APLICACION } from "@/lib/constantes";
import { obtenerSesion } from "@/server/auth";
import { registrarse } from "@/server/actions/auth";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function RegistroPage() {
  if (await obtenerSesion()) redirect("/dashboard");

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10 sm:px-8">
      <section className="w-full max-w-md">
        <div className="mb-6">
          <Badge tono="gold" punto>{NOMBRE_APLICACION}</Badge>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-navy-950 sm:text-3xl">Crear cuenta</h1>
          <p className="mt-2 text-sm text-slate-600">Registra tus datos para solicitar acceso a CDR Connect.</p>
        </div>
        <Card className="p-5 sm:p-7">
          <ActionForm accion={registrarse} textoEnviar="Crear cuenta" textoPendiente="Creando cuenta…" completo envolverClassName="space-y-5">
            <div>
              <label htmlFor="nombre" className="campo-etiqueta">Nombre completo</label>
              <input id="nombre" name="nombre" type="text" autoComplete="name" required minLength={2} maxLength={200} className="campo" />
            </div>
            <div>
              <label htmlFor="email" className="campo-etiqueta">Correo electrónico</label>
              <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className="campo" />
            </div>
            <div>
              <label htmlFor="password" className="campo-etiqueta">Contraseña</label>
              <CampoContrasena autoComplete="new-password" />
              <p className="mt-1 text-xs text-slate-500">Usa al menos 8 caracteres.</p>
            </div>
          </ActionForm>
        </Card>
        <p className="mt-5 text-center text-sm text-slate-600">
          ¿Ya tienes cuenta? <Link href="/login" className="font-semibold text-navy-800 underline underline-offset-4">Inicia sesión</Link>
        </p>
        <p className="mt-4 text-center text-xs leading-relaxed text-slate-500">
          El registro queda pendiente. Un administrador nacional revisará la solicitud y asignará rol y ámbito antes de activar el acceso.
        </p>
      </section>
    </main>
  );
}
