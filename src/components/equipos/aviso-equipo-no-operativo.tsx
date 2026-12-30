import type { ReactNode } from "react";

import { Aviso } from "@/components/ui/aviso";
import type { MotivoNoOperativo } from "@/lib/seleccion";

interface AvisoEquipoNoOperativoProps {
  motivo: MotivoNoOperativo;
  equipo?: string;
  iglesia?: string;
  zona?: string;
  region?: string;
  children?: ReactNode;
}

function detalleDelMotivo(
  motivo: MotivoNoOperativo,
  {
    equipo,
    iglesia,
    zona,
    region,
  }: Required<Pick<AvisoEquipoNoOperativoProps, "equipo" | "iglesia" | "zona" | "region">>,
): string {
  switch (motivo) {
    case "equipo_inactivo":
      return `El equipo ${equipo} está inactivo o suspendido.`;
    case "iglesia_inactiva":
      return `La iglesia ${iglesia} está inactiva.`;
    case "zona_inactiva":
      return `La zona ${zona} está inactiva.`;
    case "region_inactiva":
      return `La región ${region} está inactiva.`;
  }
}

/**
 * Aviso de estado efectivo para un equipo no operativo.
 * Se usa en el detalle del equipo, reportes y evaluaciones sin alterar el
 * estado propio ni bloquear la revisión de registros ya existentes.
 */
export function AvisoEquipoNoOperativo({
  motivo,
  equipo = "este equipo",
  iglesia = "la iglesia",
  zona = "la zona",
  region = "la región",
  children,
}: AvisoEquipoNoOperativoProps) {
  const titulo =
    motivo === "equipo_inactivo"
      ? "Equipo no operativo"
      : "Equipo no operativo por estructura inactiva";

  return (
    <Aviso tono="amber" titulo={titulo}>
      <p>{detalleDelMotivo(motivo, { equipo, iglesia, zona, region })}</p>
      {children ? <div className="mt-1">{children}</div> : null}
    </Aviso>
  );
}
