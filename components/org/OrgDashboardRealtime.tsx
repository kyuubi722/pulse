"use client";
// OWNER: dev4. Refreshes the organizer dashboard when Realtime changes going, reports, venue_status, sets, or ticket_clicks.

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { browserDb } from "@/lib/supabase";

const TABLES = ["going", "reports", "venue_status", "sets", "ticket_clicks"];
const REFETCH_DELAY_MS = 1500;

export function OrgDashboardRealtime() {
  const router = useRouter();

  useEffect(() => {
    let db: ReturnType<typeof browserDb>;
    try {
      db = browserDb();
    } catch {
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const bump = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), REFETCH_DELAY_MS);
    };
    const ch = TABLES.reduce(
      (c, table) => c.on("postgres_changes", { event: "*", schema: "public", table }, bump),
      db.channel("pulse-org-dashboard"),
    );
    ch.subscribe();
    return () => {
      clearTimeout(timer);
      void db.removeChannel(ch);
    };
  }, [router]);

  return null;
}
