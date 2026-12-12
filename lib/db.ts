import fs from "node:fs";
import path from "node:path";
import { buildSeedDatabase } from "./seed";
import type {
  Article,
  AuthSession,
  Database,
  ProvenanceEvent,
  Revision,
  StoredInteraction,
  User,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "db.json");

declare global {
  // eslint-disable-next-line no-var
  var __humanOnlyDb: Database | undefined;
}

function loadDatabase(): Database {
  if (globalThis.__humanOnlyDb) return globalThis.__humanOnlyDb;

  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) as Database;
      globalThis.__humanOnlyDb = parsed;
      return parsed;
    }
  } catch (error) {
    console.error("Could not read HumanOnly database, reseeding.", error);
  }

  const seeded = buildSeedDatabase();
  globalThis.__humanOnlyDb = seeded;
  persist(seeded);
  return seeded;
}

function persist(database: Database) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(database, null, 2), "utf8");
  fs.renameSync(tmp, DATA_FILE);
}

export function saveDatabase() {
  if (globalThis.__humanOnlyDb) persist(globalThis.__humanOnlyDb);
}

export function getDatabase(): Database {
  return loadDatabase();
}

export function resetDatabase() {
  globalThis.__humanOnlyDb = buildSeedDatabase();
  persist(globalThis.__humanOnlyDb);
}

export type PublicUser = Omit<User, "passwordHash">;

export function toPublicUser(user: User): PublicUser {
  const { passwordHash: _passwordHash, ...rest } = user;
  return rest;
}

export function findUserById(id: string): User | undefined {
  return getDatabase().users.find((user) => user.id === id);
}

export function findUserByHandle(handle: string): User | undefined {
  return getDatabase().users.find(
    (user) => user.handle.toLowerCase() === handle.toLowerCase(),
  );
}

export function findUserByEmail(email: string): User | undefined {
  return getDatabase().users.find(
    (user) => user.email.toLowerCase() === email.toLowerCase(),
  );
}

export function addUser(user: User) {
  const database = getDatabase();
  database.users.push(user);
  saveDatabase();
}

export function addAuthSession(session: AuthSession) {
  const database = getDatabase();
  database.authSessions = database.authSessions.filter(
    (item) => new Date(item.expiresAt).getTime() > Date.now(),
  );
  database.authSessions.push(session);
  saveDatabase();
}

export function removeAuthSession(token: string) {
  const database = getDatabase();
  database.authSessions = database.authSessions.filter((item) => item.token !== token);
  saveDatabase();
}

export function findAuthSession(token: string): AuthSession | undefined {
  return getDatabase().authSessions.find(
    (session) => session.token === token && new Date(session.expiresAt).getTime() > Date.now(),
  );
}

export function findArticleById(id: string): Article | undefined {
  return getDatabase().articles.find((article) => article.id === id);
}

export function findArticleBySlug(slug: string): Article | undefined {
  return getDatabase().articles.find((article) => article.slug === slug);
}

export function findArticle(idOrSlug: string): Article | undefined {
  return findArticleById(idOrSlug) ?? findArticleBySlug(idOrSlug);
}

export function publishedArticles(): Article[] {
  return getDatabase()
    .articles.filter((article) => article.status === "published")
    .sort(
      (a, b) =>
        new Date(b.publishedAt ?? b.updatedAt).getTime() -
        new Date(a.publishedAt ?? a.updatedAt).getTime(),
    );
}

export function feedArticles(): Article[] {
  return publishedArticles().filter((article) => !article.hiddenFromFeed);
}

export function articlesByAuthor(authorId: string): Article[] {
  return getDatabase()
    .articles.filter((article) => article.authorId === authorId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function publishedByAuthor(authorId: string): Article[] {
  return articlesByAuthor(authorId).filter((article) => article.status === "published");
}

export function interactionsForArticle(articleId: string): StoredInteraction[] {
  return getDatabase().interactions.filter(
    (session) => session.articleId === articleId,
  );
}

export function interactionsForSite(siteId: string): StoredInteraction[] {
  return getDatabase().interactions.filter((session) => session.siteId === siteId);
}

export function allInteractions(): StoredInteraction[] {
  return getDatabase().interactions;
}

/**
 * Incremental SDK flushes carry the same sessionId, so they update one stored
 * session instead of inflating the sample. Sessions without an id fall back to
 * a short same-visitor window for older clients.
 */
export function addInteraction(session: StoredInteraction): StoredInteraction {
  const database = getDatabase();
  const now = Date.now();
  const existing = session.sessionId
    ? database.interactions.find(
        (item) =>
          item.sessionId === session.sessionId &&
          item.articleId === session.articleId,
      )
    : database.interactions.find(
        (item) =>
          item.articleId === session.articleId &&
          item.visitorId === session.visitorId &&
          now - new Date(item.updatedAt ?? item.createdAt).getTime() < 60_000,
      );

  if (existing) {
    existing.siteId = session.siteId;
    existing.features = session.features;
    existing.assessment = session.assessment;
    existing.consent = session.consent;
    existing.updatedAt = session.updatedAt ?? new Date().toISOString();
    if (session.sessionId) existing.sessionId = session.sessionId;
    saveDatabase();
    return existing;
  }

  database.interactions.push(session);
  saveDatabase();
  return session;
}

export function provenanceForArticle(articleId: string): ProvenanceEvent[] {
  return getDatabase()
    .provenance.filter((event) => event.articleId === articleId)
    .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
}

export function revisionsForArticle(articleId: string): Revision[] {
  return getDatabase()
    .revisions.filter((revision) => revision.articleId === articleId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function allProvenanceForAuthor(authorId: string): ProvenanceEvent[] {
  const database = getDatabase();
  const ids = new Set(
    database.articles
      .filter((article) => article.authorId === authorId)
      .map((article) => article.id),
  );
  return database.provenance.filter((event) => ids.has(event.articleId));
}

export function addArticle(article: Article) {
  const database = getDatabase();
  database.articles.push(article);
  saveDatabase();
}

export function addProvenance(event: ProvenanceEvent) {
  const database = getDatabase();
  database.provenance.push(event);
  saveDatabase();
}

export function addRevision(revision: Revision) {
  const database = getDatabase();
  database.revisions.push(revision);
  saveDatabase();
}

export function allUsers(): User[] {
  return getDatabase().users;
}

export function externalSites() {
  return getDatabase().externalSites;
}
