import type { Metadata } from "next";
import Link from "next/link";

import { ActionForm } from "@/components/ui/action-form";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { solicitarRecuperacionContrasena } from "@/server/actions/auth";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default async function RecuperarContrasenaPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const parametros = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10 sm:px-8">
      <section className="w-full max-w-md">
        <div className="mb-6">
          <Badge tono="gold" punto>Acceso seguro</Badge>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-navy-950 sm:text-3xl">Recuperar contraseña</h1>
          <p className="mt-2 text-sm text-slate-600">Te enviaremos un enlace para crear una contraseña nueva.</p>
        </div>
        <Card className="p-5 sm:p-7">
          {parametros.error === "link-invalido" ? (
            <p role="alert" className="mb-4 rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20">
              El enlace no es válido o ya venció. Solicita uno nuevo.
            </p>
          ) : null}
          <ActionForm accion={solicitarRecuperacionContrasena} textoEnviar="Enviar enlace" textoPendiente="Enviando…" completo envolverClassName="space-y-5">
            <div>
              <label htmlFor="email" className="campo-etiqueta">Correo electrónico</label>
              <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className="campo" />
            </div>
          </ActionForm>
        </Card>
        <p className="mt-5 text-center text-sm text-slate-600">
          <Link href="/login" className="font-semibold text-navy-800 underline underline-offset-4">Volver a iniciar sesión</Link>
        </p>
      </section>
    </main>
  );
}
