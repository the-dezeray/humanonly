import { apiError, json } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import {
  addProvenance,
  addRevision,
  findArticleById,
  getDatabase,
  revisionsForArticle,
  saveDatabase,
} from "@/lib/db";
import type { Revision } from "@/lib/types";
import { slugify, wordCount } from "@/lib/utils";

function uniqueSlug(base: string, articleId: string) {
  const database = getDatabase();
  let candidate = base || `article-${Date.now()}`;
  let suffix = 2;
  while (
    database.articles.some(
      (article) => article.slug === candidate && article.id !== articleId,
    )
  ) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return apiError("Sign in to publish.", 401);

  const { id } = await params;
  const article = findArticleById(id);
  if (!article) return apiError("Article not found.", 404);
  if (article.authorId !== user.id) return apiError("You do not own this article.", 403);
  if (!article.title.trim() || article.title === "Untitled draft") {
    return apiError("Give the piece a title before publishing.");
  }
  if (wordCount(article.content) < 20) {
    return apiError("Write at least a few paragraphs before publishing.");
  }

  const now = new Date().toISOString();
  const wasDraft = article.status === "draft";
  article.slug = wasDraft
    ? uniqueSlug(slugify(article.title), article.id)
    : article.slug;
  article.status = "published";
  article.updatedAt = now;
  article.publishedAt = article.publishedAt ?? now;
  article.editStats.lastEditAt = now;

  const lastRevision = revisionsForArticle(article.id)[0];
  if (!lastRevision || lastRevision.content !== article.content) {
    const revision: Revision = {
      id: `rev_${crypto.randomUUID().slice(0, 10)}`,
      articleId: article.id,
      title: article.title,
      content: article.content,
      preview: article.content.replace(/\s+/g, " ").slice(0, 160),
      wordCount: wordCount(article.content),
      source: "manual",
      createdAt: now,
    };
    addRevision(revision);
    addProvenance({
      id: `prov_${crypto.randomUUID().slice(0, 10)}`,
      articleId: article.id,
      type: "revision",
      at: now,
      note: `Final revision · ${wordCount(article.content)} words.`,
    });
  }

  addProvenance({
    id: `prov_${crypto.randomUUID().slice(0, 10)}`,
    articleId: article.id,
    type: "publish",
    at: now,
    note: wasDraft ? "First published from the HumanOnly editor." : "Republished with edits.",
    meta: { label: article.label },
  });

  saveDatabase();
  return json({
    ok: true,
    slug: article.slug,
    url: `/articles/${article.slug}`,
    publishedAt: article.publishedAt,
    firstPublish: wasDraft,
  });
}
