import type { IconName } from "@/components/ui/Icon";

export type NavItem = { href: string; label: string; icon: IconName; exact?: boolean };

const FAN_ITEMS: NavItem[] = [
  { href: "/map", label: "Map", icon: "map" },
  { href: "/tonight", label: "Tonight", icon: "tonight" },
  { href: "/inbox", label: "Inbox", icon: "bell" },
  { href: "/profile", label: "Profile", icon: "user" },
];

// Organizer tab bar from OrgDashboard.dc.html / OrgLive.dc.html: links to the venue's existing routes.
export function orgItems(venueId: string): NavItem[] {
  const base = `/org/${encodeURIComponent(venueId)}`;
  return [
    { href: base, label: "Dashboard", icon: "home", exact: true },
    { href: `${base}/events`, label: "Events", icon: "calendar" },
    { href: `${base}/live`, label: "Live", icon: "mic" },
  ];
}

export function navItems(pathname: string): NavItem[] {
  const m = pathname.match(/^\/org\/([^/]+)/);
  return m ? orgItems(decodeURIComponent(m[1])) : FAN_ITEMS;
}

export function isActive(item: NavItem, pathname: string): boolean {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}
