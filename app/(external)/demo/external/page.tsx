import Link from "next/link";
import type { Metadata } from "next";
import { ExternalDemoReader } from "@/components/external-demo-client";
import { renderMarkdown } from "@/lib/markdown";
import { findArticle, findUserById } from "@/lib/db";
import { attestationForArticle } from "@/lib/attestation";
import { externalDemoArticle, externalDemoSiteId } from "@/lib/demo";
import { formatDate, readingTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Notes from the long field — The Long Field",
  description:
    "An independent journal about place and attention, carrying a portable HumanOnly attestation.",
};

export default function ExternalDemoPage() {
  const article = findArticle(externalDemoArticle);
  const author = article ? findUserById(article.authorId) : undefined;
  if (!article || !author) {
    return (
      <div className="field-shell" style={{ padding: "80px 0" }}>
        <h1>Demo article unavailable</h1>
        <p>Reset the database with `pnpm seed`.</p>
      </div>
    );
  }
  const attestation = attestationForArticle(article);

  return (
    <div className="field">
      <div className="field-demo-bar">
        <span className="field-demo-tag">Simulated integration</span>
        <span>
          A different publication design on its own route — still inside this demo
          deployment. A real installation would load the absolute SDK URL from an
          allowlisted origin.
        </span>
        <Link href="/">← Back to HumanOnly</Link>
      </div>

      <header className="field-masthead">
        <div className="field-shell field-masthead-inner">
          <div className="field-masthead-meta">
            <span>Vol. 4 · No. 12</span>
            <span>Late autumn</span>
          </div>
          <Link href="/demo/external" className="field-wordmark">
            The Long Field
          </Link>
          <p className="field-tagline">
            A small journal about place, attention, and the things that do not scale.
          </p>
          <nav className="field-nav" aria-label="The Long Field">
            <span>Notes</span>
            <span>Walks</span>
            <span>Archive</span>
            <span>About</span>
            <span className="field-nav-current">Issue 12</span>
          </nav>
        </div>
      </header>

      <main className="field-shell field-grid">
        <article className="field-article">
          <div className="field-article-meta">
            <span>{formatDate(article.publishedAt ?? article.updatedAt)}</span>
            <span>{readingTime(article.content)} minute read</span>
            <span>Notes from the field</span>
          </div>

          <h1 className="field-title">{article.title}</h1>
          <p className="field-dek">{article.excerpt}</p>

          <div className="field-byline">
            <span className="field-byline-avatar" aria-hidden="true">
              {author.name
                .split(" ")
                .slice(0, 2)
                .map((part) => part[0])
                .join("")}
            </span>
            <div>
              <b>{author.name}</b>
              <span>Editor, The Long Field</span>
            </div>
          </div>

          <div className="field-rule" aria-hidden="true">
            <span>§</span>
          </div>

          <div className="field-body article-body">{renderMarkdown(article.content)}</div>

          <div className="field-endnote">
            <span>— end —</span>
            <p>
              This piece was written and edited by hand. Its provenance and reader evidence
              travel with it through HumanOnly.
            </p>
          </div>
        </article>

        <aside className="field-rail">
          <ExternalDemoReader
            articleId={article.id}
            siteId={externalDemoSiteId}
          />

          <div className="field-badge-slot">
            <span className="field-badge-label">Attestation badge</span>
            <humanonly-badge article={article.id} site-id={externalDemoSiteId} />
          </div>

          <div className="field-provenance">
            <span className="field-rail-title">From the publishing record</span>
            <dl>
              <div>
                <dt>Declared process</dt>
                <dd>{article.label.replace("-", " ")}</dd>
              </div>
              <div>
                <dt>Editing sessions</dt>
                <dd>{article.editStats.sessions}</dd>
              </div>
              <div>
                <dt>Provenance score</dt>
                <dd>{attestation.provenance.score}/100</dd>
              </div>
              <div>
                <dt>Reader sessions</dt>
                <dd>{attestation.humanParticipation.sessions} consented</dd>
              </div>
            </dl>
            <p>
              The badge is an isolated embed. The record is signed and available as JSON.
            </p>
          </div>

          <div className="field-install">
            <span className="field-rail-title">Installed with</span>
            <pre>
              <code>{`<script
  src="https://your-humanonly-host/sdk/humanonly.js"
  data-humanonly
  data-endpoint="https://your-humanonly-host"
  data-site-id="long-field"
  data-article="art_long_field"
></script>`}</code>
            </pre>
            <p>
              That is the entire integration shape. The publication keeps its own design,
              domain and archive; only the API origin is shared.
            </p>
          </div>
        </aside>
      </main>

      <footer className="field-footer">
        <div className="field-shell field-footer-inner">
          <div>
            <span className="field-wordmark-small">The Long Field</span>
            <p>
              A simulated publication. This page exists to show the shape of a HumanOnly
              integration on a design that does not look like the main demo blog.
            </p>
          </div>
          <div className="field-footer-links">
            <span>Built by hand</span>
            <span>No trackers</span>
            <Link href="/demo/lab">Open the evidence lab ↗</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
