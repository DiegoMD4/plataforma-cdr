import type { Metadata } from "next";
import Link from "next/link";
import { Compass, Home } from "lucide-react";

import { estilosBoton } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Página no encontrada",
};

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-md animate-fade-up rounded-2xl border border-line bg-white p-8 text-center shadow-card">
        <span
          aria-hidden="true"
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-950 text-gold-300"
        >
          <Compass className="h-7 w-7" />
        </span>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">
          Error 404
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-navy-950">
          No encontramos esta página
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Es posible que el enlace no exista, que el registro pertenezca a otra
          organización o que no esté dentro de tu ámbito autorizado.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/dashboard" className={estilosBoton({ variante: "primary" })}>
            <Home className="h-4 w-4" aria-hidden="true" />
            Ir al dashboard
          </Link>
          <Link href="/reportes" className={estilosBoton({ variante: "secondary" })}>
            Ver reportes
          </Link>
        </div>
      </div>
    </main>
  );
}
