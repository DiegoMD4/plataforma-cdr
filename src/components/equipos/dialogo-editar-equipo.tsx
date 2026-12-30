"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";

import { FormularioEdicionEquipo } from "@/components/equipos/formulario-equipo";
import { DialogoModal } from "@/components/estructura/dialogo-modal";
import { estilosBoton } from "@/components/ui/button";
import type { Equipo, OpcionIglesia } from "@/lib/dominio";

interface DialogoEditarEquipoProps {
  equipo: Equipo;
  iglesias: readonly OpcionIglesia[];
}

export function DialogoEditarEquipo({
  equipo,
  iglesias,
}: DialogoEditarEquipoProps) {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className={estilosBoton({ variante: "secondary" })}
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
        Editar equipo
      </button>

      <DialogoModal
        abierto={abierto}
        onCerrar={() => setAbierto(false)}
        titulo="Editar equipo"
        subtitulo={`${equipo.nombre} · ${equipo.codigo}`}
        tituloId="editar-equipo-titulo"
      >
        <FormularioEdicionEquipo
          key={equipo.id}
          equipo={equipo}
          iglesias={iglesias}
          onGuardado={() => setAbierto(false)}
        />
      </DialogoModal>
    </>
  );
}
