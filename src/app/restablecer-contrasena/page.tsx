import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ActionForm } from "@/components/ui/action-form";
import { CampoContrasena } from "@/components/auth/CampoContrasena";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cambiarContrasena } from "@/server/actions/auth";
import { crearClienteSupabaseServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Establecer contraseña nueva" };

export default async function RestablecerContrasenaPage() {
  const supabase = await crearClienteSupabaseServidor();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/recuperar-contrasena?error=link-invalido");

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10 sm:px-8">
      <section className="w-full max-w-md">
        <div className="mb-6">
          <Badge tono="gold" punto>Acceso seguro</Badge>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-navy-950 sm:text-3xl">Establecer contraseña nueva</h1>
          <p className="mt-2 text-sm text-slate-600">Elige una contraseña de al menos 8 caracteres.</p>
        </div>
        <Card className="p-5 sm:p-7">
          <ActionForm accion={cambiarContrasena} textoEnviar="Guardar contraseña" textoPendiente="Guardando…" completo envolverClassName="space-y-5">
            <div>
              <label htmlFor="password" className="campo-etiqueta">Contraseña nueva</label>
              <CampoContrasena autoComplete="new-password" />
            </div>
            <div>
              <label htmlFor="confirmarPassword" className="campo-etiqueta">Confirmar contraseña</label>
              <CampoContrasena id="confirmarPassword" name="confirmarPassword" autoComplete="new-password" />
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
