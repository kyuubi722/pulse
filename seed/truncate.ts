import { execFileSync } from "node:child_process";

// Empties every public table in place and restarts bigserial ids. Container name = supabase_db_<project_id from supabase/config.toml>.
export function truncateAll() {
  execFileSync("docker", ["exec", "supabase_db_pulse", "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-c",
    "do $$ declare t text; begin select string_agg(format('%I', tablename), ',') into t from pg_tables where schemaname='public'; execute 'truncate ' || t || ' restart identity cascade'; end $$"], { stdio: "inherit" });
}
