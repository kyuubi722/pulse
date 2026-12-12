// OWNER: dev5. Replay (reports, going, venue status), clock control, reset. Only works with DEMO_MODE on.
import { DEMO_MODE } from "@/lib/config";
import { now } from "@/lib/time";
import { Badge, Button, LevelBadge, LowConfidenceBadge, SectionHeader, Skeleton, SourceBadge } from "@/components/ui";
import { DemoControls } from "./DemoControls";
import "./demo.css";

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <>
      <div className="demo">
        <h1 className="ui-title">Demo controls</h1>

        {DEMO_MODE ? (
          <DemoControls initialNow={now().toISOString()} />
        ) : (
          <p className="demo-off">
            Demo controls are disabled because <code>DEMO_MODE</code> is off.
          </p>
        )}
      </div>

      <section className="demo-scratch" aria-labelledby="demo-scratch-h">
        <SectionHeader id="demo-scratch-h" title="UI components scratch" />
        <div className="demo-scratch__row">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger" size="sm">Danger</Button>
        </div>

        <div className="demo-scratch__row">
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

        <div className="demo-scratch__stack">
          <Skeleton width="60%" height={18} />
          <Skeleton width="100%" height={14} />
          <Skeleton width={80} height={24} rounded />
        </div>
      </section>
    </>
  );
}
