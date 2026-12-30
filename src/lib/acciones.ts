/** Resultado estándar de una Server Action invocada desde useActionState. */
export interface ResultadoAccion {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
}

export const RESULTADO_INICIAL: ResultadoAccion = { ok: false };

/** Resultado de una acción de creación que devuelve el registro creado. */
export type ResultadoCreacion<T> =
  | { ok: true; message: string; item: T }
  | { ok: false; message: string; errors?: Record<string, string> };

/** Primer error por campo a partir de los issues de Zod. */
export function erroresDeCampos(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>,
): Record<string, string> {
  const errores: Record<string, string> = {};
  for (const issue of issues) {
    const campo = String(issue.path[0] ?? "general");
    if (!errores[campo]) errores[campo] = issue.message;
  }
  return errores;
}
