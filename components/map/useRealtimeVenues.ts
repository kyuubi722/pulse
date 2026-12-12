"use client";
import { useEffect, useRef } from "react";
import { browserDb } from "@/lib/supabase";

const TABLES = ["going", "reports", "venue_status", "sets"];
export const REFETCH_DELAY_MS = 2000;

// Calls onChange (debounced 2 s) whenever any table that moves a pin or a list changes. The caller refetches.
export function useRealtimeVenues(onChange: () => void) {
  const cb = useRef(onChange);
  useEffect(() => { cb.current = onChange; });
  useEffect(() => {
    const db = browserDb();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const bump = () => { clearTimeout(timer); timer = setTimeout(() => cb.current(), REFETCH_DELAY_MS); };
    const ch = TABLES.reduce((c, table) => c.on("postgres_changes", { event: "*", schema: "public", table }, bump), db.channel("pulse-venues"));
    ch.subscribe();
    return () => { clearTimeout(timer); void db.removeChannel(ch); };
  }, []);
}
