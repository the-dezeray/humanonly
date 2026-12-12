"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

async function post(url: string, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Something went wrong.");
  return data;
}

export function LoginForm({ next = "/dashboard" }: { next?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await post("/api/auth/login", { email, password });
      router.push(next.startsWith("/") ? next : "/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
      setLoading(false);
    }
  }

  function useDemo() {
    setEmail("demo@humanonly.dev");
    setPassword("humanonly");
    setError(null);
  }

  return (
    <div className="auth-form-wrap">
      <span className="eyebrow">Sign in · HumanOnly</span>
      <h1>Welcome back.</h1>
      <p className="auth-form-lede">
        Pick up the record where you left it. Your drafts, revisions and reader evidence
        are waiting.
      </p>

      <form className="auth-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            className="input"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <div className="password-wrap">
            <input
              id="password"
              name="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              className="input"
              placeholder="••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShow((value) => !value)}
            >
              {show ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="btn btn-ink btn-large auth-submit" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
          <span className="btn-arrow" aria-hidden="true">↗</span>
        </button>
      </form>

      <div className="demo-card">
        <div>
          <span className="mono">Prototype account</span>
          <p>
            <b>demo@humanonly.dev</b>
            <span>password: humanonly</span>
          </p>
        </div>
        <button type="button" className="btn btn-acid btn-small" onClick={useDemo}>
          Use demo
        </button>
      </div>

      <p className="auth-switch">
        New here? <Link href="/signup">Create a publishing record →</Link>
      </p>
      <p className="auth-fine">
        By signing in you agree to the prototype&apos;s evidence policy. No cross-site
        tracking, no keystroke collection.
      </p>
    </div>
  );
}

export function SignupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [handleTouched, setHandleTouched] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function updateName(value: string) {
    setName(value);
    if (!handleTouched) {
      setHandle(
        value
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "")
          .slice(0, 18),
      );
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await post("/api/auth/signup", { name, handle, email, password });
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account.");
      setLoading(false);
    }
  }

  return (
    <div className="auth-form-wrap">
      <span className="eyebrow">Start a record · HumanOnly</span>
      <h1>Make something. Leave traces.</h1>
      <p className="auth-form-lede">
        Publish in the HumanOnly journal, collect consented reader evidence, and carry a
        portable attestation anywhere on the web.
      </p>

      <form className="auth-form" onSubmit={submit}>
        <div className="auth-form-row">
          <div className="field">
            <label htmlFor="name">Name</label>
            <input
              id="name"
              className="input"
              placeholder="Sam Rivera"
              value={name}
              onChange={(event) => updateName(event.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="handle">Handle</label>
            <div className="handle-wrap">
              <span>@</span>
              <input
                id="handle"
                className="input"
                placeholder="sam"
                value={handle}
                onChange={(event) => {
                  setHandleTouched(true);
                  setHandle(event.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""));
                }}
                required
              />
            </div>
          </div>
        </div>
        <div className="field">
          <label htmlFor="signup-email">Email</label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            className="input"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="signup-password">Password</label>
          <input
            id="signup-password"
            type="password"
            autoComplete="new-password"
            className="input"
            placeholder="At least 8 characters"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            required
          />
        </div>

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="btn btn-ink btn-large auth-submit" disabled={loading}>
          {loading ? "Creating record…" : "Create publishing record"}
          <span className="btn-arrow" aria-hidden="true">↗</span>
        </button>
      </form>

      <div className="signup-principles">
        <span>
          <b>01</b> Your writing stays yours.
        </span>
        <span>
          <b>02</b> Consent is required, not assumed.
        </span>
        <span>
          <b>03</b> Evidence is portable.
        </span>
      </div>

      <p className="auth-switch">
        Already have a record? <Link href="/login">Sign in →</Link>
      </p>
      <p className="auth-fine">
        This is a prototype. Use a demo email — no production identity checks are
        performed.
      </p>
    </div>
  );
}
