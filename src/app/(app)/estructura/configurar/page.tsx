import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { BuscadorSeccion } from "@/components/estructura/buscador-seccion";
import { CreacionEstructura } from "@/components/estructura/creacion-estructura";
import {
  TablaEquiposGestion,
  TablaIglesiasGestion,
  TablaRegionesGestion,
  TablaZonasGestion,
  type ImpactoDesactivacion,
} from "@/components/estructura/tablas-gestion";
import { estilosBoton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Paginacion } from "@/components/ui/pagination";
import type { OpcionIglesia } from "@/lib/dominio";
import { formatearNumero } from "@/lib/formato";
import {
  hrefPagina,
  paginaValida,
  REGISTROS_POR_PAGINA,
} from "@/lib/paginacion";
import { esEstadoSeleccionable } from "@/lib/seleccion";
import { requerirSesion } from "@/server/auth";
import { esAdminNacional } from "@/server/authz";
import {
  listarIglesiasGestion,
  listarRegiones,
  listarZonas,
} from "@/server/queries/organizacion";
import { listarEquipos } from "@/server/queries/equipos";

export const metadata: Metadata = { title: "Configurar estructura" };

type ParametrosBusqueda = Record<string, string | string[] | undefined>;

function primerValor(valor: string | string[] | undefined): string {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return texto?.trim() ?? "";
}

function filtrarPorTexto<T>(
  elementos: readonly T[],
  consulta: string,
  campos: (elemento: T) => Array<string | undefined>,
): T[] {
  const termino = consulta.toLocaleLowerCase("es");
  if (!termino) return [...elementos];
  return elementos.filter((elemento) =>
    campos(elemento).join(" ").toLocaleLowerCase("es").includes(termino),
  );
}

function RangoResultados({
  inicio,
  fin,
  total,
  singular,
  plural,
  consulta,
}: {
  inicio: number;
  fin: number;
  total: number;
  singular: string;
  plural: string;
  consulta: string;
}) {
  return (
    <p className="text-sm text-slate-600" role="status">
      Mostrando{" "}
      <span className="font-semibold tabular-nums text-navy-950">
        {formatearNumero(inicio)}–{formatearNumero(fin)}
      </span>{" "}
      de{" "}
      <span className="font-semibold tabular-nums text-navy-950">
        {formatearNumero(total)}
      </span>{" "}
      {total === 1 ? singular : plural}
      {consulta ? ` para «${consulta}».` : "."}
    </p>
  );
}

export default async function ConfigurarEstructuraPage({
  searchParams,
}: {
  searchParams: Promise<ParametrosBusqueda>;
}) {
  const sesion = await requerirSesion();
  if (!esAdminNacional(sesion.usuario)) {
    return (
      <div className="space-y-4">
        <PageHeader
          titulo="Configuración de estructura"
          descripcion="Esta sección está reservada al administrador nacional."
        />
        <Link
          href="/estructura"
          className={estilosBoton({ variante: "secondary" })}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a estructura
        </Link>
      </div>
    );
  }

  const params = await searchParams;

  const qRegiones = primerValor(params.qRegiones);
  const qZonas = primerValor(params.qZonas);
  const qIglesias = primerValor(params.qIglesias);
  const qEquipos = primerValor(params.qEquipos);

  const [regiones, zonas, iglesias, equipos] = await Promise.all([
    listarRegiones(sesion),
    listarZonas(sesion),
    listarIglesiasGestion(sesion),
    listarEquipos(sesion, { q: qEquipos || undefined }),
  ]);
  const equiposTodos = qEquipos ? await listarEquipos(sesion) : equipos;

  const iglesiasOpciones: OpcionIglesia[] = iglesias.map((iglesia) => ({
    id: iglesia.id,
    nombre: iglesia.nombre,
    codigo: iglesia.codigo,
    zonaId: iglesia.zonaId,
    zonaNombre: iglesia.zonaNombre,
    regionId: iglesia.regionId,
    regionNombre: iglesia.regionNombre,
    estado: iglesia.estado,
    estadoZona: iglesia.estadoZona,
    estadoRegion: iglesia.estadoRegion,
  }));

  const equiposActivos = equiposTodos.filter((item) =>
    esEstadoSeleccionable(item.equipo.estado),
  );
  const impactoRegiones: Record<string, ImpactoDesactivacion> = {};
  const impactoZonas: Record<string, ImpactoDesactivacion> = {};
  const impactoIglesias: Record<string, ImpactoDesactivacion> = {};

  for (const region of regiones) {
    const zonasDeRegion = zonas.filter((zona) => zona.regionId === region.id);
    const idsZonas = new Set(zonasDeRegion.map((zona) => zona.id));
    impactoRegiones[region.id] = {
      zonas: zonasDeRegion.filter((zona) => zona.estado === "activa").length,
      iglesias: iglesias.filter(
        (iglesia) =>
          iglesia.estado === "activa" && idsZonas.has(iglesia.zonaId),
      ).length,
      equipos: equiposActivos.filter(
        (item) => item.region.id === region.id,
      ).length,
    };
  }

  for (const zona of zonas) {
    impactoZonas[zona.id] = {
      iglesias: iglesias.filter(
        (iglesia) => iglesia.estado === "activa" && iglesia.zonaId === zona.id,
      ).length,
      equipos: equiposActivos.filter((item) => item.zona.id === zona.id).length,
    };
  }

  for (const iglesia of iglesias) {
    impactoIglesias[iglesia.id] = {
      equipos: equiposActivos.filter(
        (item) => item.iglesia.id === iglesia.id,
      ).length,
    };
  }

  const regionesFiltradas = filtrarPorTexto(regiones, qRegiones, (region) => [
    region.nombre,
    region.codigo,
    region.responsable,
    region.descripcion,
  ]);
  const zonasFiltradas = filtrarPorTexto(zonas, qZonas, (zona) => [
    zona.nombre,
    zona.codigo,
    zona.regionNombre,
    zona.responsable,
    zona.descripcion,
  ]);
  const iglesiasFiltradas = filtrarPorTexto(iglesias, qIglesias, (iglesia) => [
    iglesia.nombre,
    iglesia.codigo,
    iglesia.zonaNombre,
    iglesia.regionNombre,
    iglesia.pastor,
  ]);

  const paginas = {
    regiones: {
      total: regionesFiltradas.length,
      pagina: paginaValida(
        primerValor(params.paginaRegiones),
        Math.max(
          1,
          Math.ceil(regionesFiltradas.length / REGISTROS_POR_PAGINA),
        ),
      ),
    },
    zonas: {
      total: zonasFiltradas.length,
      pagina: paginaValida(
        primerValor(params.paginaZonas),
        Math.max(1, Math.ceil(zonasFiltradas.length / REGISTROS_POR_PAGINA)),
      ),
    },
    iglesias: {
      total: iglesiasFiltradas.length,
      pagina: paginaValida(
        primerValor(params.paginaIglesias),
        Math.max(
          1,
          Math.ceil(iglesiasFiltradas.length / REGISTROS_POR_PAGINA),
        ),
      ),
    },
    equipos: {
      total: equipos.length,
      pagina: paginaValida(
        primerValor(params.paginaEquipos),
        Math.max(1, Math.ceil(equipos.length / REGISTROS_POR_PAGINA)),
      ),
    },
  };

  function porPagina<T>(elementos: readonly T[], pagina: number): T[] {
    return elementos.slice(
      (pagina - 1) * REGISTROS_POR_PAGINA,
      pagina * REGISTROS_POR_PAGINA,
    );
  }

  function totalPaginas(total: number): number {
    return Math.max(1, Math.ceil(total / REGISTROS_POR_PAGINA));
  }

  const regionesPagina = porPagina(regionesFiltradas, paginas.regiones.pagina);
  const zonasPagina = porPagina(zonasFiltradas, paginas.zonas.pagina);
  const iglesiasPagina = porPagina(iglesiasFiltradas, paginas.iglesias.pagina);
  const equiposPagina = porPagina(equipos, paginas.equipos.pagina);

  const inicioRegiones =
    paginas.regiones.total === 0
      ? 0
      : (paginas.regiones.pagina - 1) * REGISTROS_POR_PAGINA + 1;
  const finRegiones = Math.min(
    paginas.regiones.pagina * REGISTROS_POR_PAGINA,
    paginas.regiones.total,
  );
  const inicioZonas =
    paginas.zonas.total === 0
      ? 0
      : (paginas.zonas.pagina - 1) * REGISTROS_POR_PAGINA + 1;
  const finZonas = Math.min(
    paginas.zonas.pagina * REGISTROS_POR_PAGINA,
    paginas.zonas.total,
  );
  const inicioIglesias =
    paginas.iglesias.total === 0
      ? 0
      : (paginas.iglesias.pagina - 1) * REGISTROS_POR_PAGINA + 1;
  const finIglesias = Math.min(
    paginas.iglesias.pagina * REGISTROS_POR_PAGINA,
    paginas.iglesias.total,
  );
  const inicioEquipos =
    paginas.equipos.total === 0
      ? 0
      : (paginas.equipos.pagina - 1) * REGISTROS_POR_PAGINA + 1;
  const finEquipos = Math.min(
    paginas.equipos.pagina * REGISTROS_POR_PAGINA,
    paginas.equipos.total,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Configurar estructura"
/*         descripcion="Registra y administra la jerarquía real de la organización. Los códigos deben ser únicos en la plataforma y los registros no se eliminan: se activan o desactivan conservando su historial."
 */        acciones={
          <Link
            href="/estructura"
            className={estilosBoton({ variante: "secondary" })}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver a estructura
          </Link>
        }
      />

      <CreacionEstructura regiones={regiones} zonas={zonas} />
      <Card>
        <CardHeader
          titulo="Regiones"
         /*  descripcion="Edita los datos de una región o cambia su estado sin eliminar registros." */
        />
        <CardBody className="space-y-4">
          <BuscadorSeccion
            nombreBusqueda="qRegiones"
            etiqueta="Buscar región"
            placeholder="Nombre, código, responsable o descripción"
            valor={qRegiones}
            params={params}
            clavesSeccion={["qRegiones", "paginaRegiones"]}
          />
          {paginas.regiones.total === 0 ? (
            <EmptyState
              titulo={
                qRegiones
                  ? "Sin regiones para esta búsqueda"
                  : "Sin regiones registradas"
              }
              descripcion={
                qRegiones
                  ? "Ninguna región coincide con la búsqueda. Ajusta el texto o limpia el filtro."
                  : "Crea la primera región en el formulario superior."
              }
              className="py-8"
            />
          ) : (
            <>
              <RangoResultados
                inicio={inicioRegiones}
                fin={finRegiones}
                total={paginas.regiones.total}
                singular="región"
                plural="regiones"
                consulta={qRegiones}
              />
              <TablaRegionesGestion
                regiones={regionesPagina}
                impacto={impactoRegiones}
              />
              <Paginacion
                paginaActual={paginas.regiones.pagina}
                totalPaginas={totalPaginas(paginas.regiones.total)}
                crearHref={(numero) =>
                  hrefPagina(
                    "/estructura/configurar",
                    params,
                    numero,
                    "paginaRegiones",
                  )
                }
                etiqueta="Paginación de regiones"
                scroll={false}
              />
            </>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          titulo="Zonas"
         /*  descripcion="Cada zona pertenece a una región. Los selectores solo permiten asignar regiones activas." */
        />
        <CardBody className="space-y-4">
          <BuscadorSeccion
            nombreBusqueda="qZonas"
            etiqueta="Buscar zona"
            placeholder="Nombre, código, región o responsable"
            valor={qZonas}
            params={params}
            clavesSeccion={["qZonas", "paginaZonas"]}
          />
          {paginas.zonas.total === 0 ? (
            <EmptyState
              titulo={
                qZonas ? "Sin zonas para esta búsqueda" : "Sin zonas registradas"
              }
              descripcion={
                qZonas
                  ? "Ninguna zona coincide con la búsqueda. Ajusta el texto o limpia el filtro."
                  : "Crea la primera zona en el formulario superior."
              }
              className="py-8"
            />
          ) : (
            <>
              <RangoResultados
                inicio={inicioZonas}
                fin={finZonas}
                total={paginas.zonas.total}
                singular="zona"
                plural="zonas"
                consulta={qZonas}
              />
              <TablaZonasGestion
                zonas={zonasPagina}
                regiones={regiones}
                impacto={impactoZonas}
              />
              <Paginacion
                paginaActual={paginas.zonas.pagina}
                totalPaginas={totalPaginas(paginas.zonas.total)}
                crearHref={(numero) =>
                  hrefPagina(
                    "/estructura/configurar",
                    params,
                    numero,
                    "paginaZonas",
                  )
                }
                etiqueta="Paginación de zonas"
                scroll={false}
              />
            </>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          titulo="Iglesias"
          /* descripcion="Cada iglesia pertenece a una zona. Los selectores solo permiten asignar zonas activas." */
        />
        <CardBody className="space-y-4">
          <BuscadorSeccion
            nombreBusqueda="qIglesias"
            etiqueta="Buscar iglesia"
            placeholder="Nombre, código, zona, región o pastor"
            valor={qIglesias}
            params={params}
            clavesSeccion={["qIglesias", "paginaIglesias"]}
          />
          {paginas.iglesias.total === 0 ? (
            <EmptyState
              titulo={
                qIglesias
                  ? "Sin iglesias para esta búsqueda"
                  : "Sin iglesias registradas"
              }
              descripcion={
                qIglesias
                  ? "Ninguna iglesia coincide con la búsqueda. Ajusta el texto o limpia el filtro."
                  : "Crea la primera iglesia en el formulario superior."
              }
              className="py-8"
            />
          ) : (
            <>
              <RangoResultados
                inicio={inicioIglesias}
                fin={finIglesias}
                total={paginas.iglesias.total}
                singular="iglesia"
                plural="iglesias"
                consulta={qIglesias}
              />
              <TablaIglesiasGestion
                iglesias={iglesiasPagina}
                zonas={zonas}
                impacto={impactoIglesias}
              />
              <Paginacion
                paginaActual={paginas.iglesias.pagina}
                totalPaginas={totalPaginas(paginas.iglesias.total)}
                crearHref={(numero) =>
                  hrefPagina(
                    "/estructura/configurar",
                    params,
                    numero,
                    "paginaIglesias",
                  )
                }
                etiqueta="Paginación de iglesias"
                scroll={false}
              />
            </>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          titulo="Equipos"
         /*  descripcion="Edita los datos de un equipo, cambia su estado o asígnalo a otra iglesia activa sin eliminar el registro." */
        />
        <CardBody className="space-y-4">
          <BuscadorSeccion
            nombreBusqueda="qEquipos"
            etiqueta="Buscar equipo"
            placeholder="Nombre, código, iglesia, zona o región"
            valor={qEquipos}
            params={params}
            clavesSeccion={["qEquipos", "paginaEquipos"]}
          />
          {paginas.equipos.total === 0 ? (
            <EmptyState
              titulo={
                qEquipos
                  ? "Sin equipos para esta búsqueda"
                  : "Sin equipos registrados"
              }
              descripcion={
                qEquipos
                  ? "Ningún equipo coincide con la búsqueda. Ajusta el texto o limpia el filtro."
                  : "Cuando se cree el primer equipo aparecerá en este listado."
              }
              className="py-8"
            />
          ) : (
            <>
              <RangoResultados
                inicio={inicioEquipos}
                fin={finEquipos}
                total={paginas.equipos.total}
                singular="equipo"
                plural="equipos"
                consulta={qEquipos}
              />
              <TablaEquiposGestion
                equipos={equiposPagina}
                iglesias={iglesiasOpciones}
              />
              <Paginacion
                paginaActual={paginas.equipos.pagina}
                totalPaginas={totalPaginas(paginas.equipos.total)}
                crearHref={(numero) =>
                  hrefPagina(
                    "/estructura/configurar",
                    params,
                    numero,
                    "paginaEquipos",
                  )
                }
                etiqueta="Paginación de equipos"
                scroll={false}
              />
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
