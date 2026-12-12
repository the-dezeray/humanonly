import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArticleCard } from "@/components/article-card";
import { AttestationCard } from "@/components/attestation-card";
import { Avatar } from "@/components/avatar";
import { LabelChip, StatusPill } from "@/components/chips";
import { ScoreRing } from "@/components/score-ring";
import { SignalBars } from "@/components/signal-bars";
import { allProvenanceForAuthor, findUserByHandle, getDatabase } from "@/lib/db";
import { authorProfile, attestationForArticle } from "@/lib/attestation";
import { aggregateParticipation } from "@/lib/scoring";
import { formatDate, formatDurationShort } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const user = findUserByHandle(handle);
  if (!user) return { title: "Writer not found" };
  return {
    title: `${user.name} (@${user.handle})`,
    description: user.bio,
  };
}

export default async function AuthorPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const user = findUserByHandle(handle);
  if (!user) notFound();

  const profile = authorProfile(user);
  if (profile.published.length === 0) notFound();

  const latest = profile.published[0];
  const latestAttestation = attestationForArticle(latest);
  const readerAggregate = aggregateParticipation(profile.sessions);
  const provenanceEvents = allProvenanceForAuthor(user.id);
  const revisions = provenanceEvents.filter((event) => event.type === "revision").length;
  const activeMs = profile.published.reduce(
    (sum, article) => sum + article.editStats.activeMs,
    0,
  );
  const typed = profile.published.reduce(
    (sum, article) => sum + article.editStats.typedChars,
    0,
  );
  const pasted = profile.published.reduce(
    (sum, article) => sum + article.editStats.pastedChars,
    0,
  );
  const manualRatio = typed + pasted > 0 ? Math.round((typed / (typed + pasted)) * 100) : 0;
  const self = getDatabase().users.find((item) => item.id === user.id);

  return (
    <div className="author-profile-page">
      <header className="author-profile-hero">
        <div className="shell">
          <div className="article-breadcrumb">
            <Link href="/authors">Writers</Link>
            <span>/</span>
            <span>{user.name}</span>
          </div>

          <div className="author-profile-head">
            <div className="author-profile-identity">
              <Avatar name={user.name} hue={user.avatarHue} size={112} />
              <div>
                <span className="eyebrow">Publishing record</span>
                <h1>{user.name}</h1>
                <span className="author-profile-handle">
                  @{user.handle} · joined {formatDate(user.createdAt)}
                </span>
                <p>{user.bio}</p>
                <div className="author-profile-links">
                  {self?.links?.map((link) => (
                    <a key={link.href} href={link.href}>
                      {link.label} ↗
                    </a>
                  ))}
                  <span className="author-profile-links-note">
                    {profile.published.length} published pieces
                  </span>
                </div>
              </div>
            </div>

            <div className="author-profile-scores">
              <div className="profile-score-card">
                <span className="mono">Author participation</span>
                <div className="profile-score-main">
                  <span>{profile.participation.score}</span>
                  <StatusPill state={profile.participation.state} compact />
                </div>
                <p>{profile.participation.reasons[0]?.title}</p>
              </div>
              <div className="profile-score-card">
                <span className="mono">Reader evidence</span>
                <div className="profile-score-main">
                  <span>
                    {readerAggregate.state === "insufficient" ? "—" : readerAggregate.score}
                  </span>
                  <StatusPill state={readerAggregate.state} compact />
                </div>
                <p>
                  {readerAggregate.sessions === 0
                    ? "No reader sessions yet"
                    : readerAggregate.state === "insufficient"
                      ? `${readerAggregate.insufficient} without usable evidence`
                      : `${readerAggregate.supported} supported of ${readerAggregate.sessions}`}
                </p>
              </div>
              <div className="profile-score-card">
                <span className="mono">Publisher reputation</span>
                <div className="profile-score-main">
                  <span>{latestAttestation.publisher.score}</span>
                  <span className="profile-conf">
                    {Math.round(latestAttestation.publisher.confidence * 100)}% conf
                  </span>
                </div>
                <p>{latestAttestation.publisher.articles} published pieces assessed</p>
              </div>
            </div>
          </div>

          <div className="author-profile-stats">
            <span>
              <b>{profile.published.length}</b> published
            </span>
            <span>
              <b>{revisions}</b> revisions
            </span>
            <span>
              <b>{formatDurationShort(activeMs)}</b> active editing
            </span>
            <span>
              <b>{manualRatio}%</b> typed, not pasted
            </span>
            <span>
              <b>{readerAggregate.sessions}</b> reader sessions
            </span>
            <span>
              <b>{latestAttestation.publisher.articles}</b> assessed pieces
            </span>
          </div>
        </div>
      </header>

      <div className="shell author-profile-body">
        <div className="author-profile-main">
          <div className="section-head">
            <div>
              <span className="eyebrow">Published record</span>
              <h2>
                The work,
                <br />
                in <em>order.</em>
              </h2>
            </div>
            <span className="mono">{profile.published.length} pieces</span>
          </div>

          <div className="author-work-list">
            {profile.published.map((article, index) => (
              <ArticleCard
                key={article.id}
                article={article}
                author={self ?? user}
                attestation={attestationForArticle(article)}
                variant={index === 0 ? "featured" : "standard"}
                index={index}
              />
            ))}
          </div>

          <div className="author-labels">
            <span className="eyebrow">Declared production labels</span>
            <div>
              {(["human-created", "ai-assisted", "ai-generated"] as const).map((label) => {
                const count = profile.published.filter(
                  (article) => article.label === label,
                ).length;
                return (
                  <div key={label} className="author-label-row">
                    <LabelChip label={label} />
                    <span>{count}</span>
                  </div>
                );
              })}
            </div>
            <p>
              Labels describe the declared process, not a quality ranking. An AI-assisted
              essay is not inherently less valuable — it is simply more legible.
            </p>
          </div>
        </div>

        <aside className="author-profile-rail">
          <AttestationCard attestation={latestAttestation} showTitle />

          <div className="profile-panel">
            <div className="profile-panel-head">
              <span className="mono">Author participation</span>
              <ScoreRing
                score={profile.participation.score}
                size={58}
                state={profile.participation.state}
              />
            </div>
            <SignalBars components={profile.participation.components.slice(0, 4)} compact />
          </div>

          <div className="profile-panel">
            <span className="mono">Evidence notes</span>
            <ul className="profile-notes">
              {profile.participation.reasons.slice(0, 3).map((reason) => (
                <li key={reason.title} data-tone={reason.tone}>
                  <span className="reason-dot" />
                  <div>
                    <b>{reason.title}</b>
                    <p>{reason.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="profile-panel profile-panel-dark">
            <span className="mono">Identity, not surveillance</span>
            <p>
              HumanOnly does not verify legal identity or build a cross-site behavioural
              fingerprint. This profile describes publishing practice, nothing more.
            </p>
            <Link href="/sdk#privacy">How privacy works ↗</Link>
          </div>
        </aside>
      </div>

      <section className="section author-profile-explainer">
        <div className="shell">
          <div className="author-explainer-grid">
            <div>
              <span className="eyebrow">Reading the record</span>
              <h2>
                What this profile
                <br />
                does <em>not</em> say.
              </h2>
            </div>
            <div className="author-explainer-copy">
              <p>
                It does not certify that every sentence originated with this person. It
                does not prove that the byline is a legal identity. It does not detect AI
                text.
              </p>
              <p>
                It does show how the body of work was assembled: sustained sessions,
                revision depth, manual composition, declared labels, and consented reader
                evidence. That is enough to make a claim more legible — and to let readers
                decide what to do with it.
              </p>
              <Link
                href={`/api/v1/articles/${latest.slug}/attestation`}
                className="btn btn-outline btn-small"
                target="_blank"
                rel="noreferrer"
              >
                View latest attestation ↗
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
