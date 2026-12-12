import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { EditorClient } from "@/components/editor-client";
import { getCurrentUser } from "@/lib/auth";
import {
  findArticleById,
  provenanceForArticle,
  revisionsForArticle,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Editor",
  robots: { index: false, follow: false },
};

export default async function EditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  const { id } = await params;
  if (!user) redirect(`/login?next=${encodeURIComponent(`/editor/${id}`)}`);

  const article = findArticleById(id);
  if (!article) notFound();
  if (article.authorId !== user.id) redirect("/dashboard");

  const events = provenanceForArticle(article.id);
  const revisions = revisionsForArticle(article.id);

  return (
    <EditorClient
      article={article}
      initialEvents={events}
      initialRevisionCount={revisions.length}
      userName={user.name}
    />
  );
}
