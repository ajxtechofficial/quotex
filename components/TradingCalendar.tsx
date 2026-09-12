"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, X } from "lucide-react";

interface Trade {
  id: string;
  assetPair: string;
  direction: string;
  entryPrice: number;
  exitPrice: number;
  amount: number;
  income: number;
  profitRate: number;
  openTime: string;
  closeTime: string;
  result: string;
}

interface DayData {
  dateStr: string; // YYYY-MM-DD
  dayNum: number;
  trades: Trade[];
  netProfit: number;
  wins: number;
  losses: number;
  winRate: number;
}

export function TradingCalendar() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState<DayData | null>(null);

  useEffect(() => {
    const fetchTrades = async () => {
      try {
        const res = await fetch("/api/trades");
        const data = await res.json();
        setTrades(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Error loading trades for calendar:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchTrades();
  }, []);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const currentMonthName = currentDate.toLocaleString("default", { month: "long" });

  // Map trades to days in current month
  const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday
  // Adjust so Monday is 0
  const startOffset = (firstDayIndex + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const daysMap = new Map<string, Trade[]>();
  trades.forEach((t) => {
    const d = new Date(t.openTime);
    if (d.getFullYear() === year && d.getMonth() === month) {
      const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const list = daysMap.get(dateKey) || [];
      list.push(t);
      daysMap.set(dateKey, list);
    }
  });

  // Calculate monthly aggregates
  let monthlyProfit = 0;
  let monthlyTradesCount = 0;
  let monthlyWins = 0;
  let monthlyLosses = 0;
  let activeDaysCount = 0;
  let greenDays = 0;
  let redDays = 0;

  daysMap.forEach((dayTrades) => {
    if (dayTrades.length > 0) {
      activeDaysCount++;
      const dayNet = dayTrades.reduce((sum, t) => sum + t.income, 0);
      monthlyProfit += dayNet;
      monthlyTradesCount += dayTrades.length;
      const wins = dayTrades.filter((t) => t.result === "WIN").length;
      monthlyWins += wins;
      monthlyLosses += dayTrades.length - wins;
      if (dayNet > 0) greenDays++;
      else if (dayNet < 0) redDays++;
    }
  });

  const monthlyWinRate = monthlyTradesCount ? ((monthlyWins / monthlyTradesCount) * 100).toFixed(1) : "0.0";

  // Build grid days
  const calendarCells: (DayData | null)[] = [];
  for (let i = 0; i < startOffset; i++) {
    calendarCells.push(null);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const dayTrades = daysMap.get(dateStr) || [];
    const netProfit = dayTrades.reduce((sum, t) => sum + t.income, 0);
    const wins = dayTrades.filter((t) => t.result === "WIN").length;
    const losses = dayTrades.filter((t) => t.result === "LOSS").length;
    const winRate = dayTrades.length ? (wins / dayTrades.length) * 100 : 0;

    calendarCells.push({
      dateStr,
      dayNum: day,
      trades: dayTrades,
      netProfit,
      wins,
      losses,
      winRate,
    });
  }

  if (loading) {
    return <div className="loading">Loading calendar data...</div>;
  }

  return (
    <div className="calendar-container">
      {/* Monthly Summary Strip */}
      <div className="calendar-summary-strip glass-panel">
        <div className="summary-item">
          <span className="summary-label">Month Net P/L</span>
          <strong className={`summary-val ${monthlyProfit >= 0 ? "profit" : "loss"}`}>
            {monthlyProfit >= 0 ? `+$${monthlyProfit.toFixed(2)}` : `-$${Math.abs(monthlyProfit).toFixed(2)}`}
          </strong>
        </div>
        <div className="summary-item">
          <span className="summary-label">Win Rate</span>
          <strong className="summary-val">{monthlyWinRate}%</strong>
          <small>{monthlyWins}W / {monthlyLosses}L</small>
        </div>
        <div className="summary-item">
          <span className="summary-label">Days Traded</span>
          <strong className="summary-val">{activeDaysCount} Days</strong>
          <small className="green-text">{greenDays} Green</small> / <small className="red-text">{redDays} Red</small>
        </div>
        <div className="summary-item">
          <span className="summary-label">Total Trades</span>
          <strong className="summary-val">{monthlyTradesCount}</strong>
          <small>Avg {activeDaysCount ? (monthlyTradesCount / activeDaysCount).toFixed(1) : 0}/day</small>
        </div>
      </div>

      {/* Calendar Header & Month Navigation */}
      <div className="calendar-header-bar">
        <div className="calendar-month-title">
          <CalendarIcon size={20} className="cyan-text" />
          <h2>{currentMonthName} {year}</h2>
        </div>
        <div className="month-nav-controls">
          <button className="nav-arrow-btn" onClick={prevMonth} aria-label="Previous month">
            <ChevronLeft size={18} />
          </button>
          <button className="today-btn" onClick={() => setCurrentDate(new Date())}>
            Today
          </button>
          <button className="nav-arrow-btn" onClick={nextMonth} aria-label="Next month">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* 7-Day Calendar Grid */}
      <div className="calendar-grid-wrapper glass-panel">
        <div className="calendar-weekdays">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <div key={d} className="weekday-col">{d}</div>
          ))}
        </div>

        <div className="calendar-days-grid">
          {calendarCells.map((dayData, idx) => {
            if (!dayData) {
              return <div key={`empty-${idx}`} className="calendar-day empty" />;
            }

            const hasTrades = dayData.trades.length > 0;
            const isProfitable = dayData.netProfit > 0;
            const isLoss = dayData.netProfit < 0;

            return (
              <div
                key={dayData.dateStr}
                className={`calendar-day ${hasTrades ? "active" : ""} ${isProfitable ? "profitable" : isLoss ? "losing" : hasTrades ? "breakeven" : ""}`}
                onClick={() => hasTrades && setSelectedDay(dayData)}
              >
                <div className="day-header">
                  <span className="day-number">{dayData.dayNum}</span>
                  {hasTrades && (
                    <span className="trade-count-badge">
                      {dayData.trades.length} {dayData.trades.length === 1 ? "trade" : "trades"}
                    </span>
                  )}
                </div>

                {hasTrades ? (
                  <div className="day-content">
                    <div className={`day-pnl ${isProfitable ? "profit" : isLoss ? "loss" : ""}`}>
                      {dayData.netProfit >= 0 ? `+$${dayData.netProfit.toFixed(2)}` : `-$${Math.abs(dayData.netProfit).toFixed(2)}`}
                    </div>
                    <div className="day-mini-stats">
                      <span className="win-count">{dayData.wins}W</span>
                      <span className="loss-count">{dayData.losses}L</span>
                      <span className="winrate-pct">{dayData.winRate.toFixed(0)}%</span>
                    </div>
                  </div>
                ) : (
                  <div className="day-empty-label">No Trades</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Day Details Modal */}
      {selectedDay && (
        <div className="modal-backdrop" onClick={() => setSelectedDay(null)}>
          <div className="modal-content glass-panel day-details-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-wrap">
                <div className="modal-icon-badge">
                  <CalendarIcon size={20} />
                </div>
                <div>
                  <h3>Trades for {selectedDay.dateStr}</h3>
                  <p>
                    {selectedDay.trades.length} trades · Net P/L:{" "}
                    <strong className={selectedDay.netProfit >= 0 ? "profit" : "loss"}>
                      {selectedDay.netProfit >= 0 ? `+$${selectedDay.netProfit.toFixed(2)}` : `-$${Math.abs(selectedDay.netProfit).toFixed(2)}`}
                    </strong>
                  </p>
                </div>
              </div>
              <button className="modal-close-btn" onClick={() => setSelectedDay(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="day-trades-list">
              <table className="journal-table">
                <thead>
                  <tr>
                    <th className="th-asset">Asset</th>
                    <th className="th-direction">Direction</th>
                    <th className="th-entry">Entry</th>
                    <th className="th-exit">Exit</th>
                    <th className="th-amount">Stake</th>
                    <th className="th-profit">Net P/L</th>
                    <th className="th-result">Result</th>
                    <th className="th-time">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedDay.trades.map((trade) => (
                    <tr key={trade.id} className="journal-row">
                      <td className="cell-asset">{trade.assetPair}</td>
                      <td className="cell-direction">
                        <span className={`direction-badge ${trade.direction.toLowerCase()}`}>
                          {trade.direction}
                        </span>
                      </td>
                      <td className="cell-price">{trade.entryPrice.toFixed(5)}</td>
                      <td className="cell-price">{trade.exitPrice.toFixed(5)}</td>
                      <td className="cell-amount">${trade.amount.toFixed(2)}</td>
                      <td className={`cell-profit ${trade.income >= 0 ? "profit" : "loss"}`}>
                        {trade.income >= 0 ? `+$${trade.income.toFixed(2)}` : `-$${Math.abs(trade.income).toFixed(2)}`}
                      </td>
                      <td className="cell-result">
                        <span className={`result-badge ${trade.result.toLowerCase()}`}>
                          {trade.result}
                        </span>
                      </td>
                      <td className="cell-time">{new Date(trade.openTime).toLocaleTimeString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
