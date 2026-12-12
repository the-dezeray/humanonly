import { apiError, json, readJson, safeString } from "@/lib/api";
import { addInteraction, findArticle } from "@/lib/db";
import { assessInteraction } from "@/lib/scoring";
import type { InteractionFeatures, StoredInteraction } from "@/lib/types";

type Kind = "human" | "keyboard" | "scripted" | "headless";

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const int = (min: number, max: number) => Math.round(rand(min, max));

function featuresFor(kind: Kind): InteractionFeatures {
  if (kind === "keyboard") {
    return {
      pointerSamples: 0,
      pointerDistance: 0,
      pointerEntropy: 0,
      pointerVelocityVariance: 0,
      pointerStraightness: 0,
      clicks: int(3, 7),
      clickIntervalVariance: rand(0.35, 0.8),
      scrollEvents: int(18, 60),
      scrollVariance: rand(0.32, 0.8),
      keyEvents: int(180, 520),
      keyIntervalVariance: rand(0.42, 0.9),
      focusChanges: int(2, 6),
      activeMs: int(90_000, 420_000),
      visibilityChanges: int(0, 2),
      timeToFirstInteractionMs: int(500, 2_800),
      automatedFlag: false,
      touchEvents: 0,
      inputMethod: "keyboard",
    };
  }

  if (kind === "human") {
    return {
      pointerSamples: int(180, 540),
      pointerDistance: int(2_800, 9_400),
      pointerEntropy: rand(0.4, 0.62),
      pointerVelocityVariance: rand(0.3, 0.55),
      pointerStraightness: rand(0.4, 0.7),
      clicks: int(4, 10),
      clickIntervalVariance: rand(0.34, 0.75),
      scrollEvents: int(34, 96),
      scrollVariance: rand(0.3, 0.78),
      keyEvents: int(0, 24),
      keyIntervalVariance: rand(0.3, 0.65),
      focusChanges: int(1, 5),
      activeMs: int(75_000, 480_000),
      visibilityChanges: int(0, 2),
      timeToFirstInteractionMs: int(520, 3_200),
      automatedFlag: false,
      touchEvents: 0,
      inputMethod: "mixed",
    };
  }

  return {
    pointerSamples: int(60, 280),
    pointerDistance: int(3_500, 11_000),
    pointerEntropy: rand(0.006, 0.04),
    pointerVelocityVariance: rand(0.008, 0.04),
    pointerStraightness: rand(0.982, 0.999),
    clicks: int(18, 64),
    clickIntervalVariance: rand(0.006, 0.032),
    scrollEvents: int(0, 3),
    scrollVariance: rand(0.005, 0.03),
    keyEvents: 0,
    keyIntervalVariance: 0,
    focusChanges: 0,
    activeMs: int(1_600, 6_500),
    visibilityChanges: 0,
    timeToFirstInteractionMs: int(3, 60),
    automatedFlag: kind === "headless",
    touchEvents: 0,
    inputMethod: "pointer",
  };
}

export async function POST(request: Request) {
  const body = await readJson<{ kind?: string; articleId?: string }>(request);
  const kind = (safeString(body?.kind, 20) || "human") as Kind;
  if (!["human", "keyboard", "scripted", "headless"].includes(kind)) {
    return apiError("Unknown simulation kind.");
  }
  const articleRef = safeString(body?.articleId, 120) || "art_quiet_web";
  const article = findArticle(articleRef);
  if (!article) return apiError("Demo article not found.", 404);

  const features = featuresFor(kind);
  const assessment = assessInteraction(features);
  const session: StoredInteraction = {
    id: `int_demo_${crypto.randomUUID().slice(0, 10)}`,
    siteId: "demo-lab",
    articleId: article.id,
    visitorId: `demo_${kind}_${Math.round(Math.random() * 1e7)}`,
    features,
    assessment,
    consent: true,
    createdAt: new Date().toISOString(),
  };
  addInteraction(session);

  return json({
    kind,
    article: {
      id: article.id,
      slug: article.slug,
      title: article.title,
    },
    sessionId: session.id,
    assessedAt: session.createdAt,
    features,
    assessment,
  });
}
