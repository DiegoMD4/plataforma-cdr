import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";

interface BaseCampo {
  nombre: string;
  id?: string;
  etiqueta: string;
  error?: string;
  ayuda?: string;
  requerido?: boolean;
  className?: string;
}

function Etiqueta({
  id,
  etiqueta,
  requerido,
}: {
  id: string;
  etiqueta: string;
  requerido?: boolean;
}) {
  return (
    <label htmlFor={id} className="campo-etiqueta">
      {etiqueta}
      {requerido ? (
        <span className="ml-0.5 text-rose-600" aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  );
}

function AyudaYError({
  id,
  ayuda,
  error,
}: {
  id: string;
  ayuda?: string;
  error?: string;
}) {
  if (error) {
    return (
      <p id={`${id}-error`} className="campo-error" role="alert">
        {error}
      </p>
    );
  }
  if (ayuda) {
    return (
      <p id={`${id}-ayuda`} className="campo-ayuda">
        {ayuda}
      </p>
    );
  }
  return null;
}

export interface CampoTextoProps
  extends BaseCampo,
    Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "id" | "className"> {}

/** Campo de texto con etiqueta, ayuda y error accesibles. */
export function CampoTexto({
  nombre,
  id: idPersonalizado,
  etiqueta,
  error,
  ayuda,
  requerido,
  className,
  ...props
}: CampoTextoProps) {
  const id = idPersonalizado ?? `campo-${nombre}`;
  return (
    <div className={className}>
      <Etiqueta id={id} etiqueta={etiqueta} requerido={requerido} />
      <input
        {...props}
        id={id}
        name={nombre}
        required={requerido}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={
          error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined
        }
        className="campo"
      />
      <AyudaYError id={id} ayuda={ayuda} error={error} />
    </div>
  );
}

export interface OpcionSelect {
  valor: string;
  etiqueta: string;
}

export interface CampoSelectProps
  extends BaseCampo,
    Omit<SelectHTMLAttributes<HTMLSelectElement>, "name" | "id" | "className"> {
  opciones: readonly OpcionSelect[];
  placeholder?: string;
  children?: ReactNode;
}

/** Select con etiqueta, ayuda y error accesibles. */
export function CampoSelect({
  nombre,
  id: idPersonalizado,
  etiqueta,
  error,
  ayuda,
  requerido,
  className,
  opciones,
  placeholder,
  children,
  ...props
}: CampoSelectProps) {
  const id = idPersonalizado ?? `campo-${nombre}`;
  return (
    <div className={className}>
      <Etiqueta id={id} etiqueta={etiqueta} requerido={requerido} />
      <select
        {...props}
        id={id}
        name={nombre}
        required={requerido}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={
          error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined
        }
        className="campo"
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {children ??
          opciones.map((opcion) => (
            <option key={opcion.valor} value={opcion.valor}>
              {opcion.etiqueta}
            </option>
          ))}
      </select>
      <AyudaYError id={id} ayuda={ayuda} error={error} />
    </div>
  );
}

export interface CampoTextareaProps
  extends BaseCampo,
    Omit<
      TextareaHTMLAttributes<HTMLTextAreaElement>,
      "name" | "id" | "className"
    > {}

/** Área de texto con etiqueta, ayuda y error accesibles. */
export function CampoTextarea({
  nombre,
  id: idPersonalizado,
  etiqueta,
  error,
  ayuda,
  requerido,
  className,
  ...props
}: CampoTextareaProps) {
  const id = idPersonalizado ?? `campo-${nombre}`;
  return (
    <div className={className}>
      <Etiqueta id={id} etiqueta={etiqueta} requerido={requerido} />
      <textarea
        {...props}
        id={id}
        name={nombre}
        required={requerido}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={
          error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined
        }
        className="campo min-h-24 resize-y"
      />
      <AyudaYError id={id} ayuda={ayuda} error={error} />
    </div>
  );
}

export interface ResumenErroresProps {
  mensaje?: string;
  className?: string;
}

/** Mensaje general de error de una Server Action (para role="alert"). */
export function ResumenErrores({ mensaje, className }: ResumenErroresProps) {
  if (!mensaje) return null;
  return (
    <p
      role="alert"
      className={cn(
        "rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20",
        className,
      )}
    >
      {mensaje}
    </p>
  );
}

/** Mensaje general de éxito de una Server Action (para role="status"). */
export function ResumenExito({ mensaje, className }: ResumenErroresProps) {
  if (!mensaje) return null;
  return (
    <p
      role="status"
      className={cn(
        "rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800 ring-1 ring-inset ring-emerald-600/20",
        className,
      )}
    >
      {mensaje}
    </p>
  );
}
