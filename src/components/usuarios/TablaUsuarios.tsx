"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import { ActionForm, type ActionFormProps } from "@/components/ui/action-form";
import { Badge } from "@/components/ui/badge";
import { estilosBoton } from "@/components/ui/button";
import { Table, Td, Th } from "@/components/ui/table";
import type { OpcionAmbitoUsuario, Rol, UsuarioAdministrable } from "@/lib/dominio";
import { ETIQUETAS_ROL } from "@/lib/etiquetas";

interface AccionesUsuario {
  actualizar: ActionFormProps["accion"];
  activar: ActionFormProps["accion"];
  eliminarLogicamente: ActionFormProps["accion"];
  borrarDefinitivamente: ActionFormProps["accion"];
}

interface Props {
  usuarios: UsuarioAdministrable[];
  regiones: OpcionAmbitoUsuario[];
  zonas: OpcionAmbitoUsuario[];
  equipos: OpcionAmbitoUsuario[];
  roles: readonly Rol[];
  usuarioActualId: string;
  acciones: AccionesUsuario;
}

function tonoEstado(usuario: UsuarioAdministrable): "green" | "amber" | "slate" | "red" {
  if (usuario.eliminadoLogico) return "red";
  if (usuario.activo) return "green";
  return usuario.rol ? "slate" : "amber";
}

function estadoUsuario(usuario: UsuarioAdministrable): string {
  if (usuario.eliminadoLogico) return "Eliminado lógicamente";
  if (usuario.activo) return "Activo";
  return usuario.rol ? "Inactivo" : "Pendiente de rol";
}

function etiquetaAmbito(usuario: UsuarioAdministrable, regiones: OpcionAmbitoUsuario[], zonas: OpcionAmbitoUsuario[], equipos: OpcionAmbitoUsuario[]) {
  if (usuario.rol === "admin_regional") return regiones.find((item) => item.id === usuario.regionId)?.nombre ?? "Región sin asignar";
  if (usuario.rol === "admin_zonal") return zonas.find((item) => item.id === usuario.zonaId)?.nombre ?? "Zona sin asignar";
  if (usuario.rol === "lider_equipo") return equipos.find((item) => item.id === usuario.equipoId)?.nombre ?? "Equipo sin asignar";
  return usuario.rol ? "Nacional" : "Pendiente";
}

export function TablaUsuarios({ usuarios, regiones, zonas, equipos, roles, usuarioActualId, acciones }: Props) {
  const [usuarioSeleccionadoId, setUsuarioSeleccionadoId] = useState<string | null>(null);
  const [confirmacion, setConfirmacion] = useState<"eliminar" | "borrar" | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const seleccionado = usuarios.find((usuario) => usuario.id === usuarioSeleccionadoId) ?? null;

  useEffect(() => {
    const elemento = dialogo.current;
    if (!elemento) return;
    if (seleccionado && !elemento.open) elemento.showModal();
    if (!seleccionado && elemento.open) elemento.close();
  }, [seleccionado]);

  function abrir(usuario: UsuarioAdministrable) {
    setConfirmacion(null);
    setUsuarioSeleccionadoId(usuario.id);
  }

  function cerrar() {
    setConfirmacion(null);
    setUsuarioSeleccionadoId(null);
  }

  const esMiCuenta = seleccionado?.id === usuarioActualId;

  return (
    <>
      <Table>
          <thead className="bg-slate-50 dark:bg-navy-900/70">
            <tr>
              <Th className="dark:text-navy-300">Usuario</Th>
              <Th className="dark:text-navy-300">Correo</Th>
              <Th className="dark:text-navy-300">Rol</Th>
              <Th className="dark:text-navy-300">Ámbito</Th>
              <Th className="dark:text-navy-300">Estado</Th>
              <Th className="text-right dark:text-navy-300">Acción</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {usuarios.map((usuario) => (
              <tr
                key={usuario.id}
                tabIndex={0}
                onClick={() => abrir(usuario)}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget) return;
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    abrir(usuario);
                  }
                }}
                className="cursor-pointer transition-colors hover:bg-navy-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold-500 dark:hover:bg-navy-900/50"
              >
                <Td className="font-semibold text-navy-950 dark:text-white">{usuario.nombre}</Td>
                <Td className="text-sm text-slate-600 dark:text-navy-200">{usuario.email}</Td>
                <Td className="text-sm text-slate-700 dark:text-navy-100">{usuario.rol ? ETIQUETAS_ROL[usuario.rol] : "Sin asignar"}</Td>
                <Td className="text-sm text-slate-600 dark:text-navy-200">{etiquetaAmbito(usuario, regiones, zonas, equipos)}</Td>
                <Td><Badge tono={tonoEstado(usuario)} punto>{estadoUsuario(usuario)}</Badge></Td>
                <Td className="text-right">
                  <button
                    type="button"
                    onClick={(event) => { event.stopPropagation(); abrir(usuario); }}
                    className="rounded-lg px-3 py-2 text-sm font-semibold text-navy-800 underline decoration-gold-500 underline-offset-4 hover:text-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 dark:text-gold-300 dark:hover:text-gold-200"
                  >
                    Editar
                  </button>
                </Td>
              </tr>
            ))}
          </tbody>
      </Table>

      <dialog
        ref={dialogo}
        onClose={cerrar}
        onClick={(event) => { if (event.target === event.currentTarget) cerrar(); }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-line bg-transparent p-0 text-inherit backdrop:bg-navy-950/70"
        aria-labelledby="usuario-modal-titulo"
      >
        {seleccionado ? (
          <div className="rounded-2xl bg-white p-5 shadow-2xl dark:bg-navy-950 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 id="usuario-modal-titulo" className="truncate text-xl font-semibold text-navy-950 dark:text-white">{seleccionado.nombre}</h2>
                <p className="mt-1 break-all text-sm text-slate-600 dark:text-navy-200">{seleccionado.email}</p>
              </div>
              <button type="button" onClick={cerrar} aria-label="Cerrar ventana" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 dark:text-navy-200 dark:hover:bg-navy-800">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Badge tono={tonoEstado(seleccionado)} punto>{estadoUsuario(seleccionado)}</Badge>
            </div>

            {esMiCuenta ? (
              <p className="mt-5 rounded-xl bg-slate-50 p-3 text-sm text-slate-600 dark:bg-navy-900 dark:text-navy-200">No puedes cambiar tu propio rol ni eliminar tu cuenta desde este módulo.</p>
            ) : (
              <div className="mt-6 space-y-5">
                {seleccionado.eliminadoLogico ? (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                    Esta cuenta está eliminada lógicamente. Puedes editar su rol y reactivarla mientras no se haya borrado definitivamente.
                  </div>
                ) : null}
                <ActionForm accion={acciones.actualizar} textoEnviar="Guardar cambios" textoPendiente="Guardando…" variante="primary" envolverClassName="grid gap-4 sm:grid-cols-2">
                  <input type="hidden" name="usuarioId" value={seleccionado.id} />
                  <div className="sm:col-span-2">
                    <label htmlFor="rol-usuario-modal" className="campo-etiqueta">Rol</label>
                    <select id="rol-usuario-modal" name="rol" defaultValue={seleccionado.rol ?? ""} required className="campo">
                      <option value="" disabled>Seleccionar rol</option>
                      {roles.map((rol) => <option key={rol} value={rol}>{ETIQUETAS_ROL[rol]}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="region-usuario-modal" className="campo-etiqueta">Región</label>
                    <select id="region-usuario-modal" name="regionId" defaultValue={seleccionado.regionId ?? ""} className="campo">
                      <option value="">Sin región</option>
                      {regiones.map((opcion) => <option key={opcion.id} value={opcion.id}>{opcion.nombre}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="zona-usuario-modal" className="campo-etiqueta">Zona</label>
                    <select id="zona-usuario-modal" name="zonaId" defaultValue={seleccionado.zonaId ?? ""} className="campo">
                      <option value="">Sin zona</option>
                      {zonas.map((opcion) => <option key={opcion.id} value={opcion.id}>{opcion.nombre}</option>)}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="equipo-usuario-modal" className="campo-etiqueta">Equipo</label>
                    <select id="equipo-usuario-modal" name="equipoId" defaultValue={seleccionado.equipoId ?? ""} className="campo">
                      <option value="">Sin equipo</option>
                      {equipos.map((opcion) => <option key={opcion.id} value={opcion.id}>{opcion.nombre}</option>)}
                    </select>
                  </div>
                </ActionForm>

                {!seleccionado.activo && seleccionado.rol ? (
                  <ActionForm accion={acciones.activar} textoEnviar="Activar cuenta" textoPendiente="Activando…" variante="secondary" envolverClassName="inline-flex">
                    <input type="hidden" name="usuarioId" value={seleccionado.id} />
                  </ActionForm>
                ) : null}
              </div>
            )}

            {!esMiCuenta ? (
              <div className="mt-6 border-t border-line pt-5">
                {confirmacion ? (
                  <div className="space-y-3 rounded-xl bg-rose-50 p-4 dark:bg-rose-950/40">
                    <p className="text-sm text-rose-800 dark:text-rose-200">
                      {confirmacion === "borrar"
                        ? "¿Deseas eliminar completamente este registro? Esta acción es permanente y no se puede deshacer."
                        : "Primero se marcará la cuenta como eliminada y perderá acceso. Después podrás confirmar su eliminación completa desde aquí. ¿Continuar?"}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <ActionForm
                        accion={confirmacion === "borrar" ? acciones.borrarDefinitivamente : acciones.eliminarLogicamente}
                        textoEnviar={confirmacion === "borrar" ? "Eliminar completamente" : "Eliminar usuario"}
                        textoPendiente="Eliminando…"
                        variante="danger"
                        envolverClassName="inline-flex"
                        onExito={() => setConfirmacion(null)}
                      >
                        <input type="hidden" name="usuarioId" value={seleccionado.id} />
                      </ActionForm>
                      <button
                        type="button"
                        onClick={() => setConfirmacion(null)}
                        autoFocus
                        className={estilosBoton({ variante: "secondary" })}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : seleccionado.eliminadoLogico ? (
                  <button
                    type="button"
                    onClick={() => setConfirmacion("borrar")}
                    className={estilosBoton({ variante: "danger" })}
                  >
                    Eliminar completamente
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmacion("eliminar")}
                    className={estilosBoton({ variante: "danger" })}
                  >
                    Eliminar usuario
                  </button>
                )}
              </div>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </>
  );
}
