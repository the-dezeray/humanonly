import Link from "next/link";
import { ArticleCard } from "@/components/article-card";
import { AttestationCard } from "@/components/attestation-card";
import { Avatar } from "@/components/avatar";
import { CodeBlock } from "@/components/code-block";
import { LabelChip, StatusPill } from "@/components/chips";
import { LogoMark } from "@/components/logo";
import { ScoreRing } from "@/components/score-ring";
import { attestationForArticle } from "@/lib/attestation";
import {
  allInteractions,
  allUsers,
  feedArticles,
  findUserById,
  publishedArticles,
} from "@/lib/db";
import type { ArticleAttestation } from "@/lib/types";
import { formatDate, readingTime } from "@/lib/utils";

const SDK_SNIPPET = `import { HumanOnly } from "@humanonly/sdk";

const human = new HumanOnly({
  siteId: "the-long-field",
  consentRequired: true,
});

human.init({
  articleId: "art_long_field",
  onAssessment: (assessment) => {
    console.log(assessment.state, assessment.score);
  },
});
// The badge is a web component:
// <humanonly-badge article="art_long_field" />

const record = await human.getAssessment("art_long_field");
console.log(record.overall, record.signature);`;

export default function HomePage() {
  const articles = feedArticles();
  const featured = articles[0];
  const side = articles.slice(1, 4);
  const authors = allUsers();
  const authorOf = (id: string) => authors.find((user) => user.id === id)!;

  const attestations = new Map<string, ArticleAttestation>();
  for (const article of articles.slice(0, 6)) {
    attestations.set(article.id, attestationForArticle(article));
  }
  const featuredAttestation = featured ? attestations.get(featured.id) : undefined;
  const sessions = allInteractions().filter((session) => session.consent);
  const totalSessions = sessions.length;
  const filtered = sessions.filter((session) => session.assessment.state === "suspicious").length;
  const writers = authors.filter(
    (user) => publishedArticles().some((article) => article.authorId === user.id),
  );

  return (
    <>
      <section className="home-hero">
        <div className="shell hero-grid">
          <div className="hero-copy fade-up">
            <span className="eyebrow">A human-participation evidence layer for publishing</span>
            <h1>
              The web,
              <br />
              with <em>people</em>
              <br />
              in it.
            </h1>
            <p className="hero-lede">
              HumanOnly measures evidence of human participation — how a piece was made,
              how it was edited, and how readers actually behaved. Not a verdict. A record
              you can inspect.
            </p>
            <div className="hero-actions">
              <Link href="#journal" className="btn btn-ink btn-large">
                Read the journal
                <span className="btn-arrow" aria-hidden="true">↓</span>
              </Link>
              <Link href="/sdk" className="btn btn-outline btn-large">
                Install the SDK
              </Link>
            </div>
            <div className="hero-foot">
              <div className="hero-avatars">
                {writers.slice(0, 3).map((writer) => (
                  <Avatar
                    key={writer.id}
                    name={writer.name}
                    hue={writer.avatarHue}
                    size={30}
                  />
                ))}
              </div>
              <p>
                <strong>{writers.length} independent writers.</strong>{" "}
                {totalSessions.toLocaleString()} consented reader sessions.{" "}
                {filtered} automated {filtered === 1 ? "session" : "sessions"} filtered
                from trust scores.
              </p>
            </div>
          </div>

          <div className="hero-art fade-up fade-up-2">
            <div className="hero-art-grid" aria-hidden="true" />
            <span className="hero-orbit hero-orbit-a" aria-hidden="true" />
            <span className="hero-orbit hero-orbit-b" aria-hidden="true" />
            <span className="hero-coord mono" aria-hidden="true">
              51.5072° N · evidence layer
            </span>
            {featured && featuredAttestation && (
              <div className="hero-attestation-wrap">
                <AttestationCard
                  attestation={featuredAttestation}
                  variant="hero"
                  showTitle
                  showLink={false}
                />
              </div>
            )}
            <div className="hero-float hero-float-a">
              <span className="network-dot" />
              <span>
                <b>Attestation signed</b>
                <em>HMAC · v1 protocol</em>
              </span>
            </div>
            <div className="hero-float hero-float-b">
              <span className="hero-float-mark">↳</span>
              <span>
                <b>{filtered} scripted {filtered === 1 ? "session" : "sessions"}</b>
                <em>filtered, not punished</em>
              </span>
            </div>
          </div>
        </div>

        <div className="shell">
          <div className="hero-ribbon fade-up fade-up-3">
            <span className="ribbon-item">
              <LogoMark size={18} />
              Evidence, not proof
            </span>
            <span className="ribbon-sep" />
            <span className="ribbon-item">Consent-first by default</span>
            <span className="ribbon-sep" />
            <span className="ribbon-item">No keystrokes, text or cross-site profiles</span>
            <span className="ribbon-sep" />
            <span className="ribbon-item">Portable across the web</span>
            <Link href="/sdk#limitations" className="ribbon-link">
              Read the limits ↗
            </Link>
          </div>
        </div>
      </section>

      <section className="section home-journal" id="journal">
        <div className="shell">
          <div className="section-head">
            <div>
              <span className="eyebrow">The journal · attested writing</span>
              <h2>
                Writing, with the
                <br />
                <em>evidence attached.</em>
              </h2>
            </div>
            <p className="section-head-copy">
              Every published piece carries a provenance record and a live reader
              assessment. Readers can open the underlying signals — including the ones
              that weaken the claim.
            </p>
          </div>

          {featured && (
            <div className="home-feature-grid">
              <ArticleCard
                article={featured}
                author={authorOf(featured.authorId)}
                attestation={featuredAttestation}
                variant="featured"
                index={0}
              />
              <div className="home-side">
                <div className="home-side-head">
                  <span className="mono">Also in the journal</span>
                  <Link href="/authors" className="text-button">
                    Browse writers
                  </Link>
                </div>
                {side.map((article, index) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    author={authorOf(article.authorId)}
                    attestation={attestations.get(article.id)}
                    variant="row"
                    index={index + 1}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="home-question">
        <div className="shell">
          <div className="question-head">
            <span className="eyebrow eyebrow-light">A different question</span>
            <h2>
              CAPTCHA asks if you&apos;re human.
              <br />
              HumanOnly asks <em>what the evidence says.</em>
            </h2>
          </div>
          <div className="question-grid">
            <div className="question-row">
              <span className="question-label">CAPTCHA</span>
              <span className="question-ask">Are you a human?</span>
              <span className="question-answer">A gate. One binary moment.</span>
            </div>
            <div className="question-row">
              <span className="question-label">Bot detection</span>
              <span className="question-ask">Is this traffic automated?</span>
              <span className="question-answer">A perimeter. Blocks first, explains later.</span>
            </div>
            <div className="question-row">
              <span className="question-label">AI detection</span>
              <span className="question-ask">Was this text generated?</span>
              <span className="question-answer">A guess. Often unreliable, rarely inspectable.</span>
            </div>
            <div className="question-row question-row-us">
              <span className="question-label">HumanOnly</span>
              <span className="question-ask">What evidence of human participation exists?</span>
              <span className="question-answer">
                A record. Multiple signals, confidence levels, visible limitations.
              </span>
            </div>
          </div>
          <div className="question-foot">
            <span>
              The distinction matters because a missing mouse trace is not proof of a bot —
              and a human can still type a machine&apos;s words.
            </span>
            <Link href="/sdk#limitations">Why we say evidence, not proof ↗</Link>
          </div>
        </div>
      </section>

      <section className="section home-signals">
        <div className="shell">
          <div className="section-head">
            <div>
              <span className="eyebrow">Three kinds of evidence</span>
              <h2>
                Authors and audiences.
                <br />
                <em>Both sides of the page.</em>
              </h2>
            </div>
            <p className="section-head-copy">
              The assessment separates reader participation, creation provenance, and
              publisher reputation. Confidence is shown independently from the score.
            </p>
          </div>

          <div className="signal-cards">
            <article className="signal-card">
              <div className="signal-card-top">
                <span className="signal-card-num">01</span>
                <span className="mono">Audience</span>
              </div>
              <h3>Human participation</h3>
              <p>
                Consented pointer, scroll, touch and keyboard timing — never the
                characters typed. Alternative input gets equivalent credit.
              </p>
              <div className="signal-card-viz">
                <ScoreRing score={featuredAttestation?.humanParticipation.score ?? 91} size={92} />
                <div className="signal-card-reasons">
                  <span>Organic pointer trace</span>
                  <span>Human-scale irregularity</span>
                  <span>Sustained attention</span>
                </div>
              </div>
            </article>
            <article className="signal-card">
              <div className="signal-card-top">
                <span className="signal-card-num">02</span>
                <span className="mono">Authors</span>
              </div>
              <h3>Content provenance</h3>
              <p>
                Editing sessions, revisions, paste events and time between draft and
                publication. Documented process, not authorship detection.
              </p>
              <div className="signal-card-viz">
                <ScoreRing
                  score={featuredAttestation?.provenance.score ?? 84}
                  size={92}
                  state={featuredAttestation?.provenance.state === "limited" ? "suspicious" : "supported"}
                />
                <div className="signal-card-reasons">
                  <span>Typed, not pasted</span>
                  <span>6 revisions recorded</span>
                  <span>9-day creation window</span>
                </div>
              </div>
            </article>
            <article className="signal-card">
              <div className="signal-card-top">
                <span className="signal-card-num">03</span>
                <span className="mono">Network</span>
              </div>
              <h3>Publisher reputation</h3>
              <p>
                Publishing history, reader evidence and transparent labels. A new writer
                is not punished — their confidence is simply lower.
              </p>
              <div className="signal-card-viz">
                <ScoreRing
                  score={featuredAttestation?.publisher.score ?? 76}
                  size={92}
                  state="supported"
                />
                <div className="signal-card-reasons">
                  <span>620 days of history</span>
                  <span>3 published pieces</span>
                  <span>Declared process</span>
                </div>
              </div>
            </article>
          </div>
          <p className="signal-disclaimer">
            Illustrative values from the prototype dataset. Scores are explainable
            heuristics, not validated measurements of personhood.
          </p>
        </div>
      </section>

      <section className="home-sdk">
        <div className="shell home-sdk-grid">
          <div className="home-sdk-copy">
            <span className="eyebrow eyebrow-light">The reusable layer</span>
            <h2>
              Install once.
              <br />
              <em>Attest anywhere.</em>
            </h2>
            <p>
              HumanOnly doesn&apos;t need to own the content. Add one script to an existing
              publication, collect consented evidence, and display a portable badge. The
              blog is the demonstration. The SDK is the product.
            </p>
            <ul className="home-sdk-list">
              <li>One script tag or module import</li>
              <li>Consent gate included</li>
              <li>Embeddable <span className="mono">&lt;humanonly-badge&gt;</span></li>
              <li>Signed JSON attestations</li>
            </ul>
            <div className="home-sdk-actions">
              <Link href="/sdk" className="btn btn-acid">
                Read the SDK docs
                <span className="btn-arrow" aria-hidden="true">↗</span>
              </Link>
              <Link href="/demo/external" className="home-sdk-link">
                See the simulated integration ↗
              </Link>
            </div>
          </div>
          <div className="home-sdk-code">
            <CodeBlock code={SDK_SNIPPET} filename="integrate.ts" />
            <div className="home-sdk-tag">
              <span className="network-dot" />
              <span>
                <b>Source bundle in the repo</b>
                <em>prototype · not yet published to npm</em>
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="section home-attestations">
        <div className="shell">
          <div className="section-head">
            <div>
              <span className="eyebrow">Live from the attestation API</span>
              <h2>
                Every score has
                <br />
                <em>a receipt.</em>
              </h2>
            </div>
            <Link href="/api/v1/articles/the-quiet-web-is-being-rebuilt-by-hand/attestation" className="btn btn-outline">
              View raw JSON
              <span className="btn-arrow" aria-hidden="true">↗</span>
            </Link>
          </div>

          <div className="attestation-table">
            <div className="attestation-table-head">
              <span>Piece</span>
              <span>Reader evidence</span>
              <span>Provenance</span>
              <span>Publisher</span>
              <span>Overall</span>
            </div>
            {articles.slice(0, 4).map((article) => {
              const record = attestations.get(article.id);
              if (!record) return null;
              return (
                <Link
                  key={article.id}
                  href={`/articles/${article.slug}`}
                  className="attestation-table-row"
                >
                  <span className="attestation-table-piece">
                    <LabelChip label={article.label} />
                    <b>{article.title}</b>
                    <em>
                      {formatDate(article.publishedAt ?? article.updatedAt, "short")} ·{" "}
                      {readingTime(article.content)} min
                    </em>
                  </span>
                  <span className="attestation-table-score">
                    {record.humanParticipation.sessions
                      ? record.humanParticipation.score
                      : "—"}
                    <StatusPill state={record.humanParticipation.state} compact />
                  </span>
                  <span className="attestation-table-score">{record.provenance.score}</span>
                  <span className="attestation-table-score">{record.publisher.score}</span>
                  <span className="attestation-table-overall">
                    {record.overall}
                    <span aria-hidden="true">↗</span>
                  </span>
                </Link>
              );
            })}
          </div>
          <p className="attestation-table-note">
            Signed, explainable records from{" "}
            <span className="mono">/api/v1/articles/:id/attestation</span>. Suspicious
            sessions are reported separately and excluded from the trust score.
          </p>
        </div>
      </section>

      <section className="home-demo">
        <div className="shell">
          <div className="home-demo-inner">
            <div className="home-demo-copy">
              <span className="eyebrow">The evidence lab</span>
              <h2>
                A person and a script
                <br />
                walk into a page.
              </h2>
              <p>
                Send the same server a human session and an automated one. Watch the
                assessment separate them — and read the exact signals behind each result.
              </p>
              <Link href="/demo/lab" className="btn btn-ink btn-large">
                Open the lab
                <span className="btn-arrow" aria-hidden="true">↗</span>
              </Link>
            </div>
            <div className="home-demo-cards">
              <div className="demo-result demo-result-human">
                <div className="demo-result-head">
                  <span className="mono">Human reader</span>
                  <StatusPill state="supported" compact />
                </div>
                <div className="demo-result-main">
                  <span className="demo-result-score">91</span>
                  <div>
                    <b>Organic pointer trace</b>
                    <span>8.4s first input · 4m dwell</span>
                  </div>
                </div>
                <div className="demo-result-bars">
                  <span style={{ width: "92%" }} />
                </div>
              </div>
              <div className="demo-result demo-result-bot">
                <div className="demo-result-head">
                  <span className="mono">Scripted session</span>
                  <StatusPill state="suspicious" compact />
                </div>
                <div className="demo-result-main">
                  <span className="demo-result-score">12</span>
                  <div>
                    <b>Mechanical pointer trace</b>
                    <span>0.04 entropy · uniform clicks</span>
                  </div>
                </div>
                <div className="demo-result-bars">
                  <span style={{ width: "12%" }} />
                </div>
              </div>
              <span className="demo-arrow" aria-hidden="true">
                same API →
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="home-manifesto">
        <div className="shell home-manifesto-inner">
          <LogoMark size={34} />
          <blockquote>
            “The winning demonstration is not a fancy score. It&apos;s showing that a
            publisher can install one script on the existing web and obtain{" "}
            <em>useful, transparent evidence</em> without moving their content.”
          </blockquote>
          <div className="manifesto-foot">
            <span>HumanOnly · product thesis</span>
            <Link href="/demo/external">See the external integration ↗</Link>
          </div>
        </div>
      </section>
    </>
  );
}
