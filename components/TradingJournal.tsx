"use client";

import { useEffect, useState } from "react";
import { Trash2, Plus, Download, Search, Filter, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { ManualTradeModal } from "./ManualTradeModal";

interface Trade {
  id: string;
  assetPair: string;
  direction: string;
  entryPrice: number;
  exitPrice: number;
  amount: number;
  income: number; // Net P/L
  payout?: number;
  profitRate: number;
  openTime: string;
  closeTime: string;
  duration: number;
  result: string;
}

export function TradingJournal() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"ALL" | "WIN" | "LOSS" | "TIE">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "profit_high" | "stake_high">("newest");
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 25;

  async function loadTrades() {
    try {
      setLoading(true);
      const response = await fetch("/api/trades");
      const data = await response.json();
      setTrades(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error loading trades:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(loadTrades, 0);
    return () => window.clearTimeout(timeoutId);
  }, []);

  const deleteTrade = async (id: string) => {
    if (!confirm("Are you sure you want to delete this trade?")) return;

    try {
      const response = await fetch(`/api/trades?id=${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setTrades(trades.filter((t) => t.id !== id));
      }
    } catch (error) {
      console.error("Error deleting trade:", error);
    }
  };

  const resetAllData = async () => {
    if (!confirm("Are you sure you want to permanently delete all journal data? This action cannot be undone.")) return;
    if (!confirm("Please confirm a second time: reset the entire journal?")) return;

    setIsResetting(true);
    try {
      const response = await fetch("/api/trades?all=true", { method: "DELETE" });

      if (!response.ok) {
        throw new Error("Failed to reset journal data");
      }

      setTrades([]);
      setCurrentPage(1);
    } catch (error) {
      console.error("Error resetting journal data:", error);
      alert("Failed to reset journal data. Please try again.");
    } finally {
      setIsResetting(false);
    }
  };

  const handleExportCSV = () => {
    if (!trades.length) return;
    const headers = ["Asset Pair", "Direction", "Entry Price", "Exit Price", "Stake ($)", "Net Profit ($)", "Profit %", "Result", "Open Time", "Close Time", "Duration (s)"];
    const rows = filteredTrades.map((t) => [
      `"${t.assetPair}"`,
      `"${t.direction}"`,
      t.entryPrice,
      t.exitPrice,
      t.amount,
      t.income,
      `${t.profitRate}%`,
      t.result,
      `"${new Date(t.openTime).toISOString()}"`,
      `"${new Date(t.closeTime).toISOString()}"`,
      t.duration,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `mytabs_journal_${filter.toLowerCase()}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter & Search
  let filteredTrades = trades.filter((t) => {
    const matchesFilter = filter === "ALL" || t.result === filter;
    const matchesSearch =
      searchQuery === "" ||
      t.assetPair.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.direction.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  // Sorting
  filteredTrades.sort((a, b) => {
    if (sortBy === "newest") return new Date(b.openTime).getTime() - new Date(a.openTime).getTime();
    if (sortBy === "oldest") return new Date(a.openTime).getTime() - new Date(b.openTime).getTime();
    if (sortBy === "profit_high") return b.income - a.income;
    if (sortBy === "stake_high") return b.amount - a.amount;
    return 0;
  });

  // Pagination
  const totalPages = Math.ceil(filteredTrades.length / pageSize) || 1;
  const paginatedTrades = filteredTrades.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Quick summary counts
  const totalNetPL = filteredTrades.reduce((sum, t) => sum + t.income, 0);
  const winCount = trades.filter((t) => t.result === "WIN").length;
  const lossCount = trades.filter((t) => t.result === "LOSS").length;
  const tieCount = trades.filter((t) => t.result === "TIE").length;

  return (
    <div className="journal-container">
      {/* Top Header & Quick Actions */}
      <div className="journal-top-bar">
        <div>
          <h2>Trading Journal</h2>
          <p className="muted-text">
            Total {trades.length} trades recorded · Net P/L:{" "}
            <strong className={totalNetPL >= 0 ? "profit" : "loss"}>
              {totalNetPL >= 0 ? `+$${totalNetPL.toFixed(2)}` : `-$${Math.abs(totalNetPL).toFixed(2)}`}
            </strong>
          </p>
        </div>

        <div className="journal-action-buttons">
          <button className="primary-button" onClick={() => setIsManualModalOpen(true)}>
            <Plus size={15} /> Log Trade
          </button>
          <button className="secondary-button" onClick={handleExportCSV} disabled={!trades.length}>
            <Download size={15} /> Export CSV
          </button>
          <button
            className="danger-button"
            onClick={resetAllData}
            disabled={isResetting || !trades.length}
            title="Reset all journal data"
          >
            <Trash2 size={15} /> {isResetting ? "Resetting..." : "Reset All Data"}
          </button>
          <button className="icon-button" onClick={loadTrades} title="Reload trades">
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="journal-filters-bar glass-panel">
        <div className="search-input-wrap">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search asset pair (e.g. EUR/USD, OTC)..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="search-input"
          />
        </div>

        <div className="filter-buttons">
          <button
            className={`filter-btn ${filter === "ALL" ? "active" : ""}`}
            onClick={() => {
              setFilter("ALL");
              setCurrentPage(1);
            }}
          >
            ALL ({trades.length})
          </button>
          <button
            className={`filter-btn ${filter === "WIN" ? "active" : ""}`}
            onClick={() => {
              setFilter("WIN");
              setCurrentPage(1);
            }}
          >
            WINS ({winCount})
          </button>
          <button
            className={`filter-btn ${filter === "LOSS" ? "active" : ""}`}
            onClick={() => {
              setFilter("LOSS");
              setCurrentPage(1);
            }}
          >
            LOSSES ({lossCount})
          </button>
          {tieCount > 0 && (
            <button
              className={`filter-btn ${filter === "TIE" ? "active" : ""}`}
              onClick={() => {
                setFilter("TIE");
                setCurrentPage(1);
              }}
            >
              TIES ({tieCount})
            </button>
          )}
        </div>

        <div className="sort-dropdown-wrap">
          <Filter size={14} className="cyan-text" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="sort-select"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="profit_high">Highest Profit</option>
            <option value="stake_high">Highest Stake</option>
          </select>
        </div>
      </div>

      {/* Main Journal Table */}
      {loading ? (
        <div className="loading">Loading trades ledger...</div>
      ) : filteredTrades.length === 0 ? (
        <div className="empty-state">
          <p>No trades match your active filter or search criteria.</p>
        </div>
      ) : (
        <div className="journal-table-wrapper">
          <table className="journal-table">
            <colgroup>
              <col style={{ width: "13%" }} />
              <col style={{ width: "8%" }} />
              <col style={{ width: "9%" }} />
              <col style={{ width: "9%" }} />
              <col style={{ width: "8%" }} />
              <col style={{ width: "9%" }} />
              <col style={{ width: "7%" }} />
              <col style={{ width: "8%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "5%" }} />
            </colgroup>
            <thead>
              <tr>
                <th className="th-asset">Asset</th>
                <th className="th-direction">Direction</th>
                <th className="th-entry">Entry</th>
                <th className="th-exit">Exit</th>
                <th className="th-amount">Stake</th>
                <th className="th-profit">Profit/Loss</th>
                <th className="th-rate">%</th>
                <th className="th-result">Result</th>
                <th className="th-time">Open Time</th>
                <th className="th-time">Close Time</th>
                <th className="th-action">Action</th>
              </tr>
            </thead>
            <tbody>
              {paginatedTrades.map((trade) => (
                <tr key={trade.id} className={`journal-row ${trade.result.toLowerCase()}`}>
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
                  <td className={`cell-rate ${trade.profitRate >= 0 ? "profit" : "loss"}`}>
                    {trade.profitRate}%
                  </td>
                  <td className="cell-result">
                    <span className={`result-badge ${trade.result.toLowerCase()}`}>
                      {trade.result}
                    </span>
                  </td>
                  <td className="cell-time">{new Date(trade.openTime).toLocaleString()}</td>
                  <td className="cell-time">{new Date(trade.closeTime).toLocaleString()}</td>
                  <td className="cell-action">
                    <button onClick={() => deleteTrade(trade.id)} className="delete-btn" title="Delete trade">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="table-pagination-bar">
              <span className="pagination-info">
                Showing {(currentPage - 1) * pageSize + 1} -{" "}
                {Math.min(currentPage * pageSize, filteredTrades.length)} of {filteredTrades.length} trades
              </span>
              <div className="pagination-controls">
                <button
                  className="page-nav-btn"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={16} /> Prev
                </button>
                <span className="current-page-num">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  className="page-nav-btn"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Manual Entry Modal */}
      <ManualTradeModal
        isOpen={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        onTradeAdded={loadTrades}
      />
    </div>
  );
}
