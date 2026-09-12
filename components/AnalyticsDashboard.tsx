"use client";

import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  ReferenceLine,
} from "recharts";
import {
  TrendingUp,
  DollarSign,
  Award,
  AlertCircle,
  Percent,
  Shield,
  Activity,
  Calendar,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

interface BalancePoint {
  date: string;
  formattedDate: string;
  dayStartBalance: number;
  dailyProfit: number;
  balance: number;
  trades: number;
  wins: number;
  losses: number;
  winRate: number;
  peak: number;
  drawdown: number;
}

interface Analytics {
  stats: Record<string, any>;
  assetStats: Array<{ asset: string; trades: number; wins: number; losses: number; winRate: string; profit: string; volume: string }>;
  dailyStats: Array<{ date: string; trades: number; wins: number; losses: number; profit: string; status: string; winRate: string }>;
  confidenceStats: Array<{ range: string; trades: number; wins: number; losses: number; winRate: string; profit: string }>;
  hourlyStats: Array<{ hour: string; trades: number; wins: number; losses: number; winRate: string; profit: string }>;
  durationStats: Array<{ duration: string; trades: number; wins: number; winRate: string; profit: string }>;
  marketStats: Array<{ type: string; trades: number; wins: number; winRate: string; profit: string }>;
  drawdown: { endingBalance: string; maxDrawdown: string; drawdownPercent: string };
  balanceTimeline: {
    timeline: BalancePoint[];
    summary: {
      totalDeposited?: number;
      totalWithdrawn?: number;
      netCapitalFunded?: number;
      startingBalance?: number;
      currentBalance: number;
      netProfit: number;
      netGrowthPercent: number;
      peakBalance: number;
      maxDrawdown: number;
      drawdownPercent: number;
    };
  };
  totalTradesCount: number;
}

export function AnalyticsDashboard() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [timeframe, setTimeframe] = useState<"7d" | "30d" | "90d" | "all">("30d");
  const [startingBalance, setStartingBalance] = useState<number>(1000);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const timeoutId = window.setTimeout(() => {
        const saved = localStorage.getItem("tq_starting_balance");
        if (saved) setStartingBalance(parseFloat(saved) || 1000);
      }, 0);

      return () => window.clearTimeout(timeoutId);
    }
  }, []);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setError("");
        const res = await fetch(`/api/analytics?startingBalance=${startingBalance}&timeframe=${timeframe}`);
        if (!res.ok) throw new Error("Failed to fetch analytics");
        const data = await res.json();
        setAnalytics(data);
      } catch (err) {
        console.error("Error fetching analytics:", err);
        setError("Failed to load analytics data.");
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [timeframe, startingBalance]);

  if (loading) {
    return <div className="loading">Loading comprehensive analytics...</div>;
  }

  if (error) {
    return <div className="error-state">{error}</div>;
  }

  if (!analytics || !analytics.stats || !analytics.stats.totalTrades) {
    return (
      <div className="empty-state">
        <Activity size={32} className="cyan-text" />
        <h3>No Trade Data Found</h3>
        <p>Upload a Quotex CSV file or log trades to view your balance trajectory, win rates, and daily analytics.</p>
      </div>
    );
  }

  const { stats, balanceTimeline, dailyStats = [], assetStats = [], hourlyStats = [], confidenceStats = [] } = analytics;
  const balanceSummary = balanceTimeline?.summary || {
    totalDeposited: startingBalance,
    totalWithdrawn: 0,
    netCapitalFunded: startingBalance,
    startingBalance,
    currentBalance: startingBalance + parseFloat(stats.totalProfit || "0"),
    netProfit: parseFloat(stats.totalProfit || "0"),
    netGrowthPercent: 0,
    peakBalance: startingBalance,
    maxDrawdown: 0,
    drawdownPercent: 0,
  };
  const timelineData = balanceTimeline?.timeline || [];

  return (
    <div className="analytics-container">
      {/* 1. Account Balance Progression Hero Section */}
      <section className="chart-section balance-hero-section glass-panel">
        <div className="balance-section-header">
          <div>
            <div className="section-pill">
              <DollarSign size={14} /> CAPITAL & EQUITY TRAJECTORY
            </div>
            <h2>Daily Total Account Balance</h2>
            <p className="muted-text">
              Track your daily cumulative account balance progression over the last month and overall equity growth.
            </p>
          </div>

          {/* Timeframe Selector */}
          <div className="timeframe-pills">
            {(
              [
                { key: "7d", label: "Last 7 Days" },
                { key: "30d", label: "Last 30 Days" },
                { key: "90d", label: "Last 90 Days" },
                { key: "all", label: "All Time" },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                className={`timeframe-btn ${timeframe === t.key ? "active" : ""}`}
                onClick={() => setTimeframe(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Balance Metric Highlights */}
        <div className="balance-metrics-strip">
          <div className="balance-card">
            <span className="balance-card-label">Current Account Balance</span>
            <strong className="balance-card-val cyan-text">${balanceSummary.currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
            <small className="muted-text">Funded Capital: ${(balanceSummary.netCapitalFunded ?? balanceSummary.startingBalance ?? startingBalance).toLocaleString(undefined, { minimumFractionDigits: 2 })}</small>
          </div>

          <div className="balance-card">
            <span className="balance-card-label">Net Trading P/L</span>
            <strong className={`balance-card-val ${balanceSummary.netProfit >= 0 ? "profit" : "loss"}`}>
              {balanceSummary.netProfit >= 0 ? `+$${balanceSummary.netProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : `-$${Math.abs(balanceSummary.netProfit).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            </strong>
            <small className={balanceSummary.netGrowthPercent >= 0 ? "profit" : "loss"}>
              {balanceSummary.netGrowthPercent >= 0 ? `+${balanceSummary.netGrowthPercent.toFixed(2)}%` : `${balanceSummary.netGrowthPercent.toFixed(2)}%`} return on deposits
            </small>
          </div>

          <div className="balance-card">
            <span className="balance-card-label">Peak Account Equity</span>
            <strong className="balance-card-val">${balanceSummary.peakBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
            <small className="green-text">All-time High Water Mark</small>
          </div>

          <div className="balance-card">
            <span className="balance-card-label">Max Drawdown</span>
            <strong className="balance-card-val loss">-${balanceSummary.maxDrawdown.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
            <small className="loss">{balanceSummary.drawdownPercent.toFixed(2)}% from peak</small>
          </div>
        </div>

        {/* Main Balance Visual Graph */}
        <div className="balance-chart-wrap">
          <ResponsiveContainer width="100%" height={340} minWidth={0} minHeight={0}>
            <AreaChart data={timelineData} margin={{ top: 20, right: 25, left: 10, bottom: 10 }}>
              <defs>
                <linearGradient id="balanceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#39c6e8" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#38d39f" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="peakGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f4f23a" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#f4f23a" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(57, 198, 232, 0.08)" strokeDasharray="3 3" />
              <XAxis dataKey="formattedDate" stroke="var(--muted)" fontSize={11} tickLine={false} />
              <YAxis
                stroke="var(--muted)"
                fontSize={11}
                tickFormatter={(val) => `$${val}`}
                domain={["auto", "auto"]}
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const d = payload[0].payload as any;
                    return (
                      <div className="custom-chart-tooltip glass-panel">
                        <div className="tooltip-header">
                          <Calendar size={13} className="cyan-text" />
                          <span>{d.date} ({d.formattedDate})</span>
                        </div>
                        <div className="tooltip-body">
                          <div className="tooltip-row">
                            <span>Total Account Balance:</span>
                            <strong className="cyan-text">${d.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
                          </div>
                          {d.dailyDeposits > 0 && (
                            <div className="tooltip-row">
                              <span>Deposit Added:</span>
                              <strong className="green-text">+${d.dailyDeposits.toFixed(2)}</strong>
                            </div>
                          )}
                          {d.dailyWithdrawals > 0 && (
                            <div className="tooltip-row">
                              <span>Withdrawal:</span>
                              <strong className="red-text">-${d.dailyWithdrawals.toFixed(2)}</strong>
                            </div>
                          )}
                          <div className="tooltip-row">
                            <span>Daily Trading P/L:</span>
                            <strong className={d.dailyProfit >= 0 ? "profit" : "loss"}>
                              {d.dailyProfit >= 0 ? `+$${d.dailyProfit.toFixed(2)}` : `-$${Math.abs(d.dailyProfit).toFixed(2)}`}
                            </strong>
                          </div>
                          <div className="tooltip-row">
                            <span>Daily Trades:</span>
                            <span>{d.trades} ({d.wins}W / {d.losses}L · {d.winRate.toFixed(0)}%)</span>
                          </div>
                          <div className="tooltip-row">
                            <span>Peak Balance:</span>
                            <span>${d.peak.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                          </div>
                          {d.drawdown > 0 && (
                            <div className="tooltip-row">
                              <span>Drawdown from Peak:</span>
                              <span className="loss">-${d.drawdown.toFixed(2)}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <ReferenceLine
                y={balanceSummary.netCapitalFunded ?? balanceSummary.startingBalance ?? startingBalance}
                stroke="rgba(244, 242, 58, 0.4)"
                strokeDasharray="4 4"
                label={{ value: `Funded: $${balanceSummary.netCapitalFunded ?? balanceSummary.startingBalance ?? startingBalance}`, fill: "var(--yellow)", fontSize: 10, position: "insideTopLeft" }}
              />
              <Area
                type="monotone"
                dataKey="balance"
                name="Total Balance ($)"
                stroke="#39c6e8"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#balanceGradient)"
              />
              <Line
                type="monotone"
                dataKey="peak"
                name="Peak Balance ($)"
                stroke="rgba(244, 242, 58, 0.6)"
                strokeWidth={1.5}
                strokeDasharray="2 2"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 2. Key Performance Indicators Bar */}
      <section className="metrics-row">
        <div className="metric glass-panel">
          <strong>{stats.totalTrades}</strong>
          <p>Total Trades</p>
          <small>{stats.winningTrades} Wins / {stats.losingTrades} Losses</small>
        </div>
        <div className="metric glass-panel">
          <strong>{stats.winRate}%</strong>
          <p>Win Rate</p>
          <small className={parseFloat(stats.winRate) >= 55 ? "profit" : "loss"}>
            {parseFloat(stats.winRate) >= 55 ? "Profitable Edge" : "Below 55% breakeven"}
          </small>
        </div>
        <div className={`metric glass-panel ${parseFloat(stats.netProfit) >= 0 ? "profit" : "loss"}`}>
          <strong>{parseFloat(stats.netProfit) >= 0 ? `+$${stats.netProfit}` : `-$${Math.abs(parseFloat(stats.netProfit))}`}</strong>
          <p>Net Profit / Loss</p>
          <small>{stats.roi}% Total ROI</small>
        </div>
        <div className="metric glass-panel">
          <strong>{stats.profitFactor}</strong>
          <p>Profit Factor</p>
          <small>EV: {parseFloat(stats.expectedValue) >= 0 ? `+$${stats.expectedValue}` : `-$${Math.abs(parseFloat(stats.expectedValue))}`}/trade</small>
        </div>
      </section>

      {/* 3. Middle Charts: Daily P&L & Asset Performance */}
      <div className="analytics-dual-grid">
        {/* Daily Profit & Volume Chart */}
        <section className="chart-section glass-panel">
          <div className="chart-heading-wrap">
            <TrendingUp size={18} className="cyan-text" />
            <div>
              <h3>Daily Net P/L & Volume</h3>
              <small className="muted-text">Net earnings per trading day</small>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={280} minWidth={0} minHeight={0}>
            <BarChart data={dailyStats} margin={{ top: 15, right: 15, left: -10, bottom: 5 }}>
              <CartesianGrid stroke="rgba(57, 198, 232, 0.08)" strokeDasharray="3 3" />
              <XAxis dataKey="date" stroke="var(--muted)" fontSize={10} tickFormatter={(d) => d.slice(5)} />
              <YAxis stroke="var(--muted)" fontSize={10} tickFormatter={(p) => `$${p}`} />
              <Tooltip
                contentStyle={{ background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "8px" }}
                formatter={(val: any) => [`$${val}`, "Net P/L"]}
              />
              <Bar dataKey="profit" name="Daily Net P/L ($)">
                {dailyStats.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={parseFloat(entry.profit) >= 0 ? "#38d39f" : "#ff5c70"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </section>

        {/* Asset Pair Performance */}
        <section className="chart-section glass-panel">
          <div className="chart-heading-wrap">
            <Layers size={18} className="cyan-text" />
            <div>
              <h3>Top Assets by Profitability</h3>
              <small className="muted-text">Which currency & OTC pairs yield the highest return</small>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={280} minWidth={0} minHeight={0}>
            <BarChart
              data={assetStats.slice(0, 8)}
              layout="vertical"
              margin={{ top: 10, right: 20, left: 40, bottom: 5 }}
            >
              <CartesianGrid stroke="rgba(57, 198, 232, 0.08)" strokeDasharray="3 3" />
              <XAxis type="number" stroke="var(--muted)" fontSize={10} tickFormatter={(p) => `$${p}`} />
              <YAxis dataKey="asset" type="category" stroke="var(--muted)" fontSize={10} width={90} />
              <Tooltip
                contentStyle={{ background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "8px" }}
                formatter={(val: any, name: any) => [name === "profit" ? `$${val}` : `${val}%`, name === "profit" ? "Net Profit" : "Win Rate"]}
              />
              <Bar dataKey="profit" name="Net Profit ($)" fill="#39c6e8" radius={[0, 4, 4, 0]}>
                {assetStats.slice(0, 8).map((entry, idx) => (
                  <Cell key={`asset-${idx}`} fill={parseFloat(entry.profit) >= 0 ? "#38d39f" : "#ff5c70"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </section>
      </div>

      {/* 4. Lower Grid: Win/Loss Distribution & Detailed Stats Table */}
      <div className="analytics-dual-grid">
        {/* Win/Loss Pie Distribution */}
        <section className="chart-section glass-panel">
          <div className="chart-heading-wrap">
            <Percent size={18} className="cyan-text" />
            <div>
              <h3>Outcome Distribution</h3>
              <small className="muted-text">Win vs Loss Ratio</small>
            </div>
          </div>
          <div className="pie-wrapper">
            <ResponsiveContainer width="100%" height={220} minWidth={0} minHeight={0}>
              <PieChart>
                <Pie
                  data={[
                    { name: "Wins", value: parseInt(stats.winningTrades || "0") },
                    { name: "Losses", value: parseInt(stats.losingTrades || "0") },
                    { name: "Ties", value: parseInt(stats.tieTrades || "0") },
                  ].filter((x) => x.value > 0)}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                >
                  <Cell fill="#38d39f" />
                  <Cell fill="#ff5c70" />
                  <Cell fill="#f4f23a" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="pie-legend">
              <div className="pie-legend-item">
                <span className="dot win-dot" />
                <span>Wins: <strong>{stats.winningTrades}</strong> ({stats.winRate}%)</span>
              </div>
              <div className="pie-legend-item">
                <span className="dot loss-dot" />
                <span>Losses: <strong>{stats.losingTrades}</strong> ({stats.lossRate}%)</span>
              </div>
              {parseInt(stats.tieTrades || "0") > 0 && (
                <div className="pie-legend-item">
                  <span className="dot tie-dot" />
                  <span>Ties: <strong>{stats.tieTrades}</strong></span>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Detailed Statistical Summary Table */}
        <section className="stats-table glass-panel">
          <div className="chart-heading-wrap">
            <Award size={18} className="cyan-text" />
            <div>
              <h3>Performance Ledger</h3>
              <small className="muted-text">Core trading parameters & records</small>
            </div>
          </div>
          <table>
            <tbody>
              <tr>
                <td>Total Capital Invested</td>
                <td><strong>${stats.totalInvestment}</strong></td>
              </tr>
              <tr>
                <td>Total Gross Payout</td>
                <td><strong>${stats.totalPayout}</strong></td>
              </tr>
              <tr>
                <td>Average Win / Loss</td>
                <td><span className="profit">${stats.averageWin}</span> / <span className="loss">-${stats.averageLoss}</span></td>
              </tr>
              <tr>
                <td>Largest Single Win</td>
                <td className="profit"><strong>+${stats.bestTrade}</strong></td>
              </tr>
              <tr>
                <td>Largest Single Loss</td>
                <td className="loss"><strong>-${Math.abs(parseFloat(stats.worstTrade)).toFixed(2)}</strong></td>
              </tr>
              <tr>
                <td>Average Trade Expiry</td>
                <td><strong>{stats.averageDuration}s</strong></td>
              </tr>
              <tr>
                <td>Current Streak</td>
                <td>
                  <span className={`badge ${stats.currentStreakType?.toLowerCase()}`}>
                    {stats.currentStreak} {stats.currentStreakType}
                  </span>
                </td>
              </tr>
              <tr>
                <td>Max Win / Loss Run</td>
                <td>
                  <span className="profit">{stats.maxWinStreak} Wins</span> / <span className="loss">{stats.maxLossStreak} Losses</span>
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
