import { redirect } from "next/navigation";
import { obtenerSesion } from "@/server/auth";

export default async function InicioPage() {
  const sesion = await obtenerSesion();
  redirect(sesion ? "/dashboard" : "/login");
}
