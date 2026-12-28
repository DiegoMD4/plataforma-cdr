import type { Metadata } from "next";
import Link from "next/link";
import { Home } from "lucide-react";

import { estilosBoton } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Página no encontrada",
};

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8 text-center shadow-card">
        <h1 className="text-2xl font-semibold tracking-tight text-navy-950">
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
