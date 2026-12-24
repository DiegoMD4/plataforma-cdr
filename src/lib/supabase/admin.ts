import "server-only";

import { createClient } from "@supabase/supabase-js";
import { configuracionSupabase, configuracionSupabaseAdmin } from "./env";

/** Cliente Auth público sin persistencia de sesión del navegador. */
export function crearClienteSupabaseAuthPublico() {
  const { url, clavePublica } = configuracionSupabase();
  return createClient(url, clavePublica, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/** Cliente privilegiado: nunca importar desde componentes cliente. */
export function crearClienteSupabaseAdmin() {
  const { url, claveAdmin } = configuracionSupabaseAdmin();
  return createClient(url, claveAdmin, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
