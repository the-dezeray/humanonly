import { LABEL_COPY } from "@/lib/utils";
import type { ArticleLabel, AssessmentState } from "@/lib/types";

export function LabelChip({
  label,
  withDescription = false,
}: {
  label: ArticleLabel;
  withDescription?: boolean;
}) {
  const copy = LABEL_COPY[label];
  return (
    <span className="label-chip" data-label={label} title={copy.description}>
      <span className="label-chip-dot" aria-hidden="true" />
      {copy.title}
      {withDescription && <span className="label-chip-note">{copy.description}</span>}
    </span>
  );
}

const STATE_LABEL: Record<AssessmentState, string> = {
  supported: "Supported",
  uncertain: "Uncertain",
  suspicious: "Suspicious",
  insufficient: "Insufficient evidence",
};

export function StatusPill({
  state,
  compact = false,
  children,
}: {
  state: AssessmentState;
  compact?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <span className={`status-pill ${compact ? "status-pill-compact" : ""}`} data-state={state}>
      <span className="status-dot" aria-hidden="true" />
      {children ?? STATE_LABEL[state]}
    </span>
  );
}

export function stateCopy(state: AssessmentState) {
  if (state === "supported") return "Sufficient human-interaction evidence.";
  if (state === "suspicious") return "Patterns consistent with automation.";
  if (state === "insufficient") return "Not enough evidence to assess this session.";
  return "Insufficient or ambiguous evidence.";
}
