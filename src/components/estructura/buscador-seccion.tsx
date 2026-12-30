"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";

import { CampoTexto } from "@/components/forms/campos";
import { estilosBoton } from "@/components/ui/button";

const RUTA = "/estructura/configurar";
const RETARDO_BUSQUEDA_MS = 300;

type ParametrosBusqueda = Record<string, string | string[] | undefined>;

function construirHref(
  params: ParametrosBusqueda,
  clavesSeccion: readonly string[],
  nombreBusqueda: string,
  texto: string,
): string {
  const busqueda = new URLSearchParams();
  for (const [clave, valor] of Object.entries(params)) {
    if (clavesSeccion.includes(clave) || valor === undefined) continue;
    for (const item of Array.isArray(valor) ? valor : [valor]) {
      busqueda.append(clave, item);
    }
  }
  const limpio = texto.trim();
  if (limpio) busqueda.set(nombreBusqueda, limpio);
  const query = busqueda.toString();
  return query ? `${RUTA}?${query}` : RUTA;
}

export function BuscadorSeccion({
  nombreBusqueda,
  etiqueta,
  placeholder,
  valor,
  params,
  clavesSeccion,
}: {
  nombreBusqueda: string;
  etiqueta: string;
  placeholder: string;
  valor: string;
  params: ParametrosBusqueda;
  clavesSeccion: readonly string[];
}) {
  const router = useRouter();
  const [texto, setTexto] = useState(valor);
  const [pendiente, startTransition] = useTransition();
  const enfocadoRef = useRef(false);
  const hrefAplicadoRef = useRef(
    construirHref(params, clavesSeccion, nombreBusqueda, valor),
  );

  const navegar = useCallback(
    (consulta: string, forzar = false) => {
      const href = construirHref(
        params,
        clavesSeccion,
        nombreBusqueda,
        consulta,
      );
      if (!forzar && href === hrefAplicadoRef.current) return;
      hrefAplicadoRef.current = href;
      startTransition(() => {
        router.replace(href, { scroll: false });
      });
    },
    [params, clavesSeccion, nombreBusqueda, router],
  );

  useEffect(() => {
    hrefAplicadoRef.current = construirHref(
      params,
      clavesSeccion,
      nombreBusqueda,
      valor,
    );
  }, [valor, params, clavesSeccion, nombreBusqueda]);

  useEffect(() => {
    if (pendiente || enfocadoRef.current) return;
    setTexto(valor);
  }, [valor, pendiente]);

  useEffect(() => {
    const normalizado = texto.trim();
    if (normalizado === valor.trim()) return;
    const temporizador = window.setTimeout(() => {
      navegar(texto);
    }, RETARDO_BUSQUEDA_MS);
    return () => window.clearTimeout(temporizador);
  }, [texto, valor, navegar]);

  function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navegar(texto, true);
  }

  return (
    <form
      onSubmit={enviar}
      role="search"
      aria-label={`Buscar ${etiqueta.toLocaleLowerCase("es")}`}
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
    >
      <CampoTexto
        id={`buscar-${nombreBusqueda}`}
        nombre={nombreBusqueda}
        etiqueta={etiqueta}
        type="search"
        placeholder={placeholder}
        value={texto}
        onChange={(event) => setTexto(event.target.value)}
        onFocus={() => {
          enfocadoRef.current = true;
        }}
        onBlur={() => {
          enfocadoRef.current = false;
        }}
        className="w-full sm:max-w-md"
      />
      <button
        type="submit"
        aria-busy={pendiente}
        className={estilosBoton({ variante: "secondary" })}
      >
        {pendiente ? (
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : null}
        Buscar
      </button>
      {texto ? (
        <Link
          href={construirHref(params, clavesSeccion, nombreBusqueda, "")}
          scroll={false}
          onClick={(event) => {
            event.preventDefault();
            setTexto("");
            navegar("", true);
          }}
          className={estilosBoton({ variante: "ghost" })}
        >
          Limpiar
        </Link>
      ) : null}
    </form>
  );
}
