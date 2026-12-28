"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";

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
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8 text-center shadow-card">
        <h1 className="text-2xl font-semibold tracking-tight text-navy-950">
          No pudimos mostrar esta vista
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          No se pudo cargar la información. Intenta de nuevo o vuelve al dashboard.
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
