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
