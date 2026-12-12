// Usage: npx tsx seed/reset.ts          fast: empty every public table in place, then load seed + scripted signals (~5 s)
//        npx tsx seed/reset.ts --full   same, but through `supabase db reset` (re-applies migrations, ~35 s)
// Set DEMO_CLOCK to freeze "now" (the same clock gives identical rows each run).
import { execFileSync } from "node:child_process";

const run = (...args: string[]) => execFileSync(args[0], args.slice(1), { stdio: "inherit", env: process.env });
const t0 = Date.now();
if (process.argv.includes("--full")) run("npx", "supabase", "db", "reset");
else {
  // container name = supabase_db_<project_id from supabase/config.toml>; restart identity makes bigserial ids repeat
  run("docker", "exec", "supabase_db_pulse", "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-c",
    "do $$ declare t text; begin select string_agg(format('%I', tablename), ',') into t from pg_tables where schemaname='public'; execute 'truncate ' || t || ' restart identity cascade'; end $$");
}
run("npx", "tsx", "seed/load.ts");
run("npx", "tsx", "seed/signals.ts");
console.log(`demo state ready in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
