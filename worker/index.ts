// OWNER: dev3. Runs every 15 s on now(): notifier (lineup_added, starting_soon, on_stage), push delivery,
// retry of scans with status "pending". Start with: npm run worker
const TICK_MS = 15_000;

async function tick() {
  // dev3: implement
}

setInterval(() => void tick(), TICK_MS);
void tick();
console.log("pulse worker running");
