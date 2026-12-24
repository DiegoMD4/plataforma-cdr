/** Variables públicas del proyecto Supabase, compartidas por los clientes SSR y browser. */
export function configuracionSupabase(): {
  url: string;
  clavePublica: string;
} {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clavePublica =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !clavePublica) {
    throw new Error(
      "Falta configurar NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (o NEXT_PUBLIC_SUPABASE_ANON_KEY).",
    );
  }

  return { url, clavePublica };
}

/** Clave privilegiada disponible solo en código de servidor. */
export function configuracionSupabaseAdmin(): { url: string; claveAdmin: string } {
  const { url } = configuracionSupabase();
  const claveAdmin = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!claveAdmin) {
    throw new Error("Falta configurar SUPABASE_SECRET_KEY en el servidor para administrar identidades de Auth.");
  }
  return { url, claveAdmin };
}
