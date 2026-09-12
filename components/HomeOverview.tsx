"use client";

import { useEffect, useState } from "react";
import {
  TrendingUp,
  DollarSign,
  Calendar,
  Sparkles,
  CreditCard,
  FileText,
  UploadCloud,
  Plus,
  ArrowRight,
  ShieldAlert,
  Award,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CheckCircle2,
} from "lucide-react";

interface HomeOverviewProps {
  onNavigate: (tab: string) => void;
  onOpenManualModal: () => void;
}

export function HomeOverview({ onNavigate, onOpenManualModal }: HomeOverviewProps) {
  const [data, setData] = useState<any>(null);
  const [recentTrades, setRecentTrades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        setLoading(true);
        const [analyticsRes, tradesRes] = await Promise.all([
          fetch("/api/analytics"),
          fetch("/api/trades"),
        ]);

        if (analyticsRes.ok) {
          const analyticsData = await analyticsRes.json();
          setData(analyticsData);
        }

        if (tradesRes.ok) {
          const tradesData = await tradesRes.json();
          setRecentTrades(Array.isArray(tradesData) ? tradesData.slice(0, 5) : []);
        }
      } catch (e) {
        console.error("Failed to load home overview data:", e);
      } finally {
        setLoading(false);
      }
    };

    loadHomeData();
  }, []);

  const stats = data?.stats || {};
  const balanceSummary = data?.balanceTimeline?.summary || {};
  const insights = data?.insights || [];
  const topInsight = insights[0] || null;

  return (
    <div className="home-overview-container">
      {/* 1. Spacious Hero Section */}
      <section className="home-hero-card glass-panel">
        <div className="hero-grid-2col">
          <div className="hero-content">
            <div className="hero-badge">
              <span className="hero-badge-dot" /> QUOTEX PERFORMANCE & CAPITAL COMMAND
            </div>
            <h1 className="hero-heading">
              TRADE. <span>TRACK.</span> IMPROVE.
            </h1>
            <p className="hero-subtext">
              Track every Quotex trade, visualize your daily account balance trajectory with deposits, and unlock AI strategy diagnostics to build true trading consistency.
            </p>

            <div className="hero-cta-group">
              <button className="primary-button" onClick={() => onNavigate("UPLOAD")}>
                <UploadCloud size={16} /> Import Quotex CSV
              </button>
              <button className="secondary-button" onClick={onOpenManualModal}>
                <Plus size={16} /> Log Live Trade
              </button>
              <button className="secondary-button" onClick={() => onNavigate("ANALYTICS")}>
                <TrendingUp size={16} /> View Balance Graph →
              </button>
            </div>
          </div>

          <div className="hero-logo-visual">
            <div className="hero-logo-glow" />
            <img src="/logo.jpg" alt="MyTabs Official Logo" className="hero-logo-badge" />
          </div>
        </div>
      </section>

      {/* 2. Key Performance Metrics Row */}
      <section className="home-metrics-grid">
        <div className="home-metric-card glass-panel">
          <div className="metric-header">
            <span className="metric-title">Account Balance</span>
            <div className="metric-icon-wrap cyan">
              <DollarSign size={18} />
            </div>
          </div>
          <strong className="metric-value cyan-text">
            ${balanceSummary.currentBalance !== undefined ? balanceSummary.currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "0.00"}
          </strong>
          <div className="metric-footer">
            <span className="muted-text">Funded: ${balanceSummary.netCapitalFunded !== undefined ? balanceSummary.netCapitalFunded.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "0.00"}</span>
          </div>
        </div>

        <div className="home-metric-card glass-panel">
          <div className="metric-header">
            <span className="metric-title">Total Trades</span>
            <div className="metric-icon-wrap">
              <FileText size={18} />
            </div>
          </div>
          <strong className="metric-value">{stats.totalTrades || "0"}</strong>
          <div className="metric-footer">
            <span className="green-text">{stats.winningTrades || "0"} Wins</span>
            <span className="muted-text">/</span>
            <span className="red-text">{stats.losingTrades || "0"} Losses</span>
          </div>
        </div>

        <div className="home-metric-card glass-panel">
          <div className="metric-header">
            <span className="metric-title">Win Rate</span>
            <div className="metric-icon-wrap green">
              <Award size={18} />
            </div>
          </div>
          <strong className="metric-value">{stats.winRate || "0.0"}%</strong>
          <div className="metric-footer">
            <span className={parseFloat(stats.winRate || "0") >= 55 ? "green-text" : "yellow-text"}>
              {parseFloat(stats.winRate || "0") >= 55 ? "✓ Edge Confirmed" : "Sub-55% Break-even"}
            </span>
          </div>
        </div>

        <div className="home-metric-card glass-panel">
          <div className="metric-header">
            <span className="metric-title">Net Trading P/L</span>
            <div className={`metric-icon-wrap ${parseFloat(stats.netProfit || "0") >= 0 ? "green" : "red"}`}>
              {parseFloat(stats.netProfit || "0") >= 0 ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
            </div>
          </div>
          <strong className={`metric-value ${parseFloat(stats.netProfit || "0") >= 0 ? "green-text" : "red-text"}`}>
            {parseFloat(stats.netProfit || "0") >= 0 ? `+$${stats.netProfit || "0.00"}` : `-$${Math.abs(parseFloat(stats.netProfit || "0")).toFixed(2)}`}
          </strong>
          <div className="metric-footer">
            <span className="muted-text">Profit Factor: <strong>{stats.profitFactor || "0.00"}</strong></span>
          </div>
        </div>
      </section>

      {/* 3. Feature Navigation Hub (4 Spacious Modules) */}
      <section className="home-modules-grid">
        {/* Module 1: Capital Trajectory */}
        <div className="home-module-card glass-panel" onClick={() => onNavigate("ANALYTICS")}>
          <div className="module-top">
            <div className="module-icon-badge cyan">
              <TrendingUp size={22} />
            </div>
            <span className="module-tag">ANALYTICS</span>
          </div>
          <h3>Capital & Balance Trajectory</h3>
          <p>
            Track your daily cumulative account balance progression, peak equity high-water mark, and drawdown curve over time.
          </p>
          <div className="module-footer">
            <span>Explore Analytics</span>
            <ArrowRight size={16} />
          </div>
        </div>

        {/* Module 2: Trading Calendar */}
        <div className="home-module-card glass-panel" onClick={() => onNavigate("CALENDAR")}>
          <div className="module-top">
            <div className="module-icon-badge green">
              <Calendar size={22} />
            </div>
            <span className="module-tag">CALENDAR</span>
          </div>
          <h3>Monthly Heatmap Ledger</h3>
          <p>
            Visualize profitable and losing trading sessions in a monthly calendar format with one-click trade drill-downs.
          </p>
          <div className="module-footer">
            <span>Open Calendar</span>
            <ArrowRight size={16} />
          </div>
        </div>

        {/* Module 3: AI Strategy Insights */}
        <div className="home-module-card glass-panel" onClick={() => onNavigate("INSIGHTS")}>
          <div className="module-top">
            <div className="module-icon-badge yellow">
              <Sparkles size={22} />
            </div>
            <span className="module-tag">AI COACH</span>
          </div>
          <h3>Strategy Lab & Diagnostics</h3>
          <p>
            Identify your star currency pairs, capital-draining leaks, loss streak risks, and trade duration profitability.
          </p>
          <div className="module-footer">
            <span>View AI Diagnostics</span>
            <ArrowRight size={16} />
          </div>
        </div>

        {/* Module 4: Payments & Deposits */}
        <div className="home-module-card glass-panel" onClick={() => onNavigate("PAYMENTS")}>
          <div className="module-top">
            <div className="module-icon-badge purple">
              <CreditCard size={22} />
            </div>
            <span className="module-tag">PAYMENTS</span>
          </div>
          <h3>Deposits & Payment History</h3>
          <p>
            Review official Binance Pay / crypto deposits and withdrawals syncing your real-world account balance.
          </p>
          <div className="module-footer">
            <span>Manage Payments</span>
            <ArrowRight size={16} />
          </div>
        </div>
      </section>

      {/* 4. Recent Activity Preview */}
      <section className="home-recent-section glass-panel">
        <div className="recent-header">
          <div>
            <h3>Recent Trade Activity</h3>
            <p className="muted-text">Last 5 trades executed on your Quotex account</p>
          </div>
          <button className="secondary-button" onClick={() => onNavigate("JOURNAL")}>
            View Full Journal ({stats.totalTrades || 0} Trades) <ArrowRight size={15} />
          </button>
        </div>

        {recentTrades.length === 0 ? (
          <div className="empty-state">
            <FileText size={28} className="cyan-text" />
            <p>No trades logged yet. Import a Quotex CSV or log a trade to get started.</p>
          </div>
        ) : (
          <div className="journal-table-wrapper">
            <table className="journal-table">
              <thead>
                <tr>
                  <th className="th-asset">Asset</th>
                  <th className="th-direction">Direction</th>
                  <th className="th-entry">Entry</th>
                  <th className="th-exit">Exit</th>
                  <th className="th-amount">Stake</th>
                  <th className="th-profit">Profit/Loss</th>
                  <th className="th-result">Result</th>
                  <th className="th-time">Time</th>
                </tr>
              </thead>
              <tbody>
                {recentTrades.map((t) => (
                  <tr key={t.id} className="journal-row">
                    <td className="cell-asset"><strong>{t.assetPair}</strong></td>
                    <td className="cell-direction">
                      <span className={`direction-badge ${t.direction.toLowerCase()}`}>{t.direction}</span>
                    </td>
                    <td className="cell-price">{t.entryPrice.toFixed(5)}</td>
                    <td className="cell-price">{t.exitPrice.toFixed(5)}</td>
                    <td className="cell-amount">${t.amount.toFixed(2)}</td>
                    <td className={`cell-profit ${t.income >= 0 ? "profit" : "loss"}`}>
                      {t.income >= 0 ? `+$${t.income.toFixed(2)}` : `-$${Math.abs(t.income).toFixed(2)}`}
                    </td>
                    <td className="cell-result">
                      <span className={`result-badge ${t.result.toLowerCase()}`}>{t.result}</span>
                    </td>
                    <td className="cell-time">{new Date(t.openTime).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
