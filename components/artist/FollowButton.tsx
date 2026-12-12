"use client";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";

export function FollowButton({ artistId, artistName, initialFollowing }: { artistId: string; artistName: string; initialFollowing: boolean }) {
  const [following, setFollowing] = useState(initialFollowing);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [clicked, setClicked] = useState(false);

  async function toggle() {
    setBusy(true); setError(false);
    try {
      const r = await fetch("/api/follow", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ artistId, follow: !following }) });
      if (!r.ok || !(await r.json()).ok) throw new Error();
      setFollowing(!following); setClicked(true);
    } catch { setError(true); }
    setBusy(false);
  }

  const first = artistName.split(" ")[0];
  return (
    <div className="artist__follow">
      <button type="button" className={following ? "pulse-btn pulse-btn--secondary pulse-btn--md artist__btn" : "pulse-btn pulse-btn--primary pulse-btn--md artist__btn"} aria-pressed={following} disabled={busy} onClick={toggle}>
        {following ? <><Icon name="check" size={18} strokeWidth={2} draw={clicked} />Following</> : <><Icon name="plus" size={18} strokeWidth={2} />Follow</>}
      </button>
      <span className="artist__hint" aria-live="polite">
        {error ? "Could not update. Try again." : following ? `You'll get an alert when ${first} is on.` : `We'll tell you when ${first} is on.`}
      </span>
    </div>
  );
}
