"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, TriangleAlert } from "lucide-react";

import { estilosBoton } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Error no controlado en CDR Connect:", error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-md animate-fade-up rounded-2xl border border-line bg-white p-8 text-center shadow-card">
        <span
          aria-hidden="true"
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-600/15"
        >
          <TriangleAlert className="h-7 w-7" />
        </span>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-rose-700">
          Algo salió mal
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-navy-950">
          No pudimos mostrar esta vista
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Ocurrió un error inesperado al cargar la información. Puedes intentar de
          nuevo o volver al dashboard. Si el problema continúa, reinicia el
          servidor de desarrollo para restaurar los datos demo.
        </p>
        {error.digest ? (
          <p className="mt-3 text-[11px] text-slate-400">
            Referencia técnica: <span className="font-mono">{error.digest}</span>
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={reset}
            className={estilosBoton({ variante: "primary" })}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Intentar de nuevo
          </button>
          <Link href="/dashboard" className={estilosBoton({ variante: "secondary" })}>
            Volver al dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
