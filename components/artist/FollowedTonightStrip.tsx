"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { FollowedTonight } from "@/server/follows";
import { Avatar, SectionHeader, artistPhoto } from "@/components/ui";
import { hhmm } from "./labels";
import "./fstrip.css";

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
    <section className="fstrip" aria-labelledby="fstrip-h">
      <SectionHeader id="fstrip-h" title="Your artists tonight" />
      <ul className="fstrip__list">
        {items.map((g) => (
          <li key={g.artistId} className="fstrip__item">
            <Link href={`/event/${g.eventId}`} className="fstrip__link press">
              <Avatar name={g.artistName} size={60} live={g.live} photo={artistPhoto(g.artistId)} />
              <span className="fstrip__name">{g.artistName}</span>
              {g.live ? <span className="fstrip__when fstrip__when--live">On stage</span> : <span className="fstrip__when">{hhmm(g.startsAt)}</span>}
              <span className="fstrip__where">{g.venueName}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
