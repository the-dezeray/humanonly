import { NextResponse } from "next/server";
import type { InteractionFeatures } from "./types";

export function json(data: unknown, status = 200, init?: ResponseInit) {
  return NextResponse.json(data, {
    ...init,
    status,
    headers: {
      "cache-control": "no-store",
      ...(init?.headers ?? {}),
    },
  });
}

export function apiError(message: string, status = 400, details?: unknown) {
  return json({ error: message, details }, status);
}

export async function readJson<T>(request: Request): Promise<T | null> {
  try {
    const body = (await request.json()) as T;
    return body;
  } catch {
    return null;
  }
}

const number = (value: unknown, fallback = 0, max = 1_000_000) => {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(0, parsed));
};

export function normalizeFeatures(input: unknown): InteractionFeatures {
  const raw = (input ?? {}) as Partial<Record<keyof InteractionFeatures, unknown>>;
  const method = String(raw.inputMethod ?? "none");
  const inputMethod: InteractionFeatures["inputMethod"] = [
    "pointer",
    "keyboard",
    "touch",
    "mixed",
    "none",
  ].includes(method)
    ? (method as InteractionFeatures["inputMethod"])
    : "none";

  return {
    pointerSamples: Math.round(number(raw.pointerSamples, 0, 100_000)),
    pointerDistance: Math.round(number(raw.pointerDistance, 0, 50_000_000)),
    pointerEntropy: number(raw.pointerEntropy, 0, 1),
    pointerVelocityVariance: number(raw.pointerVelocityVariance, 0, 10),
    pointerStraightness: number(raw.pointerStraightness, 0, 1),
    clicks: Math.round(number(raw.clicks, 0, 10_000)),
    clickIntervalVariance: number(raw.clickIntervalVariance, 0, 10),
    scrollEvents: Math.round(number(raw.scrollEvents, 0, 100_000)),
    scrollVariance: number(raw.scrollVariance, 0, 10),
    keyEvents: Math.round(number(raw.keyEvents, 0, 100_000)),
    keyIntervalVariance: number(raw.keyIntervalVariance, 0, 10),
    focusChanges: Math.round(number(raw.focusChanges, 0, 10_000)),
    activeMs: Math.round(number(raw.activeMs, 0, 86_400_000)),
    visibilityChanges: Math.round(number(raw.visibilityChanges, 0, 10_000)),
    timeToFirstInteractionMs: Math.round(number(raw.timeToFirstInteractionMs, 0, 86_400_000)),
    automatedFlag: Boolean(raw.automatedFlag),
    touchEvents: Math.round(number(raw.touchEvents, 0, 100_000)),
    inputMethod,
  };
}

export function safeString(value: unknown, max = 2_000) {
  return typeof value === "string" ? value.slice(0, max) : "";
}
