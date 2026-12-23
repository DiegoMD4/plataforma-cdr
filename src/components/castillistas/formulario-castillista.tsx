"use client";

import { useActionState } from "react";
import { UserPlus } from "lucide-react";

import { BotonEnviar } from "@/components/forms/boton-enviar";
import {
  CampoSelect,
  CampoTexto,
  CampoTextarea,
  ResumenErrores,
  type OpcionSelect,
} from "@/components/forms/campos";
import { RESULTADO_INICIAL } from "@/lib/acciones";
import { HOY_DEMO } from "@/lib/constantes";
import type { OpcionEquipo } from "@/lib/dominio";
import { CARGOS, ETIQUETAS_CARGO } from "@/lib/etiquetas";
import { crearCastillista } from "@/server/actions/castillistas";

const OPCIONES_SEXO: readonly OpcionSelect[] = [
  { valor: "M", etiqueta: "Masculino" },
  { valor: "F", etiqueta: "Femenino" },
];

const OPCIONES_CARGO: readonly OpcionSelect[] = CARGOS.map((cargo) => ({
  valor: cargo,
  etiqueta: ETIQUETAS_CARGO[cargo],
}));

export interface FormularioCastillistaProps {
  equipos: OpcionEquipo[];
  equipoInicial?: string;
}

/**
 * Formulario de registro de castillistas.
 * Envía la Server Action `crearCastillista` y muestra errores por campo.
 */
export function FormularioCastillista({
  equipos,
  equipoInicial,
}: FormularioCastillistaProps) {
  const [state, formAction] = useActionState(
    crearCastillista,
    RESULTADO_INICIAL,
  );
  const errores = state.ok ? undefined : state.errors;

  const opcionesEquipo: readonly OpcionSelect[] = equipos.map((equipo) => ({
    valor: equipo.id,
    etiqueta: `${equipo.nombre} · ${equipo.codigo} — ${equipo.iglesiaNombre}`,
  }));

  return (
    <form action={formAction} className="space-y-6">
      {!state.ok ? <ResumenErrores mensaje={state.message} /> : null}

      <section aria-labelledby="seccion-datos-personales" className="space-y-4">
        <div>
          <h2
            id="seccion-datos-personales"
            className="text-sm font-semibold text-navy-950"
          >
            Datos personales
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Información básica para identificar al castillista.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <CampoTexto
            nombre="nombres"
            etiqueta="Nombres"
            requerido
            autoComplete="given-name"
            maxLength={60}
            placeholder="Ej. Daniela Sofía"
            error={errores?.nombres}
          />
          <CampoTexto
            nombre="apellidos"
            etiqueta="Apellidos"
            requerido
            autoComplete="family-name"
            maxLength={60}
            placeholder="Ej. Martínez López"
            error={errores?.apellidos}
          />
          <CampoTexto
            nombre="fechaNacimiento"
            etiqueta="Fecha de nacimiento"
            type="date"
            requerido
            max={HOY_DEMO}
            ayuda="Debe tener al menos 10 años cumplidos."
            error={errores?.fechaNacimiento}
          />
          <CampoSelect
            nombre="sexo"
            etiqueta="Sexo"
            requerido
            placeholder="Selecciona…"
            opciones={OPCIONES_SEXO}
            defaultValue=""
            error={errores?.sexo}
          />
        </div>
      </section>

      <section
        aria-labelledby="seccion-contacto"
        className="space-y-4 border-t border-line pt-6"
      >
        <div>
          <h2
            id="seccion-contacto"
            className="text-sm font-semibold text-navy-950"
          >
            Contacto y residencia
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Datos para comunicarse con el castillista y ubicar su residencia.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <CampoTexto
            nombre="telefono"
            etiqueta="Teléfono"
            type="tel"
            inputMode="tel"
            requerido
            autoComplete="tel"
            placeholder="+504 9999-0000"
            maxLength={25}
            error={errores?.telefono}
          />
          <CampoTexto
            nombre="email"
            etiqueta="Correo electrónico"
            type="email"
            inputMode="email"
            requerido
            autoComplete="email"
            placeholder="nombre@correo.com"
            maxLength={120}
            error={errores?.email}
          />
          <CampoTexto
            nombre="departamento"
            etiqueta="Departamento"
            requerido
            autoComplete="address-level1"
            maxLength={60}
            placeholder="Ej. Cortés"
            error={errores?.departamento}
          />
          <CampoTexto
            nombre="municipio"
            etiqueta="Municipio"
            requerido
            autoComplete="address-level2"
            maxLength={60}
            placeholder="Ej. San Pedro Sula"
            error={errores?.municipio}
          />
          <CampoTextarea
            nombre="direccion"
            etiqueta="Dirección"
            requerido
            rows={3}
            maxLength={160}
            placeholder="Colonia, calle, número de casa…"
            className="sm:col-span-2"
            error={errores?.direccion}
          />
        </div>
      </section>

      <section
        aria-labelledby="seccion-pertenencia"
        className="space-y-4 border-t border-line pt-6"
      >
        <div>
          <h2
            id="seccion-pertenencia"
            className="text-sm font-semibold text-navy-950"
          >
            Pertenencia al equipo
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Equipo CDR, cargo y fecha en que se integra. Este registro abre su
            historial de pertenencia.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <CampoSelect
            nombre="equipoId"
            etiqueta="Equipo CDR"
            requerido
            placeholder="Selecciona un equipo…"
            opciones={opcionesEquipo}
            defaultValue={equipoInicial ?? ""}
            ayuda="Solo se muestran los equipos dentro de tu ámbito."
            className="sm:col-span-2"
            error={errores?.equipoId}
          />
          <CampoSelect
            nombre="cargo"
            etiqueta="Cargo en el equipo"
            requerido
            opciones={OPCIONES_CARGO}
            defaultValue="integrante"
            error={errores?.cargo}
          />
          <CampoTexto
            nombre="fechaIngreso"
            etiqueta="Fecha de ingreso al equipo"
            type="date"
            requerido
            defaultValue={HOY_DEMO}
            max={HOY_DEMO}
            error={errores?.fechaIngreso}
          />
        </div>
      </section>

      <div className="flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-end">
        <BotonEnviar
          textoEnviar="Registrar castillista"
          textoPendiente="Registrando…"
          icono={<UserPlus className="h-4 w-4" aria-hidden="true" />}
          completo
          className="sm:w-auto"
        />
      </div>
    </form>
  );
}
