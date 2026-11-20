import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

/**
 * Cliente centralizado de Supabase.
 * Devuelve `null` si faltan las variables de entorno, para que la app
 * use los valores por defecto en lugar de romperse.
 */
export function getSupabase(): SupabaseClient | null {
  if (!url || !anonKey) return null;
  if (client) return client;

  const isServer = typeof window === "undefined";

  client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: isServer
      ? {
          // En el servidor, cachea las lecturas 60 s (ISR) para una carga rápida
          // y para no saturar Supabase. Los cambios en la BD se reflejan en ≤ 1 min.
          fetch: (input, init) =>
            fetch(input, { ...init, next: { revalidate: 60 } }),
        }
      : undefined,
  });

  return client;
}
