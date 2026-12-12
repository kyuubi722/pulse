// Usage: npx tsx seed/reset.ts          fast: empty every public table in place, then load seed + scripted signals (~5 s)
//        npx tsx seed/reset.ts --full   same, but through `supabase db reset` (re-applies migrations, ~35 s)
// Set DEMO_CLOCK to freeze "now" (the same clock gives identical rows each run).
import { execFileSync } from "node:child_process";
import { truncateAll } from "./truncate";

const run = (...args: string[]) => execFileSync(args[0], args.slice(1), { stdio: "inherit", env: process.env });
const t0 = Date.now();
if (process.argv.includes("--full")) run("npx", "supabase", "db", "reset");
else truncateAll();
run("npx", "tsx", "seed/load.ts");
run("npx", "tsx", "seed/signals.ts");
console.log(`demo state ready in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
