import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy & data",
  description:
    "What HumanOnly collects, what it never collects, and how consent works. Aggregate interaction evidence only.",
};

const COLLECTED = [
  {
    label: "Interaction aggregates",
    detail:
      "Pointer sample count, distance, directional spread, velocity variance and straightness; click and scroll counts and interval variance; key-event count and interval variance; focus and visibility changes; active time; time to first interaction; touch count; input method.",
  },
  {
    label: "Session context",
    detail:
      "The article id, the site id, the page path, the SDK version, and a consent boolean. The page path is used to confirm where a session happened, not to rebuild a browsing history.",
  },
  {
    label: "Random identifiers",
    detail:
      "A visitor id kept in this site's local storage, and a per-page-load session id. Both are random. The visitor id is scoped to the site id and is never sent with a cross-site profile.",
  },
];

const NEVER = [
  "Keystrokes or the characters you type",
  "Text you select, copy or paste",
  "Raw pointer or touch coordinates",
  "Screen recordings, audio or camera input",
  "Cross-site identifiers or advertising profiles",
  "Your name or email, unless you separately sign in to this demo",
];

export default function PrivacyPage() {
  return (
    <div className="sdk-page">
      <section className="sdk-hero">
        <div className="shell">
          <div className="sdk-hero-copy">
            <span className="eyebrow eyebrow-light">Privacy &amp; data</span>
            <h1>
              Aggregate evidence.
              <br />
              <em>Nothing personal.</em>
            </h1>
            <p>
              HumanOnly measures how a page is used, not who is using it. This page lists
              exactly what the SDK sends, what it never sends, and how you can turn
              collection off.
            </p>
            <div className="sdk-hero-actions">
              <Link href="/sdk#privacy" className="btn btn-acid">
                Read the technical detail
                <span className="btn-arrow" aria-hidden="true">↗</span>
              </Link>
              <Link href="/sdk#limitations" className="sdk-hero-link">
                What the evidence cannot prove ↗
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section sdk-section">
        <div className="shell sdk-copy sdk-copy-wide">
          <span className="eyebrow">01 · What is collected</span>
          <h2>Only the features needed to assess a session.</h2>
          <p>
            The SDK reduces a visit in the browser before anything is sent. It never
            uploads a raw event stream, and the server never receives an input log it could
            replay.
          </p>
          <div className="privacy-list">
            {COLLECTED.map((item) => (
              <article key={item.label} className="privacy-item">
                <h3>{item.label}</h3>
                <p>{item.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section sdk-section sdk-section-alt">
        <div className="shell sdk-copy sdk-copy-wide">
          <span className="eyebrow">02 · What is never collected</span>
          <h2>The negative space is the product.</h2>
          <p>
            A behavioural signal is only useful if it can be inspected. Just as important
            is what stays out of the packet:
          </p>
          <ul className="privacy-never">
            {NEVER.map((item) => (
              <li key={item}>
                <span aria-hidden="true">×</span>
                {item}
              </li>
            ))}
          </ul>
          <p className="sdk-note">
            HumanOnly is not an AI detector. It does not read your words or judge your
            writing. It records whether a session shows the shape of human interaction,
            and it says so with a confidence value and visible reasons.
          </p>
        </div>
      </section>

      <section className="section sdk-section">
        <div className="shell sdk-copy sdk-copy-wide">
          <span className="eyebrow">03 · Consent</span>
          <h2>A gate before any collection.</h2>
          <p>
            On a page that uses the default configuration, the SDK shows a consent notice
            before it collects interaction features. You have two choices:
          </p>
          <div className="privacy-choices">
            <article>
              <h3>Allow signals</h3>
              <p>
                Aggregate interaction features are sent to the site&apos;s HumanOnly
                endpoint and used in that article&apos;s evidence record.
              </p>
            </article>
            <article>
              <h3>Essential only</h3>
              <p>
                Nothing is collected or sent. The page works normally, and the badge shows
                a neutral state rather than a verdict.
              </p>
            </article>
          </div>
          <p>
            Your choice is stored in this site&apos;s local storage under{" "}
            <span className="mono">humanonly_consent_v1</span>. It is not shared across
            sites. To change it, clear that key for this site, or use the site&apos;s
            consent control if it provides one.
          </p>
        </div>
      </section>

      <section className="section sdk-section sdk-section-alt">
        <div className="shell sdk-copy sdk-copy-wide">
          <span className="eyebrow">04 · Storage, retention and access</span>
          <h2>One demo database, no third parties.</h2>
          <p>
            This deployment is a prototype. Consented sessions are written to a JSON
            database on the application server. There is no third-party analytics
            processor, no advertising exchange, and no data broker.
          </p>
          <ul className="privacy-bullets">
            <li>
              <b>Public reads.</b> Signed attestations are public by design so anyone can
              inspect the record. They contain aggregate counts and scores, not visitor
              identifiers.
            </li>
            <li>
              <b>Ephemeral hosting.</b> The demo runs on a free Render instance with an
              ephemeral disk. A redeploy or restart can reset the database to its
              deterministic seed.
            </li>
            <li>
              <b>Rate limiting.</b> IP addresses may be held briefly in memory to stop
              accidental floods. They are not written to the database.
            </li>
            <li>
              <b>No account required.</b> Reading an article does not create an account or
              require an email address.
            </li>
          </ul>
        </div>
      </section>

      <section className="section sdk-section">
        <div className="shell sdk-copy sdk-copy-wide">
          <span className="eyebrow">05 · Verification</span>
          <h2>Evidence you can check, not just read.</h2>
          <p>
            Each attestation is signed with an HMAC and returned with signature headers.
            The signature is a prototype of a verifiable receipt: it lets a reader confirm
            that the payload they received is the payload the server produced. It is not a
            claim that the session was human, and it is not a legal certification.
          </p>
          <p className="sdk-note">
            In production, the HMAC would move to an asymmetric key so third parties could
            verify without holding the signing secret. The limitations are documented on
            the <Link href="/sdk#limitations">SDK page</Link>.
          </p>
        </div>
      </section>
    </div>
  );
}
