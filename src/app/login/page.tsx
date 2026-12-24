import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Castle, ClipboardCheck, FileText, Network, ShieldCheck, Trophy } from "lucide-react";

import { ActionForm } from "@/components/ui/action-form";
import { CampoContrasena } from "@/components/auth/CampoContrasena";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { NOMBRE_APLICACION, SUBTITULO_APLICACION } from "@/lib/constantes";
import { iniciarSesion } from "@/server/actions/auth";
import { obtenerSesion } from "@/server/auth";

export const metadata: Metadata = {
  title: "Iniciar sesión",
};

const DESTACADOS = [
  { Icono: Network, titulo: "Estructura organizativa", texto: "Regiones, zonas, iglesias, equipos y castillistas." },
  { Icono: FileText, titulo: "Reportes mensuales", texto: "Actividades, revisión, observaciones y seguimiento." },
  { Icono: ClipboardCheck, titulo: "Evaluación versionada", texto: "Cada resultado conserva los criterios aplicados." },
  { Icono: Trophy, titulo: "Ranking", texto: "Consulta resultados publicados por período." },
];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ restablecida?: string }> }) {
  const parametros = await searchParams;
  const sesion = await obtenerSesion();
  if (sesion) redirect("/dashboard");

  return (
    <main className="flex min-h-screen flex-col bg-canvas lg:flex-row">
      <section className="relative flex flex-col justify-between overflow-hidden bg-navy-950 px-6 py-8 text-navy-100 sm:px-10 lg:w-[44%] lg:px-12 lg:py-12">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gold-400/10 blur-3xl" aria-hidden="true" />
        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-400 text-navy-950">
              <Castle className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <p className="text-base font-semibold text-white">{NOMBRE_APLICACION}</p>
              <p className="text-xs text-navy-300">{SUBTITULO_APLICACION}</p>
            </div>
          </div>
          <div className="mt-12 max-w-lg">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">Plataforma nacional de gestión</p>
            <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-white xl:text-4xl">
              Gestión, seguimiento y evaluación de los equipos CDR de Honduras.
            </h1>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              {DESTACADOS.map(({ Icono, titulo, texto }) => (
                <li key={titulo} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-800 text-gold-300">
                    <Icono className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-white">{titulo}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-navy-300">{texto}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="relative mt-10 flex items-start gap-2 rounded-xl bg-navy-900/80 p-3 text-[11px] leading-relaxed text-navy-300">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
          <p>Acceso con Supabase Auth. Solo los usuarios con un perfil CDR activo pueden entrar.</p>
        </div>
      </section>

      <section className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8 lg:px-12">
        <div className="w-full max-w-md">
          <div className="mb-6">
            <Badge tono="gold" punto>Acceso seguro</Badge>
            <h2 className="mt-4 text-2xl font-semibold tracking-tight text-navy-950 sm:text-3xl">Inicia sesión</h2>
            <p className="mt-2 text-sm text-slate-600">Usa el correo y la contraseña asociados a tu cuenta CDR.</p>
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
              envolverClassName="space-y-5"
            >
              <div>
                <label htmlFor="email" className="campo-etiqueta">Correo electrónico</label>
                <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className="campo" />
              </div>
              <div>
                <label htmlFor="password" className="campo-etiqueta">Contraseña</label>
                <CampoContrasena />
              </div>
            </ActionForm>
          </Card>
          <p className="mt-4 text-center text-xs text-slate-500">
            <Link href="/recuperar-contrasena" className="font-semibold text-navy-800 underline underline-offset-4">¿Olvidaste tu contraseña?</Link>
          </p>
          <p className="mt-5 text-center text-xs leading-relaxed text-slate-500">
            ¿Todavía no tienes cuenta? <Link href="/registro" className="font-semibold text-navy-800 underline underline-offset-4">Regístrate aquí</Link>. El administrador nacional asignará tu rol y ámbito.
          </p>
        </div>
      </section>
    </main>
  );
}
