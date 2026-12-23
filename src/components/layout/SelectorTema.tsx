"use client";

import { useLayoutEffect } from "react";
import { Moon, Sun } from "lucide-react";

const CLAVE_TEMA = "cdr-tema";

export function SelectorTema() {
  useLayoutEffect(() => {
    try {
      const preferencia = window.localStorage.getItem(CLAVE_TEMA);
      if (preferencia) {
        document.documentElement.dataset.theme = preferencia === "oscuro" ? "dark" : "light";
      }
    } catch {
      // Mantiene el tema recibido en el HTML si el almacenamiento está bloqueado.
    }
  }, []);

  function alternarTema() {
    const siguiente = document.documentElement.dataset.theme !== "dark";
    document.documentElement.dataset.theme = siguiente ? "dark" : "light";
    try {
      window.localStorage.setItem(CLAVE_TEMA, siguiente ? "oscuro" : "claro");
    } catch {
      // El tema sigue aplicado en esta pestaña si el almacenamiento está bloqueado.
    }
  }

  return (
    <button
      type="button"
      onClick={alternarTema}
      aria-label="Cambiar tema"
      title="Cambiar tema claro u oscuro"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-navy-800 transition-colors hover:bg-navy-50"
    >
      <Moon className="icono-tema-luna h-4 w-4" aria-hidden="true" />
      <Sun className="icono-tema-sol h-4 w-4" aria-hidden="true" />
    </button>
  );
}
