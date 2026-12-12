import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/logo";
import { attestationFor } from "@/lib/attestation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "HumanOnly attestation",
  robots: { index: false, follow: false },
};

const STATE_COPY: Record<string, string> = {
  supported: "Supported",
  uncertain: "Uncertain",
  suspicious: "Suspicious",
  insufficient: "Insufficient evidence",
};

function shortSignature(signature: string) {
  return signature.replace(/[^a-z0-9]/gi, "").slice(0, 4).toLowerCase() || "0000";
}

export default async function EmbedBadgePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ theme?: string; site?: string }>;
}) {
  const { slug } = await params;
  const { theme, site } = await searchParams;
  const attestation = attestationFor(decodeURIComponent(slug));
  const dark = theme === "dark";

  if (!attestation) {
    return (
      <div className="embed-badge" data-theme={dark ? "dark" : "light"}>
        <div className="embed-unavailable">
          <span className="embed-brand">
            <LogoMark size={16} />
            HumanOnly
          </span>
          <p>No published attestation is available for this article.</p>
          <span className="embed-unavailable-note mono">
            {site ? `site · ${site}` : "evidence, not proof"}
          </span>
        </div>
      </div>
    );
  }

  const state = attestation.humanParticipation.state;
  const lines = [
    {
      label: "Reader evidence",
      value: attestation.humanParticipation.sessions
        ? attestation.humanParticipation.score
        : null,
    },
    { label: "Content provenance", value: attestation.provenance.score },
    { label: "Publisher reputation", value: attestation.publisher.score },
  ];

  return (
    <div className="embed-badge" data-theme={dark ? "dark" : "light"} data-state={state}>
      <div className="embed-badge-top">
        <span className="embed-brand">
          <LogoMark size={17} />
          HumanOnly attestation
        </span>
        <span className="embed-pill" data-state={state}>
          <span className="embed-pill-dot" />
          {STATE_COPY[state] ?? state}
        </span>
      </div>

      <div className="embed-score">
        <span className="embed-score-num">{attestation.overall}</span>
        <div className="embed-score-copy">
          <span className="embed-score-kicker mono">Human participation evidence</span>
          <p>{attestation.humanParticipation.headline}</p>
        </div>
      </div>

      <div className="embed-lines">
        {lines.map((line) => (
          <span key={line.label}>
            <em>{line.label}</em>
            <b>{line.value === null ? "—" : line.value}</b>
          </span>
        ))}
      </div>

      <div className="embed-foot">
        <span>
          {attestation.overallProvisional
            ? "Provisional · no usable reader evidence"
            : `${attestation.humanParticipation.sessions} reader session${attestation.humanParticipation.sessions === 1 ? "" : "s"} · ${attestation.siteName}`}
        </span>
        <span className="embed-sig mono">
          sig {shortSignature(attestation.signature)}…
        </span>
      </div>

      <Link
        href={`/articles/${attestation.slug}`}
        target="_blank"
        rel="noreferrer"
        className="embed-link"
        aria-label="Open the full HumanOnly attestation"
      />
    </div>
  );
}
