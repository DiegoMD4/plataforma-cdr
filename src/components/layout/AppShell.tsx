"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Castle,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Network,
  Shield,
  Sparkles,
  Trophy,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { SelectorTema } from "@/components/layout/SelectorTema";
import { cn } from "@/lib/cn";
import {
  NOMBRE_APLICACION,
  SUBTITULO_APLICACION,
} from "@/lib/constantes";
import type { Usuario } from "@/lib/dominio";
import { ETIQUETAS_ROL } from "@/lib/etiquetas";
import { cerrarSesion } from "@/server/actions/auth";

interface ItemNavegacion {
  href: string;
  etiqueta: string;
  Icono: LucideIcon;
}

const NAVEGACION: readonly ItemNavegacion[] = [
  { href: "/dashboard", etiqueta: "Dashboard", Icono: LayoutDashboard },
  { href: "/estructura", etiqueta: "Estructura", Icono: Network },
  { href: "/equipos", etiqueta: "Equipos", Icono: Shield },
  { href: "/castillistas", etiqueta: "Castillistas", Icono: Users },
  { href: "/reportes", etiqueta: "Reportes", Icono: FileText },
  { href: "/evaluaciones", etiqueta: "Evaluaciones", Icono: ClipboardCheck },
  { href: "/ranking", etiqueta: "Ranking", Icono: Trophy },
];

function esActivo(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

interface ContenidoSidebarProps {
  usuario: Usuario;
  alcance: string;
  pathname: string;
  onNavegar?: () => void;
  onCerrar?: () => void;
}

function ContenidoSidebar({
  usuario,
  alcance,
  pathname,
  onNavegar,
  onCerrar,
}: ContenidoSidebarProps) {
  return (
    <>
      <div className="flex items-center justify-between gap-3 px-5 pb-6 pt-6">
        <Link
          href="/dashboard"
          onClick={onNavegar}
          className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
        >
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold-400 text-navy-950 shadow-[0_8px_20px_-8px_rgba(217,171,56,0.7)]"
          >
            <Castle className="h-6 w-6" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold tracking-tight text-white">
              {NOMBRE_APLICACION}
            </span>
            <span className="block text-[11px] leading-4 text-navy-300">
              {SUBTITULO_APLICACION}
            </span>
          </span>
        </Link>
        {onCerrar ? (
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar menú"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-navy-200 transition-colors hover:bg-navy-800 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <nav aria-label="Navegación principal" className="flex-1 overflow-y-auto px-3">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-navy-400">
          Gestión nacional
        </p>
        <ul className="space-y-1">
          {NAVEGACION.map(({ href, etiqueta, Icono }) => {
            const activo = esActivo(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavegar}
                  aria-current={activo ? "page" : undefined}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    activo
                      ? "bg-navy-800 text-white shadow-[inset_3px_0_0_0_var(--color-gold-400)]"
                      : "text-navy-200 hover:bg-navy-900 hover:text-white",
                  )}
                >
                  <Icono
                    className={cn(
                      "h-[18px] w-[18px] shrink-0",
                      activo
                        ? "text-gold-300"
                        : "text-navy-400 group-hover:text-gold-300",
                    )}
                    aria-hidden="true"
                  />
                  {etiqueta}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-auto space-y-3 border-t border-navy-800 p-4">
        <div className="flex items-center gap-2 rounded-xl bg-navy-900/80 px-3 py-2 text-[11px] leading-4 text-navy-300 ring-1 ring-inset ring-navy-800">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-gold-300" aria-hidden="true" />
          <span>
            <span className="font-semibold text-gold-200">Datos en Supabase:</span>{" "}
            los cambios se guardan en la base de datos.
          </span>
        </div>

        <div className="flex items-center gap-3 rounded-xl bg-navy-900 p-3 ring-1 ring-inset ring-navy-800">
          <Avatar
            nombre={usuario.nombre}
            tamano="md"
            className="bg-navy-700 text-white"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">
              {usuario.nombre}
            </p>
            <p className="truncate text-[11px] text-navy-300">
              {ETIQUETAS_ROL[usuario.rol]}
            </p>
            <p className="truncate text-[11px] text-gold-300">{alcance}</p>
          </div>
        </div>

        <form action={cerrarSesion}>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-navy-700 px-3 py-2 text-sm font-semibold text-navy-100 transition-colors hover:border-rose-400/50 hover:bg-rose-500/10 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Cerrar sesión
          </button>
        </form>
      </div>
    </>
  );
}

export interface AppShellProps {
  usuario: Usuario;
  alcance: string;
  children: ReactNode;
}

/** Estructura principal: sidebar fijo en escritorio, drawer en móvil y topbar. */
export function AppShell({ usuario, alcance, children }: AppShellProps) {
  const pathname = usePathname();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const seccionActual =
    NAVEGACION.find((item) => esActivo(pathname, item.href))?.etiqueta ??
    "Panel";

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy-900 focus:shadow-pop"
      >
        Saltar al contenido
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col bg-navy-950 text-navy-100 lg:flex">
        <ContenidoSidebar
          usuario={usuario}
          alcance={alcance}
          pathname={pathname}
        />
      </aside>

      {menuAbierto ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Cerrar menú de navegación"
            onClick={() => setMenuAbierto(false)}
            className="absolute inset-0 h-full w-full cursor-default bg-navy-950/60 backdrop-blur-sm"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menú de navegación"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] animate-fade-in flex-col bg-navy-950 text-navy-100 shadow-pop"
          >
            <ContenidoSidebar
              usuario={usuario}
              alcance={alcance}
              pathname={pathname}
              onNavegar={() => setMenuAbierto(false)}
              onCerrar={() => setMenuAbierto(false)}
            />
          </aside>
        </div>
      ) : null}

      <div className="flex min-h-screen flex-col lg:pl-72">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMenuAbierto(true)}
            aria-label="Abrir menú de navegación"
            aria-expanded={menuAbierto}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-navy-800 transition-colors hover:bg-navy-50 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-navy-950">
              {seccionActual}
            </p>
            <p className="hidden truncate text-xs text-slate-500 sm:block">
              {alcance} · CDR Connect
            </p>
          </div>

          <span className="hidden items-center gap-1.5 rounded-full bg-gold-100 px-2.5 py-1 text-[11px] font-semibold text-gold-800 ring-1 ring-inset ring-gold-600/25 sm:inline-flex">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Supabase conectado
          </span>

          <SelectorTema />

          <div className="flex items-center gap-2 border-l border-line pl-3">
            <Avatar nombre={usuario.nombre} tamano="sm" />
            <div className="hidden min-w-0 md:block">
              <p className="max-w-40 truncate text-xs font-semibold text-navy-900">
                {usuario.nombre}
              </p>
              <p className="max-w-40 truncate text-[11px] text-slate-500">
                {ETIQUETAS_ROL[usuario.rol]}
              </p>
            </div>
          </div>
        </header>

        <main
          id="contenido-principal"
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          {children}
        </main>

        <footer className="border-t border-line px-4 py-4 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
          CDR Connect · Prototipo de demostración · Castillo del Rey Honduras
        </footer>
      </div>
    </div>
  );
}
