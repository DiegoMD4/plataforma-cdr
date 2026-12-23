import "server-only";

import type {
  CastillistaDetalle,
  CastillistaResumen,
  FiltrosCastillistas,
  HistorialPertenencia,
  MiembroEquipo,
  Sesion,
} from "@/lib/dominio";
import { idsEquiposEnAlcance } from "../authz";
import { contextoDeEquipo } from "../data/indices";
import { getStore } from "../data/store";

function miembroActual(miembros: readonly MiembroEquipo[], castillistaId: string) {
  return miembros.find(
    (miembro) => miembro.castillistaId === castillistaId && !miembro.fechaSalida,
  );
}

export async function listarCastillistas(
  sesion: Sesion,
  filtros: FiltrosCastillistas = {},
): Promise<CastillistaResumen[]> {
  const datos = getStore();
  const idsEquipos = idsEquiposEnAlcance(sesion.usuario, datos);
  const q = filtros.q?.trim().toLowerCase() ?? "";
  const resultados: CastillistaResumen[] = [];

  for (const castillista of datos.castillistas) {
    const actual = miembroActual(datos.miembros, castillista.id);
    if (!actual || !idsEquipos.has(actual.equipoId)) continue;
    if (filtros.equipoId && actual.equipoId !== filtros.equipoId) continue;
    if (filtros.cargo && actual.cargo !== filtros.cargo) continue;
    if (filtros.estado && castillista.estado !== filtros.estado) continue;

    const contexto = contextoDeEquipo(actual.equipoId, datos);
    if (!contexto) continue;

    if (q) {
      const texto = [
        castillista.nombres,
        castillista.apellidos,
        castillista.codigo,
        castillista.email,
        castillista.telefono,
        contexto.equipo.nombre,
      ]
        .join(" ")
        .toLowerCase();
      if (!texto.includes(q)) continue;
    }

    resultados.push({
      castillista,
      equipo: contexto.equipo,
      iglesia: contexto.iglesia,
      zona: contexto.zona,
      region: contexto.region,
      cargo: actual.cargo,
      fechaIngresoEquipo: actual.fechaIngreso,
    });
  }

  return resultados.sort((a, b) =>
    `${a.castillista.apellidos} ${a.castillista.nombres}`.localeCompare(
      `${b.castillista.apellidos} ${b.castillista.nombres}`,
      "es",
    ),
  );
}

export async function obtenerCastillista(
  sesion: Sesion,
  castillistaId: string,
): Promise<CastillistaDetalle | null> {
  const datos = getStore();
  const castillista = datos.castillistas.find((item) => item.id === castillistaId);
  if (!castillista) return null;

  const idsEquipos = idsEquiposEnAlcance(sesion.usuario, datos);
  const membresías = datos.miembros
    .filter((miembro) => miembro.castillistaId === castillistaId)
    .sort((a, b) => b.fechaIngreso.localeCompare(a.fechaIngreso));
  const actual = membresías.find((miembro) => !miembro.fechaSalida);

  // El acceso se valida contra la pertenencia actual (o la última registrada).
  const referencia = actual ?? membresías[0];
  if (!referencia || !idsEquipos.has(referencia.equipoId)) return null;

  const historial: HistorialPertenencia[] = [];
  for (const miembro of membresías) {
    const contexto = contextoDeEquipo(miembro.equipoId, datos);
    if (!contexto) continue;
    historial.push({
      miembro,
      equipo: contexto.equipo,
      iglesia: contexto.iglesia,
      zona: contexto.zona,
      region: contexto.region,
    });
  }

  const contextoActual = contextoDeEquipo(referencia.equipoId, datos);
  if (!contextoActual) return null;

  return {
    castillista,
    equipo: contextoActual.equipo,
    iglesia: contextoActual.iglesia,
    zona: contextoActual.zona,
    region: contextoActual.region,
    cargo: referencia.cargo,
    fechaIngresoEquipo: referencia.fechaIngreso,
    historial,
  };
}
