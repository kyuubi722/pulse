// OWNER: dev5. Replay (reports, going, venue status), clock control, reset. Only works with DEMO_MODE on.
import { DEMO_MODE } from "@/lib/config";
import { now } from "@/lib/time";
import { Badge, Button, Card, LevelBadge, LowConfidenceBadge, Skeleton, SourceBadge } from "@/components/ui";
import { DemoControls } from "./DemoControls";

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <section style={{ display: "grid", gap: "var(--space-4)" }}>
      <h1 style={{ margin: 0, fontSize: "var(--text-2xl)" }}>Demo controls</h1>

      {DEMO_MODE ? (
        <DemoControls initialNow={now().toISOString()} />
      ) : (
        <Card>
          <p style={{ margin: 0, color: "var(--muted)" }}>
            Demo controls are disabled because <code>DEMO_MODE</code> is off.
          </p>
        </Card>
      )}

      <Card>
        <h2 style={{ marginTop: 0, fontSize: "var(--text-lg)" }}>UI components scratch</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)", marginBottom: "var(--space-4)" }}>
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger" size="sm">Danger</Button>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)", marginBottom: "var(--space-4)" }}>
          <LevelBadge level="quiet" />
          <LevelBadge level="warming" />
          <LevelBadge level="busy" />
          <LevelBadge level="packed" />
          <LevelBadge level={null} />
          <SourceBadge source="venue" />
          <SourceBadge source="guests" />
          <SourceBadge source="going" />
          <LowConfidenceBadge show />
          <Badge>Custom</Badge>
        </div>

        <div style={{ display: "grid", gap: "var(--space-2)" }}>
          <Skeleton width="60%" height={18} />
          <Skeleton width="100%" height={14} />
          <Skeleton width={80} height={24} rounded />
        </div>
      </Card>
    </section>
  );
}
