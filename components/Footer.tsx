import Link from "next/link";

export function Footer() {
  return (
    <footer className="site-footer glass-panel">
      <div className="footer-quote-wrap">
        <p className="footer-quote">“Numbers don&apos;t lie, emotions do.”</p>
      </div>

      <div className="footer-bottom-bar">
        <div className="footer-brand-copy">
          <img src="/logo.jpg" alt="MyTabs Logo" className="footer-logo-img" />
          <span className="footer-copyright-text">
            © 2026 MyTabs. All rights reserved.
          </span>
        </div>

        <nav className="footer-links-nav" aria-label="Footer navigation">
          <Link href="/terms" className="footer-nav-link">
            Terms &amp; Conditions
          </Link>
          <span className="footer-dot-divider">•</span>
          <Link href="/privacy" className="footer-nav-link">
            Privacy Policy
          </Link>
          <span className="footer-dot-divider">•</span>
          <Link href="/help" className="footer-nav-link">
            Help
          </Link>
        </nav>
      </div>
    </footer>
  );
}
