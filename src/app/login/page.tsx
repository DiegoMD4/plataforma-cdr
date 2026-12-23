import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  Castle,
  ClipboardCheck,
  FileText,
  LogIn,
  MapPin,
  Network,
  ShieldCheck,
  Sparkles,
  Trophy,
  type LucideIcon,
} from "lucide-react";

import { ActionForm } from "@/components/ui/action-form";
import { Avatar } from "@/components/ui/avatar";
import { Badge, type TonoBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  NOMBRE_APLICACION,
  SUBTITULO_APLICACION,
} from "@/lib/constantes";
import type { Rol } from "@/lib/dominio";
import { ETIQUETAS_ROL } from "@/lib/etiquetas";
import { primerNombre } from "@/lib/formato";
import { iniciarSesionDemo } from "@/server/actions/auth";
import { obtenerSesion } from "@/server/auth";
import { listarPerfilesDemo } from "@/server/queries/usuarios";

export const metadata: Metadata = {
  title: "Acceso de demostración",
};

const TONO_ROL: Record<Rol, TonoBadge> = {
  admin_nacional: "navy",
  supervisor_nacional: "violet",
  admin_regional: "sky",
  admin_zonal: "teal",
  lider_equipo: "gold",
};

const DESTACADOS: Array<{ Icono: LucideIcon; titulo: string; texto: string }> = [
  {
    Icono: Network,
    titulo: "Estructura organizativa completa",
    texto: "Nacional, región, zona, iglesia, equipo CDR y castillistas en un solo lugar.",
  },
  {
    Icono: FileText,
    titulo: "Reportes mensuales con flujo",
    texto: "Registro de actividades, envío, revisión, observaciones y cierre.",
  },
  {
    Icono: ClipboardCheck,
    titulo: "Evaluación con rúbrica versionada",
    texto: "Cada calificación conserva la fotografía de los criterios con que se calculó.",
  },
  {
    Icono: Trophy,
    titulo: "Ranking nacional",
    texto: "Compara equipos por período con base en las calificaciones publicadas.",
  },
];

export default async function LoginPage() {
  const sesion = await obtenerSesion();
  if (sesion) redirect("/dashboard");

  const perfiles = await listarPerfilesDemo();
  const perfilDestacado = perfiles.find(
    (perfil) => perfil.usuario.rol === "admin_nacional",
  );

  return (
    <div className="flex min-h-screen flex-col bg-canvas lg:flex-row">
      <section className="relative flex flex-col justify-between overflow-hidden bg-navy-950 px-6 py-8 text-navy-100 sm:px-10 lg:w-[44%] lg:px-12 lg:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gold-400/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-navy-500/30 blur-3xl"
        />

        <div className="relative">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-400 text-navy-950 shadow-[0_10px_30px_-10px_rgba(217,171,56,0.8)]"
            >
              <Castle className="h-7 w-7" />
            </span>
            <div>
              <p className="text-base font-semibold tracking-tight text-white">
                {NOMBRE_APLICACION}
              </p>
              <p className="text-xs text-navy-300">{SUBTITULO_APLICACION}</p>
            </div>
          </div>

          <div className="mt-12 hidden lg:block">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">
              Plataforma nacional de gestión
            </p>
            <h1 className="mt-3 max-w-md text-3xl font-semibold leading-tight tracking-tight text-white xl:text-4xl">
              Gestión, seguimiento y evaluación de los equipos CDR de Honduras.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-navy-200">
              Centraliza la estructura, los castillistas, las actividades, los reportes
              mensuales y las calificaciones en una sola plataforma.
            </p>

            <ul className="mt-10 space-y-5">
              {DESTACADOS.map(({ Icono, titulo, texto }) => (
                <li key={titulo} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-800 text-gold-300 ring-1 ring-inset ring-navy-700"
                  >
                    <Icono className="h-[18px] w-[18px]" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-white">
                      {titulo}
                    </span>
                    <span className="mt-0.5 block max-w-sm text-xs leading-relaxed text-navy-300">
                      {texto}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="relative mt-10 flex items-start gap-2 rounded-xl bg-navy-900/80 p-3 text-[11px] leading-relaxed text-navy-300 ring-1 ring-inset ring-navy-800">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-gold-300"
            aria-hidden="true"
          />
          <p>
            <span className="font-semibold text-gold-200">Entorno de demostración.</span>{" "}
            Los nombres, teléfonos y correos son ficticios. El acceso con contraseña y la
            base de datos real se integrarán en la siguiente fase.
          </p>
        </div>
      </section>

      <section className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8 lg:px-12">
        <div className="w-full max-w-3xl animate-fade-up">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">
                Acceso de demostración
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-navy-950 sm:text-3xl">
                Elige un perfil para entrar
              </h2>
              <p className="mt-2 max-w-xl text-sm text-slate-600">
                Cada perfil tiene un ámbito y permisos distintos. Puedes cerrar sesión y
                probar otro perfil en cualquier momento.
              </p>
            </div>
            <Badge tono="gold" punto>
              Datos demo en memoria
            </Badge>
          </div>

          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {perfiles.map(({ usuario, alcance }) => {
              const esDestacado = usuario.id === perfilDestacado?.usuario.id;
              const esLider = usuario.rol === "lider_equipo";
              return (
                <li key={usuario.id} className={esDestacado ? "sm:col-span-2" : undefined}>
                  <Card
                    className={
                      esDestacado
                        ? "flex h-full flex-col border-navy-800 bg-navy-950 text-navy-100"
                        : "flex h-full flex-col"
                    }
                  >
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-start gap-3">
                        <Avatar
                          nombre={usuario.nombre}
                          tamano="lg"
                          className={
                            esDestacado
                              ? "bg-gold-400 text-navy-950"
                              : undefined
                          }
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3
                              className={
                                esDestacado
                                  ? "text-base font-semibold text-white"
                                  : "text-base font-semibold text-navy-950"
                              }
                            >
                              {usuario.nombre}
                            </h3>
                            <Badge tono={TONO_ROL[usuario.rol]}>
                              {ETIQUETAS_ROL[usuario.rol]}
                            </Badge>
                          </div>
                          <p
                            className={
                              esDestacado
                                ? "mt-0.5 text-sm font-medium text-gold-200"
                                : "mt-0.5 text-sm font-medium text-navy-700"
                            }
                          >
                            {usuario.titulo}
                          </p>
                        </div>
                      </div>

                      <p
                        className={
                          esDestacado
                            ? "mt-3 text-sm leading-relaxed text-navy-200"
                            : "mt-3 text-sm leading-relaxed text-slate-600"
                        }
                      >
                        {usuario.descripcion}
                      </p>

                      <p
                        className={
                          esDestacado
                            ? "mt-3 flex items-center gap-1.5 text-xs font-medium text-gold-200"
                            : "mt-3 flex items-center gap-1.5 text-xs font-medium text-navy-700"
                        }
                      >
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Ámbito: {alcance}
                      </p>

                      {esLider ? (
                        <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
                          <Sparkles
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600"
                            aria-hidden="true"
                          />
                          Ideal para probar el registro de actividades, el envío del
                          reporte y la respuesta a observaciones.
                        </p>
                      ) : null}

                      <div className="mt-auto pt-5">
                        <ActionForm
                          accion={iniciarSesionDemo}
                          textoEnviar={`Ingresar como ${primerNombre(usuario.nombre)}`}
                          textoPendiente="Ingresando…"
                          icono={<LogIn className="h-4 w-4" aria-hidden="true" />}
                          variante={esDestacado ? "gold" : "primary"}
                          completo
                          envolverClassName="space-y-0"
                        >
                          <input type="hidden" name="usuarioId" value={usuario.id} />
                        </ActionForm>
                      </div>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>

          <p className="mt-6 text-center text-xs text-slate-500">
            {NOMBRE_APLICACION} · Prototipo frontend. La autenticación real con correo y
            contraseña está prevista para la siguiente iteración.
          </p>
        </div>
      </section>
    </div>
  );
}
