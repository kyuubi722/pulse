// Pure: what the profile says after a Spotify round trip (?spotify=...), and whether DEMO_MODE should fall back to the
// demo import. "imported" is success; every other known reason is an error.
export type SpotifyOutcome = "imported" | "error" | "not_configured" | "denied" | "bad_state" | "no_code";

export function spotifyOutcome(param: string | undefined | null): SpotifyOutcome | null {
  const known: SpotifyOutcome[] = ["imported", "error", "not_configured", "denied", "bad_state", "no_code"];
  return known.find((k) => k === param) ?? null;
}

export function outcomeMessage(o: SpotifyOutcome, demoMode: boolean): string {
  if (o === "imported") return "Imported from Spotify. Follow the artists you want alerts for.";
  if (demoMode) return "Spotify was not available, so we loaded the demo taste profile.";
  if (o === "denied") return "Spotify login was cancelled. Nothing was imported.";
  if (o === "not_configured") return "Spotify login is not set up on this server.";
  return "Could not import from Spotify. Try again.";
}

export const shouldFallBack = (o: SpotifyOutcome | null, demoMode: boolean) => demoMode && o !== null && o !== "imported";
