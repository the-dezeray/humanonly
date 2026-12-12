import { json } from "@/lib/api";
import { getDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";

export function GET() {
  const database = getDatabase();
  return json({
    ok: true,
    version: "0.1.0",
    articles: database.articles.length,
    published: database.articles.filter((article) => article.status === "published").length,
    sessions: database.interactions.length,
    externalSites: database.externalSites.length,
  });
}
