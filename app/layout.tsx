// OWNER: dev5 (app shell). Streams add pages, not changes here.
import type { Metadata, Viewport } from "next";
import "@/styles/tokens.css";
import { Shell } from "@/components/shell/Shell";

export const metadata: Metadata = {
  title: "Pulse",
  manifest: "/manifest.webmanifest",
  // iPhone "Add to Home Screen" opens without Safari's bars; the header already pads for the status bar (--safe-top).
  appleWebApp: { capable: true, title: "Pulse", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b0a09",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Archivo is the v2 face (assets/design/); the older faces stay until every screen is ported. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..800&family=Big+Shoulders+Display:wght@700;800;900&family=IBM+Plex+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap"
        />
      </head>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
