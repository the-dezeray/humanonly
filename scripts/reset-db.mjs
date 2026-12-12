#!/usr/bin/env node
/**
 * Reset the prototype database.
 *
 * HumanOnly stores its demo data in data/db.json. Deleting the file is a
 * complete reset: the next request rebuilds a deterministic seed database
 * (users, articles, provenance, revisions and consented reader sessions).
 *
 * Usage:
 *   pnpm seed
 *   node scripts/reset-db.mjs
 */

import { existsSync, rmSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const dataDir = join(process.cwd(), "data");
const dbFile = join(dataDir, "db.json");
const tmpFile = `${dbFile}.tmp`;

const hadDatabase = existsSync(dbFile);
let summary = "";

if (hadDatabase) {
  try {
    const parsed = JSON.parse(readFileSync(dbFile, "utf8"));
    summary = ` (${parsed.users?.length ?? 0} users, ${parsed.articles?.length ?? 0} articles, ${parsed.interactions?.length ?? 0} sessions)`;
  } catch {
    summary = " (unreadable JSON)";
  }
}

for (const file of [dbFile, tmpFile]) {
  if (existsSync(file)) rmSync(file, { force: true });
}

console.log(
  hadDatabase
    ? `Removed data/db.json${summary}.`
    : "No data/db.json found — nothing to remove.",
);
console.log("The seed database will be rebuilt on the next request.");
console.log("Demo login: demo@humanonly.dev / humanonly");
