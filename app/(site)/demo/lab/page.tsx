import Link from "next/link";
import type { Metadata } from "next";
import { LabClient } from "@/components/lab-client";
import { StatusPill } from "@/components/chips";
import { attestationForArticle } from "@/lib/attestation";
import { findArticle } from "@/lib/db";
import { humanOnlyDemoArticle } from "@/lib/demo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Evidence lab",
  description:
    "Send a human session and an automated session to the same assessment API, then read exactly why each result differs.",
};

export default function LabPage() {
  const article = findArticle(humanOnlyDemoArticle);
  if (!article) {
    return (
      <div className="shell" style={{ padding: "80px 0" }}>
        <h1>Demo article unavailable</h1>
        <p>Reset the database with `pnpm seed`.</p>
      </div>
    );
  }
  const baseline = attestationForArticle(article);

  return (
    <div className="lab-page">
      <section className="lab-hero">
        <div className="shell lab-hero-grid">
          <div className="lab-hero-copy">
            <span className="eyebrow eyebrow-light">The evidence lab</span>
            <h1>
              A person and a script
              <br />
              <em>walk into a page.</em>
            </h1>
            <p>
              Same server, same scoring rules, same API. Send a representative human
              session and an automated one and watch the assessment separate them — then
              read the signal-level reasoning behind each assessment.
            </p>
            <div className="lab-hero-actions">
              <a href="#lab" className="btn btn-acid">
                Run a session
                <span className="btn-arrow" aria-hidden="true">↓</span>
              </a>
              <Link href="/sdk#signals" className="lab-hero-link">
                How the signals work ↗
              </Link>
            </div>
          </div>
          <div className="lab-hero-note">
            <span className="mono">What this demonstrates</span>
            <ul>
              <li>
                <b>Explainable</b> — every point is attributed to a named component.
              </li>
              <li>
                <b>Accessibility-aware</b> — keyboard and touch sessions are credited.
              </li>
              <li>
                <b>Honest</b> — weak evidence lowers confidence, never character.
              </li>
              <li>
                <b>Consent-scoped</b> — only aggregate features enter the pipeline.
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section lab-section" id="lab">
        <div className="shell">
          <div className="lab-baseline">
            <div>
              <span className="eyebrow">The isolated lab bench</span>
              <h2>{article.title}</h2>
              <p>
                {article.excerpt} Sessions sent here are stored on a draft bench, so the
                featured journal article&apos;s evidence stays untouched.
              </p>
            </div>
            <div className="lab-baseline-stats">
              <div>
                <span className="mono">Live reader evidence</span>
                <b>{baseline.humanParticipation.sessions ? baseline.humanParticipation.score : "—"}</b>
              </div>
              <div>
                <span className="mono">Provenance</span>
                <b>{baseline.provenance.score}</b>
              </div>
              <div>
                <span className="mono">Overall now</span>
                <b>
                  {baseline.overall}
                  {baseline.overallProvisional && <sup title="Provisional: no usable reader evidence yet">*</sup>}
                </b>
              </div>
            </div>
          </div>

          <LabClient baseline={baseline} articleTitle={article.title} />
        </div>
      </section>

      <section className="lab-compare">
        <div className="shell">
          <div className="section-head">
            <div>
              <span className="eyebrow eyebrow-light">Reading the result</span>
              <h2>
                Four states,
                <br />
                <em>no silent verdicts.</em>
              </h2>
            </div>
            <p className="section-head-copy">
              A session is never simply &ldquo;human&rdquo; or &ldquo;bot&rdquo;. It
              lands in one of four states, with a confidence value and the exact reasons
              shown next to the score.
            </p>
          </div>
          <div className="lab-states">
            <article className="lab-state" data-state="supported">
              <StatusPill state="supported" />
              <h3>Supported</h3>
              <p>
                Breadth, organic movement, human-scale timing and sustained attention
                combine into clear evidence of human participation.
              </p>
            </article>
            <article className="lab-state" data-state="uncertain">
              <StatusPill state="uncertain" />
              <h3>Uncertain</h3>
              <p>
                Some evidence exists but is thin or mixed. This is a call for caution, not
                a penalty — and it is never counted as automation.
              </p>
            </article>
            <article className="lab-state" data-state="insufficient">
              <StatusPill state="insufficient" />
              <h3>Insufficient</h3>
              <p>
                No usable interaction evidence. A background tab or a silent session is
                recorded as unknown, never as a bot.
              </p>
            </article>
            <article className="lab-state" data-state="suspicious">
              <StatusPill state="suspicious" />
              <h3>Suspicious</h3>
              <p>
                Mechanical movement, uniform cadence or an automation flag. Reported for
                transparency, then excluded from the article&apos;s trust score.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="section lab-fairness">
        <div className="shell lab-fairness-grid">
          <div>
            <span className="eyebrow">A deliberate design choice</span>
            <h2>
              Missing a mouse trace
              <br />
              is <em>not</em> a bot signal.
            </h2>
          </div>
          <div className="lab-fairness-copy">
            <p>
              Behavioural trust systems have a well-known failure mode: they treat the
              absence of a mouse as suspicious, which quietly punishes keyboard-only users,
              screen-reader users, and anyone on a touch device or a slow connection.
            </p>
            <p>
              Run the &ldquo;keyboard only&rdquo; session above and compare it with the
              &ldquo;person, reading&rdquo; case. The alternative-input path awards
              equivalent credit, because the goal is evidence of a person — not evidence of
              a particular input device.
            </p>
            <Link href="/sdk#privacy" className="btn btn-outline btn-small">
              Read the privacy model ↗
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
