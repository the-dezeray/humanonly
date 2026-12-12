import Link from "next/link";
import type { Metadata } from "next";
import { Avatar } from "@/components/avatar";
import { ScoreRing } from "@/components/score-ring";
import { StatusPill } from "@/components/chips";
import { authorProfile } from "@/lib/attestation";
import { allUsers } from "@/lib/db";
import { formatDate, formatDurationShort } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Writers",
  description:
    "Independent writers publishing with a public record of human participation.",
};

export default function AuthorsPage() {
  const writers = allUsers()
    .map((user) => ({ user, profile: authorProfile(user) }))
    .filter((entry) => entry.profile.published.length > 0)
    .sort((a, b) => b.profile.participation.score - a.profile.participation.score);

  return (
    <div className="authors-page">
      <section className="page-hero">
        <div className="shell page-hero-grid">
          <div>
            <span className="eyebrow">The people behind the bylines</span>
            <h1>
              Writers, with
              <br />a <em>paper trail.</em>
            </h1>
            <p>
              A profile here is assembled from publishing history: sessions, revisions,
              declared production labels, and consented reader evidence. No follower
              counts. No engagement theatre.
            </p>
          </div>
          <div className="page-hero-side">
            <div className="hero-side-stat">
              <span className="hero-side-value">{writers.length}</span>
              <span className="hero-side-label">independent writers</span>
            </div>
            <div className="hero-side-stat">
              <span className="hero-side-value">
                {writers.reduce((sum, entry) => sum + entry.profile.published.length, 0)}
              </span>
              <span className="hero-side-label">published pieces</span>
            </div>
            <div className="hero-side-stat">
              <span className="hero-side-value">
                {writers.reduce((sum, entry) => sum + entry.profile.sessions.length, 0)}
              </span>
              <span className="hero-side-label">reader sessions</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="shell">
          <div className="author-directory-head">
            <span className="mono">Publishing record · {writers.length} writers</span>
            <Link href="/signup" className="text-button">
              Add your name
            </Link>
          </div>

          <div className="author-list">
            {writers.map(({ user, profile }, index) => {
              const sessions = profile.sessions.filter((session) => session.consent);
              const supported = sessions.filter(
                (session) => session.assessment.state === "supported",
              ).length;
              return (
                <article className="author-row" key={user.id}>
                  <span className="author-row-index mono">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <Avatar name={user.name} hue={user.avatarHue} size={76} />
                  <div className="author-row-main">
                    <div className="author-row-head">
                      <div>
                        <h2>
                          <Link href={`/authors/${user.handle}`}>{user.name}</Link>
                        </h2>
                        <span className="author-row-handle">
                          @{user.handle} · joined {formatDate(user.createdAt, "short")}
                        </span>
                      </div>
                      <div className="author-row-score">
                        <ScoreRing
                          score={profile.participation.score}
                          size={64}
                          state={profile.participation.state}
                        />
                        <div>
                          <span className="mono">Author participation</span>
                          <StatusPill state={profile.participation.state} compact />
                        </div>
                      </div>
                    </div>
                    <p>{user.bio}</p>
                    <div className="author-row-stats">
                      <span>
                        <b>{profile.published.length}</b> published
                      </span>
                      <span>
                        <b>{sessions.length}</b> reader sessions
                      </span>
                      <span>
                        <b>{supported}</b> supported
                      </span>
                      <span>
                        <b>
                          {formatDurationShort(
                            profile.published.reduce(
                              (sum, article) => sum + article.editStats.activeMs,
                              0,
                            ),
                          )}
                        </b>{" "}
                        active editing
                      </span>
                    </div>
                    <div className="author-row-links">
                      <Link href={`/authors/${user.handle}`} className="btn btn-outline btn-small">
                        View profile
                      </Link>
                      {profile.published[0] && (
                        <Link
                          href={`/articles/${profile.published[0].slug}`}
                          className="author-row-latest"
                        >
                          Latest: {profile.published[0].title} ↗
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="authors-explainer">
        <div className="shell authors-explainer-grid">
          <div>
            <span className="eyebrow eyebrow-light">How a profile is built</span>
            <h2>
              Reputation is earned.
              <br />
              Confidence is measured.
            </h2>
          </div>
          <div className="authors-explainer-cols">
            <div>
              <span className="mono">01 · Practice</span>
              <p>
                Sessions, revisions and manual composition show how a body of work was
                made. A new writer starts with low confidence, not a low character score.
              </p>
            </div>
            <div>
              <span className="mono">02 · Consistency</span>
              <p>
                The profile compares creation patterns across published pieces. A single
                unusual draft does not define the writer.
              </p>
            </div>
            <div>
              <span className="mono">03 · Transparency</span>
              <p>
                Declared labels — human-created, AI-assisted, AI-generated — are part of
                the record. Honest disclosure is not penalised.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
