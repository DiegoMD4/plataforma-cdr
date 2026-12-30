"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

import { cn } from "@/lib/cn";

interface DialogoModalProps {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  subtitulo?: string;
  tituloId: string;
  tamano?: "sm" | "md" | "2xl";
  children: ReactNode;
}

const TAMANOS = {
  sm: "max-w-md",
  md: "max-w-xl",
  "2xl": "max-w-2xl",
} as const;

export function DialogoModal({
  abierto,
  onCerrar,
  titulo,
  subtitulo,
  tituloId,
  tamano = "2xl",
  children,
}: DialogoModalProps) {
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const elemento = dialogo.current;
    if (!elemento) return;
    if (abierto && !elemento.open) elemento.showModal();
    if (!abierto && elemento.open) elemento.close();
  }, [abierto]);

  return (
    <dialog
      ref={dialogo}
      onClose={onCerrar}
      onCancel={(event) => {
        event.preventDefault();
        onCerrar();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onCerrar();
      }}
      aria-labelledby={tituloId}
      className={cn(
        "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl border border-line bg-transparent p-0 text-inherit backdrop:bg-navy-950/70",
        TAMANOS[tamano],
      )}
    >
      {abierto ? (
        <div className="rounded-2xl bg-white p-5 shadow-2xl dark:bg-navy-950 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2
                id={tituloId}
                className="text-xl font-semibold text-navy-950 dark:text-white"
              >
                {titulo}
              </h2>
              {subtitulo ? (
                <p className="mt-1 break-all text-sm text-slate-600 dark:text-navy-200">
                  {subtitulo}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onCerrar}
              aria-label="Cerrar ventana"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 dark:text-navy-200 dark:hover:bg-navy-800"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-5">{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}
