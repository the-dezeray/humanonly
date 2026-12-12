import Link from "next/link";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="footer-top">
          <div className="footer-brand">
            <Logo className="logo-invert" />
            <p>
              A human-participation evidence layer for online publishing. Evidence you can
              inspect, not a verdict you have to trust.
            </p>
            <Link href="/demo/external" className="footer-cta">
              See the simulated integration
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div className="footer-col">
            <span className="footer-heading">Product</span>
            <Link href="/sdk">SDK &amp; API</Link>
            <Link href="/demo/lab">Evidence lab</Link>
            <Link href="/demo/external">Simulated integration</Link>
            <Link href="/demo/receipt">Live attestation</Link>
            <Link href="/api/v1/articles/the-quiet-web-is-being-rebuilt-by-hand/attestation">
              Raw API
            </Link>
          </div>
          <div className="footer-col">
            <span className="footer-heading">The journal</span>
            <Link href="/">Recent writing</Link>
            <Link href="/authors">Writers</Link>
            <Link href="/articles/the-quiet-web-is-being-rebuilt-by-hand">Featured piece</Link>
            <Link href="/signup">Publish here</Link>
          </div>
          <div className="footer-col">
            <span className="footer-heading">Principles</span>
            <Link href="/privacy">Privacy &amp; data</Link>
            <Link href="/sdk#limitations">Limitations</Link>
            <Link href="/sdk#protocol">The protocol</Link>
            <Link href="/login">Demo account</Link>
          </div>
        </div>

        <div className="footer-wordmark" aria-hidden="true">
          Human<span>Only</span>
        </div>

        <div className="footer-bottom">
          <span>© 2026 HumanOnly · Prototype for demonstration</span>
          <span className="footer-consent">
            <span className="network-dot" />
            Consent-first · Evidence, not proof
          </span>
        </div>
      </div>
    </footer>
  );
}
