// OWNER: dev5. Port the app frame (header, bottom nav) from /assets/design/.
import Link from "next/link";
import { RoleSwitcher } from "@/components/shell/RoleSwitcher";

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header style={{ display: "flex", justifyContent: "space-between", padding: 12 }}>
        <strong>Pulse</strong>
        <RoleSwitcher />
      </header>
      <main>{children}</main>
      <nav style={{ display: "flex", gap: 16, padding: 12 }}>
        <Link href="/map">Map</Link>
        <Link href="/tonight">Tonight</Link>
        <Link href="/inbox">Inbox</Link>
        <Link href="/profile">Profile</Link>
      </nav>
    </>
  );
}
