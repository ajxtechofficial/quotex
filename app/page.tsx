"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { HomeOverview } from "@/components/HomeOverview";
import { CSVUpload } from "@/components/CSVUpload";
import { AnalyticsDashboard } from "@/components/AnalyticsDashboard";
import { TradingJournal } from "@/components/TradingJournal";
import { TradingCalendar } from "@/components/TradingCalendar";
import { TradingInsights } from "@/components/TradingInsights";
import { SettingsModal } from "@/components/SettingsModal";
import { ManualTradeModal } from "@/components/ManualTradeModal";
import { PaymentsManager } from "@/components/PaymentsManager";
import { Footer } from "@/components/Footer";
import {
  BarChart3,
  FileText,
  UploadCloud,
  TrendingUp,
  Calendar,
  Sparkles,
  Plus,
  Sliders,
  Bell,
  User,
  CheckCircle2,
  AlertTriangle,
  X,
  Shield,
  ArrowUpRight,
  CreditCard,
} from "lucide-react";

export default function Home() {
  const router = useRouter();
  const [accessChecked, setAccessChecked] = useState(false);
  const [active, setActive] = useState("HOME");
  const [refreshKey, setRefreshKey] = useState(0);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [quickStats, setQuickStats] = useState<any>(null);

  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  useEffect(() => {
    const checkAccess = async () => {
      const response = await fetch("/api/auth/me");
      if (!response.ok) {
        router.replace("/login");
        return false;
      }
      const { user } = await response.json();
      if (user.role === "ADMIN") {
        router.replace("/admin");
        return false;
      }
      if (user.status !== "APPROVED") {
        router.replace("/onboarding");
        return false;
      }
      setAccessChecked(true);
      return true;
    };
    const fetchQuickStats = async () => {
      try {
        if (!(await checkAccess())) return;
        const res = await fetch("/api/analytics");
        if (res.ok) {
          const data = await res.json();
          setQuickStats(data.stats);
        }
      } catch (e) {
        // ignore
      }
    };
    fetchQuickStats();
  }, [refreshKey, router]);

  if (!accessChecked) {
    return <main><p>Checking access status...</p></main>;
  }

  return (
    <main className="site-shell">
      <div className="atmosphere atmosphere-one" />
      <div className="atmosphere atmosphere-two" />
      <div className="grid-glow" />

      {/* Main Navigation Bar */}
      <nav className="topbar">
        <button
          className="brand"
          onClick={() => setActive("HOME")}
          aria-label="MyTabs home"
        >
          <img src="/logo.jpg" alt="MyTabs Logo" className="brand-logo-img" />
          <span className="brand-title">MYTABS</span>
        </button>

        <div className="nav-pills">
          {[
            { name: "HOME", label: "Home", icon: <BarChart3 size={14} /> },
            { name: "JOURNAL", label: "Journal", icon: <FileText size={14} /> },
            { name: "ANALYTICS", label: "Analytics", icon: <TrendingUp size={14} /> },
            { name: "CALENDAR", label: "Calendar", icon: <Calendar size={14} /> },
            { name: "INSIGHTS", label: "AI Insights", icon: <Sparkles size={14} /> },
            { name: "PAYMENTS", label: "Payments", icon: <CreditCard size={14} /> },
            { name: "UPLOAD", label: "Upload CSV", icon: <UploadCloud size={14} /> },
          ].map((item) => (
            <button
              key={item.name}
              className={`nav-pill ${active === item.name ? "active" : ""}`}
              onClick={() => setActive(item.name)}
              title={item.label}
            >
              {item.icon}
              <span className="nav-label">{item.name}</span>
            </button>
          ))}
        </div>

        <div className="top-actions">
          {/* Quick Log Trade CTA */}
          <button
            className="quick-log-btn"
            onClick={() => setIsManualModalOpen(true)}
            title="Log Trade Manually"
          >
            <Plus size={14} /> <span className="hide-mobile">Log Trade</span>
          </button>

          {/* Notifications Dropdown Toggle */}
          <div className="relative-wrap">
            <button
              className={`icon-button ${isNotificationsOpen ? "active" : ""}`}
              onClick={() => {
                setIsNotificationsOpen(!isNotificationsOpen);
                setIsProfileOpen(false);
              }}
              aria-label="Notifications"
              title="Notifications & Alerts"
            >
              <Bell size={15} />
              <span className="notification-dot" />
            </button>

            {isNotificationsOpen && (
              <div className="dropdown-popover glass-panel">
                <div className="popover-header">
                  <h4>Live Alerts & Milestones</h4>
                  <button onClick={() => setIsNotificationsOpen(false)}>
                    <X size={14} />
                  </button>
                </div>
                <div className="popover-list">
                  <div className="popover-item">
                    <CheckCircle2 size={16} className="green-text" />
                    <div>
                      <strong>Analytics Database Synced</strong>
                      <p>Journal ledger ready with 30-day balance trajectory.</p>
                    </div>
                  </div>
                  {quickStats && (
                    <div className="popover-item">
                      <TrendingUp size={16} className="cyan-text" />
                      <div>
                        <strong>Win Rate: {quickStats.winRate}%</strong>
                        <p>Total recorded trades: {quickStats.totalTrades} across all pairs.</p>
                      </div>
                    </div>
                  )}
                  <div className="popover-item">
                    <Shield size={16} className="yellow-text" />
                    <div>
                      <strong>Risk Guard Active</strong>
                      <p>Always maintain strict 1-3% maximum stake sizing.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Settings Modal Toggle */}
          <button
            className="icon-button"
            onClick={() => setIsSettingsOpen(true)}
            aria-label="Settings"
            title="Journal & Capital Settings"
          >
            <Sliders size={15} />
          </button>

          {/* Profile Modal Toggle */}
          <div className="relative-wrap">
            <button
              className="avatar"
              onClick={() => {
                setIsProfileOpen(!isProfileOpen);
                setIsNotificationsOpen(false);
              }}
              aria-label="Profile overview"
              title="Trader Profile"
            >
              AJ
            </button>

            {isProfileOpen && (
              <div className="dropdown-popover glass-panel profile-popover">
                <div className="popover-header">
                  <div className="profile-badge-row">
                    <div className="avatar-big">AJ</div>
                    <div>
                      <h4>Trader Account</h4>
                      <small className="green-text">Quotex Pro Journal</small>
                    </div>
                  </div>
                  <button onClick={() => setIsProfileOpen(false)}>
                    <X size={14} />
                  </button>
                </div>
                <div className="popover-list">
                  <div className="popover-item clickable" onClick={() => { setActive("ANALYTICS"); setIsProfileOpen(false); }}>
                    <TrendingUp size={16} className="cyan-text" />
                    <div>
                      <strong>Account Balance History</strong>
                      <p>View daily capital curves & equity high water marks</p>
                    </div>
                  </div>
                  <div className="popover-item clickable" onClick={() => { setActive("CALENDAR"); setIsProfileOpen(false); }}>
                    <Calendar size={16} className="green-text" />
                    <div>
                      <strong>Monthly Calendar Heatmap</strong>
                      <p>See profitable vs losing trading days</p>
                    </div>
                  </div>
                  <div className="popover-item clickable" onClick={() => { setIsSettingsOpen(true); setIsProfileOpen(false); }}>
                    <Sliders size={16} className="yellow-text" />
                    <div>
                      <strong>Configure Starting Capital</strong>
                      <p>Set custom initial balance & risk targets</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* VIEW: HOME */}
      {active === "HOME" && (
        <section className="content-section">
          <HomeOverview
            key={refreshKey}
            onNavigate={(tab) => setActive(tab)}
            onOpenManualModal={() => setIsManualModalOpen(true)}
          />
        </section>
      )}

      {/* VIEW: JOURNAL */}
      {active === "JOURNAL" && (
        <section className="content-section">
          <TradingJournal key={refreshKey} />
        </section>
      )}

      {/* VIEW: ANALYTICS */}
      {active === "ANALYTICS" && (
        <section className="content-section">
          <AnalyticsDashboard key={refreshKey} />
        </section>
      )}

      {/* VIEW: CALENDAR */}
      {active === "CALENDAR" && (
        <section className="content-section">
          <TradingCalendar key={refreshKey} />
        </section>
      )}

      {/* VIEW: INSIGHTS */}
      {active === "INSIGHTS" && (
        <section className="content-section">
          <TradingInsights key={refreshKey} />
        </section>
      )}

      {/* VIEW: PAYMENTS */}
      {active === "PAYMENTS" && (
        <section className="content-section">
          <PaymentsManager onPaymentsChanged={handleRefresh} />
        </section>
      )}

      {/* VIEW: UPLOAD */}
      {active === "UPLOAD" && (
        <section className="content-section">
          <div className="upload-section">
            <div className="upload-heading-wrap">
              <h2>Import Quotex Trade History</h2>
              <p className="muted-text">
                Upload your raw CSV exported from Quotex to instantly populate your balance charts, journal ledger, and calendar heatmaps.
              </p>
            </div>
            <CSVUpload
              onUploadComplete={handleRefresh}
              onNavigateToJournal={() => setActive("JOURNAL")}
            />
          </div>
        </section>
      )}

      {/* Global Application Footer */}
      <Footer />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSettingsSaved={handleRefresh}
      />

      {/* Manual Trade Modal */}
      <ManualTradeModal
        isOpen={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        onTradeAdded={handleRefresh}
      />
    </main>
  );
}
