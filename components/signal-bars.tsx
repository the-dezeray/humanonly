import type { SignalComponent } from "@/lib/types";
import { cn } from "@/lib/utils";

export function SignalBars({
  components,
  compact = false,
  className,
}: {
  components: SignalComponent[];
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("signal-bars", compact && "signal-bars-compact", className)}>
      {components.map((component) => {
        const ratio = component.max > 0 ? Math.max(0, component.score / component.max) : 0;
        const negative = component.score < 0;
        return (
          <div
            className="signal-row"
            key={component.key}
            data-negative={negative || undefined}
            title={component.note}
          >
            <div className="signal-row-head">
              <span>{component.label}</span>
              <span className="signal-value">
                {component.score}
                <em>/{component.max || "—"}</em>
              </span>
            </div>
            <div className="signal-track">
              <span
                className="signal-fill"
                style={{ width: `${Math.min(100, ratio * 100)}%` }}
              />
            </div>
            {!compact && <p className="signal-note">{component.note}</p>}
          </div>
        );
      })}
    </div>
  );
}
