// Every read of "now" goes through here so DEMO_CLOCK and the replay can override it.
let override: number | null = null;

export function setNow(iso: string | null) {
  override = iso ? Date.parse(iso) : null;
}

export function now(): Date {
  if (override !== null) return new Date(override);
  if (process.env.DEMO_CLOCK) return new Date(process.env.DEMO_CLOCK);
  return new Date();
}
