import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

export interface MigaPan {
  etiqueta: string;
  href?: string;
}

export interface PageHeaderProps {
  titulo: string;
  descripcion?: string;
  eyebrow?: string;
  migas?: MigaPan[];
  acciones?: ReactNode;
  className?: string;
}

export function PageHeader({
  titulo,
  descripcion,
  eyebrow,
  migas,
  acciones,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-wrap items-start justify-between gap-4",
        className,
      )}
    >
      <div className="min-w-0">
        {migas && migas.length > 0 ? (
          <nav aria-label="Ruta de navegación" className="mb-2">
            <ol className="flex flex-wrap items-center gap-1 text-xs font-medium text-slate-500">
              {migas.map((miga, indice) => {
                const esUltima = indice === migas.length - 1;
                return (
                  <li
                    key={`${miga.etiqueta}-${indice}`}
                    className="flex items-center gap-1"
                  >
                    {indice > 0 ? (
                      <ChevronRight
                        className="h-3.5 w-3.5 shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                    ) : null}
                    {esUltima ? (
                      <span
                        aria-current="page"
                        className="font-semibold text-navy-800"
                      >
                        {miga.etiqueta}
                      </span>
                    ) : miga.href ? (
                      <Link
                        href={miga.href}
                        className="transition-colors hover:text-navy-800"
                      >
                        {miga.etiqueta}
                      </Link>
                    ) : (
                      <span>{miga.etiqueta}</span>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        ) : null}

        {eyebrow ? (
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">
            {eyebrow}
          </p>
        ) : null}

        <h1 className="text-2xl font-semibold tracking-tight text-navy-950 sm:text-3xl">
          {titulo}
        </h1>

        {descripcion ? (
          <p className="mt-1.5 max-w-3xl text-sm text-slate-600">
            {descripcion}
          </p>
        ) : null}
      </div>

      {acciones ? (
        <div className="flex flex-wrap items-center gap-2">{acciones}</div>
      ) : null}
    </header>
  );
}
