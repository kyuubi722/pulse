// OWNER: dev5 (app shell). Streams add pages, not changes here.
import type { Metadata, Viewport } from "next";
import "@/styles/tokens.css";
import { Shell } from "@/components/shell/Shell";

export const metadata: Metadata = { title: "Pulse", manifest: "/manifest.webmanifest" };
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b0b10",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
