import { apiError, json, normalizeFeatures, readJson, safeString } from "@/lib/api";
import { isOriginAllowed, preflight, writeCorsHeaders } from "@/lib/cors";
import { addInteraction, findArticle } from "@/lib/db";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { assessInteraction } from "@/lib/scoring";
import type { StoredInteraction } from "@/lib/types";

export async function OPTIONS(request: Request) {
  return preflight(request, "write");
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && !isOriginAllowed(origin, request)) {
    return apiError("This origin is not allowlisted for interaction ingestion.", 403);
  }

  const limited = rateLimit(`ingest:${clientKey(request)}`, 120, 60_000);
  if (!limited.ok) {
    return json(
      { error: "Too many interaction packets. Try again shortly." },
      429,
      {
        headers: {
          ...writeCorsHeaders(request),
          "retry-after": String(Math.max(1, Math.ceil((limited.resetAt - Date.now()) / 1000))),
        },
      },
    );
  }

  const body = await readJson<{
    siteId?: string;
    articleId?: string;
    visitorId?: string;
    sessionId?: string;
    consent?: boolean;
    features?: unknown;
    pagePath?: string;
    sdkVersion?: string;
  }>(request);

  if (!body) return apiError("Invalid request body.");
  if (body.consent !== true) {
    return json(
      {
        collected: false,
        reason: "Consent was not granted. No interaction features were stored.",
      },
      200,
      { headers: writeCorsHeaders(request) },
    );
  }

  const siteId = safeString(body.siteId, 80) || "unknown-site";
  const articleRef = safeString(body.articleId, 120);
  if (!articleRef) return apiError("articleId is required.");
  const visitorId = safeString(body.visitorId, 120) || "anonymous";
  const sessionId = safeString(body.sessionId, 80) || undefined;
  const features = normalizeFeatures(body.features);
  const article = findArticle(articleRef);
  const assessment = assessInteraction(features);
  const now = new Date().toISOString();

  const session: StoredInteraction = {
    id: `int_${crypto.randomUUID().slice(0, 12)}`,
    siteId: article?.externalSiteId ?? siteId,
    articleId: article?.id ?? articleRef,
    visitorId,
    sessionId,
    features,
    assessment,
    consent: true,
    createdAt: now,
    updatedAt: now,
  };

  const stored = addInteraction(session);

  return json(
    {
      collected: true,
      sessionId: stored.id,
      assessedAt: stored.updatedAt ?? stored.createdAt,
      updated: stored.id !== session.id,
      article: article
        ? {
            id: article.id,
            slug: article.slug,
            title: article.title,
            titleKnown: true,
          }
        : {
            id: articleRef,
            slug: articleRef,
            title: null,
            titleKnown: false,
          },
      assessment: stored.assessment,
      privacy: {
        stored: "aggregated_interaction_features",
        rawCoordinates: false,
        keystrokes: false,
        text: false,
        crossSiteIdentifier: false,
      },
    },
    200,
    { headers: writeCorsHeaders(request) },
  );
}
