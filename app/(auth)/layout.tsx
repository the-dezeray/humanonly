import Link from "next/link";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell">
      <a href="#auth-content" className="skip-link">
        Skip to content
      </a>
      <aside className="auth-aside">
        <div className="auth-aside-top">
          <Logo className="logo-invert" />
          <Link href="/" className="auth-back">
            Back to the journal <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className="auth-aside-body">
          <span className="eyebrow eyebrow-light">A participation evidence layer</span>
          <h1>
            The web is better
            <br />
            when you can tell
            <br />
            <em>who was there.</em>
          </h1>
          <p>
            HumanOnly doesn&apos;t ask you to prove you&apos;re human. It gives publishers
            a portable, inspectable record of human participation — for authors and readers.
          </p>
        </div>
        <div className="auth-aside-foot">
          <div className="auth-stat">
            <span className="auth-stat-value">2</span>
            <span className="auth-stat-label">sides of evidence</span>
          </div>
          <div className="auth-stat">
            <span className="auth-stat-value">0</span>
            <span className="auth-stat-label">keystrokes collected</span>
          </div>
          <div className="auth-stat">
            <span className="auth-stat-value">1</span>
            <span className="auth-stat-label">script to integrate</span>
          </div>
        </div>
        <div className="auth-orbit" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </aside>
      <main className="auth-main" id="auth-content">
        <div className="auth-mobile-brand">
          <Logo />
          <Link href="/">Back to journal ↗</Link>
        </div>
        {children}
      </main>
    </div>
  );
}
