"use client";

import { useActionState, useState } from "react";
import { ClipboardCheck } from "lucide-react";

import { BotonEnviar } from "@/components/forms/boton-enviar";
import {
  CampoTextarea,
  ResumenErrores,
  ResumenExito,
} from "@/components/forms/campos";
import { AvisoRubricaDemo } from "@/components/ui/aviso";
import { CalificacionBadge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { RESULTADO_INICIAL } from "@/lib/acciones";
import {
  ESCALA_DEMO,
  PONDERACION_TOTAL,
  RUBRICA_DEMO,
  calcularPuntajeTotal,
  rangoPorPuntaje,
} from "@/lib/evaluacion";
import { registrarEvaluacion } from "@/server/actions/evaluaciones";

export interface FormularioEvaluacionProps {
  reporteId: string;
}

function puntajesIniciales(): Record<string, number> {
  const inicial: Record<string, number> = {};
  for (const criterio of RUBRICA_DEMO) inicial[criterio.id] = 80;
  return inicial;
}

/**
 * Formulario de evaluación con vista previa en vivo del puntaje ponderado.
 * Usa la rúbrica demo (no oficial) y envía los puntajes a la Server Action.
 */
export function FormularioEvaluacion({ reporteId }: FormularioEvaluacionProps) {
  const [puntajes, setPuntajes] = useState<Record<string, number>>(
    puntajesIniciales,
  );
  const [state, formAction] = useActionState(
    registrarEvaluacion,
    RESULTADO_INICIAL,
  );

  const detallesPreview = RUBRICA_DEMO.map((criterio) => ({
    ponderacion: criterio.ponderacion,
    puntaje: Math.max(
      0,
      Math.min(100, Math.round(puntajes[criterio.id] ?? 0)),
    ),
  }));
  const puntajeTotal = calcularPuntajeTotal(detallesPreview);
  const rango = rangoPorPuntaje(puntajeTotal);

  function actualizarPuntaje(criterioId: string, valor: number): void {
    const normalizado = Number.isFinite(valor)
      ? Math.max(0, Math.min(100, Math.round(valor)))
      : 0;
    setPuntajes((anterior) => ({ ...anterior, [criterioId]: normalizado }));
  }

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="reporteId" value={reporteId} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_250px]">
        <div className="space-y-4">
          {RUBRICA_DEMO.map((criterio) => {
            const idCampo = `puntaje-${criterio.id}`;
            const valor = puntajes[criterio.id] ?? 0;
            const error = state.errors?.[`puntaje_${criterio.id}`];
            return (
              <div
                key={criterio.id}
                className="rounded-xl border border-line bg-slate-50/40 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <label
                      htmlFor={idCampo}
                      className="block text-sm font-semibold text-navy-950"
                    >
                      {criterio.categoria}
                    </label>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {criterio.descripcion}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center rounded-full bg-navy-100 px-2.5 py-0.5 text-xs font-semibold text-navy-800 ring-1 ring-inset ring-navy-600/20">
                    Ponderación {criterio.ponderacion}%
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-4">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={valor}
                    onChange={(evento) =>
                      actualizarPuntaje(criterio.id, Number(evento.target.value))
                    }
                    aria-label={`Ajustar puntaje de ${criterio.categoria}`}
                    className="h-2 w-full flex-1 cursor-pointer accent-gold-500"
                  />
                  <div className="relative w-20 shrink-0">
                    <input
                      id={idCampo}
                      name={`puntaje-${criterio.id}`}
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      inputMode="numeric"
                      value={valor}
                      onChange={(evento) =>
                        actualizarPuntaje(
                          criterio.id,
                          evento.target.value === ""
                            ? 0
                            : Number(evento.target.value),
                        )
                      }
                      aria-invalid={error ? "true" : undefined}
                      aria-describedby={error ? `${idCampo}-error` : undefined}
                      className="campo text-center font-semibold tabular-nums"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400"
                    >
                      /100
                    </span>
                  </div>
                </div>
                {error ? (
                  <p id={`${idCampo}-error`} className="campo-error" role="alert">
                    {error}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>

        <aside className="rounded-2xl border border-navy-800 bg-navy-950 p-4 text-navy-100 xl:sticky xl:top-24 xl:self-start">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-300">
            Vista previa
          </p>
          <p className="mt-2 text-4xl font-semibold tabular-nums tracking-tight text-white">
            {puntajeTotal}
            <span className="ml-0.5 text-lg font-medium text-navy-300">%</span>
          </p>
          <div className="mt-2">
            <CalificacionBadge
              calificacion={rango.calificacion}
              conEtiqueta
            />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-navy-300">
            {rango.descripcion}
          </p>
          <div className="mt-4">
            <ProgressBar
              valor={puntajeTotal}
              tono="gold"
              etiqueta={`Puntaje previsto: ${puntajeTotal}%`}
            />
          </div>
          <ul className="mt-4 space-y-1.5 border-t border-navy-800 pt-3 text-[11px] text-navy-300">
            {ESCALA_DEMO.map((escala) => (
              <li
                key={escala.calificacion}
                className={
                  escala.calificacion === rango.calificacion
                    ? "flex justify-between gap-2 font-semibold text-gold-200"
                    : "flex justify-between gap-2"
                }
              >
                <span>
                  {escala.calificacion} · {escala.etiqueta}
                </span>
                <span className="tabular-nums">
                  {escala.min}–{escala.max}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] leading-relaxed text-navy-400">
            Ponderación total: {PONDERACION_TOTAL}%. El puntaje se calcula en el
            servidor al registrar la evaluación.
          </p>
        </aside>
      </div>

      <CampoTextarea
        nombre="observaciones"
        etiqueta="Observaciones generales (opcional)"
        rows={3}
        maxLength={1000}
        placeholder="Comentarios para el equipo sobre el desempeño del período."
        error={state.errors?.observaciones}
      />

      <AvisoRubricaDemo />

      {!state.ok && state.message ? (
        <ResumenErrores mensaje={state.message} />
      ) : null}
      {state.ok && state.message ? (
        <ResumenExito mensaje={state.message} />
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-3">
        <p className="text-xs text-slate-500">
          Al registrar la evaluación, el reporte pasa a estado «Aprobado» y
          queda pendiente de publicación.
        </p>
        <BotonEnviar
          textoEnviar="Registrar evaluación"
          textoPendiente="Registrando…"
          icono={<ClipboardCheck className="h-4 w-4" aria-hidden="true" />}
          variante="gold"
        />
      </div>
    </form>
  );
}
