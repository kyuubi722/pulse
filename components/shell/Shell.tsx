"use client";

// OWNER: dev5. Port the app frame (header, bottom nav) from /assets/design/.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RoleSwitcher } from "@/components/shell/RoleSwitcher";

const NAV_ITEMS = [
  { href: "/map", label: "Map" },
  { href: "/tonight", label: "Tonight" },
  { href: "/inbox", label: "Inbox" },
  { href: "/profile", label: "Profile" },
] as const;

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="pulse-shell">
      <header className="pulse-header">
        <Link href="/map" className="pulse-brand">
          <span className="pulse-brand-dot" aria-hidden="true" />
          <span>Pulse</span>
        </Link>
        <RoleSwitcher />
      </header>
      <main className="pulse-main">{children}</main>
      <nav className="pulse-nav" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="pulse-nav-link"
              data-active={active ? "true" : "false"}
              aria-current={active ? "page" : undefined}
            >
              <span className="pulse-nav-indicator" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
