"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { browserDb } from "@/lib/supabase";
import type { InboxItem } from "@/server/follows";
import { Icon } from "@/components/ui/Icon";
import { SectionHeader } from "@/components/ui/parts";
import { kindIcon, kindLabel, when } from "./labels";
import "./artist.css";

function Row({ n, unread, nowMs }: { n: InboxItem; unread: boolean; nowMs: number }) {
  const inner = (
    <>
      <span className="inbox__badge">
        <span className="inbox__icon" aria-hidden="true"><Icon name={kindIcon[n.kind]} size={19} /></span>
        {unread && <span className="inbox__dot" aria-hidden="true" />}
      </span>
      <span className="inbox__text">
        <span className="sr">{unread ? "Unread. " : ""}{kindLabel[n.kind]}: </span>
        <span className="inbox__body">{n.body}</span>
      </span>
      <time className="inbox__time num" dateTime={n.createdAt}>{when(n.createdAt, nowMs)}</time>
    </>
  );
  const cls = unread ? "inbox__item" : "inbox__item inbox__item--read";
  return n.eventId ? <Link href={`/event/${n.eventId}`} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

// The signed-in user's alerts, newest first. Unread ones keep their dot while the inbox is open and are marked read
// on the server as soon as they are shown. New and rewritten rows arrive live through Realtime on notifications.
export function InboxList({ userId, nowMs }: { userId: string; nowMs: number }) {
  const [items, setItems] = useState<InboxItem[] | null>(null);
  const [error, setError] = useState(false);
  const fresh = useRef(new Set<string>());
  const known = useRef<Set<string> | null>(null);
  const arrived = useRef(new Set<string>());

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/notifications", { cache: "no-store" });
      if (!r.ok) throw new Error();
      const d: InboxItem[] = await r.json();
      const unread = d.filter((n) => !n.readAt).map((n) => n.id);
      unread.forEach((id) => fresh.current.add(id));
      if (known.current) d.forEach((n) => { if (!known.current!.has(n.id)) arrived.current.add(n.id); });
      known.current = new Set(d.map((n) => n.id));
      setItems(d); setError(false);
      if (unread.length) await fetch("/api/notifications", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ids: unread }) });
    } catch { setError(true); }
  }, []);

  useEffect(() => {
    void load();
    const db = browserDb();
    const ch = db.channel(`inbox-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, () => void load())
      .subscribe();
    return () => { void db.removeChannel(ch); };
  }, [userId, load]);

  if (error && !items) return <p className="inbox__state" role="alert">Could not load your alerts. Check your connection and try again.</p>;
  if (!items) return <p className="inbox__state" aria-busy="true">Loading alerts…</p>;
  if (items.length === 0)
    return (
      <p className="inbox__state">
        No alerts yet. <Link href="/tonight">Follow an artist</Link> and we'll tell you when they're added to a lineup, about to start, or on stage.
      </p>
    );

  const isNew = (n: InboxItem) => fresh.current.has(n.id);
  const newer = items.filter(isNew);
  const earlier = items.filter((n) => !isNew(n));
  return (
    <div className="inbox__groups" aria-live="polite">
      {newer.length > 0 && (
        <>
          <SectionHeader title="New" />
          <ul className="inbox__list">{newer.map((n) => <li key={n.id} className={arrived.current.has(n.id) ? "inbox__arrive" : undefined}><Row n={n} unread nowMs={nowMs} /></li>)}</ul>
        </>
      )}
      {earlier.length > 0 && (
        <>
          <SectionHeader title="Earlier" />
          <ul className="inbox__list">{earlier.map((n) => <li key={n.id}><Row n={n} unread={false} nowMs={nowMs} /></li>)}</ul>
        </>
      )}
    </div>
  );
}
