import { apiError, json, readJson, safeString } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { addUser, findUserByEmail, findUserByHandle, toPublicUser } from "@/lib/db";
import { hashPassword } from "@/lib/crypto";
import type { User } from "@/lib/types";

const PALETTE = [86, 26, 205, 330, 160, 48, 260, 12];

export async function POST(request: Request) {
  const body = await readJson<{
    name?: string;
    handle?: string;
    email?: string;
    password?: string;
  }>(request);
  if (!body) return apiError("Invalid request body.");

  const name = safeString(body.name, 80).trim();
  const handle = safeString(body.handle, 30).trim().toLowerCase();
  const email = safeString(body.email, 200).trim().toLowerCase();
  const password = safeString(body.password, 200);

  if (name.length < 2) return apiError("Please enter your name.");
  if (!/^[a-z0-9_-]{3,24}$/.test(handle)) {
    return apiError("Handle must be 3–24 characters: letters, numbers, hyphen or underscore.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return apiError("Enter a valid email address.");
  if (password.length < 8) return apiError("Password must be at least 8 characters.");
  if (findUserByEmail(email)) return apiError("An account with that email already exists.", 409);
  if (findUserByHandle(handle)) return apiError("That handle is already taken.", 409);

  const user: User = {
    id: `usr_${crypto.randomUUID().slice(0, 8)}`,
    name,
    handle,
    email,
    passwordHash: hashPassword(password),
    bio: "New to HumanOnly. Building a public record of human writing.",
    role: "writer",
    avatarHue: PALETTE[Math.floor(Math.random() * PALETTE.length)],
    createdAt: new Date().toISOString(),
  };

  addUser(user);
  await createSession(user.id);
  return json({ ok: true, user: toPublicUser(user) }, 201);
}
