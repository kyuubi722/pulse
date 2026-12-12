// Usage: npx tsx seed/scenarios.ts <name>      (names: quiet-early, peak-midnight, last-call)
// Empties the tables, loads the seed anchored on the seed day, then writes the scenario's signals as of its clock,
// and sets DEMO_CLOCK in .env.local (restart `npm run dev`, or set the same time from the demo controls).
import { readFileSync, writeFileSync } from "node:fs";
import { setNow } from "@/lib/time";
import { loadSeed } from "./load";
import { applySignals, PLANS, type Plan } from "./signals";
import { SEED_DAY } from "./shift";
import { truncateAll } from "./truncate";

export const SCENARIOS: Record<string, { clock: string; plans: Plan[]; about: string }> = {
  "quiet-early": {
    clock: `${SEED_DAY}T19:00:00+02:00`,
    about: "Early evening: only going taps, no status or reports, nothing live yet.",
    plans: [{ goingShare: 0.2 }, { goingShare: 0.6 }, { goingShare: 1.0 }, { goingShare: 1.4 }, { goingShare: 0 }],
  },
  "peak-midnight": {
    clock: `${SEED_DAY}T23:45:00+02:00`,
    about: "Peak of the night: the full spread of venue, guests, both, low confidence and no data.",
    plans: PLANS,
  },
  "last-call": {
    clock: "2026-12-13T03:30:00+02:00",
    about: "Winding down: venues report quiet or busy, a few guests agree, most places are done.",
    plans: [{ goingShare: 0.3, status: "quiet" }, { goingShare: 0.3, status: "busy", reports: "quiet" }, { goingShare: 0.3, reports: "quiet" }, { goingShare: 0.3, status: "quiet", reports: "quiet" }],
  },
};

async function main() {
  const name = process.argv[2];
  const sc = SCENARIOS[name];
  if (!sc) {
    console.error(`usage: npx tsx seed/scenarios.ts <${Object.keys(SCENARIOS).join("|")}>`);
    process.exit(1);
  }
  process.loadEnvFile(".env.local");
  const t0 = Date.now();
  truncateAll();
  setNow(`${SEED_DAY}T12:00:00+02:00`); // the seed always lands on the seed day, whatever the scenario clock
  await loadSeed();
  setNow(sc.clock);
  await applySignals(sc.plans);
  const env = readFileSync(".env.local", "utf8");
  writeFileSync(".env.local", /^DEMO_CLOCK=.*$/m.test(env) ? env.replace(/^DEMO_CLOCK=.*$/m, `DEMO_CLOCK=${sc.clock}`) : `${env}\nDEMO_CLOCK=${sc.clock}\n`);
  console.log(`${name}: ${sc.about}\nDEMO_CLOCK=${sc.clock} (written to .env.local) in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

if (process.argv[1]?.endsWith("scenarios.ts")) main().catch((e) => { console.error(e); process.exit(1); });
