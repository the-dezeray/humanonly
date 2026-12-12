import { apiError, json, readJson, safeString } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { findUserByEmail, toPublicUser } from "@/lib/db";
import { verifyPassword } from "@/lib/crypto";

export async function POST(request: Request) {
  const body = await readJson<{ email?: string; password?: string }>(request);
  if (!body) return apiError("Invalid request body.");

  const email = safeString(body.email, 200).trim().toLowerCase();
  const password = safeString(body.password, 200);
  if (!email || !password) return apiError("Email and password are required.");

  const user = findUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return apiError("Those credentials don't match an account.", 401);
  }

  await createSession(user.id);
  return json({ ok: true, user: toPublicUser(user) });
}
