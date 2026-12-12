import type { Metadata } from "next";
import Link from "next/link";
import { ReceiptClient } from "@/components/receipt-client";
import { StatusPill } from "@/components/chips";
import { attestationForArticle } from "@/lib/attestation";
import { findArticle } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live attestation receipt",
  description:
    "A live fetch of a signed HumanOnly attestation, including the response headers and the full payload.",
};

export default function ReceiptPage() {
  const article = findArticle("art_quiet_web");
  if (!article) {
    return (
      <div className="shell" style={{ padding: "80px 0" }}>
        <h1>Attestation unavailable</h1>
        <p>Reset the database with `pnpm seed`.</p>
      </div>
    );
  }
  const attestation = attestationForArticle(article);

  return (
    <div className="sdk-page">
      <section className="sdk-hero">
        <div className="shell">
          <div className="sdk-hero-copy">
            <span className="eyebrow eyebrow-light">Live API</span>
            <h1>
              The receipt,
              <br />
              <em>as returned.</em>
            </h1>
            <p>
              This page fetches the signed attestation from this deployment and shows the
              exact headers and payload your browser receives. Nothing is prettified on the
              server.
            </p>
            <div className="sdk-hero-actions">
              <span className="receipt-hero-pill">
                <StatusPill state={attestation.humanParticipation.state} compact />
                <span className="mono">overall {attestation.overall}</span>
              </span>
              <Link href="/sdk#protocol" className="sdk-hero-link">
                Read the protocol ↗
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section sdk-section">
        <div className="shell">
          <ReceiptClient />
          <p className="receipt-back">
            <Link href={`/articles/${article.slug}`}>← Back to the article</Link>
            <Link href="/demo/lab">Open the evidence lab ↗</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
