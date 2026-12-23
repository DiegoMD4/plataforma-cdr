"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import { configuracionSupabase } from "./env";

let cliente: SupabaseClient | undefined;

/** Cliente para componentes de navegador. Reutiliza una instancia por pestaña. */
export function crearClienteSupabase(): SupabaseClient {
  if (!cliente) {
    const { url, clavePublica } = configuracionSupabase();
    cliente = createBrowserClient(url, clavePublica);
  }

  return cliente;
}
