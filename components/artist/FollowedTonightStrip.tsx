"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { FollowedTonight } from "@/server/follows";
import { hhmm } from "./labels";
import "./artist.css";

// No props: fetches the signed-in user's followed artists who play tonight. Renders nothing when there are none.
export function FollowedTonightStrip() {
  const [items, setItems] = useState<FollowedTonight[]>([]);

  useEffect(() => {
    let alive = true;
    fetch("/api/follow/tonight")
      .then((r) => (r.ok ? r.json() : []))
      .then((d: FollowedTonight[]) => { if (alive && Array.isArray(d)) setItems(d); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  if (items.length === 0) return null;
  return (
    <section className="fstrip" aria-label="Artists you follow, playing tonight">
      <h2 className="fstrip__h">you follow · tonight</h2>
      <ul className="fstrip__list">
        {items.map((g) => (
          <li key={g.artistId}>
            <Link href={`/event/${g.eventId}`} className="fstrip__row">
              <span className="fstrip__main">
                <span className="fstrip__name">{g.artistName}</span>
                <span className="fstrip__where">{g.venueName} · {hhmm(g.startsAt)}–{hhmm(g.endsAt)}</span>
              </span>
              {g.live && <span className="fstrip__live">on now</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
