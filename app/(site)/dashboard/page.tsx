import Link from "next/link";
import type { Metadata } from "next";
import { AttestationCard } from "@/components/attestation-card";
import { ArticleCover } from "@/components/article-cover";
import { Avatar } from "@/components/avatar";
import { LabelChip, StatusPill } from "@/components/chips";
import { LogoutButton, NewArticleButton } from "@/components/dashboard-actions";
import { ScoreRing } from "@/components/score-ring";
import { SignalBars } from "@/components/signal-bars";
import { requireUser } from "@/lib/auth";
import { articlesByAuthor, getDatabase } from "@/lib/db";
import { authorProfile, attestationForArticle } from "@/lib/attestation";
import { formatDate, formatDurationShort, relativeTime, wordCount } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();
  const articles = articlesByAuthor(user.id);
  const published = articles.filter((article) => article.status === "published");
  const drafts = articles.filter((article) => article.status === "draft");
  const profile = authorProfile(
    getDatabase().users.find((item) => item.id === user.id)!,
  );

  const attestations = new Map(
    published.map((article) => [article.id, attestationForArticle(article)]),
  );
  const latestAttestation = published[0] ? attestations.get(published[0].id) : null;
  const authorSessions = profile.sessions
    .filter((session) => session.consent)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const supported = authorSessions.filter(
    (session) => session.assessment.state === "supported",
  ).length;
  const suspicious = authorSessions.filter(
    (session) => session.assessment.state === "suspicious",
  ).length;

  const average =
    published.length > 0
      ? Math.round(
          published.reduce(
            (sum, article) => sum + (attestations.get(article.id)?.overall ?? 0),
            0,
          ) / published.length,
        )
      : 0;

  return (
    <div className="dashboard-page">
      <section className="dashboard-top">
        <div className="shell">
          <div className="dashboard-navline">
            <span className="mono">Dashboard · publishing record</span>
            <span className="dashboard-date">{formatDate(new Date())}</span>
            <LogoutButton />
          </div>

          <div className="dashboard-head">
            <div>
              <span className="eyebrow">Your record</span>
              <h1>
                Good to see you,
                <br />
                <em>{user.name.split(" ")[0]}.</em>
              </h1>
              <p>
                Everything you publish here carries a revision history and a live reader
                assessment. Nothing is scored until there is evidence to score.
              </p>
            </div>
            <div className="dashboard-head-actions">
              <NewArticleButton label="New article" className="btn btn-ink btn-large" />
              <Link href={`/authors/${user.handle}`} className="btn btn-outline btn-large">
                View public profile
              </Link>
            </div>
          </div>

          <div className="dashboard-stats">
            <div className="dashboard-stat">
              <span className="dashboard-stat-label">Published</span>
              <span className="dashboard-stat-value">{published.length}</span>
              <span className="dashboard-stat-note">pieces in the journal</span>
            </div>
            <div className="dashboard-stat">
              <span className="dashboard-stat-label">Reader sessions</span>
              <span className="dashboard-stat-value">{authorSessions.length}</span>
              <span className="dashboard-stat-note">
                {supported} supported · {suspicious} filtered
              </span>
            </div>
            <div className="dashboard-stat">
              <span className="dashboard-stat-label">Average attestation</span>
              <span className="dashboard-stat-value">{average || "—"}</span>
              <span className="dashboard-stat-note">across published pieces</span>
            </div>
            <div className="dashboard-stat">
              <span className="dashboard-stat-label">Open drafts</span>
              <span className="dashboard-stat-value">{drafts.length}</span>
              <span className="dashboard-stat-note">waiting for a final pass</span>
            </div>
          </div>
        </div>
      </section>

      <div className="shell dashboard-body">
        <div className="dashboard-main">
          <div className="dashboard-section-head">
            <div>
              <span className="eyebrow">Your pieces</span>
              <h2>Drafts &amp; published work</h2>
            </div>
            <span className="mono">{articles.length} total</span>
          </div>

          {articles.length === 0 ? (
            <div className="dashboard-empty">
              <span className="eyebrow">A blank page</span>
              <h3>Start with one honest draft.</h3>
              <p>
                The editor records sessions and revisions locally on the server. No
                keystrokes or text leave your browser.
              </p>
              <NewArticleButton label="Create your first article" />
            </div>
          ) : (
            <div className="dashboard-articles">
              {articles.map((article) => {
                const attestation = attestations.get(article.id);
                return (
                  <article
                    className="dashboard-article"
                    key={article.id}
                    data-status={article.status}
                  >
                    <Link href={`/articles/${article.slug}`} className="dashboard-article-cover">
                      <ArticleCover variant={article.cover} />
                    </Link>
                    <div className="dashboard-article-main">
                      <div className="dashboard-article-meta">
                        <LabelChip label={article.label} />
                        <span className="dashboard-status" data-status={article.status}>
                          {article.status}
                        </span>
                        <span className="dashboard-date-inline">
                          updated {relativeTime(article.updatedAt)}
                        </span>
                      </div>
                      <h3>
                        {article.status === "published" ? (
                          <Link href={`/articles/${article.slug}`}>{article.title}</Link>
                        ) : (
                          <Link href={`/editor/${article.id}`}>{article.title}</Link>
                        )}
                      </h3>
                      <div className="dashboard-article-stats">
                        <span>{wordCount(article.content)} words</span>
                        <span>{article.editStats.sessions} sessions</span>
                        <span>{formatDurationShort(article.editStats.activeMs)} active</span>
                        <span>
                          {article.editStats.typedChars > 0
                            ? `${Math.round(
                                (article.editStats.typedChars /
                                  (article.editStats.typedChars + article.editStats.pastedChars)) *
                                  100,
                              )}% typed`
                            : "no text evidence"}
                        </span>
                      </div>
                    </div>
                    <div className="dashboard-article-actions">
                      {attestation ? (
                        <div className="dashboard-article-score">
                          <span>{attestation.overall}</span>
                          <StatusPill
                            state={attestation.humanParticipation.state}
                            compact
                          />
                        </div>
                      ) : (
                        <span className="dashboard-draft-mark">draft</span>
                      )}
                      <div className="dashboard-article-buttons">
                        {article.status === "published" ? (
                          <>
                            <Link href={`/articles/${article.slug}`} className="btn btn-outline btn-small">
                              View
                            </Link>
                            <Link href={`/editor/${article.id}`} className="btn btn-quiet btn-small">
                              Edit
                            </Link>
                          </>
                        ) : (
                          <Link href={`/editor/${article.id}`} className="btn btn-ink btn-small">
                            Continue
                            <span className="btn-arrow" aria-hidden="true">↗</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="dashboard-method">
            <div>
              <span className="eyebrow">A note on the method</span>
              <h3>
                The editor records process.
                <br />
                Readers provide the other half.
              </h3>
            </div>
            <p>
              Your writing statistics come from editing sessions: active time, typed versus
              pasted characters, revisions and publication events. Reader evidence comes
              only from visitors who explicitly consent. Suspicious sessions are reported
              and filtered from the trust score.
            </p>
          </div>
        </div>

        <aside className="dashboard-rail">
          <div className="dashboard-profile">
            <div className="dashboard-profile-head">
              <Avatar name={user.name} hue={user.avatarHue} size={44} />
              <div>
                <span className="mono">Publisher record</span>
                <b>@{user.handle}</b>
              </div>
            </div>
            <div className="dashboard-profile-score">
              <ScoreRing
                score={profile.participation.score}
                size={92}
                state={profile.participation.state}
                muted={profile.participation.score === 0}
              />
              <div>
                <span className="mono">Author participation</span>
                <StatusPill state={profile.participation.state} compact />
                <p>{profile.participation.reasons[0]?.title}</p>
              </div>
            </div>
            <SignalBars
              components={profile.participation.components.slice(0, 4)}
              compact
            />
            <div className="dashboard-profile-foot">
              <span>{profile.participation.confidence * 100}% confidence</span>
              <Link href={`/authors/${user.handle}`}>Public profile ↗</Link>
            </div>
          </div>

          {latestAttestation && (
            <AttestationCard attestation={latestAttestation} variant="compact" showTitle />
          )}

          <div className="dashboard-readers">
            <div className="dashboard-section-head dashboard-section-head-small">
              <span className="mono">Recent reader evidence</span>
              <span className="mono">{authorSessions.length}</span>
            </div>
            {authorSessions.length === 0 ? (
              <p className="dashboard-readers-empty">
                Reader evidence appears after a consented visitor spends time on a
                published piece.
              </p>
            ) : (
              <ul>
                {authorSessions.slice(0, 6).map((session) => {
                  const article = published.find(
                    (item) => item.id === session.articleId,
                  );
                  return (
                    <li key={session.id}>
                      <span
                        className="reader-session-dot"
                        data-state={session.assessment.state}
                      />
                      <div>
                        <b>{article?.title ?? "External article"}</b>
                        <span>
                          {relativeTime(session.createdAt)} · score{" "}
                          {session.assessment.score}
                        </span>
                      </div>
                      <StatusPill state={session.assessment.state} compact />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="dashboard-tip">
            <span className="mono">Try the external demo</span>
            <p>
              The same SDK runs on a site that doesn&apos;t use the HumanOnly blog. See the
              portable badge and reader assessment in context.
            </p>
            <Link href="/demo/external" className="btn btn-outline btn-small">
              Open The Long Field ↗
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
