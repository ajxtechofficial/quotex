import Link from "next/link";
import { ArrowLeft, HelpCircle, Search, MessageSquare, Send, BookOpen, LifeBuoy } from "lucide-react";
import { Footer } from "@/components/Footer";

export const metadata = {
  title: "Help & Support | MyTabs",
  description: "Help center, documentation, and support for MyTabs.",
};

export default function HelpPage() {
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

      {/* Help & Support Content */}
      <div className="legal-page-container">
        <section className="legal-card glass-panel">
          <div className="legal-header">
            <div className="section-pill">
              <HelpCircle size={13} /> HELP &amp; SUPPORT CENTER
            </div>
            <h1>Help Center &amp; Documentation</h1>
            <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore.</p>
          </div>

          {/* Dummy FAQ Section */}
          <div className="legal-body">
            <h2>Frequently Asked Questions</h2>
            <div className="faq-grid">
              <div className="faq-item">
                <h4>Lorem ipsum dolor sit amet, consectetur adipiscing elit?</h4>
                <p>
                  Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
                </p>
              </div>

              <div className="faq-item">
                <h4>Duis aute irure dolor in reprehenderit in voluptate velit esse?</h4>
                <p>
                  Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
                </p>
              </div>

              <div className="faq-item">
                <h4>Curabitur pretium tincidunt lacus eu gravida integer tempor?</h4>
                <p>
                  Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo.
                </p>
              </div>

              <div className="faq-item">
                <h4>Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit?</h4>
                <p>
                  Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt.
                </p>
              </div>
            </div>

            {/* Dummy Support Contact Form */}
            <h2>Contact Support (Placeholder)</h2>
            <div className="help-contact-box">
              <p className="muted-text">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Phasellus imperdiet, nulla et dictum interdum, nisi lorem egestas odio, vitae scelerisque enim ligula venenatis dolor.
              </p>

              <form action="#" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div className="form-row-2">
                  <div className="form-group" style={{ margin: 0 }}>
                    <label>Your Name (Lorem Ipsum)</label>
                    <input type="text" className="modal-input" placeholder="John Doe" disabled />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label>Your Email Address (Lorem Ipsum)</label>
                    <input type="email" className="modal-input" placeholder="trader@example.com" disabled />
                  </div>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label>Subject (Lorem Ipsum)</label>
                  <input type="text" className="modal-input" placeholder="Lorem ipsum dolor sit amet..." disabled />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label>Message (Lorem Ipsum)</label>
                  <textarea
                    className="modal-input"
                    rows={4}
                    placeholder="Lorem ipsum dolor sit amet, consectetur adipiscing elit..."
                    disabled
                    style={{ resize: "none" }}
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "flex-start", marginTop: "6px" }}>
                  <button type="button" className="primary-button" style={{ opacity: 0.8, cursor: "not-allowed" }}>
                    <Send size={14} /> Send Message (Placeholder)
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>

        {/* Global Footer */}
        <Footer />
      </div>
    </main>
  );
}
