import Link from "next/link";
import { ArrowLeft, Shield, Lock, Trash2, CheckCircle2 } from "lucide-react";
import { Footer } from "@/components/Footer";

export const metadata = {
  title: "Privacy Policy | MyTabs",
  description: "Privacy policy and data governance practices for MyTabs trading journal.",
};

export default function PrivacyPage() {
  return (
    <main className="site-shell">
      <div className="atmosphere atmosphere-one" />
      <div className="atmosphere atmosphere-two" />
      <div className="grid-glow" />

      {/* Top Header Navigation */}
      <nav className="topbar">
        <Link href="/" className="brand" aria-label="MyTabs home">
          <img src="/logo.jpg" alt="MyTabs Logo" className="brand-logo-img" />
          <span className="brand-title">MYTABS</span>
        </Link>

        <Link href="/" className="back-to-app-btn">
          <ArrowLeft size={14} /> Back to Dashboard
        </Link>
      </nav>

      {/* Privacy Policy Document */}
      <div className="legal-page-container">
        <section className="legal-card glass-panel">
          <div className="legal-header">
            <div className="section-pill">
              <Shield size={13} /> DATA GOVERNANCE
            </div>
            <h1>Privacy Policy</h1>
            <p>Last updated: August 30, 2026 · Trader Confidentiality Standards</p>
          </div>

          <div className="legal-body">
            <h2>1. Our Privacy Commitment</h2>
            <p>
              At <strong>MyTabs</strong>, we recognize that your trading history, financial capital, and strategy performance are highly sensitive. We are dedicated to maintaining the strictest privacy and confidentiality standards for all data imported into your trading journal.
            </p>

            <h2>2. Information We Process</h2>
            <p>
              When you interact with MyTabs, we process only the operational information necessary to provide analytics and journaling features:
            </p>
            <ul>
              <li><strong>Trade History Records:</strong> Asset pairs (e.g. EUR/USD, OTC), entry/exit prices, trade direction, stake amounts, payouts, execution timestamps, and win/loss outcomes exported from your broker.</li>
              <li><strong>Payment &amp; Deposit Records:</strong> Transaction IDs, deposit amounts, funding dates, and payment methods (e.g. Binance Pay) entered to calculate cumulative account equity.</li>
              <li><strong>User Preferences:</strong> Starting capital baselines, daily risk stop-loss targets, profit targets, and default currency symbols saved in your local browser storage.</li>
            </ul>

            <h2>3. How Your Data is Stored &amp; Protected</h2>
            <p>
              MyTabs operates on a privacy-first architecture. Your uploaded trade records are parsed and stored within your private database instance. We <strong>never</strong> sell, rent, monetize, or share your proprietary trading strategies, trade volumes, or P/L statistics with third-party brokers, marketing affiliates, or data brokers.
            </p>

            <h2>4. Complete User Data Ownership &amp; One-Click Deletion</h2>
            <p>
              You maintain 100% ownership of your trading records at all times. You have the right to:
            </p>
            <ul>
              <li><strong>Export Your Data:</strong> Download complete, standardized CSV backups of your trade logs and payment transactions at any time.</li>
              <li><strong>Permanently Delete:</strong> Wipe and purge all trade history and analytics with a single click via the Settings panel. Once deleted, the data cannot be recovered.</li>
            </ul>

            <h2>5. Third-Party Links &amp; Brokers</h2>
            <p>
              MyTabs is an independent analytics application and is not directly affiliated with, sponsored by, or operated by Quotex or any binary broker. Any links to third-party payment systems or broker platforms are governed by their respective independent privacy terms.
            </p>

            <h2>6. Policy Updates</h2>
            <p>
              We may update this Privacy Policy periodically to reflect enhancements in data protection standards or new analytics features. All changes will be published directly on this page with an updated revision date.
            </p>
          </div>
        </section>

        {/* Global Footer */}
        <Footer />
      </div>
    </main>
  );
}
