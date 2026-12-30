import Link from "next/link";

import { estilosBoton } from "@/components/ui/button";
import { cn } from "@/lib/cn";

type ElementoPagina = number | "elipsis";

export interface PaginacionProps {
  paginaActual: number;
  totalPaginas: number;
  crearHref: (pagina: number) => string;
  etiqueta?: string;
  className?: string;
  /** Si es `false`, cambiar de página no desplaza la vista al inicio. */
  scroll?: boolean;
}

function paginasVisibles(
  paginaActual: number,
  totalPaginas: number,
): ElementoPagina[] {
  if (totalPaginas <= 7) {
    return Array.from({ length: totalPaginas }, (_, indice) => indice + 1);
  }

  const candidatas = new Set<number>([
    1,
    totalPaginas,
    paginaActual - 1,
    paginaActual,
    paginaActual + 1,
  ]);
  const ordenadas = [...candidatas]
    .filter((pagina) => pagina >= 1 && pagina <= totalPaginas)
    .sort((a, b) => a - b);

  const resultado: ElementoPagina[] = [];
  let anterior = 0;
  for (const pagina of ordenadas) {
    if (anterior > 0 && pagina - anterior > 1) resultado.push("elipsis");
    resultado.push(pagina);
    anterior = pagina;
  }
  return resultado;
}

const BASE_NUMERO =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-xl px-2 text-sm font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2";

/**
 * Navegación de páginas con enlaces GET. `crearHref` debe conservar los
 * filtros activos para no perder el contexto al cambiar de página.
 */
export function Paginacion({
  paginaActual,
  totalPaginas,
  crearHref,
  etiqueta = "Paginación",
  className,
  scroll = true,
}: PaginacionProps) {
  if (totalPaginas <= 1) return null;

  const paginas = paginasVisibles(paginaActual, totalPaginas);

  return (
    <nav
      aria-label={etiqueta}
      className={cn(
        "flex flex-wrap items-center justify-end gap-3",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-1">
        {paginaActual > 1 ? (
          <Link
            href={crearHref(paginaActual - 1)}
            rel="prev"
            scroll={scroll}
            className={estilosBoton({ variante: "secondary", tamano: "sm" })}
          >
            Anterior
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className={cn(
              estilosBoton({ variante: "secondary", tamano: "sm" }),
              "cursor-not-allowed opacity-50",
            )}
          >
            Anterior
          </span>
        )}

        {paginas.map((elemento, indice) =>
          elemento === "elipsis" ? (
            <span
              key={`elipsis-${indice}`}
              aria-hidden="true"
              className="px-1 text-sm text-slate-400"
            >
              …
            </span>
          ) : elemento === paginaActual ? (
            <span
              key={elemento}
              aria-current="page"
              className={cn(
                BASE_NUMERO,
                "border border-navy-200 bg-navy-50 text-navy-950",
              )}
            >
              {elemento}
            </span>
          ) : (
            <Link
              key={elemento}
              href={crearHref(elemento)}
              scroll={scroll}
              aria-label={`Ir a la página ${elemento}`}
              className={cn(
                BASE_NUMERO,
                "text-navy-700 hover:bg-navy-50",
              )}
            >
              {elemento}
            </Link>
          ),
        )}

        {paginaActual < totalPaginas ? (
          <Link
            href={crearHref(paginaActual + 1)}
            rel="next"
            scroll={scroll}
            className={estilosBoton({ variante: "secondary", tamano: "sm" })}
          >
            Siguiente
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className={cn(
              estilosBoton({ variante: "secondary", tamano: "sm" }),
              "cursor-not-allowed opacity-50",
            )}
          >
            Siguiente
          </span>
        )}
      </div>
    </nav>
  );
}
