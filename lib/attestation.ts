import { signPayload } from "./crypto";
import {
  articlesByAuthor,
  findArticle,
  findUserById,
  getDatabase,
  interactionsForArticle,
  provenanceForArticle,
} from "./db";
import {
  aggregateParticipation,
  assessAuthorParticipation,
  assessProvenance,
  assessPublisher,
  overallScore,
} from "./scoring";
import type { Article, ArticleAttestation, User } from "./types";

export function buildAttestation(article: Article): ArticleAttestation {
  const author = findUserById(article.authorId);
  if (!author) throw new Error("Author not found for attestation");

  const authorArticles = articlesByAuthor(author.id).filter(
    (item) => item.status === "published",
  );
  const sessions = interactionsForArticle(article.id);
  const provenance = provenanceForArticle(article.id);

  const humanParticipation = aggregateParticipation(sessions);
  const provenanceAssessment = assessProvenance(article, provenance);
  const authorProvenance = getDatabase().provenance.filter((event) =>
    authorArticles.some((item) => item.id === event.articleId),
  );
  const authorParticipation = assessAuthorParticipation(authorArticles, authorProvenance);
  const allAuthorSessions = getDatabase().interactions.filter((session) =>
    authorArticles.some((item) => item.id === session.articleId),
  );
  const publisher = assessPublisher(
    author,
    authorArticles,
    authorParticipation,
    provenanceAssessment,
    allAuthorSessions,
  );
  const overall = overallScore(humanParticipation, provenanceAssessment, publisher);
  const overallProvisional =
    humanParticipation.supported + humanParticipation.uncertain === 0;
  const site = article.externalSiteId
    ? getDatabase().externalSites.find((item) => item.id === article.externalSiteId)
    : undefined;

  const payload = {
    articleId: article.id,
    slug: article.slug,
    siteId: article.externalSiteId ?? "humanonly-blog",
    siteName: site?.name ?? "HumanOnly Blog",
    title: article.title,
    label: article.label,
    assessedAt: new Date().toISOString(),
    overall,
    overallProvisional,
    humanParticipation,
    provenance: provenanceAssessment,
    publisher,
    authorParticipation,
    author: {
      name: author.name,
      handle: author.handle,
      avatarHue: author.avatarHue,
    },
    limitations: [
      "Evidence, not proof: interaction signals can be imitated by sophisticated automation.",
      "A human can type or paste machine-generated writing. Provenance does not establish authorship.",
      "Alternative input methods are credited; a missing pointer trace is never treated as automation on its own.",
      "Only aggregated, consented features are stored. No keystrokes, text or raw coordinates are collected.",
    ],
  };

  return {
    ...payload,
    signature: signPayload({ ...payload, assessedAt: undefined }),
  };
}

export function attestationFor(idOrSlug: string): ArticleAttestation | null {
  const article = findArticle(idOrSlug);
  if (!article || article.status !== "published") return null;
  return buildAttestation(article);
}

export function attestationForArticle(article: Article): ArticleAttestation {
  return buildAttestation(article);
}

export function authorProfile(author: User) {
  const articles = articlesByAuthor(author.id);
  const published = articles.filter((article) => article.status === "published");
  const sessions = getDatabase().interactions.filter((session) =>
    published.some((article) => article.id === session.articleId),
  );
  const provenance = getDatabase().provenance.filter((event) =>
    published.some((article) => article.id === event.articleId),
  );
  const participation = assessAuthorParticipation(published, provenance);
  return { articles, published, sessions, provenance, participation };
}
