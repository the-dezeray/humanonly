import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArticleCard } from "@/components/article-card";
import { ArticleCover } from "@/components/article-cover";
import { AttestationCard } from "@/components/attestation-card";
import { Avatar } from "@/components/avatar";
import { HumanOnlyReader } from "@/components/humanonly-reader";
import { LabelChip, StatusPill } from "@/components/chips";
import { ReadingProgress } from "@/components/reading-progress";
import { ScoreRing } from "@/components/score-ring";
import { SignalBars } from "@/components/signal-bars";
import { CodeBlock } from "@/components/code-block";
import { renderMarkdown } from "@/lib/markdown";
import {
  feedArticles,
  findArticleBySlug,
  findUserById,
  provenanceForArticle,
  revisionsForArticle,
} from "@/lib/db";
import { attestationForArticle } from "@/lib/attestation";
import type { Article, AssessmentState, ProvenanceAssessment } from "@/lib/types";
import { formatDate, formatDurationShort, readingTime, wordCount } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = findArticleBySlug(slug);
  if (!article) return { title: "Article not found" };
  return {
    title: article.title,
    description: article.excerpt,
    openGraph: { title: article.title, description: article.excerpt, type: "article" },
  };
}

function provenanceState(state: ProvenanceAssessment["state"]): AssessmentState {
  if (state === "supported") return "supported";
  if (state === "partial") return "uncertain";
  return "suspicious";
}

function EvidenceReasons({
  reasons,
}: {
  reasons: { tone: "positive" | "attention" | "negative"; title: string; detail: string }[];
}) {
  return (
    <ul className="evidence-reasons">
      {reasons.map((reason) => (
        <li key={reason.title} data-tone={reason.tone}>
          <span className="reason-dot" />
          <div>
            <b>{reason.title}</b>
            <p>{reason.detail}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = findArticleBySlug(slug);
  if (!article || article.status !== "published") notFound();

  const author = findUserById(article.authorId);
  if (!author) notFound();

  const attestation = attestationForArticle(article);
  const provenance = provenanceForArticle(article.id);
  const revisions = revisionsForArticle(article.id);
  const related = feedArticles()
    .filter((item) => item.id !== article.id)
    .slice(0, 3);
  const wordTotal = wordCount(article.content);

  const apiSample = JSON.stringify(
    {
      articleId: attestation.articleId,
      slug: attestation.slug,
      label: attestation.label,
      overall: attestation.overall,
      overallProvisional: attestation.overallProvisional,
      humanParticipation: {
        status: attestation.humanParticipation.state,
        score: attestation.humanParticipation.score,
        confidence: attestation.humanParticipation.confidence,
        sessions: attestation.humanParticipation.sessions,
        filteredAutomation: attestation.humanParticipation.suspicious,
      },
      provenance: {
        status: attestation.provenance.state,
        score: attestation.provenance.score,
      },
      publisher: {
        score: attestation.publisher.score,
        reputation: attestation.publisher.score,
      },
      signature: attestation.signature,
    },
    null,
    2,
  );

  const relatedWithAuthors = related
    .map((item) => ({ article: item, author: findUserById(item.authorId) }))
    .filter(
      (item): item is { article: Article; author: NonNullable<ReturnType<typeof findUserById>> } =>
        Boolean(item.author),
    );

  return (
    <div className="article-page">
      <ReadingProgress />

      <header className="article-hero">
        <div className="shell">
          <div className="article-breadcrumb">
            <Link href="/">Journal</Link>
            <span>/</span>
            <span>{article.tags[0] ?? "Writing"}</span>
            <span className="article-breadcrumb-right">
              {formatDate(article.publishedAt ?? article.updatedAt)}
            </span>
          </div>

          <div className="article-heading">
            <div className="article-heading-main">
              <LabelChip label={article.label} />
              <h1>{article.title}</h1>
              <p className="article-dek">{article.excerpt}</p>
            </div>
            <div className="article-heading-side">
              <div className="article-byline-card">
                <Avatar name={author.name} hue={author.avatarHue} size={44} />
                <div>
                  <span className="mono">Written by</span>
                  <Link href={`/authors/${author.handle}`}>{author.name}</Link>
                  <span className="article-byline-meta">
                    {readingTime(article.content)} min read · {wordTotal.toLocaleString()} words
                  </span>
                </div>
              </div>
              <div className="article-heading-score">
                <span className="mono">
                  Overall attestation{attestation.overallProvisional ? " · provisional" : ""}
                </span>
                <span className="article-heading-score-num">{attestation.overall}</span>
                <StatusPill state={attestation.humanParticipation.state} compact />
                {attestation.overallProvisional && (
                  <span className="article-heading-provisional">
                    No usable reader evidence yet, so the overall score is capped.
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="shell">
          <ArticleCover
            variant={article.cover}
            code={`HUMANONLY / ATTESTED / ${article.id.toUpperCase()}`}
            className="article-cover-wide"
          />
        </div>
      </header>

      <div className="shell article-layout">
        <div className="article-main">
          <div className="article-body">{renderMarkdown(article.content)}</div>

          <div className="article-tags">
            {article.tags.map((tag) => (
              <span key={tag} className="article-tag">
                {tag}
              </span>
            ))}
            <span className="article-tag article-tag-label">{article.label}</span>
          </div>

          <div className="article-author-card">
            <Avatar name={author.name} hue={author.avatarHue} size={54} />
            <div>
              <span className="mono">About the writer</span>
              <h3>
                <Link href={`/authors/${author.handle}`}>{author.name}</Link>
              </h3>
              <p>{author.bio}</p>
              <Link href={`/authors/${author.handle}`} className="article-author-link">
                View publishing record ↗
              </Link>
            </div>
          </div>

          <section className="evidence-section" id="evidence">
            <div className="evidence-head">
              <span className="eyebrow">The evidence behind this page</span>
              <h2>
                What we observed.
                <br />
                <em>And what we can&apos;t conclude.</em>
              </h2>
              <p>
                These are explainable heuristics, not a model verdict. Every contributing
                signal is listed, including negative adjustments and alternative-input
                credit.
              </p>
            </div>

            <div className="evidence-grid">
              <article className="evidence-card">
                <div className="evidence-card-head">
                  <div>
                    <span className="mono">Audience</span>
                    <h3>Reader participation</h3>
                  </div>
                  <ScoreRing
                    score={attestation.humanParticipation.score}
                    size={92}
                    state={attestation.humanParticipation.state}
                    muted={attestation.humanParticipation.sessions === 0}
                  />
                </div>
                <div className="evidence-stats">
                  <span>
                    <b>{attestation.humanParticipation.sessions}</b> eligible sessions
                  </span>
                  <span>
                    <b>{attestation.humanParticipation.supported}</b> supported
                  </span>
                  <span>
                    <b>{attestation.humanParticipation.suspicious}</b> filtered
                  </span>
                  {attestation.humanParticipation.insufficient > 0 && (
                    <span>
                      <b>{attestation.humanParticipation.insufficient}</b> insufficient
                    </span>
                  )}
                  <span>
                    <b>{Math.round(attestation.humanParticipation.confidence * 100)}%</b>{" "}
                    confidence
                  </span>
                </div>
                {attestation.humanParticipation.components.length > 0 && (
                  <SignalBars
                    components={attestation.humanParticipation.components.slice(0, 6)}
                    compact
                  />
                )}
                <EvidenceReasons reasons={attestation.humanParticipation.reasons} />
              </article>

              <article className="evidence-card">
                <div className="evidence-card-head">
                  <div>
                    <span className="mono">Authors</span>
                    <h3>Content provenance</h3>
                  </div>
                  <ScoreRing
                    score={attestation.provenance.score}
                    size={92}
                    state={provenanceState(attestation.provenance.state)}
                  />
                </div>
                <div className="evidence-stats">
                  <span>
                    <b>{article.editStats.sessions}</b> edit sessions
                  </span>
                  <span>
                    <b>{revisions.length}</b> revisions
                  </span>
                  <span>
                    <b>{formatDurationShort(article.editStats.activeMs)}</b> active
                  </span>
                  <span>
                    <b>{Math.round(attestation.provenance.confidence * 100)}%</b> confidence
                  </span>
                </div>
                <SignalBars components={attestation.provenance.components.slice(0, 6)} compact />
                <EvidenceReasons reasons={attestation.provenance.reasons.slice(0, 3)} />
              </article>

              <article className="evidence-card">
                <div className="evidence-card-head">
                  <div>
                    <span className="mono">Network</span>
                    <h3>Publisher reputation</h3>
                  </div>
                  <ScoreRing
                    score={attestation.publisher.score}
                    size={92}
                    state={
                      attestation.publisher.score >= 70
                        ? "supported"
                        : attestation.publisher.score >= 45
                          ? "uncertain"
                          : "suspicious"
                    }
                  />
                </div>
                <div className="evidence-stats">
                  <span>
                    <b>{attestation.publisher.articles}</b> pieces
                  </span>
                  <span>
                    <b>{Math.round(attestation.publisher.confidence * 100)}%</b> confidence
                  </span>
                  <span>
                    <b>{formatDate(attestation.publisher.since, "short")}</b> joined
                  </span>
                </div>
                <SignalBars components={attestation.publisher.components.slice(0, 5)} compact />
                <EvidenceReasons reasons={attestation.publisher.reasons.slice(0, 3)} />
              </article>
            </div>

            <div className="provenance-timeline">
              <div className="provenance-timeline-head">
                <div>
                  <span className="eyebrow">Creation history</span>
                  <h3>The timeline, as recorded</h3>
                </div>
                <span className="mono">No raw text in the public record</span>
              </div>
              <ol>
                {provenance.slice(-10).map((event) => (
                  <li key={event.id} data-type={event.type}>
                    <span className="timeline-dot" />
                    <time>{formatDate(event.at, "short")}</time>
                    <div>
                      <b>{event.note}</b>
                      <span>{event.type.replaceAll("_", " ")}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="evidence-receipt">
              <div className="evidence-receipt-copy">
                <span className="eyebrow">Portable receipt</span>
                <h3>Fetch the signed attestation</h3>
                <p>
                  The same evidence is available as JSON. The signature is an HMAC for
                  this prototype, not a production certificate.
                </p>
                <Link
                  href={`/api/v1/articles/${encodeURIComponent(article.slug)}/attestation`}
                  className="btn btn-outline btn-small"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open endpoint ↗
                </Link>
              </div>
              <CodeBlock code={apiSample} filename="attestation.json" />
            </div>

            <div className="evidence-limitations">
              <span className="eyebrow">Limitations</span>
              <div>
                {attestation.limitations.map((limitation) => (
                  <p key={limitation}>— {limitation}</p>
                ))}
              </div>
            </div>
          </section>
        </div>

        <aside className="article-rail">
          <div className="article-rail-sticky">
            <AttestationCard attestation={attestation} />
            <HumanOnlyReader articleId={article.slug} />
            <div className="rail-note">
              <span className="rail-note-title">Evidence, not proof</span>
              <p>
                Interaction patterns can be imitated. A human can also type generated
                text. HumanOnly reports what it observed; it does not certify personhood
                or authorship.
              </p>
              <Link href="/sdk#limitations">Read the limitations →</Link>
            </div>
          </div>
        </aside>
      </div>

      <section className="section article-related">
        <div className="shell">
          <div className="section-head">
            <div>
              <span className="eyebrow">Continue reading</span>
              <h2>More from the journal</h2>
            </div>
            <Link href="/" className="btn btn-outline btn-small">
              All writing ↗
            </Link>
          </div>
          <div className="related-grid">
            {relatedWithAuthors.map((item, index) => (
              <ArticleCard
                key={item.article.id}
                article={item.article}
                author={item.author}
                index={index}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
