import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Owned by dev1. Server-side client with the service role key; never import in client components.
export function serverDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return createClient(url, key, { auth: { persistSession: false } });
}

// Browser client for Realtime subscriptions only. Created once: a second client logs "Multiple GoTrueClient instances".
let browser: SupabaseClient | undefined;
export function browserDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  return (browser ??= createClient(url, key));
}
