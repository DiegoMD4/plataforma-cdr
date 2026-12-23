import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { requerirSesion } from "@/server/auth";
import { etiquetaAlcance } from "@/server/authz";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const sesion = await requerirSesion();
  const alcance = etiquetaAlcance(sesion.usuario);

  return (
    <AppShell usuario={sesion.usuario} alcance={alcance}>
      {children}
    </AppShell>
  );
}
