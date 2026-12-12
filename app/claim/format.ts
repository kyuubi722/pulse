const TZ = "Europe/Bucharest";

// "Fri 12 Dec 21:45", as on ClaimSent.dc.html.
export function submittedLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: TZ });
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
  return `${day.replace(",", "")} ${time}`;
}
