"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function NewArticleButton({
  label = "New article",
  className = "btn btn-ink",
}: {
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/articles", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not start a draft.");
      router.push(`/editor/${data.article.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start a draft.");
      setLoading(false);
    }
  }

  return (
    <span className="new-article-wrap">
      <button type="button" className={className} onClick={create} disabled={loading}>
        {loading ? "Starting…" : label}
        <span className="btn-arrow" aria-hidden="true">↗</span>
      </button>
      {error && <span className="new-article-error">{error}</span>}
    </span>
  );
}

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function logout() {
    setLoading(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <button type="button" className="dashboard-logout" onClick={logout} disabled={loading}>
      {loading ? "Signing out…" : "Sign out"}
    </button>
  );
}
