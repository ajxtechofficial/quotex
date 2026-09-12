"use client";

import { useEffect, useState } from "react";
import { Sparkles, AlertTriangle, CheckCircle, Info, ShieldCheck, Zap, BarChart2, Clock, Globe } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";

interface Insight {
  type: "positive" | "warning" | "tip" | "danger";
  title: string;
  message: string;
}

interface AnalyticsData {
  stats: Record<string, any>;
  durationStats: Array<{ duration: string; trades: number; wins: number; winRate: string; profit: string }>;
  marketStats: Array<{ type: string; trades: number; wins: number; winRate: string; profit: string }>;
  hourlyStats: Array<{ hour: string; trades: number; wins: number; winRate: string; profit: string }>;
  insights: Insight[];
}

export function TradingInsights() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInsights = async () => {
      try {
        const res = await fetch("/api/analytics");
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error("Error loading insights:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchInsights();
  }, []);

  if (loading) {
    return <div className="loading">Analyzing trading behavior and statistics...</div>;
  }

  if (!data || !data.stats || !data.stats.totalTrades) {
    return (
      <div className="empty-state">
        <Sparkles size={32} className="cyan-text" />
        <h3>No Trading Data for Insights</h3>
        <p>Upload your Quotex CSV or record trades to receive AI-driven behavioral analysis and trading edge recommendations.</p>
      </div>
    );
  }

  const { stats, durationStats = [], marketStats = [], hourlyStats = [], insights = [] } = data;

  return (
    <div className="insights-container">
      {/* Header Banner */}
      <div className="insights-header-banner glass-panel">
        <div className="banner-badge">
          <Sparkles size={16} /> AI TRADING COACH & STRATEGY LAB
        </div>
        <h2>Performance Diagnostics & Behavioral Edge</h2>
        <p>
          Data-driven insights to help you eliminate revenge trading, optimize trade durations, and double down on your most profitable market conditions.
        </p>
      </div>

      {/* AI Strategy Insights Feed */}
      <div className="insights-feed-grid">
        {insights.map((insight, idx) => {
          const icon =
            insight.type === "positive" ? (
              <CheckCircle size={20} className="green-text" />
            ) : insight.type === "danger" ? (
              <AlertTriangle size={20} className="red-text" />
            ) : insight.type === "warning" ? (
              <AlertTriangle size={20} className="yellow-text" />
            ) : (
              <Info size={20} className="cyan-text" />
            );

          return (
            <div key={idx} className={`insight-card glass-panel type-${insight.type}`}>
              <div className="insight-card-header">
                <div className="insight-icon-wrap">{icon}</div>
                <h4>{insight.title}</h4>
              </div>
              <p className="insight-message">{insight.message}</p>
            </div>
          );
        })}
      </div>

      {/* Deep-Dive Grid */}
      <div className="insights-charts-grid">
        {/* Trade Duration Analysis */}
        {durationStats.length > 0 && (
          <div className="chart-section glass-panel">
            <div className="chart-heading-wrap">
              <Clock size={18} className="cyan-text" />
              <div>
                <h3>Trade Duration Edge</h3>
                <small className="muted-text">Compare win rates and profitability across different expiry times</small>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={260} minWidth={0} minHeight={0}>
              <BarChart data={durationStats} margin={{ top: 15, right: 15, left: -10, bottom: 5 }}>
                <CartesianGrid stroke="rgba(57, 198, 232, 0.08)" strokeDasharray="3 3" />
                <XAxis dataKey="duration" stroke="var(--muted)" fontSize={11} />
                <YAxis stroke="var(--muted)" fontSize={11} />
                <Tooltip
                  contentStyle={{ background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "8px" }}
                  formatter={(val: any, name: any) => [name === "Profit ($)" ? `$${val}` : `${val}%`, name || ""]}
                />
                <Legend />
                <Bar dataKey="winRate" name="Win Rate (%)" fill="#38d39f" radius={[4, 4, 0, 0]} />
                <Bar dataKey="profit" name="Profit ($)" fill="#39c6e8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* OTC vs Standard Market Comparison */}
        {marketStats.length > 0 && (
          <div className="chart-section glass-panel">
            <div className="chart-heading-wrap">
              <Globe size={18} className="cyan-text" />
              <div>
                <h3>Market Type Comparison</h3>
                <small className="muted-text">OTC Weekend/Synthetics vs Live Exchange Currency Pairs</small>
              </div>
            </div>
            <div className="market-compare-cards">
              {marketStats.map((m) => (
                <div key={m.type} className="market-stat-box">
                  <h4>{m.type}</h4>
                  <div className="market-stat-val">
                    <span className="big-stat">{m.winRate}%</span>
                    <span className="sub-stat">Win Rate</span>
                  </div>
                  <div className="market-stat-details">
                    <div>
                      <span>Total Trades:</span>
                      <strong>{m.trades}</strong>
                    </div>
                    <div>
                      <span>Net Profit:</span>
                      <strong className={parseFloat(m.profit) >= 0 ? "profit" : "loss"}>
                        {parseFloat(m.profit) >= 0 ? `+$${m.profit}` : `-$${Math.abs(parseFloat(m.profit))}`}
                      </strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Trading Discipline & Mathematical Edge Rules */}
      <div className="discipline-section glass-panel">
        <div className="chart-heading-wrap">
          <ShieldCheck size={20} className="green-text" />
          <div>
            <h3>Mathematical Expectancy & Risk Guardrails</h3>
            <small className="muted-text">Essential rules derived from your current performance dataset</small>
          </div>
        </div>

        <div className="discipline-grid">
          <div className="discipline-item">
            <span className="item-label">Calculated Expectancy per Trade</span>
            <strong className={`item-val ${parseFloat(stats.expectedValue) >= 0 ? "profit" : "loss"}`}>
              {parseFloat(stats.expectedValue) >= 0 ? `+$${stats.expectedValue}` : `-$${Math.abs(parseFloat(stats.expectedValue))}`}
            </strong>
            <small>Average statistical value added every time you enter a position</small>
          </div>

          <div className="discipline-item">
            <span className="item-label">Profit Factor</span>
            <strong className="item-val">{stats.profitFactor}</strong>
            <small>Gross Wins divided by Gross Losses (Target: &gt; 1.50)</small>
          </div>

          <div className="discipline-item">
            <span className="item-label">Average Win / Average Loss</span>
            <strong className="item-val">${stats.averageWin} / ${stats.averageLoss}</strong>
            <small>Standard payout multiplier vs 100% loss stake</small>
          </div>

          <div className="discipline-item">
            <span className="item-label">Longest Losing Run</span>
            <strong className="item-val warning-text">{stats.maxLossStreak} Trades</strong>
            <small>Prepare capital sizing for a minimum 1.5x of your max loss streak</small>
          </div>
        </div>
      </div>
    </div>
  );
}
