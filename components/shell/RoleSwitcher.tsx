"use client";

// OWNER: dev5. Goer plus one entry per venue the user belongs to; in DEMO_MODE it can impersonate any role.
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface Membership {
  venueId: string;
  venueName: string;
  role: "owner" | "manager";
}

interface RoleState {
  demoMode: boolean;
  memberships: Membership[];
  demoVenues: { id: string; name: string }[];
}

export function RoleSwitcher() {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<RoleState>({ demoMode: false, memberships: [], demoVenues: [] });

  useEffect(() => {
    let active = true;
    fetch("/api/claims/role")
      .then((r) => r.json())
      .then((data: RoleState) => {
        if (active) setState(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const currentOrgMatch = pathname.match(/^\/org\/([^/]+)/);
  const currentValue = currentOrgMatch
    ? `org:${currentOrgMatch[1]}`
    : pathname.startsWith("/admin")
      ? "admin"
      : "goer";

  function handleChange(value: string) {
    if (value === "goer") {
      router.push("/map");
      return;
    }
    if (value === "admin") {
      router.push("/admin/claims");
      return;
    }
    if (value.startsWith("org:")) {
      router.push(`/org/${value.slice(4)}`);
    }
  }

  return (
    <select
      aria-label="Switch role"
      value={currentValue}
      onChange={(e) => handleChange(e.target.value)}
      style={{
        padding: "4px 10px",
        borderRadius: "var(--radius-full)",
        border: "1px solid var(--border-strong)",
        background: "var(--bg-card)",
        color: "var(--fg)",
        fontSize: "var(--text-xs)",
        fontWeight: 600,
      }}
    >
      <option value="goer">Goer</option>
      {state.memberships.map((m) => (
        <option key={m.venueId} value={`org:${m.venueId}`}>
          {m.venueName} ({m.role})
        </option>
      ))}
      {state.demoMode
        ? state.demoVenues
            .filter((v) => !state.memberships.some((m) => m.venueId === v.id))
            .map((v) => (
              <option key={`demo-${v.id}`} value={`org:${v.id}`}>
                Demo: {v.name} (owner)
              </option>
            ))
        : null}
      {state.demoMode ? <option value="admin">Demo: Reviewer</option> : null}
    </select>
  );
}
