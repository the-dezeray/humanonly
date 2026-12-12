import type { CSSProperties } from "react";
import type { AssessmentState } from "@/lib/types";

export function ScoreRing({
  score,
  size = 112,
  state = "supported",
  label = "out of 100",
  muted = false,
}: {
  score: number;
  size?: number;
  state?: AssessmentState;
  label?: string;
  muted?: boolean;
}) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference * (1 - clamped / 100);
  return (
    <div
      className={`score-ring ${muted ? "is-muted" : ""}`}
      data-state={state}
      style={
        {
          "--ring-size": `${size}px`,
          "--dash": circumference,
          "--offset": offset,
        } as CSSProperties
      }
    >
      <svg viewBox="0 0 120 120" role="img" aria-label={`${score} ${label}`}>
        <circle className="score-ring-track" cx="60" cy="60" r={radius} />
        <circle className="score-ring-value" cx="60" cy="60" r={radius} />
      </svg>
      <span className="score-ring-inner">
        <span className="score-ring-number">{muted ? "—" : score}</span>
        <span className="score-ring-label">{muted ? "no evidence yet" : label}</span>
      </span>
    </div>
  );
}
