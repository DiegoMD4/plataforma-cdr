import "server-only";

import type {
  ArbolRegion,
  DatosCDR,
  Equipo,
  Iglesia,
  OpcionEquipo,
  Region,
  Sesion,
  Zona,
} from "@/lib/dominio";
import { getStore } from "../data/store";
import { idsEquiposEnAlcance } from "../authz";

export interface OpcionZona extends Zona {
  regionNombre: string;
}

export interface OpcionIglesia {
  id: string;
  nombre: string;
  codigo: string;
  zonaId: string;
  zonaNombre: string;
  regionId: string;
  regionNombre: string;
}

function regionesEnAlcance(sesion: Sesion, datos: DatosCDR): Region[] {
  const { usuario } = sesion;
  switch (usuario.rol) {
    case "admin_nacional":
    case "supervisor_nacional":
      return datos.regiones;
    case "admin_regional":
      return datos.regiones.filter((region) => region.id === usuario.regionId);
    case "admin_zonal": {
      const zona = datos.zonas.find((item) => item.id === usuario.zonaId);
      return zona ? datos.regiones.filter((region) => region.id === zona.regionId) : [];
    }
    case "lider_equipo": {
      const equipo = datos.equipos.find((item) => item.id === usuario.equipoId);
      const iglesia = equipo
        ? datos.iglesias.find((item) => item.id === equipo.iglesiaId)
        : undefined;
      const zona = iglesia
        ? datos.zonas.find((item) => item.id === iglesia.zonaId)
        : undefined;
      return zona ? datos.regiones.filter((region) => region.id === zona.regionId) : [];
    }
  }
}

export async function listarRegiones(sesion: Sesion): Promise<Region[]> {
  const datos = getStore();
  return regionesEnAlcance(sesion, datos);
}

export async function listarZonas(sesion: Sesion): Promise<OpcionZona[]> {
  const datos = getStore();
  const regiones = regionesEnAlcance(sesion, datos);
  const idsRegiones = new Set(regiones.map((region) => region.id));
  const { usuario } = sesion;

  return datos.zonas
    .filter((zona) => idsRegiones.has(zona.regionId))
    .filter((zona) => {
      if (usuario.rol === "admin_zonal") return zona.id === usuario.zonaId;
      if (usuario.rol === "lider_equipo") {
        const equipo = datos.equipos.find((item) => item.id === usuario.equipoId);
        const iglesia = equipo
          ? datos.iglesias.find((item) => item.id === equipo.iglesiaId)
          : undefined;
        return iglesia ? zona.id === iglesia.zonaId : false;
      }
      return true;
    })
    .map((zona) => ({
      ...zona,
      regionNombre:
        regiones.find((region) => region.id === zona.regionId)?.nombre ?? "",
    }));
}

export async function listarOpcionesEquipos(sesion: Sesion): Promise<OpcionEquipo[]> {
  const datos = getStore();
  const ids = idsEquiposEnAlcance(sesion.usuario, datos);
  const opciones: OpcionEquipo[] = [];

  for (const equipo of datos.equipos) {
    if (!ids.has(equipo.id)) continue;
    const iglesia = datos.iglesias.find((item) => item.id === equipo.iglesiaId);
    const zona = iglesia
      ? datos.zonas.find((item) => item.id === iglesia.zonaId)
      : undefined;
    const region = zona
      ? datos.regiones.find((item) => item.id === zona.regionId)
      : undefined;
    if (!iglesia || !zona || !region) continue;
    opciones.push({
      id: equipo.id,
      nombre: equipo.nombre,
      codigo: equipo.codigo,
      iglesiaNombre: iglesia.nombre,
      zonaNombre: zona.nombre,
      regionNombre: region.nombre,
    });
  }

  return opciones.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

export async function listarIglesiasEnAlcance(sesion: Sesion): Promise<OpcionIglesia[]> {
  const datos = getStore();
  const regiones = regionesEnAlcance(sesion, datos);
  const idsRegiones = new Set(regiones.map((region) => region.id));
  const { usuario } = sesion;

  const iglesias: Iglesia[] = [];
  for (const iglesia of datos.iglesias) {
    const zona = datos.zonas.find((item) => item.id === iglesia.zonaId);
    if (!zona || !idsRegiones.has(zona.regionId)) continue;
    if (usuario.rol === "admin_zonal" && zona.id !== usuario.zonaId) continue;
    if (usuario.rol === "lider_equipo") {
      const equipo = datos.equipos.find((item) => item.id === usuario.equipoId);
      if (!equipo || equipo.iglesiaId !== iglesia.id) continue;
    }
    iglesias.push(iglesia);
  }

  return iglesias
    .map((iglesia) => {
      const zona = datos.zonas.find((item) => item.id === iglesia.zonaId)!;
      const region = datos.regiones.find((item) => item.id === zona.regionId)!;
      return {
        id: iglesia.id,
        nombre: iglesia.nombre,
        codigo: iglesia.codigo,
        zonaId: zona.id,
        zonaNombre: zona.nombre,
        regionId: region.id,
        regionNombre: region.nombre,
      };
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

/** Árbol organizativo Nacional → Región → Zona → Iglesia → Equipo filtrado por ámbito. */
export async function listarEstructura(sesion: Sesion): Promise<ArbolRegion[]> {
  const datos = getStore();
  const idsEquipos = idsEquiposEnAlcance(sesion.usuario, datos);
  const lideres = new Map(datos.castillistas.map((c) => [c.id, c]));
  const arbol: ArbolRegion[] = [];

  for (const region of datos.regiones) {
    const zonasRegion = datos.zonas.filter((zona) => zona.regionId === region.id);
    const zonasArbol = [];

    for (const zona of zonasRegion) {
      const iglesiasZona = datos.iglesias.filter((iglesia) => iglesia.zonaId === zona.id);
      const iglesiasArbol = [];

      for (const iglesia of iglesiasZona) {
        const equiposIglesia: Equipo[] = datos.equipos.filter(
          (equipo) => equipo.iglesiaId === iglesia.id && idsEquipos.has(equipo.id),
        );
        if (equiposIglesia.length === 0) continue;
        iglesiasArbol.push({
          iglesia,
          equipos: equiposIglesia.map((equipo) => {
            const lider = equipo.liderId ? lideres.get(equipo.liderId) : undefined;
            return {
              id: equipo.id,
              nombre: equipo.nombre,
              codigo: equipo.codigo,
              estado: equipo.estado,
              liderNombre: lider ? `${lider.nombres} ${lider.apellidos}` : "Sin asignar",
            };
          }),
        });
      }

      if (iglesiasArbol.length === 0) continue;
      zonasArbol.push({ zona, iglesias: iglesiasArbol });
    }

    if (zonasArbol.length === 0) continue;
    arbol.push({
      region,
      zonas: zonasArbol,
      totalZonas: zonasArbol.length,
      totalIglesias: zonasArbol.reduce((total, zona) => total + zona.iglesias.length, 0),
      totalEquipos: zonasArbol.reduce(
        (total, zona) =>
          total +
          zona.iglesias.reduce((suma, iglesia) => suma + iglesia.equipos.length, 0),
        0,
      ),
    });
  }

  return arbol;
}
