import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  addAuthSession,
  findAuthSession,
  findUserById,
  removeAuthSession,
  type PublicUser,
  toPublicUser,
} from "./db";
import { createToken } from "./crypto";

export const SESSION_COOKIE = "ho_session";
const SESSION_DAYS = 30;

export async function createSession(userId: string) {
  const token = createToken();
  addAuthSession({
    token,
    userId,
    expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000).toISOString(),
  });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.HUMANONLY_INSECURE_COOKIE !== "1",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
  return token;
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) removeAuthSession(token);
  store.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = findAuthSession(token);
  if (!session) return null;
  const user = findUserById(session.userId);
  if (!user) return null;
  return toPublicUser(user);
}

export async function requireUser(nextPath = "/dashboard"): Promise<PublicUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}
