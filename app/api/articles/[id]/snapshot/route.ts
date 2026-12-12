import { apiError, json, readJson, safeString } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { addProvenance, addRevision, findArticleById, revisionsForArticle } from "@/lib/db";
import type { Revision } from "@/lib/types";
import { wordCount } from "@/lib/utils";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return apiError("Sign in to snapshot.", 401);

  const { id } = await params;
  const article = findArticleById(id);
  if (!article) return apiError("Article not found.", 404);
  if (article.authorId !== user.id) return apiError("You do not own this draft.", 403);

  const body = await readJson<{ note?: string }>(request);
  const note = safeString(body?.note, 120) || "Manual snapshot from the editor.";
  const now = new Date().toISOString();
  const words = wordCount(article.content);

  const revision: Revision = {
    id: `rev_${crypto.randomUUID().slice(0, 10)}`,
    articleId: article.id,
    title: article.title,
    content: article.content,
    preview: article.content.replace(/\s+/g, " ").slice(0, 160),
    wordCount: words,
    source: "manual",
    createdAt: now,
  };
  addRevision(revision);
  addProvenance({
    id: `prov_${crypto.randomUUID().slice(0, 10)}`,
    articleId: article.id,
    type: "revision",
    at: now,
    note: `${note} · ${words} words.`,
  });
  article.updatedAt = now;

  return json({
    ok: true,
    revisionCount: revisionsForArticle(article.id).length,
    savedAt: now,
  });
}
