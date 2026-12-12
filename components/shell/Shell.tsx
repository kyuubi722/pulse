"use client";

// App frame: logo header with the "Viewing as" pill, and the tab bar (fan tabs, or organizer tabs on /org/[venueId]).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RoleSwitcher } from "@/components/shell/RoleSwitcher";
import { Icon } from "@/components/ui/Icon";
import { isActive, navItems } from "./nav";

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="pulse-shell">
      <header className="pulse-header">
        <Link href="/map" className="pulse-brand" aria-label="Pulse, go to map">
          {/* The Pulse mark from the intro video: a circle cut by vertical stripes. */}
          <svg className="pulse-mark" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <clipPath id="pulse-mark-clip"><circle cx="12" cy="12" r="11" /></clipPath>
            <g clipPath="url(#pulse-mark-clip)" fill="currentColor"><rect x="1.4" y="0" width="1.75" height="24" /><rect x="4.5" y="0" width="1.75" height="24" /><rect x="7.6" y="0" width="1.75" height="24" /><rect x="10.7" y="0" width="1.75" height="24" /><rect x="13.8" y="0" width="1.75" height="24" /><rect x="16.9" y="0" width="1.75" height="24" /><rect x="20.0" y="0" width="1.75" height="24" /></g>
          </svg>
          Pulse
        </Link>
        <RoleSwitcher />
      </header>
      <main className="pulse-main">{children}</main>
      <nav className="pulse-nav" aria-label="Primary navigation">
        {navItems(pathname).map((item) => {
          const active = isActive(item, pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="pulse-nav-link"
              data-active={active ? "true" : "false"}
              aria-current={active ? "page" : undefined}
            >
              <Icon name={item.icon} size={22} strokeWidth={active ? 2 : 1.8} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
