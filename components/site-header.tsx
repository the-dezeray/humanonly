"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { PublicUser } from "@/lib/db";
import { Avatar } from "./avatar";
import { Logo } from "./logo";

const NAV = [
  { href: "/", label: "Journal", exact: true },
  { href: "/authors", label: "Writers" },
  { href: "/sdk", label: "SDK" },
  { href: "/demo/lab", label: "Evidence lab" },
];

export function SiteHeader({ user }: { user: PublicUser | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="site-header">
      <div className="shell header-inner">
        <div className="header-brand">
          <Logo />
          <span className="header-tag">Participation evidence layer</span>
        </div>

        <nav className="main-nav" aria-label="Main">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="nav-link"
              data-active={isActive(item.href, item.exact) || undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <span className="network-status" title="Prototype network status">
            <span className="network-dot" />
            Attestation API online
          </span>
          {user ? (
            <>
              <Link href="/dashboard" className="btn btn-quiet header-dashboard">
                Dashboard
              </Link>
              <Link href="/dashboard" className="header-avatar" aria-label="Your dashboard">
                <Avatar name={user.name} hue={user.avatarHue} size={36} />
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="header-signin">
                Sign in
              </Link>
              <Link href="/signup" className="btn btn-ink btn-small">
                Start writing
                <span className="btn-arrow" aria-hidden="true">↗</span>
              </Link>
            </>
          )}
        </div>

        <button
          className="nav-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((value) => !value)}
        >
          <span />
          <span />
          <span className="sr-only">Menu</span>
        </button>
      </div>

      {open && (
        <div className="mobile-nav" id="mobile-nav">
          <nav aria-label="Mobile">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="mobile-nav-link"
                onClick={() => setOpen(false)}
              >
                {item.label}
                <span aria-hidden="true">↗</span>
              </Link>
            ))}
            <Link href="/demo/external" className="mobile-nav-link" onClick={() => setOpen(false)}>
              Simulated integration
              <span aria-hidden="true">↗</span>
            </Link>
          </nav>
          <div className="mobile-nav-actions">
            {user ? (
              <Link href="/dashboard" className="btn btn-ink" onClick={() => setOpen(false)}>
                Dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn btn-outline" onClick={() => setOpen(false)}>
                  Sign in
                </Link>
                <Link href="/signup" className="btn btn-ink" onClick={() => setOpen(false)}>
                  Start writing
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
