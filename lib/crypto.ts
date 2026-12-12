import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const DEV_SECRET = "humanonly-dev-only-secret-change-me";

function getSecret(): string {
  const configured = process.env.HUMANONLY_SECRET;
  if (configured && configured.length >= 16) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "HUMANONLY_SECRET must be set to at least 16 characters in production.",
    );
  }
  return DEV_SECRET;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, digest] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !digest) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(digest, "hex");
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

export function createToken(): string {
  return randomBytes(32).toString("base64url");
}

export function signPayload(payload: unknown): string {
  return createHmac("sha256", getSecret())
    .update(JSON.stringify(payload))
    .digest("hex")
    .slice(0, 32);
}
