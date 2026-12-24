import { NextResponse, type NextRequest } from "next/server";

import { crearClienteSupabaseServidor } from "@/lib/supabase/server";

/** Intercambia el código/token de Supabase y crea la sesión temporal de recuperación. */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const destino = url.searchParams.get("next") === "/restablecer-contrasena"
    ? "/restablecer-contrasena"
    : "/login";
  const supabase = await crearClienteSupabaseServidor();
  const code = url.searchParams.get("code");
  let error: { message: string } | null = null;

  if (code) {
    ({ error } = await supabase.auth.exchangeCodeForSession(code));
  } else {
    const tokenHash = url.searchParams.get("token_hash");
    const type = url.searchParams.get("type");
    if (tokenHash && type === "recovery") {
      ({ error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" }));
    } else {
      error = { message: "Invalid recovery link" };
    }
  }

  if (error) {
    return NextResponse.redirect(new URL("/recuperar-contrasena?error=link-invalido", request.url));
  }
  return NextResponse.redirect(new URL(destino, request.url));
}
