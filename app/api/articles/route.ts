import { apiError, json, readJson, safeString } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { addArticle, addProvenance } from "@/lib/db";
import type { Article } from "@/lib/types";

const COVERS = ["quiet", "signature", "noticing", "infrastructure", "notebook", "field"];

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return apiError("Sign in to start a draft.", 401);

  const body = await readJson<{ title?: string }>(request);
  const requestedTitle = safeString(body?.title, 160).trim();
  const id = `art_${crypto.randomUUID().slice(0, 10)}`;
  const now = new Date().toISOString();
  const title = requestedTitle || "Untitled draft";

  const article: Article = {
    id,
    slug: `draft-${id}`,
    title,
    excerpt: "",
    content: "",
    authorId: user.id,
    label: "human-created",
    status: "draft",
    tags: [],
    cover: COVERS[Math.floor(Math.random() * COVERS.length)],
    createdAt: now,
    updatedAt: now,
    editStats: {
      sessions: 0,
      activeMs: 0,
      typedChars: 0,
      pastedChars: 0,
      keyEvents: 0,
      pasteEvents: 0,
      firstEditAt: now,
      lastEditAt: now,
    },
  };

  addArticle(article);
  addProvenance({
    id: `prov_${crypto.randomUUID().slice(0, 10)}`,
    articleId: id,
    type: "draft_created",
    at: now,
    note: "Draft created in the HumanOnly editor.",
  });

  return json({ ok: true, article: { id, title } }, 201);
}
