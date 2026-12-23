import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { configuracionSupabase } from "./env";

/** Renueva la sesión Auth y persiste cualquier cookie actualizada en la respuesta. */
export async function actualizarSesionSupabase(request: NextRequest) {
  const { url, clavePublica } = configuracionSupabase();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, clavePublica, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // getUser valida el token con Auth y permite a SSR renovar cookies vencidas.
  await supabase.auth.getUser();
  return response;
}
