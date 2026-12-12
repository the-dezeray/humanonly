import Link from "next/link";
import type { Metadata } from "next";
import { CodeBlock } from "@/components/code-block";
import { LabelChip } from "@/components/chips";
import { LogoMark } from "@/components/logo";
import { allInteractions } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SDK & API",
  description:
    "Install HumanOnly on any publication: one script, a consent gate, signed attestations, and an embeddable evidence badge.",
};

const INSTALL_SNIPPET = `# The prototype ships as a single static bundle.
# Copy it, or serve it from the HumanOnly origin:
#   https://your-humanonly-host/sdk/humanonly.js

# In the prototype repo, rebuild the bundle with:
pnpm build:sdk`;

const SCRIPT_SNIPPET = `<!-- 1. Drop the script anywhere on the page -->
<script
  src="/sdk/humanonly.js"
  data-humanonly
  data-article="art_long_field"
  data-site-id="long-field"
  data-endpoint="https://humanonly.example"
  data-consent="true"
  defer
></script>

<!-- 2. Place the badge wherever it belongs -->
<humanonly-badge
  article="art_long_field"
  site-id="long-field"
></humanonly-badge>`;

const MODULE_SNIPPET = `import { HumanOnly } from "@humanonly/sdk";

const human = new HumanOnly({
  siteId: "the-long-field",
  endpoint: "https://humanonly.example",
  consentRequired: true,
  privacyUrl: "/privacy",
});

human.init({
  articleId: "art_long_field",
  onAssessment: (assessment) => {
    console.log(assessment.state, assessment.score);
  },
});

// On a route change:
human.flushNow();

// Read the signed, aggregated record server-side:
const record = await human.getAssessment("art_long_field");
console.log(record.overall, record.signature);`;

const EMBED_SNIPPET = `<!-- The badge is an <iframe> in a web component. -->
<!-- It renders an attestation you can size like any block. -->

<style>
  humanonly-badge { display:block; width: 360px; }
</style>

<humanonly-badge
  article="art_long_field"
  site-id="long-field"
  theme="light"
  endpoint="https://humanonly.example"
></humanonly-badge>`;

const CONSENT_SNIPPET = `// The consent gate is shown before anything is collected.
// Visitors can choose "Allow signals" or "Essential only".

// Programmatic control (e.g. a privacy settings page):
human.resetConsent();   // clear the choice, re-open the gate
human.flushNow();       // send the current aggregate packet
human.getSignals();     // inspect exactly what would be sent

// The SDK also dispatches DOM events:
window.addEventListener("humanonly:consent", (event) => {
  console.log(event.detail.state); // "granted" | "essential"
});

window.addEventListener("humanonly:assessment", (event) => {
  console.log(event.detail); // AudienceAssessment
});`;

const API_SNIPPET = `GET /api/v1/articles/:id/attestation
Accept: application/json

# :id accepts the article id or its slug.
# Response headers include:
#   x-humanonly-signature: <hmac>
#   x-humanonly-version:   v1

{
  "articleId": "art_long_field",
  "slug": "notes-from-the-long-field",
  "overall": 87,
  "overallProvisional": false,
  "humanParticipation": {
    "score": 91,
    "state": "supported",
    "confidence": 0.86,
    "sessions": 9,
    "supported": 7,
    "uncertain": 1,
    "suspicious": 1,
    "insufficient": 0
  },
  "provenance": { "score": 88, "state": "supported" },
  "publisher": { "score": 79, "confidence": 0.74 },
  "signature": "…"
}`;

const INTERACTION_SNIPPET = `POST /api/v1/interactions
Content-Type: application/json

{
  "siteId": "long-field",
  "articleId": "art_long_field",
  "visitorId": "site_scoped_random_id",
  "consent": true,
  "features": {
    "pointerSamples": 312,
    "pointerDistance": 5840,
    "pointerEntropy": 0.54,
    "pointerVelocityVariance": 0.41,
    "pointerStraightness": 0.58,
    "clicks": 6,
    "clickIntervalVariance": 0.62,
    "scrollEvents": 41,
    "scrollVariance": 0.55,
    "keyEvents": 12,
    "keyIntervalVariance": 0.5,
    "focusChanges": 2,
    "activeMs": 184000,
    "visibilityChanges": 1,
    "timeToFirstInteractionMs": 1400,
    "automatedFlag": false,
    "touchEvents": 0,
    "inputMethod": "mixed"
  }
}

# Never sent: keystrokes, text, raw coordinates,
# or any cross-site identifier.`;

const FEATURES: { label: string; detail: string; note: string }[] = [
  {
    label: "pointerEntropy",
    detail: "Directional spread of pointer movement, bucketed into 16 directions.",
    note: "0–1",
  },
  {
    label: "pointerVelocityVariance",
    detail: "Coefficient of variation of pointer speed samples.",
    note: "0–2",
  },
  {
    label: "pointerStraightness",
    detail: "Net displacement divided by total path length.",
    note: "0–1",
  },
  {
    label: "clickIntervalVariance",
    detail: "Variation between click timestamps.",
    note: "0–2",
  },
  {
    label: "scrollVariance",
    detail: "Variation in scroll velocity across the session.",
    note: "0–2",
  },
  {
    label: "keyIntervalVariance",
    detail: "Variation between key-down timestamps — never the keys.",
    note: "0–2",
  },
  {
    label: "activeMs",
    detail: "Time the tab was visible and the session was engaged.",
    note: "ms",
  },
  {
    label: "timeToFirstInteractionMs",
    detail: "Delay from init to the first observed interaction.",
    note: "ms",
  },
  {
    label: "inputMethod",
    detail: "pointer · keyboard · touch · mixed · none.",
    note: "enum",
  },
  {
    label: "automatedFlag",
    detail: "Whether the browser self-identifies as controlled.",
    note: "bool",
  },
];

export default function SdkPage() {
  const sessions = allInteractions().filter((session) => session.consent);
  const suspicious = sessions.filter(
    (session) => session.assessment.state === "suspicious",
  ).length;

  return (
    <div className="sdk-page">
      <section className="sdk-hero">
        <div className="shell sdk-hero-grid">
          <div className="sdk-hero-copy">
            <span className="eyebrow eyebrow-light">The reusable layer</span>
            <h1>
              One script.
              <br />
              <em>Portable evidence.</em>
            </h1>
            <p>
              HumanOnly is not a place you have to move to. It is a small, inspectable
              layer you can attach to the publication you already run. Add the script,
              collect consented evidence, and display a signed badge anywhere on the web.
            </p>
            <div className="sdk-hero-actions">
              <Link href="#install" className="btn btn-acid">
                Read the integration guide
                <span className="btn-arrow" aria-hidden="true">↓</span>
              </Link>
              <Link href="/demo/external" className="sdk-hero-link">
                See the simulated integration ↗
              </Link>
            </div>
            <div className="sdk-hero-stats">
              <span>
                <b>17.3 kB</b>
                bundled
              </span>
              <span>
                <b>{sessions.length.toLocaleString()}</b>
                consented sessions
              </span>
              <span>
                <b>{suspicious}</b>
                automated, filtered
              </span>
              <span>
                <b>0</b>
                keystrokes collected
              </span>
            </div>
          </div>

          <div className="sdk-hero-mark" aria-hidden="true">
            <div className="sdk-mark-ring sdk-mark-ring-a" />
            <div className="sdk-mark-ring sdk-mark-ring-b" />
            <div className="sdk-mark-core">
              <LogoMark size={72} />
            </div>
            <span className="sdk-mark-label mono">@humanonly/sdk</span>
            <span className="sdk-mark-version mono">v0.1.0 · prototype</span>
          </div>
        </div>
      </section>

      <section className="sdk-toc">
        <div className="shell sdk-toc-inner">
          <span className="mono">On this page</span>
          <a href="#install">Install</a>
          <a href="#quickstart">Quickstart</a>
          <a href="#badge">Badge</a>
          <a href="#consent">Consent</a>
          <a href="#signals">Signals</a>
          <a href="#protocol">Protocol</a>
          <a href="#privacy">Privacy</a>
          <a href="#limitations">Limitations</a>
        </div>
      </section>

      <section className="section sdk-section" id="install">
        <div className="shell sdk-grid-2">
          <div className="sdk-copy">
            <span className="eyebrow">01 · Install</span>
            <h2>Serve the bundle, or import the module.</h2>
            <p>
              The prototype is framework-agnostic. The compiled bundle is a single IIFE
              that registers a global <span className="mono">HumanOnly</span>, a{" "}
              <span className="mono">&lt;humanonly-badge&gt;</span> custom element, and
              an auto-init routine for script attributes.
            </p>
            <p className="sdk-note">
              The package is intentionally small. It collects only aggregate interaction
              features in the browser and sends them to your attestation endpoint — no
              vendor round-trips, no third-party tracker. The source ships in this repo;
              the npm name is a placeholder, not a published package.
            </p>
            <div className="sdk-inline-list">
              <span><b>Runtime</b> Any modern browser, SSR-safe</span>
              <span><b>Dependencies</b> None</span>
              <span><b>Entry</b> IIFE + ESM source</span>
            </div>
          </div>
          <CodeBlock code={INSTALL_SNIPPET} filename="terminal" />
        </div>
      </section>

      <section className="section sdk-section sdk-section-alt" id="quickstart">
        <div className="shell">
          <div className="sdk-copy sdk-copy-wide">
            <span className="eyebrow">02 · Quickstart</span>
            <h2>The shortest path to an attested page.</h2>
            <p>
              Add the script with a <span className="mono">data-humanonly</span> attribute
              and the SDK initialises itself. The reader is asked for consent before a
              single feature is collected.
            </p>
          </div>
          <div className="sdk-code-pair">
            <CodeBlock code={SCRIPT_SNIPPET} filename="index.html" />
            <CodeBlock code={MODULE_SNIPPET} filename="integrate.ts" />
          </div>
          <div className="sdk-callout">
            <span className="network-dot" />
            <p>
              <b>Consent is the default.</b> Without an explicit grant, the SDK stores
              nothing. An integrator can wire their own consent gate with{" "}
              <span className="mono">consentRequired: false</span>, but then they own that
              obligation; the default never silently assumes consent.
            </p>
          </div>
        </div>
      </section>

      <section className="section sdk-section" id="badge">
        <div className="shell sdk-grid-2 sdk-grid-2-reverse">
          <div className="sdk-badge-demo">
            <div className="sdk-badge-frame">
              <div className="sdk-badge-top">
                <span className="attestation-brand">
                  <LogoMark size={17} />
                  HumanOnly attestation
                </span>
                <span className="status-pill status-pill-compact" data-state="supported">
                  <span className="status-dot" />
                  Supported
                </span>
              </div>
              <div className="sdk-badge-score">
                <span className="sdk-badge-num">87</span>
                <div>
                  <span className="mono">Human participation evidence</span>
                  <p>A consistent body of human reader evidence.</p>
                </div>
              </div>
              <div className="sdk-badge-lines">
                <span><em>Reader evidence</em><b>91</b></span>
                <span><em>Content provenance</em><b>88</b></span>
                <span><em>Publisher reputation</em><b>79</b></span>
              </div>
              <div className="sdk-badge-foot">
                <span>9 reader sessions</span>
                <span>sig 4f9a…</span>
              </div>
            </div>
            <p className="sdk-badge-caption mono">
              Live <span className="mono">&lt;humanonly-badge&gt;</span> · rendered in an
              isolated iframe
            </p>
          </div>
          <div className="sdk-copy">
            <span className="eyebrow">03 · The badge</span>
            <h2>Evidence you can size like a card.</h2>
            <p>
              The badge is a web component wrapping a same-origin iframe. It renders the
              current attestation — score, state, the three contributing lines and the
              signature prefix — and styles itself inside the frame, so it will not
              collide with the host page&apos;s CSS.
            </p>
            <div className="sdk-inline-list">
              <span><b>Element</b> &lt;humanonly-badge&gt;</span>
              <span><b>Attributes</b> article, site-id, theme, endpoint</span>
              <span><b>Isolation</b> iframe · same-origin</span>
            </div>
          </div>
        </div>
        <div className="shell">
          <CodeBlock code={EMBED_SNIPPET} filename="badge.html" />
        </div>
      </section>

      <section className="section sdk-section sdk-section-alt" id="consent">
        <div className="shell sdk-grid-2">
          <div className="sdk-copy">
            <span className="eyebrow">04 · Consent &amp; control</span>
            <h2>A gate, not a dark pattern.</h2>
            <p>
              The consent panel is rendered in a shadow root, so host styles can&apos;t
              distort it and its styles can&apos;t leak. It explains exactly what is
              measured, then offers two honest choices.
            </p>
            <ul className="sdk-bullet-list">
              <li>
                <b>Allow signals</b> — collect aggregate interaction features for the
                current session.
              </li>
              <li>
                <b>Essential only</b> — store nothing, collect nothing, keep reading.
              </li>
              <li>
                <b>Manage</b> — any time, reopen the gate and change the choice.
              </li>
            </ul>
            <p className="sdk-note">
              Consent is stored under a single local key
              (<span className="mono">humanonly_consent_v1</span>) and is never shared
              across sites.
            </p>
          </div>
          <CodeBlock code={CONSENT_SNIPPET} filename="consent.ts" />
        </div>
      </section>

      <section className="section sdk-section" id="signals">
        <div className="shell">
          <div className="sdk-copy sdk-copy-wide">
            <span className="eyebrow">05 · What is measured</span>
            <h2>Aggregates only. No raw input, ever.</h2>
            <p>
              The SDK reduces a session to a fixed feature packet before anything leaves
              the browser. If an input method is unavailable — a keyboard-only reader, a
              touch device — the assessment credits alternative input rather than treating
              a missing pointer trace as evidence of automation.
            </p>
          </div>

          <div className="sdk-feature-table">
            <div className="sdk-feature-head">
              <span>Feature</span>
              <span>What it captures</span>
              <span>Range</span>
            </div>
            {FEATURES.map((feature) => (
              <div className="sdk-feature-row" key={feature.label}>
                <code>{feature.label}</code>
                <span>{feature.detail}</span>
                <span className="mono">{feature.note}</span>
              </div>
            ))}
          </div>

          <div className="sdk-never">
            <div>
              <span className="eyebrow">Never collected</span>
              <h3>The list is short on purpose.</h3>
            </div>
            <ul>
              <li>Keystrokes or any text you type</li>
              <li>Raw pointer or touch coordinates</li>
              <li>Cross-site identifiers or profiles</li>
              <li>Page contents or reading history</li>
              <li>Anything from a page you have not consented on</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section sdk-section sdk-section-alt" id="protocol">
        <div className="shell">
          <div className="sdk-copy sdk-copy-wide">
            <span className="eyebrow">06 · The protocol</span>
            <h2>Two endpoints. One signed record.</h2>
            <p>
              The public surface is deliberately small: ingest aggregate features, and
              read a signed attestation. Reads are public; writes require an allowlisted
              origin and answer CORS preflight, so the SDK can run on a publisher&apos;s
              own domain. In production the signature would be an asymmetric credential;
              in this prototype it is an HMAC so the receipt is verifiable within the
              demo.
            </p>
          </div>
          <div className="sdk-proto-grid">
            <div>
              <span className="sdk-proto-tag mono">Read</span>
              <CodeBlock code={API_SNIPPET} filename="GET attestation" />
            </div>
            <div>
              <span className="sdk-proto-tag mono">Write</span>
              <CodeBlock code={INTERACTION_SNIPPET} filename="POST interactions" />
            </div>
          </div>
          <div className="sdk-state-table">
            <div className="sdk-state-row sdk-state-head">
              <span>State</span>
              <span>Meaning</span>
            </div>
            <div className="sdk-state-row">
              <span><span className="status-pill status-pill-compact" data-state="supported"><span className="status-dot" />Supported</span></span>
              <span>Sufficient evidence of human participation; included in the trust score.</span>
            </div>
            <div className="sdk-state-row">
              <span><span className="status-pill status-pill-compact" data-state="uncertain"><span className="status-dot" />Uncertain</span></span>
              <span>Evidence is limited or mixed. Never treated as guilt.</span>
            </div>
            <div className="sdk-state-row">
              <span><span className="status-pill status-pill-compact" data-state="suspicious"><span className="status-dot" />Suspicious</span></span>
              <span>Patterns consistent with automation. Reported, then excluded from trust.</span>
            </div>
            <div className="sdk-state-row">
              <span><span className="status-pill status-pill-compact" data-state="insufficient"><span className="status-dot" />Insufficient evidence</span></span>
              <span>No usable signal. Recorded as unknown, never as automation.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section sdk-section" id="privacy">
        <div className="shell sdk-privacy">
          <div className="sdk-privacy-head">
            <span className="eyebrow">07 · Privacy by default</span>
            <h2>Evidence of a session, not a dossier on a person.</h2>
          </div>
          <div className="sdk-privacy-grid">
            <div>
              <span className="mono">Purpose limitation</span>
              <p>
                Features exist to describe interaction quality for one article. They are
                not repurposed for advertising, ranking people, or building profiles.
              </p>
            </div>
            <div>
              <span className="mono">Site-scoped identity</span>
              <p>
                The visitor id is random and namespaced per site. The same browser gets a
                different id on a different site; nothing links the two.
              </p>
            </div>
            <div>
              <span className="mono">Consent before collection</span>
              <p>
                No listener attaches until consent is granted. Declining is a first-class
                choice, not an exit trap.
              </p>
            </div>
            <div>
              <span className="mono">Accessibility-aware</span>
              <p>
                Keyboard and touch sessions are credited on their own terms. A missing
                pointer trace is never, by itself, evidence of a bot.
              </p>
            </div>
            <div>
              <span className="mono">No cross-site graph</span>
              <p>
                HumanOnly does not join sessions across publications. Reputation is scoped
                to a publisher record, not a person.
              </p>
            </div>
            <div>
              <span className="mono">Portable, not captive</span>
              <p>
                The attestation is plain JSON with a signature. Export it, re-host it, or
                walk away; the evidence travels with the piece.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="sdk-limitations" id="limitations">
        <div className="shell sdk-limitations-inner">
          <div className="sdk-limitations-copy">
            <span className="eyebrow eyebrow-light">08 · Limitations</span>
            <h2>
              This is an evidence layer,
              <br />
              <em>not a truth machine.</em>
            </h2>
            <p>
              We would rather state the limits than overclaim. HumanOnly provides evidence,
              and evidence can be gamed. Its value is that the evidence is legible,
              inspectable, and honest about its own confidence.
            </p>
          </div>
          <ul className="sdk-limitations-list">
            <li>
              <b>Sophisticated automation can imitate a hand.</b> Hardware-level and
              human-in-the-loop farms defeat behavioural signals.
            </li>
            <li>
              <b>A human can publish machine text.</b> Provenance documents process; it
              cannot determine authorship or originality.
            </li>
            <li>
              <b>Absence of evidence is not evidence.</b> A short session, a background
              tab or an assistive device lowers confidence — not character.
            </li>
            <li>
              <b>Rules, not a trained classifier.</b> The prototype scores with explainable
              heuristics. A production model would need calibration and independent audit.
            </li>
            <li>
              <b>New publishers are not punished.</b> A thin history produces low
              confidence, and confidence is displayed separately from the score.
            </li>
          </ul>
        </div>
      </section>

      <section className="sdk-cta">
        <div className="shell sdk-cta-inner">
          <div>
            <span className="eyebrow">Try the whole loop</span>
            <h2>Send a human and a script through the same API.</h2>
          </div>
          <div className="sdk-cta-actions">
            <Link href="/demo/lab" className="btn btn-ink btn-large">
              Open the evidence lab
              <span className="btn-arrow" aria-hidden="true">↗</span>
            </Link>
            <Link href="/demo/external" className="btn btn-outline btn-large">
              Visit The Long Field
            </Link>
          </div>
          <div className="sdk-cta-tags">
            <LabelChip label="human-created" />
            <LabelChip label="ai-assisted" />
            <LabelChip label="ai-generated" />
            <span className="mono">transparent by default</span>
          </div>
        </div>
      </section>
    </div>
  );
}
