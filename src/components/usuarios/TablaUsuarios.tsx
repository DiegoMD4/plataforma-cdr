"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Pencil, Trash2, X } from "lucide-react";

import { ActionForm, type ActionFormProps } from "@/components/ui/action-form";
import { Badge } from "@/components/ui/badge";
import { estilosBoton } from "@/components/ui/button";
import { Table, Td, Th } from "@/components/ui/table";
import type {
  OpcionAmbitoUsuario,
  ResultadoUsuarioEdicion,
  Rol,
  UsuarioAdministrable,
} from "@/lib/dominio";
import { ETIQUETAS_ROL } from "@/lib/etiquetas";
import {
  esEstadoSeleccionable,
  sufijoEstadoOpcion,
} from "@/lib/seleccion";

interface AccionesUsuario {
  actualizar: ActionFormProps["accion"];
  eliminarLogicamente: ActionFormProps["accion"];
  recuperar: (usuarioId: string) => Promise<ResultadoUsuarioEdicion>;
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

function tonoEstado(
  usuario: UsuarioAdministrable,
): "green" | "amber" | "slate" | "red" {
  if (usuario.eliminadoLogico) return "red";
  if (usuario.activo) return "green";
  return usuario.rol ? "slate" : "amber";
}

function estadoUsuario(usuario: UsuarioAdministrable): string {
  if (usuario.eliminadoLogico) return "Cuenta desactivada";
  if (usuario.activo) return "Activo";
  return usuario.rol ? "Inactivo" : "Pendiente de rol";
}

function etiquetaAmbito(
  usuario: UsuarioAdministrable,
  regiones: OpcionAmbitoUsuario[],
  zonas: OpcionAmbitoUsuario[],
  equipos: OpcionAmbitoUsuario[],
) {
  if (usuario.rol === "admin_regional")
    return (
      regiones.find((item) => item.id === usuario.regionId)?.nombre ??
      "Región sin asignar"
    );
  if (usuario.rol === "admin_zonal")
    return (
      zonas.find((item) => item.id === usuario.zonaId)?.nombre ??
      "Zona sin asignar"
    );
  if (usuario.rol === "lider_equipo")
    return (
      equipos.find((item) => item.id === usuario.equipoId)?.nombre ??
      "Equipo sin asignar"
    );
  return usuario.rol ? "Nacional" : "Pendiente";
}

type TipoAmbito = "region" | "zona" | "equipo";

function esOpcionAmbitoOperativa(
  tipo: TipoAmbito,
  opcion: OpcionAmbitoUsuario,
): boolean {
  if (tipo === "region") return esEstadoSeleccionable(opcion.estado);
  if (tipo === "zona") {
    return opcion.estado === "activa" && opcion.estadoRegion === "activa";
  }
  return (
    esEstadoSeleccionable(opcion.estado) &&
    opcion.estadoIglesia === "activa" &&
    opcion.estadoZona === "activa" &&
    opcion.estadoRegion === "activa"
  );
}

function sufijoOpcionAmbito(
  tipo: TipoAmbito,
  opcion: OpcionAmbitoUsuario,
): string {
  const base = sufijoEstadoOpcion(opcion.estado);
  if (tipo === "zona" && opcion.estado === "activa" && opcion.estadoRegion !== "activa") {
    return " (región inactiva)";
  }
  if (tipo === "equipo") {
    if (opcion.estadoIglesia !== "activa") return `${base} (iglesia inactiva)`;
    if (opcion.estadoZona !== "activa") return `${base} (zona inactiva)`;
    if (opcion.estadoRegion !== "activa") return `${base} (región inactiva)`;
  }
  return base;
}

function opcionesAmbito(
  opciones: readonly OpcionAmbitoUsuario[],
  actualId: string,
  tipo: TipoAmbito,
) {
  return opciones
    .filter(
      (opcion) =>
        esOpcionAmbitoOperativa(tipo, opcion) || opcion.id === actualId,
    )
    .map((opcion) => ({
      id: opcion.id,
      etiqueta: `${opcion.nombre}${sufijoOpcionAmbito(tipo, opcion)}`,
    }));
}

function esValorNoSeleccionable(
  opciones: readonly OpcionAmbitoUsuario[],
  actualId: string,
  tipo: TipoAmbito,
): boolean {
  return opciones.some(
    (opcion) =>
      opcion.id === actualId && !esOpcionAmbitoOperativa(tipo, opcion),
  );
}

const BOTON_ACCION =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40";
const BOTON_EDITAR = `${BOTON_ACCION} text-navy-800 hover:bg-navy-50 hover:text-navy-950`;
const BOTON_ELIMINAR = `${BOTON_ACCION} text-rose-600 hover:bg-rose-50 hover:text-rose-700`;

interface FormularioEdicionUsuarioProps {
  usuario: UsuarioAdministrable;
  roles: readonly Rol[];
  regiones: OpcionAmbitoUsuario[];
  zonas: OpcionAmbitoUsuario[];
  equipos: OpcionAmbitoUsuario[];
  accion: ActionFormProps["accion"];
  onGuardado: () => void;
}

function FormularioEdicionUsuario({
  usuario,
  roles,
  regiones,
  zonas,
  equipos,
  accion,
  onGuardado,
}: FormularioEdicionUsuarioProps) {
  const [rol, setRol] = useState<Rol | "">(usuario.rol ?? "");
  const [regionId, setRegionId] = useState(usuario.regionId ?? "");
  const [zonaId, setZonaId] = useState(usuario.zonaId ?? "");
  const [equipoId, setEquipoId] = useState(usuario.equipoId ?? "");

  const requiereRegion = rol === "admin_regional";
  const requiereZona = rol === "admin_zonal";
  const requiereEquipo = rol === "lider_equipo";
  const alcanceNacional =
    rol === "admin_nacional" || rol === "supervisor_nacional";
  const esCuentaPendiente = !usuario.rol && !usuario.eliminadoLogico;
  const requiereActivacionManual = !usuario.activo && !esCuentaPendiente;

  const opcionesRegiones = opcionesAmbito(regiones, regionId, "region");
  const opcionesZonas = opcionesAmbito(zonas, zonaId, "zona");
  const opcionesEquipos = opcionesAmbito(equipos, equipoId, "equipo");
  const regionActualNoSeleccionable = esValorNoSeleccionable(
    regiones,
    regionId,
    "region",
  );
  const zonaActualNoSeleccionable = esValorNoSeleccionable(
    zonas,
    zonaId,
    "zona",
  );
  const equipoActualNoSeleccionable = esValorNoSeleccionable(
    equipos,
    equipoId,
    "equipo",
  );
  const ayudaValorActual =
    "El ámbito actual no está activo o depende de una estructura inactiva. Se conserva mientras no lo cambies; para cambiarlo elige una opción disponible.";

  return (
    <ActionForm
      accion={accion}
      textoEnviar={
        esCuentaPendiente ? "Guardar y activar cuenta" : "Guardar cambios"
      }
      textoPendiente={
        esCuentaPendiente ? "Guardando y activando…" : "Guardando…"
      }
      variante={usuario.activo || esCuentaPendiente ? "primary" : "secondary"}
      envolverClassName="grid-cols-1 gap-4 sm:grid-cols-2"
      conservarCampos
      onExito={onGuardado}
      botonSecundario={
        requiereActivacionManual
          ? {
              textoEnviar: usuario.eliminadoLogico
                ? "Reactivar cuenta"
                : "Activar cuenta",
              textoPendiente: "Activando…",
              valor: "activar",
              variante: "primary",
            }
          : undefined
      }
    >
      <input type="hidden" name="usuarioId" value={usuario.id} />
      <div className="sm:col-span-2">
        <label htmlFor="rol-usuario-modal" className="campo-etiqueta">
          Rol
        </label>
        <select
          id="rol-usuario-modal"
          name="rol"
          value={rol}
          onChange={(event) => setRol(event.target.value as Rol | "")}
          required
          className="campo"
        >
          <option value="" disabled>
            Seleccionar rol
          </option>
          {roles.map((opcionRol) => (
            <option key={opcionRol} value={opcionRol}>
              {ETIQUETAS_ROL[opcionRol]}
            </option>
          ))}
        </select>
      </div>
      {requiereRegion ? (
        <div className="sm:col-span-2">
          <label htmlFor="region-usuario-modal" className="campo-etiqueta">
            Región
          </label>
          <select
            id="region-usuario-modal"
            name="regionId"
            value={regionId}
            onChange={(event) => setRegionId(event.target.value)}
            required
            className="campo"
          >
            <option value="">Seleccionar región</option>
            {opcionesRegiones.map((opcion) => (
              <option key={opcion.id} value={opcion.id}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
          {regionActualNoSeleccionable ? (
            <p className="campo-ayuda">{ayudaValorActual}</p>
          ) : null}
        </div>
      ) : null}
      {requiereZona ? (
        <div className="sm:col-span-2">
          <label htmlFor="zona-usuario-modal" className="campo-etiqueta">
            Zona
          </label>
          <select
            id="zona-usuario-modal"
            name="zonaId"
            value={zonaId}
            onChange={(event) => setZonaId(event.target.value)}
            required
            className="campo"
          >
            <option value="">Seleccionar zona</option>
            {opcionesZonas.map((opcion) => (
              <option key={opcion.id} value={opcion.id}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
          {zonaActualNoSeleccionable ? (
            <p className="campo-ayuda">{ayudaValorActual}</p>
          ) : null}
        </div>
      ) : null}
      {requiereEquipo ? (
        <div className="sm:col-span-2">
          <label htmlFor="equipo-usuario-modal" className="campo-etiqueta">
            Equipo
          </label>
          <select
            id="equipo-usuario-modal"
            name="equipoId"
            value={equipoId}
            onChange={(event) => setEquipoId(event.target.value)}
            required
            className="campo"
          >
            <option value="">Seleccionar equipo</option>
            {opcionesEquipos.map((opcion) => (
              <option key={opcion.id} value={opcion.id}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
          {equipoActualNoSeleccionable ? (
            <p className="campo-ayuda">{ayudaValorActual}</p>
          ) : null}
        </div>
      ) : null}
      {alcanceNacional ? (
        <p className="campo-ayuda sm:col-span-2">
          Este rol tiene alcance nacional y no requiere región, zona ni equipo.
        </p>
      ) : null}
    </ActionForm>
  );
}

export function TablaUsuarios({
  usuarios,
  regiones,
  zonas,
  equipos,
  roles,
  usuarioActualId,
  acciones,
}: Props) {
  const [usuarioEdicionId, setUsuarioEdicionId] = useState<string | null>(null);
  const [usuarioRecuperado, setUsuarioRecuperado] =
    useState<UsuarioAdministrable | null>(null);
  const [cargandoEdicion, setCargandoEdicion] = useState(false);
  const [errorEdicion, setErrorEdicion] = useState<string | null>(null);
  const [usuarioEliminarId, setUsuarioEliminarId] = useState<string | null>(
    null,
  );
  const dialogoEdicion = useRef<HTMLDialogElement>(null);
  const dialogoEliminar = useRef<HTMLDialogElement>(null);
  const botonCancelarEliminar = useRef<HTMLButtonElement>(null);
  const solicitudEdicionRef = useRef(0);
  const recuperarRef = useRef(acciones.recuperar);

  useEffect(() => {
    recuperarRef.current = acciones.recuperar;
  });

  const usuarioBase =
    usuarios.find((usuario) => usuario.id === usuarioEdicionId) ?? null;
  const usuarioEdicion =
    (usuarioRecuperado?.id === usuarioEdicionId ? usuarioRecuperado : null) ??
    usuarioBase;
  const usuarioEliminar =
    usuarios.find((usuario) => usuario.id === usuarioEliminarId) ?? null;

  useEffect(() => {
    if (!usuarioEdicionId) return;
    let cancelado = false;
    void recuperarRef
      .current(usuarioEdicionId)
      .then((resultado) => {
        if (cancelado) return;
        if (resultado.ok) setUsuarioRecuperado(resultado.usuario);
        else setErrorEdicion(resultado.message);
      })
      .catch(() => {
        if (!cancelado) {
          setErrorEdicion(
            "No se pudo recuperar la información del usuario.",
          );
        }
      })
      .finally(() => {
        if (!cancelado) setCargandoEdicion(false);
      });
    return () => {
      cancelado = true;
    };
  }, [usuarioEdicionId]);

  useEffect(() => {
    const elemento = dialogoEdicion.current;
    if (!elemento) return;
    if (usuarioEdicion && !elemento.open) elemento.showModal();
    if (!usuarioEdicion && elemento.open) elemento.close();
  }, [usuarioEdicion]);

  useEffect(() => {
    const elemento = dialogoEliminar.current;
    if (!elemento) return;
    if (usuarioEliminar && !elemento.open) {
      elemento.showModal();
      botonCancelarEliminar.current?.focus();
    }
    if (!usuarioEliminar && elemento.open) elemento.close();
  }, [usuarioEliminar]);

  function abrirEdicion(usuario: UsuarioAdministrable) {
    solicitudEdicionRef.current += 1;
    setUsuarioRecuperado(null);
    setCargandoEdicion(true);
    setErrorEdicion(null);
    setUsuarioEdicionId(usuario.id);
  }

  function cerrarEdicion() {
    solicitudEdicionRef.current += 1;
    setUsuarioEdicionId(null);
    setUsuarioRecuperado(null);
    setCargandoEdicion(false);
    setErrorEdicion(null);
  }

  function refrescarUsuarioEdicion() {
    const id = usuarioEdicionId;
    if (!id) return;
    const solicitud = solicitudEdicionRef.current;
    void recuperarRef
      .current(id)
      .then((resultado) => {
        if (solicitud !== solicitudEdicionRef.current) return;
        if (resultado.ok) {
          setUsuarioRecuperado(resultado.usuario);
          setErrorEdicion(null);
        }
      })
      .catch(() => {});
  }

  function abrirEliminar(usuario: UsuarioAdministrable) {
    setUsuarioEliminarId(usuario.id);
  }

  function cerrarEliminar() {
    setUsuarioEliminarId(null);
  }

  const esMiCuentaEdicion = usuarioEdicion?.id === usuarioActualId;

  return (
    <>
      <Table>
        <thead className="bg-slate-50 dark:bg-navy-900/70">
          <tr>
            <Th className="dark:text-navy-300">Usuario</Th>
            <Th className="dark:text-navy-300">Correo</Th>
            <Th className="dark:text-navy-300">Rol</Th>
            <Th className="dark:text-navy-300">Ámbito</Th>
            <Th className="dark:text-navy-300" />
            <Th className="text-right dark:text-navy-300">Acciones</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {usuarios.map((usuario) => {
            const esMiCuenta = usuario.id === usuarioActualId;
            const puedeEliminar = !esMiCuenta && !usuario.eliminadoLogico;
            const etiquetaEliminar = usuario.eliminadoLogico
              ? "La cuenta ya está eliminada"
              : esMiCuenta
                ? "No puedes eliminar tu propia cuenta"
                : `Desactivar a ${usuario.nombre}`;

            return (
              <tr
                key={usuario.id}
                tabIndex={0}
                onClick={() => abrirEdicion(usuario)}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget) return;
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    abrirEdicion(usuario);
                  }
                }}
                className="cursor-pointer transition-colors hover:bg-navy-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold-500 dark:hover:bg-navy-900/50"
              >
                <Td className="font-semibold text-navy-950 dark:text-white">
                  {usuario.nombre}
                </Td>
                <Td className="text-sm text-slate-600 dark:text-navy-200">
                  {usuario.email}
                </Td>
                <Td className="text-sm text-slate-700 dark:text-navy-100">
                  {usuario.rol ? ETIQUETAS_ROL[usuario.rol] : "Sin asignar"}
                </Td>
                <Td className="text-sm text-slate-600 dark:text-navy-200">
                  {etiquetaAmbito(usuario, regiones, zonas, equipos)}
                </Td>
                <Td>
                  {usuario.eliminadoLogico ? (
                    <Badge tono="red" punto>
                      {estadoUsuario(usuario)}
                    </Badge>
                  ) : null}
                </Td>
                <Td className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      aria-label={`Editar a ${usuario.nombre}`}
                      title="Editar"
                      onClick={(event) => {
                        event.stopPropagation();
                        abrirEdicion(usuario);
                      }}
                      className={BOTON_EDITAR}
                    >
                      <Pencil
                        className="h-[18px] w-[18px]"
                        aria-hidden="true"
                      />
                    </button>
                    <button
                      type="button"
                      disabled={!puedeEliminar}
                      aria-label={etiquetaEliminar}
                      title={etiquetaEliminar}
                      onClick={(event) => {
                        event.stopPropagation();
                        if (puedeEliminar) abrirEliminar(usuario);
                      }}
                      className={BOTON_ELIMINAR}
                    >
                      <Trash2
                        className="h-[18px] w-[18px]"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>

      <dialog
        ref={dialogoEdicion}
        onClose={cerrarEdicion}
        onCancel={(event) => {
          event.preventDefault();
          cerrarEdicion();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) cerrarEdicion();
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-line bg-transparent p-0 text-inherit backdrop:bg-navy-950/70"
        aria-labelledby="usuario-modal-titulo"
      >
        {usuarioEdicion ? (
          <div
            key={usuarioEdicion.id}
            className="rounded-2xl bg-white p-5 shadow-2xl dark:bg-navy-950 sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2
                  id="usuario-modal-titulo"
                  className="truncate text-xl font-semibold text-navy-950 dark:text-white"
                >
                  {usuarioEdicion.nombre}
                </h2>
                <p className="mt-1 break-all text-sm text-slate-600 dark:text-navy-200">
                  {usuarioEdicion.email}
                </p>
              </div>
              <button
                type="button"
                onClick={cerrarEdicion}
                aria-label="Cerrar ventana"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 dark:text-navy-200 dark:hover:bg-navy-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Badge tono={tonoEstado(usuarioEdicion)} punto>
                {estadoUsuario(usuarioEdicion)}
              </Badge>
            </div>

            {cargandoEdicion ? (
              <p
                role="status"
                className="mt-6 flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:bg-navy-900 dark:text-navy-200"
              >
                <LoaderCircle
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
                Recuperando la información del usuario…
              </p>
            ) : esMiCuentaEdicion ? (
              <p className="mt-5 rounded-xl bg-slate-50 p-3 text-sm text-slate-600 dark:bg-navy-900 dark:text-navy-200">
                No puedes cambiar tu propio rol ni eliminar tu cuenta desde este
                módulo.
              </p>
            ) : (
              <div className="mt-6 space-y-5">
                {errorEdicion ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
                  >
                    {errorEdicion}
                  </div>
                ) : null}
                {usuarioEdicion.eliminadoLogico ? (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                    Esta cuenta está desactivada. Asigna su rol y ámbito y usa
                    «Reactivar cuenta» para restaurar el acceso.
                  </div>
                ) : null}
                <FormularioEdicionUsuario
                  usuario={usuarioEdicion}
                  roles={roles}
                  regiones={regiones}
                  zonas={zonas}
                  equipos={equipos}
                  accion={acciones.actualizar}
                  onGuardado={refrescarUsuarioEdicion}
                />
              </div>
            )}
          </div>
        ) : null}
      </dialog>

      <dialog
        ref={dialogoEliminar}
        onClose={cerrarEliminar}
        onCancel={(event) => {
          event.preventDefault();
          cerrarEliminar();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) cerrarEliminar();
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-line bg-transparent p-0 text-inherit backdrop:bg-navy-950/70"
        aria-labelledby="usuario-eliminar-titulo"
      >
        {usuarioEliminar ? (
          <div
            key={usuarioEliminar.id}
            className="rounded-2xl bg-white p-5 shadow-2xl dark:bg-navy-950 sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2
                  id="usuario-eliminar-titulo"
                  className="text-xl font-semibold text-navy-950 dark:text-white"
                >
                  Desactivar usuario
                </h2>
                <p className="mt-1 break-all text-sm text-slate-600 dark:text-navy-200">
                  {usuarioEliminar.nombre} · {usuarioEliminar.email}
                </p>
              </div>
              <button
                type="button"
                onClick={cerrarEliminar}
                aria-label="Cerrar ventana"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 dark:text-navy-200 dark:hover:bg-navy-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-4 text-sm text-slate-600 dark:text-navy-200">
              La cuenta se marcará como desactivada y perderá el acceso. Podrás
              reactivarla más adelante desde su edición.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <ActionForm
                accion={acciones.eliminarLogicamente}
                textoEnviar="Desactivar usuario"
                textoPendiente="Desactivando"
                variante="danger"
                envolverClassName="inline-flex"
                onExito={cerrarEliminar}
                ocultarExito
              >
                <input
                  type="hidden"
                  name="usuarioId"
                  value={usuarioEliminar.id}
                />
              </ActionForm>
              <button
                ref={botonCancelarEliminar}
                type="button"
                onClick={cerrarEliminar}
                className={estilosBoton({ variante: "secondary" })}
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
