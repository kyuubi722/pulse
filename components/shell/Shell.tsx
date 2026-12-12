"use client";

// OWNER: dev5. Port the app frame (header, bottom nav) from /assets/design/.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RoleSwitcher } from "@/components/shell/RoleSwitcher";
import { Icon } from "@/components/ui/Icon";

const NAV_ITEMS = [
  { href: "/map", label: "Map", icon: "map" },
  { href: "/tonight", label: "Tonight", icon: "tonight" },
  { href: "/inbox", label: "Inbox", icon: "bell" },
  { href: "/profile", label: "Profile", icon: "user" },
] as const;

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="pulse-shell">
      <header className="pulse-header">
        <Link href="/map" className="pulse-brand">
          Pulse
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
              <Icon name={item.icon} size={22} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
