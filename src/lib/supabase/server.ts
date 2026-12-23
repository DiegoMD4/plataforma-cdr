import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { configuracionSupabase } from "./env";

/** Cliente para Server Components, Server Actions y Route Handlers. */
export async function crearClienteSupabaseServidor() {
  const { url, clavePublica } = configuracionSupabase();
  const cookieStore = await cookies();

  return createServerClient(url, clavePublica, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components son de solo lectura para cookies. Las Server Actions
          // y Route Handlers sí pueden persistir los cambios de sesión.
        }
      },
    },
  });
}
