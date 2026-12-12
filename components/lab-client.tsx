"use client";

import { useState } from "react";
import type {
  ArticleAttestation,
  AudienceAssessment,
  InteractionFeatures,
} from "@/lib/types";
import { ScoreRing } from "./score-ring";
import { SignalBars } from "./signal-bars";
import { StatusPill } from "./chips";

type Kind = "human" | "keyboard" | "scripted" | "headless";

interface SimResult {
  kind: Kind;
  sessionId: string;
  article: { id: string; slug: string; title: string };
  features: InteractionFeatures;
  assessment: AudienceAssessment;
}

const CASES: {
  kind: Kind;
  label: string;
  tagline: string;
  description: string;
  icon: string;
}[] = [
  {
    kind: "human",
    label: "A person, reading",
    tagline: "Pointer + keyboard",
    description:
      "Curved pointer paths, irregular clicks, sustained scroll and long dwell. The ordinary case.",
    icon: "◉",
  },
  {
    kind: "keyboard",
    label: "A person, keyboard only",
    tagline: "No pointer at all",
    description:
      "A reader using a keyboard or assistive technology. No pointer trace exists — alternative input must receive equivalent credit.",
    icon: "⌨",
  },
  {
    kind: "scripted",
    label: "A stealthy script",
    tagline: "Imitating a hand",
    description:
      "Generated trajectories, near-zero pointer entropy, perfectly regular clicks and a very short session.",
    icon: "◈",
  },
  {
    kind: "headless",
    label: "A headless browser",
    tagline: "Automatic flag",
    description:
      "A controlled browser that self-identifies as automated. The strongest single negative signal.",
    icon: "▢",
  },
];

const FEATURE_ROWS: { key: keyof InteractionFeatures; label: string }[] = [
  { key: "pointerSamples", label: "pointer samples" },
  { key: "pointerEntropy", label: "pointer entropy" },
  { key: "pointerStraightness", label: "straightness" },
  { key: "pointerVelocityVariance", label: "velocity variance" },
  { key: "clicks", label: "clicks" },
  { key: "clickIntervalVariance", label: "click interval variance" },
  { key: "scrollEvents", label: "scroll events" },
  { key: "scrollVariance", label: "scroll variance" },
  { key: "keyEvents", label: "key events" },
  { key: "activeMs", label: "active dwell (ms)" },
  { key: "timeToFirstInteractionMs", label: "first interaction (ms)" },
  { key: "inputMethod", label: "input method" },
];

function formatValue(value: number | string | boolean) {
  if (typeof value === "number") {
    return Number.isInteger(value) ? value.toString() : value.toFixed(3);
  }
  return String(value);
}

export function LabClient({
  baseline,
  articleTitle,
}: {
  baseline: ArticleAttestation;
  articleTitle: string;
}) {
  const [running, setRunning] = useState<Kind | null>(null);
  const [result, setResult] = useState<SimResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<SimResult[]>([]);

  async function run(kind: Kind) {
    setRunning(kind);
    setError(null);
    try {
      const response = await fetch("/api/demo/simulate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind, articleId: baseline.articleId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Simulation failed.");
      const next: SimResult = {
        kind: data.kind,
        sessionId: data.sessionId,
        article: data.article,
        features: data.features,
        assessment: data.assessment,
      };
      setResult(next);
      setHistory((current) => [next, ...current].slice(0, 8));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulation failed.");
    } finally {
      setRunning(null);
    }
  }

  const assessment = result?.assessment;

  return (
    <div className="lab">
      <div className="lab-controls">
        <div className="lab-controls-head">
          <span className="mono">Send a session to the live API</span>
          <span className="lab-endpoint mono">POST /api/demo/simulate</span>
        </div>
        <div className="lab-cases">
          {CASES.map((item) => (
            <button
              key={item.kind}
              type="button"
              className="lab-case"
              data-kind={item.kind}
              data-running={running === item.kind || undefined}
              onClick={() => run(item.kind)}
              disabled={running !== null}
            >
              <span className="lab-case-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span className="lab-case-body">
                <span className="lab-case-label">{item.label}</span>
                <span className="lab-case-tag mono">{item.tagline}</span>
                <span className="lab-case-desc">{item.description}</span>
              </span>
              <span className="lab-case-send">
                {running === item.kind ? "Sending…" : "Send ↗"}
              </span>
            </button>
          ))}
        </div>
        <p className="lab-controls-note">
          Each run posts realistic aggregate features to the same endpoint the SDK uses. It
          is stored as a consented demo session and scored by the exact production rules —
          nothing is faked in the display.
        </p>
      </div>

      {error && <p className="lab-error">{error}</p>}

      <div className="lab-result" data-state={assessment?.state ?? "idle"}>
        {assessment ? (
          <>
            <div className="lab-result-head">
              <div>
                <span className="mono">Latest assessment · {articleTitle}</span>
                <h3>
                  {assessment.headline}
                </h3>
              </div>
              <StatusPill state={assessment.state} />
            </div>

            <div className="lab-result-main">
              <ScoreRing
                score={assessment.score}
                size={148}
                state={assessment.state}
              />
              <div className="lab-result-meta">
                <div className="lab-result-stat">
                  <span className="mono">Assessment</span>
                  <b>{assessment.state}</b>
                </div>
                <div className="lab-result-stat">
                  <span className="mono">Confidence</span>
                  <b>{Math.round(assessment.confidence * 100)}%</b>
                </div>
                <div className="lab-result-stat">
                  <span className="mono">Session id</span>
                  <b className="mono lab-session-id">{result?.sessionId}</b>
                </div>
              </div>
            </div>

            <div className="lab-result-grid">
              <div className="lab-result-panel">
                <span className="mono">Signal components</span>
                <SignalBars components={assessment.components} />
              </div>
              <div className="lab-result-panel">
                <span className="mono">Why this result</span>
                <ul className="lab-reasons">
                  {assessment.reasons.map((reason) => (
                    <li key={reason.title} data-tone={reason.tone}>
                      <span className="reason-dot" />
                      <div>
                        <b>{reason.title}</b>
                        <p>{reason.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {result && (
              <div className="lab-features">
                <span className="mono">Raw aggregate features sent</span>
                <div className="lab-feature-grid">
                  {FEATURE_ROWS.map((row) => (
                    <div className="lab-feature-cell" key={row.key}>
                      <span>{row.label}</span>
                      <b>{formatValue(result.features[row.key] as number | string | boolean)}</b>
                    </div>
                  ))}
                </div>
                <p className="lab-features-note">
                  No keystrokes, text, raw coordinates or cross-site identifiers appear in
                  this packet.
                </p>
              </div>
            )}
          </>
        ) : (
          <div className="lab-empty">
            <ScoreRing score={0} size={132} state="insufficient" muted />
            <div>
              <h3>Pick a visitor to begin.</h3>
              <p>
                The result will show the score, the state, every contributing component and
                the reasoning — including negative adjustments. Send a second session to
                compare.
              </p>
            </div>
          </div>
        )}
      </div>

      {history.length > 0 && (
        <div className="lab-history">
          <span className="mono">This session&apos;s runs</span>
          <div className="lab-history-list">
            {history.map((entry, index) => (
              <button
                key={`${entry.sessionId}-${index}`}
                type="button"
                className="lab-history-item"
                data-state={entry.assessment.state}
                onClick={() => setResult(entry)}
              >
                <span className="lab-history-kind">
                  {CASES.find((item) => item.kind === entry.kind)?.tagline ?? entry.kind}
                </span>
                <span className="lab-history-score">{entry.assessment.score}</span>
                <StatusPill state={entry.assessment.state} compact />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
