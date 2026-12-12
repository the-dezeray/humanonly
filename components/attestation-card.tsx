import Link from "next/link";
import type { ArticleAttestation } from "@/lib/types";
import { ScoreRing } from "./score-ring";
import { StatusPill } from "./chips";
import { LogoMark } from "./logo";

function ScoreLine({
  label,
  value,
  note,
}: {
  label: string;
  value: number;
  note?: string;
}) {
  return (
    <div className="attestation-line">
      <div className="attestation-line-head">
        <span>{label}</span>
        <span className="attestation-line-value">{value}</span>
      </div>
      <div className="attestation-line-track">
        <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
      {note && <span className="attestation-line-note">{note}</span>}
    </div>
  );
}

export function AttestationCard({
  attestation,
  variant = "sidebar",
  showTitle = false,
  showLink = true,
}: {
  attestation: ArticleAttestation;
  variant?: "sidebar" | "hero" | "compact";
  showTitle?: boolean;
  showLink?: boolean;
}) {
  const participation = attestation.humanParticipation;
  const state = participation.state;
  const noEvidence = participation.sessions === 0 || state === "insufficient";

  return (
    <aside
      className={`attestation-card attestation-${variant}`}
      data-state={state}
      aria-label="HumanOnly attestation"
    >
      <div className="attestation-head">
        <span className="attestation-brand">
          <LogoMark size={17} />
          HumanOnly attestation
        </span>
        <StatusPill state={state} compact />
      </div>

      {showTitle && (
        <Link
          className="attestation-title"
          href={`/articles/${attestation.slug}`}
          target={attestation.siteId !== "humanonly-blog" ? "_blank" : undefined}
          rel="noreferrer"
        >
          {attestation.title}
        </Link>
      )}

      <div className="attestation-main">
        <ScoreRing
          score={attestation.overall}
          size={variant === "hero" ? 124 : 100}
          state={state}
          muted={noEvidence}
        />
        <div className="attestation-copy">
          <span className="mono attestation-kicker">Human participation evidence</span>
          <p>{participation.headline}</p>
          <span className="attestation-confidence">
            {attestation.overallProvisional ? "Provisional overall · " : ""}
            Confidence {Math.round(participation.confidence * 100)}%
          </span>
        </div>
      </div>

      <div className="attestation-lines">
        <ScoreLine
          label="Reader evidence"
          value={participation.score}
          note={
            participation.sessions
              ? `${participation.supported} supported · ${participation.suspicious} filtered${participation.insufficient ? ` · ${participation.insufficient} insufficient` : ""}`
              : "No sessions yet"
          }
        />
        <ScoreLine label="Content provenance" value={attestation.provenance.score} />
        <ScoreLine
          label="Publisher reputation"
          value={attestation.publisher.score}
          note={`${attestation.publisher.articles} published piece${attestation.publisher.articles === 1 ? "" : "s"}`}
        />
      </div>

      <div className="attestation-meta">
        <span>
          {attestation.overallProvisional
            ? "Provisional record"
            : `${participation.sessions} reader session${participation.sessions === 1 ? "" : "s"}`}
        </span>
        <span className="attestation-sig" title="HMAC-signed attestation">
          sig {attestation.signature.slice(0, 8)}
        </span>
      </div>

      {showLink && (
        <div className="attestation-actions">
          <Link href={`/articles/${attestation.slug}#evidence`}>Inspect the evidence</Link>
          <Link
            href={`/api/v1/articles/${encodeURIComponent(attestation.slug)}/attestation`}
            className="attestation-api"
            target="_blank"
            rel="noreferrer"
          >
            API ↗
          </Link>
        </div>
      )}
    </aside>
  );
}
