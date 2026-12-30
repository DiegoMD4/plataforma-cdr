"use client";

import {
  useMemo,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, LoaderCircle } from "lucide-react";

import {
  CampoSelect,
  CampoTexto,
  CampoTextarea,
  ResumenErrores,
  ResumenExito,
} from "@/components/forms/campos";
import { estilosBoton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { Region, Zona, ZonaGestion } from "@/lib/dominio";
import { esEstadoSeleccionable, motivoNoOperativo } from "@/lib/seleccion";
import {
  crearIglesia,
  crearRegion,
  crearZona,
} from "@/server/actions/organizacion";

type PanelId = "region" | "zona" | "iglesia";

interface MensajeFormulario {
  tipo: "exito" | "error";
  texto: string;
}

function PanelDespegable({
  id,
  titulo,
  descripcion,
  abierto,
  onAlternar,
  children,
}: {
  id: PanelId;
  titulo: string;
  descripcion?: string;
  abierto: boolean;
  onAlternar: () => void;
  children: ReactNode;
}) {
  const botonId = `creacion-${id}-boton`;
  const panelId = `creacion-${id}-panel`;

  return (
    <Card>
      <h2>
        <button
          type="button"
          id={botonId}
          aria-expanded={abierto}
          aria-controls={panelId}
          onClick={onAlternar}
          className="flex w-full items-start justify-between gap-4 rounded-2xl p-5 text-left hover:bg-navy-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold-400"
        >
          <span className="min-w-0">
            <span className="block text-base font-semibold text-navy-950">
              {titulo}
            </span>
            <span className="mt-1 block text-sm text-slate-500">
              {descripcion}
            </span>
          </span>
          <ChevronDown
            className={cn(
              "mt-0.5 h-5 w-5 shrink-0 text-slate-500 transition-transform",
              abierto && "rotate-180",
            )}
            aria-hidden="true"
          />
        </button>
      </h2>
      <div
        id={panelId}
        role="region"
        aria-labelledby={botonId}
        hidden={!abierto}
        className="border-t border-line px-5 pb-5 pt-4"
      >
        {children}
      </div>
    </Card>
  );
}

function MensajeEstado({
  mensaje,
}: {
  mensaje: MensajeFormulario | null;
}) {
  if (!mensaje) return null;
  return mensaje.tipo === "exito" ? (
    <ResumenExito mensaje={mensaje.texto} />
  ) : (
    <ResumenErrores mensaje={mensaje.texto} />
  );
}

function BotonCrear({
  pendiente,
  textoEnviar,
  textoPendiente,
}: {
  pendiente: boolean;
  textoEnviar: string;
  textoPendiente: string;
}) {
  return (
    <button
      type="submit"
      disabled={pendiente}
      aria-busy={pendiente}
      className={estilosBoton({ variante: "primary" })}
    >
      {pendiente ? (
        <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : null}
      <span>{pendiente ? textoPendiente : textoEnviar}</span>
    </button>
  );
}

function FormularioRegion({
  onCreada,
}: {
  onCreada: (region: Region) => void;
}) {
  const [campos, setCampos] = useState({
    codigo: "",
    nombre: "",
    descripcion: "",
    responsable: "",
  });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState<MensajeFormulario | null>(null);
  const [pendiente, startTransition] = useTransition();

  function cambiar(campo: keyof typeof campos, valor: string) {
    setCampos((actual) => ({ ...actual, [campo]: valor }));
    setErrores((actual) => {
      if (!actual[campo]) return actual;
      const siguiente = { ...actual };
      delete siguiente[campo];
      return siguiente;
    });
    if (mensaje) setMensaje(null);
  }

  function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData();
    formData.set("codigo", campos.codigo);
    formData.set("nombre", campos.nombre);
    formData.set("descripcion", campos.descripcion);
    formData.set("responsable", campos.responsable);
    startTransition(async () => {
      const resultado = await crearRegion(formData);
      if (resultado.ok) {
        setCampos({
          codigo: "",
          nombre: "",
          descripcion: "",
          responsable: "",
        });
        setErrores({});
        setMensaje({ tipo: "exito", texto: resultado.message });
        onCreada(resultado.item);
      } else {
        setMensaje({ tipo: "error", texto: resultado.message });
        setErrores(resultado.errors ?? {});
      }
    });
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <CampoTexto
          id="crear-region-codigo"
          nombre="codigo"
          etiqueta="Código"
          requerido
          maxLength={30}
          autoComplete="off"
          ayuda="Ejemplo: REG-NOR"
          value={campos.codigo}
          onChange={(event) => cambiar("codigo", event.target.value)}
          error={errores.codigo}
          disabled={pendiente}
        />
        <CampoTexto
          id="crear-region-nombre"
          nombre="nombre"
          etiqueta="Nombre"
          requerido
          maxLength={120}
          autoComplete="off"
          value={campos.nombre}
          onChange={(event) => cambiar("nombre", event.target.value)}
          error={errores.nombre}
          disabled={pendiente}
        />
        <CampoTextarea
          id="crear-region-descripcion"
          nombre="descripcion"
          etiqueta="Descripción"
          maxLength={500}
          value={campos.descripcion}
          onChange={(event) => cambiar("descripcion", event.target.value)}
          error={errores.descripcion}
          disabled={pendiente}
          className="md:col-span-2"
        />
        <CampoTexto
          id="crear-region-responsable"
          nombre="responsable"
          etiqueta="Responsable"
          maxLength={200}
          autoComplete="off"
          value={campos.responsable}
          onChange={(event) => cambiar("responsable", event.target.value)}
          error={errores.responsable}
          disabled={pendiente}
          className="md:col-span-2"
        />
      </div>
      <MensajeEstado mensaje={mensaje} />
      <BotonCrear
        pendiente={pendiente}
        textoEnviar="Crear región"
        textoPendiente="Creando…"
      />
    </form>
  );
}

function FormularioZona({
  regiones,
  onCreada,
}: {
  regiones: readonly Region[];
  onCreada: (zona: Zona) => void;
}) {
  const [campos, setCampos] = useState({
    regionId: "",
    codigo: "",
    nombre: "",
    descripcion: "",
    responsable: "",
  });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState<MensajeFormulario | null>(null);
  const [pendiente, startTransition] = useTransition();

  function cambiar(campo: keyof typeof campos, valor: string) {
    setCampos((actual) => ({ ...actual, [campo]: valor }));
    setErrores((actual) => {
      if (!actual[campo]) return actual;
      const siguiente = { ...actual };
      delete siguiente[campo];
      return siguiente;
    });
    if (mensaje) setMensaje(null);
  }

  function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData();
    formData.set("regionId", campos.regionId);
    formData.set("codigo", campos.codigo);
    formData.set("nombre", campos.nombre);
    formData.set("descripcion", campos.descripcion);
    formData.set("responsable", campos.responsable);
    startTransition(async () => {
      const resultado = await crearZona(formData);
      if (resultado.ok) {
        setCampos({
          regionId: "",
          codigo: "",
          nombre: "",
          descripcion: "",
          responsable: "",
        });
        setErrores({});
        setMensaje({ tipo: "exito", texto: resultado.message });
        onCreada(resultado.item);
      } else {
        setMensaje({ tipo: "error", texto: resultado.message });
        setErrores(resultado.errors ?? {});
      }
    });
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <CampoSelect
          id="crear-zona-region"
          nombre="regionId"
          etiqueta="Región"
          requerido
          placeholder="Selecciona una región"
          opciones={regiones.map((region) => ({
            valor: region.id,
            etiqueta: region.nombre,
          }))}
          value={campos.regionId}
          onChange={(event) => cambiar("regionId", event.target.value)}
          error={errores.regionId}
          disabled={pendiente}
          className="md:col-span-2"
        />
        <CampoTexto
          id="crear-zona-codigo"
          nombre="codigo"
          etiqueta="Código"
          requerido
          maxLength={30}
          autoComplete="off"
          ayuda="Ejemplo: ZON-SPS"
          value={campos.codigo}
          onChange={(event) => cambiar("codigo", event.target.value)}
          error={errores.codigo}
          disabled={pendiente}
        />
        <CampoTexto
          id="crear-zona-nombre"
          nombre="nombre"
          etiqueta="Nombre"
          requerido
          maxLength={120}
          autoComplete="off"
          value={campos.nombre}
          onChange={(event) => cambiar("nombre", event.target.value)}
          error={errores.nombre}
          disabled={pendiente}
        />
        <CampoTextarea
          id="crear-zona-descripcion"
          nombre="descripcion"
          etiqueta="Descripción"
          maxLength={500}
          value={campos.descripcion}
          onChange={(event) => cambiar("descripcion", event.target.value)}
          error={errores.descripcion}
          disabled={pendiente}
          className="md:col-span-2"
        />
        <CampoTexto
          id="crear-zona-responsable"
          nombre="responsable"
          etiqueta="Responsable"
          maxLength={200}
          autoComplete="off"
          value={campos.responsable}
          onChange={(event) => cambiar("responsable", event.target.value)}
          error={errores.responsable}
          disabled={pendiente}
          className="md:col-span-2"
        />
      </div>
      <MensajeEstado mensaje={mensaje} />
      <BotonCrear
        pendiente={pendiente}
        textoEnviar="Crear zona"
        textoPendiente="Creando…"
      />
    </form>
  );
}

function FormularioIglesia({
  zonas,
  onCreada,
}: {
  zonas: readonly ZonaGestion[];
  onCreada: () => void;
}) {
  const [campos, setCampos] = useState({
    zonaId: "",
    codigo: "",
    nombre: "",
    municipio: "",
    departamento: "",
    direccion: "",
    pastor: "",
    telefono: "",
    email: "",
  });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState<MensajeFormulario | null>(null);
  const [pendiente, startTransition] = useTransition();

  function cambiar(campo: keyof typeof campos, valor: string) {
    setCampos((actual) => ({ ...actual, [campo]: valor }));
    setErrores((actual) => {
      if (!actual[campo]) return actual;
      const siguiente = { ...actual };
      delete siguiente[campo];
      return siguiente;
    });
    if (mensaje) setMensaje(null);
  }

  function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData();
    formData.set("zonaId", campos.zonaId);
    formData.set("codigo", campos.codigo);
    formData.set("nombre", campos.nombre);
    formData.set("municipio", campos.municipio);
    formData.set("departamento", campos.departamento);
    formData.set("direccion", campos.direccion);
    formData.set("pastor", campos.pastor);
    formData.set("telefono", campos.telefono);
    formData.set("email", campos.email);
    startTransition(async () => {
      const resultado = await crearIglesia(formData);
      if (resultado.ok) {
        setCampos({
          zonaId: "",
          codigo: "",
          nombre: "",
          municipio: "",
          departamento: "",
          direccion: "",
          pastor: "",
          telefono: "",
          email: "",
        });
        setErrores({});
        setMensaje({ tipo: "exito", texto: resultado.message });
        onCreada();
      } else {
        setMensaje({ tipo: "error", texto: resultado.message });
        setErrores(resultado.errors ?? {});
      }
    });
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <CampoSelect
          id="crear-iglesia-zona"
          nombre="zonaId"
          etiqueta="Zona"
          requerido
          placeholder="Selecciona una zona"
          opciones={zonas.map((zona) => ({
            valor: zona.id,
            etiqueta: `${zona.nombre} · ${zona.regionNombre}`,
          }))}
          value={campos.zonaId}
          onChange={(event) => cambiar("zonaId", event.target.value)}
          error={errores.zonaId}
          disabled={pendiente}
          className="md:col-span-2"
        />
        <CampoTexto
          id="crear-iglesia-codigo"
          nombre="codigo"
          etiqueta="Código"
          requerido
          maxLength={30}
          autoComplete="off"
          ayuda="Ejemplo: IG-SPS-01"
          value={campos.codigo}
          onChange={(event) => cambiar("codigo", event.target.value)}
          error={errores.codigo}
          disabled={pendiente}
        />
        <CampoTexto
          id="crear-iglesia-nombre"
          nombre="nombre"
          etiqueta="Nombre"
          requerido
          maxLength={160}
          autoComplete="off"
          value={campos.nombre}
          onChange={(event) => cambiar("nombre", event.target.value)}
          error={errores.nombre}
          disabled={pendiente}
        />
        <CampoTexto
          id="crear-iglesia-municipio"
          nombre="municipio"
          etiqueta="Municipio"
          maxLength={100}
          autoComplete="off"
          value={campos.municipio}
          onChange={(event) => cambiar("municipio", event.target.value)}
          error={errores.municipio}
          disabled={pendiente}
        />
        <CampoTexto
          id="crear-iglesia-departamento"
          nombre="departamento"
          etiqueta="Departamento"
          maxLength={100}
          autoComplete="off"
          value={campos.departamento}
          onChange={(event) => cambiar("departamento", event.target.value)}
          error={errores.departamento}
          disabled={pendiente}
        />
        <CampoTexto
          id="crear-iglesia-direccion"
          nombre="direccion"
          etiqueta="Dirección"
          maxLength={500}
          autoComplete="off"
          value={campos.direccion}
          onChange={(event) => cambiar("direccion", event.target.value)}
          error={errores.direccion}
          disabled={pendiente}
          className="md:col-span-2"
        />
        <CampoTexto
          id="crear-iglesia-pastor"
          nombre="pastor"
          etiqueta="Pastor/a"
          maxLength={200}
          autoComplete="off"
          value={campos.pastor}
          onChange={(event) => cambiar("pastor", event.target.value)}
          error={errores.pastor}
          disabled={pendiente}
        />
        <CampoTexto
          id="crear-iglesia-telefono"
          nombre="telefono"
          etiqueta="Teléfono"
          type="tel"
          maxLength={30}
          autoComplete="off"
          value={campos.telefono}
          onChange={(event) => cambiar("telefono", event.target.value)}
          error={errores.telefono}
          disabled={pendiente}
        />
        <CampoTexto
          id="crear-iglesia-email"
          nombre="email"
          etiqueta="Correo electrónico"
          type="email"
          maxLength={254}
          autoComplete="off"
          value={campos.email}
          onChange={(event) => cambiar("email", event.target.value)}
          error={errores.email}
          disabled={pendiente}
          className="md:col-span-2"
        />
      </div>
      <MensajeEstado mensaje={mensaje} />
      <BotonCrear
        pendiente={pendiente}
        textoEnviar="Crear iglesia"
        textoPendiente="Creando…"
      />
    </form>
  );
}

export function CreacionEstructura({
  regiones,
  zonas,
}: {
  regiones: readonly Region[];
  zonas: readonly ZonaGestion[];
}) {
  const router = useRouter();
  const [abiertos, setAbiertos] = useState<Record<PanelId, boolean>>({
    region: false,
    zona: false,
    iglesia: false,
  });
  const [regionesCreadas, setRegionesCreadas] = useState<Region[]>([]);
  const [zonasCreadas, setZonasCreadas] = useState<ZonaGestion[]>([]);

  const regionesVisibles = useMemo(() => {
    const ids = new Set(regiones.map((region) => region.id));
    const nuevas = regionesCreadas.filter((region) => !ids.has(region.id));
    return [...regiones, ...nuevas].sort((a, b) =>
      a.nombre.localeCompare(b.nombre, "es"),
    );
  }, [regiones, regionesCreadas]);

  const zonasVisibles = useMemo(() => {
    const ids = new Set(zonas.map((zona) => zona.id));
    const nuevas = zonasCreadas.filter((zona) => !ids.has(zona.id));
    return [...zonas, ...nuevas].sort((a, b) =>
      a.nombre.localeCompare(b.nombre, "es"),
    );
  }, [zonas, zonasCreadas]);

  const regionesActivas = useMemo(
    () => regionesVisibles.filter((region) => esEstadoSeleccionable(region.estado)),
    [regionesVisibles],
  );
  const zonasActivas = useMemo(
    () =>
      zonasVisibles.filter(
        (zona) =>
          motivoNoOperativo({
            zona: zona.estado,
            region: zona.estadoRegion,
          }) === null,
      ),
    [zonasVisibles],
  );

  function alternar(id: PanelId) {
    setAbiertos((actual) => ({ ...actual, [id]: !actual[id] }));
  }

  function alCrearRegion(region: Region) {
    setRegionesCreadas((actual) =>
      actual.some((item) => item.id === region.id)
        ? actual
        : [...actual, region],
    );
    router.refresh();
  }

  function alCrearZona(zona: Zona) {
    const region = regionesVisibles.find((item) => item.id === zona.regionId);
    const zonaGestion: ZonaGestion = {
      ...zona,
      regionNombre: region?.nombre ?? "",
      estadoRegion: region?.estado ?? "inactiva",
    };
    setZonasCreadas((actual) =>
      actual.some((item) => item.id === zonaGestion.id)
        ? actual
        : [...actual, zonaGestion],
    );
    router.refresh();
  }

  function alCrearIglesia() {
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <PanelDespegable
        id="region"
        titulo="Nueva región"
/*         descripcion="Nivel nacional" */
        abierto={abiertos.region}
        onAlternar={() => alternar("region")}
      >
        <FormularioRegion onCreada={alCrearRegion} />
      </PanelDespegable>

      <PanelDespegable
        id="zona"
        titulo="Nueva zona"
   /*      descripcion="Dentro de una región activa" */
        abierto={abiertos.zona}
        onAlternar={() => alternar("zona")}
      >
        {regionesActivas.length ? (
          <FormularioZona
            regiones={regionesActivas}
            onCreada={alCrearZona}
          />
        ) : (
          <p className="text-sm text-slate-600">
            {regionesVisibles.length
              ? "No hay regiones activas. Activa una región para poder crear zonas."
              : "Crea una región antes de añadir zonas."}
          </p>
        )}
      </PanelDespegable>

      <PanelDespegable
        id="iglesia"
        titulo="Nueva iglesia"
/*         descripcion="Dentro de una zona activa" */
        abierto={abiertos.iglesia}
        onAlternar={() => alternar("iglesia")}
      >
        {zonasActivas.length ? (
          <FormularioIglesia zonas={zonasActivas} onCreada={alCrearIglesia} />
        ) : (
          <p className="text-sm text-slate-600">
            {zonasVisibles.length
              ? "No hay zonas operativas en regiones activas. Activa la zona y su región para poder crear iglesias."
              : "Crea una zona antes de añadir iglesias."}
          </p>
        )}
      </PanelDespegable>
    </div>
  );
}
