import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import Link from "next/link";

import { ActionForm } from "@/components/ui/action-form";
import { CampoContrasena } from "@/components/auth/CampoContrasena";
import { Card } from "@/components/ui/card";
import { NOMBRE_APLICACION, SUBTITULO_APLICACION } from "@/lib/constantes";
import { iniciarSesion } from "@/server/actions/auth";
import { obtenerSesion } from "@/server/auth";

export const metadata: Metadata = {
  title: "Iniciar sesión",
};

const ENLACE_CUENTA =
  "inline-flex min-h-11 items-center justify-center px-1 font-semibold text-navy-800 underline underline-offset-4 transition-colors hover:text-navy-600 sm:min-h-0 sm:px-0";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ restablecida?: string }> }) {
  const parametros = await searchParams;
  const sesion = await obtenerSesion();
  if (sesion) redirect("/dashboard");

  return (
    <main className="flex min-h-screen min-h-dvh flex-col bg-canvas lg:flex-row">
      <section className="flex flex-col border-b border-white/10 bg-navy-950 px-6 py-6 text-navy-100 sm:px-10 sm:py-8 lg:w-[44%] lg:border-b-0 lg:border-r lg:px-12 lg:py-12">
        <div className="flex items-center gap-3">
          <Image src="/icon.svg" alt="" aria-hidden="true" width={48} height={48} className="h-11 w-11 shrink-0 sm:h-12 sm:w-12" />
          <div className="min-w-0">
            <p className="text-base font-semibold leading-tight text-white">{NOMBRE_APLICACION}</p>
            <p className="mt-0.5 text-xs leading-snug text-navy-300">{SUBTITULO_APLICACION}</p>
          </div>
        </div>
        <div className="mt-7 flex flex-1 items-center sm:mt-9 lg:mt-0">
          <p className="max-w-2xl text-[1.375rem] font-semibold leading-[1.22] tracking-tight text-white sm:text-3xl lg:text-[clamp(2.5rem,5.2vw,3.5rem)] lg:leading-[1.08]">
            Gestión, seguimiento y evaluación de los equipos CDR de Honduras.
          </p>
        </div>
      </section>

      <section className="flex flex-1 items-start justify-center px-5 pb-10 pt-7 sm:items-center sm:px-8 sm:py-10 lg:px-12">
        <div className="w-full max-w-md">
          <div className="mb-5 sm:mb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-navy-950 sm:text-3xl">Inicia sesión</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 sm:mt-2">
              Usa el correo y la contraseña asociados a tu cuenta CDR.
            </p>
          </div>
          <Card className="p-5 sm:p-7">
            {parametros.restablecida === "1" ? (
              <p role="status" className="mb-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800 ring-1 ring-inset ring-emerald-600/20">
                Contraseña actualizada. Ya puedes iniciar sesión.
              </p>
            ) : null}
            <ActionForm
              accion={iniciarSesion}
              textoEnviar="Ingresar"
              textoPendiente="Verificando…"
              completo
              className="min-h-11 text-base sm:text-sm"
              envolverClassName="space-y-5"
            >
              <div>
                <label htmlFor="email" className="campo-etiqueta">Correo electrónico</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  maxLength={254}
                  className="campo text-base sm:text-sm"
                />
              </div>
              <div>
                <label htmlFor="password" className="campo-etiqueta">Contraseña</label>
                <CampoContrasena className="text-base sm:text-sm" />
              </div>
            </ActionForm>
          </Card>
          <div className="mt-2 text-center text-sm sm:mt-4 sm:text-xs">
            <Link href="/recuperar-contrasena" className={ENLACE_CUENTA}>¿Olvidaste tu contraseña?</Link>
          </div>
          <div className="mt-1 text-center text-sm leading-relaxed text-slate-500 sm:mt-3 sm:text-xs">
            <p>
              <span className="block sm:inline">¿Todavía no tienes cuenta?</span>{" "}
              <Link href="/registro" className={ENLACE_CUENTA}>Regístrate aquí</Link>
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              El administrador nacional asignará tu rol y ámbito.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
