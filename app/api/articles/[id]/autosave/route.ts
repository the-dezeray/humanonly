import { apiError, json, readJson, safeString } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import {
  addProvenance,
  addRevision,
  findArticleById,
  getDatabase,
  revisionsForArticle,
  saveDatabase,
} from "@/lib/db";
import type { ArticleLabel, Revision } from "@/lib/types";
import { wordCount } from "@/lib/utils";

const LABELS: ArticleLabel[] = ["human-created", "ai-assisted", "ai-generated"];

interface SavePayload {
  title?: string;
  excerpt?: string;
  content?: string;
  label?: string;
  tags?: string[];
  stats?: {
    sessionId?: string;
    activeMs?: number;
    typedChars?: number;
    pastedChars?: number;
    keyEvents?: number;
    pasteEvents?: number;
  };
}

const clampDelta = (value: unknown, max: number) => {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.min(max, Math.max(0, Math.round(parsed)));
};

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return apiError("Sign in to save.", 401);

  const { id } = await params;
  const article = findArticleById(id);
  if (!article) return apiError("Article not found.", 404);
  if (article.authorId !== user.id) return apiError("You do not own this draft.", 403);

  const body = await readJson<SavePayload>(request);
  if (!body) return apiError("Invalid save payload.");

  const title = safeString(body.title, 160).trim() || "Untitled draft";
  const excerpt = safeString(body.excerpt, 400);
  const content = safeString(body.content, 200_000);
  const label = LABELS.includes(body.label as ArticleLabel)
    ? (body.label as ArticleLabel)
    : article.label;
  const tags = Array.isArray(body.tags)
    ? body.tags.map((tag) => safeString(tag, 32).trim()).filter(Boolean).slice(0, 6)
    : article.tags;

  const stats = body.stats ?? {};
  const activeDelta = clampDelta(stats.activeMs, 120_000);
  const typedDelta = clampDelta(stats.typedChars, 20_000);
  const pastedDelta = clampDelta(stats.pastedChars, 60_000);
  const keyDelta = clampDelta(stats.keyEvents, 20_000);
  const pasteEvents = clampDelta(stats.pasteEvents, 50);
  const sessionId = safeString(stats.sessionId, 80) || "editor-default";

  const now = new Date().toISOString();
  const contentChanged = content !== article.content;

  article.title = title;
  article.excerpt = excerpt;
  article.content = content;
  article.label = label;
  article.tags = tags;
  article.updatedAt = now;
  article.editStats.activeMs += activeDelta;
  article.editStats.typedChars += typedDelta;
  article.editStats.pastedChars += pastedDelta;
  article.editStats.keyEvents += keyDelta;
  article.editStats.pasteEvents += pasteEvents;
  article.editStats.lastEditAt = now;

  const database = getDatabase();
  const existingSession = database.provenance.find(
    (event) =>
      event.articleId === article.id &&
      event.type === "edit_session" &&
      event.meta?.sessionId === sessionId,
  );

  if (!existingSession) {
    article.editStats.sessions += 1;
    addProvenance({
      id: `prov_${crypto.randomUUID().slice(0, 10)}`,
      articleId: article.id,
      type: "edit_session",
      at: now,
      note: "Editing session started in the HumanOnly editor.",
      meta: { sessionId },
    });
  }

  if (pasteEvents > 0) {
    addProvenance({
      id: `prov_${crypto.randomUUID().slice(0, 10)}`,
      articleId: article.id,
      type: "paste",
      at: now,
      note: `Paste recorded · ${pastedDelta.toLocaleString()} characters.`,
      meta: { chars: pastedDelta, sessionId },
    });
  }

  let createdRevision = false;
  if (contentChanged) {
    const revisions = revisionsForArticle(article.id);
    const last = revisions[0];
    const lastAt = last ? new Date(last.createdAt).getTime() : 0;
    if (!last || Date.now() - lastAt > 45_000) {
      const words = wordCount(content);
      const revision: Revision = {
        id: `rev_${crypto.randomUUID().slice(0, 10)}`,
        articleId: article.id,
        title,
        content,
        preview: content.replace(/\s+/g, " ").slice(0, 160),
        wordCount: words,
        source: pastedDelta > 80 ? "mixed" : "manual",
        createdAt: now,
      };
      addRevision(revision);
      addProvenance({
        id: `prov_${crypto.randomUUID().slice(0, 10)}`,
        articleId: article.id,
        type: "revision",
        at: now,
        note: `Revision saved · ${words} words.`,
        meta: { words, sessionId },
      });
      createdRevision = true;
    }
  }

  saveDatabase();
  const revisionCount = revisionsForArticle(article.id).length;

  return json({
    ok: true,
    savedAt: now,
    sessionStarted: !existingSession,
    createdRevision,
    revisionCount,
    stats: {
      sessions: article.editStats.sessions,
      activeMs: article.editStats.activeMs,
      typedChars: article.editStats.typedChars,
      pastedChars: article.editStats.pastedChars,
      keyEvents: article.editStats.keyEvents,
      pasteEvents: article.editStats.pasteEvents,
    },
  });
}
