import Link from "next/link";
import type { Article, ArticleAttestation, User } from "@/lib/types";
import { Avatar } from "./avatar";
import { ArticleCover } from "./article-cover";
import { LabelChip, StatusPill } from "./chips";
import { formatDate, readingTime } from "@/lib/utils";

export function ArticleCard({
  article,
  author,
  attestation,
  variant = "standard",
  index = 0,
}: {
  article: Article;
  author: User;
  attestation?: ArticleAttestation;
  variant?: "featured" | "standard" | "row";
  index?: number;
}) {
  const score = attestation?.overall;
  const state = attestation?.humanParticipation.state ?? "insufficient";

  if (variant === "row") {
    return (
      <article className="article-row">
        <Link href={`/articles/${article.slug}`} className="article-row-cover">
          <ArticleCover variant={article.cover} />
        </Link>
        <div className="article-row-body">
          <div className="article-row-meta">
            <LabelChip label={article.label} />
            {score != null && (
              <span className="score-inline" data-state={state}>
                <span className="score-inline-dot" />
                {score}/100
              </span>
            )}
          </div>
          <h3>
            <Link href={`/articles/${article.slug}`}>{article.title}</Link>
          </h3>
          <p>{article.excerpt}</p>
          <div className="article-row-foot">
            <Avatar name={author.name} hue={author.avatarHue} size={24} />
            <span>{author.name}</span>
            <span className="dot-sep">·</span>
            <span>{readingTime(article.content)} min read</span>
          </div>
        </div>
      </article>
    );
  }

  const featured = variant === "featured";

  return (
    <article className={`article-card ${featured ? "article-card-featured" : ""}`}>
      <Link href={`/articles/${article.slug}`} className="article-card-cover">
        <ArticleCover
          variant={article.cover}
          code={`HO / ${String(index + 1).padStart(3, "0")}`}
        />
        <span className="article-card-score">
          {score != null ? (
            <>
              <span className="article-card-score-num">{score}</span>
              <span>{attestation?.overallProvisional ? "provisional" : "attested"}</span>
            </>
          ) : (
            <span>draft</span>
          )}
        </span>
      </Link>
      <div className="article-card-body">
        <div className="article-card-meta">
          <LabelChip label={article.label} />
          {attestation && (
            <StatusPill state={state} compact>
              {state === "supported"
                ? "Evidence supported"
                : state === "suspicious"
                  ? "Automation filtered"
                  : state === "insufficient"
                    ? "Insufficient evidence"
                    : "Evidence pending"}
            </StatusPill>
          )}
        </div>
        <h3>
          <Link href={`/articles/${article.slug}`}>{article.title}</Link>
        </h3>
        <p className="article-card-excerpt">{article.excerpt}</p>
        <div className="article-card-foot">
          <div className="article-byline">
            <Avatar name={author.name} hue={author.avatarHue} size={30} />
            <div>
              <Link href={`/authors/${author.handle}`}>{author.name}</Link>
              <span>
                {article.publishedAt ? formatDate(article.publishedAt, "short") : "Draft"} ·{" "}
                {readingTime(article.content)} min
              </span>
            </div>
          </div>
          <span className="article-read-link" aria-hidden="true">
            Read <span>↗</span>
          </span>
        </div>
      </div>
    </article>
  );
}
