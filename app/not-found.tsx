import Link from "next/link";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <div className="not-found">
      <div className="not-found-inner">
        <Logo />
        <span className="eyebrow">404 · nothing attested here</span>
        <h1>
          A blank
          <br />
          <em>page.</em>
        </h1>
        <p>
          This address does not point at a published piece. It may have been moved,
          unpublished, or never existed at all.
        </p>
        <div className="not-found-actions">
          <Link href="/" className="btn btn-ink">
            Back to the journal
          </Link>
          <Link href="/authors" className="btn btn-outline">
            Browse authors
          </Link>
        </div>
      </div>
    </div>
  );
}
