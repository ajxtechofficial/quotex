"use client";

import { useState, useEffect } from "react";
import { X, Sliders, DollarSign, ShieldAlert, Download, Trash2, CheckCircle2 } from "lucide-react";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSettingsSaved: () => void;
}

export function SettingsModal({ isOpen, onClose, onSettingsSaved }: SettingsModalProps) {
  const [startingBalance, setStartingBalance] = useState<number>(1000);
  const [dailyLossLimit, setDailyLossLimit] = useState<number>(100);
  const [dailyProfitTarget, setDailyProfitTarget] = useState<number>(200);
  const [defaultStake, setDefaultStake] = useState<number>(5);
  const [currency, setCurrency] = useState<string>("$");
  const [savedMessage, setSavedMessage] = useState("");
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const timeoutId = window.setTimeout(() => {
        const savedBalance = localStorage.getItem("tq_starting_balance");
        const savedLossLimit = localStorage.getItem("tq_daily_loss_limit");
        const savedProfitTarget = localStorage.getItem("tq_daily_profit_target");
        const savedStake = localStorage.getItem("tq_default_stake");
        const savedCurrency = localStorage.getItem("tq_currency");

        if (savedBalance) setStartingBalance(parseFloat(savedBalance) || 1000);
        if (savedLossLimit) setDailyLossLimit(parseFloat(savedLossLimit) || 100);
        if (savedProfitTarget) setDailyProfitTarget(parseFloat(savedProfitTarget) || 200);
        if (savedStake) setDefaultStake(parseFloat(savedStake) || 5);
        if (savedCurrency) setCurrency(savedCurrency);
      }, 0);

      return () => window.clearTimeout(timeoutId);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      localStorage.setItem("tq_starting_balance", startingBalance.toString());
      localStorage.setItem("tq_daily_loss_limit", dailyLossLimit.toString());
      localStorage.setItem("tq_daily_profit_target", dailyProfitTarget.toString());
      localStorage.setItem("tq_default_stake", defaultStake.toString());
      localStorage.setItem("tq_currency", currency);
    }

    setSavedMessage("Settings saved successfully!");
    setTimeout(() => {
      setSavedMessage("");
      onSettingsSaved();
      onClose();
    }, 600);
  };

  const handleExportCSV = async () => {
    try {
      const res = await fetch("/api/trades");
      const trades = await res.json();
      if (!Array.isArray(trades) || !trades.length) {
        alert("No trades to export.");
        return;
      }

      // Convert to CSV
      const headers = ["Asset Pair", "Direction", "Entry Price", "Exit Price", "Stake ($)", "Payout ($)", "Net P/L ($)", "Profit %", "Result", "Open Time", "Close Time", "Duration (s)"];
      const rows = trades.map((t) => [
        `"${t.assetPair}"`,
        `"${t.direction}"`,
        t.entryPrice,
        t.exitPrice,
        t.amount,
        t.payout || (t.income >= 0 ? t.income + t.amount : 0),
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
      link.setAttribute("download", `mytabs_export_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      alert("Failed to export trades.");
    }
  };

  const handleClearAllTrades = async () => {
    if (!confirm("⚠️ CAUTION: Are you sure you want to permanently delete ALL trades from your journal? This action cannot be undone.")) {
      return;
    }
    if (!confirm("Please confirm a second time: Wipe all trade history?")) {
      return;
    }

    setIsClearing(true);
    try {
      const res = await fetch("/api/trades?all=true", { method: "DELETE" });
      if (res.ok) {
        alert("All trade records have been successfully reset.");
        onSettingsSaved();
        onClose();
      } else {
        alert("Failed to clear trades.");
      }
    } catch (err) {
      alert("Error clearing trades.");
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content glass-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <div className="modal-icon-badge">
              <Sliders size={20} className="modal-icon" />
            </div>
            <div>
              <h3>Journal & Risk Settings</h3>
              <p>Configure account initial capital, risk boundaries, and export data</p>
            </div>
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close settings">
            <X size={18} />
          </button>
        </div>

        {savedMessage && (
          <div className="message success-message">
            <CheckCircle2 size={16} />
            {savedMessage}
          </div>
        )}

        <form onSubmit={handleSave} className="settings-form">
          <div className="settings-section">
            <h4>Account Capital Configuration</h4>
            <div className="form-row-2">
              <div className="form-group">
                <label>Starting Account Balance</label>
                <div className="input-with-icon">
                  <DollarSign size={15} />
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={startingBalance}
                    onChange={(e) => setStartingBalance(parseFloat(e.target.value) || 0)}
                    required
                    className="modal-input"
                  />
                </div>
                <small className="help-text">Used to compute daily balance progression & equity curve</small>
              </div>

              <div className="form-group">
                <label>Display Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="modal-input"
                >
                  <option value="$">USD ($)</option>
                  <option value="€">EUR (€)</option>
                  <option value="£">GBP (£)</option>
                  <option value="₹">INR (₹)</option>
                  <option value="₨">PKR (₨)</option>
                  <option value="R$">BRL (R$)</option>
                </select>
                <small className="help-text">Currency symbol used in charts and metrics</small>
              </div>
            </div>
          </div>

          <div className="settings-section">
            <h4>Risk Management Rules</h4>
            <div className="form-row-2">
              <div className="form-group">
                <label>Daily Loss Limit ($)</label>
                <div className="input-with-icon">
                  <ShieldAlert size={15} className="warning-color" />
                  <input
                    type="number"
                    min="1"
                    value={dailyLossLimit}
                    onChange={(e) => setDailyLossLimit(parseFloat(e.target.value) || 0)}
                    className="modal-input"
                  />
                </div>
                <small className="help-text">Triggers warning when daily loss exceeds this</small>
              </div>

              <div className="form-group">
                <label>Daily Target Profit ($)</label>
                <div className="input-with-icon">
                  <DollarSign size={15} className="green-color" />
                  <input
                    type="number"
                    min="1"
                    value={dailyProfitTarget}
                    onChange={(e) => setDailyProfitTarget(parseFloat(e.target.value) || 0)}
                    className="modal-input"
                  />
                </div>
                <small className="help-text">Daily profit milestone goal</small>
              </div>
            </div>
          </div>

          <div className="settings-section">
            <h4>Data Management</h4>
            <div className="data-management-actions">
              <button
                type="button"
                onClick={handleExportCSV}
                className="secondary-button data-btn"
              >
                <Download size={15} /> Export Journal CSV
              </button>
              <button
                type="button"
                onClick={handleClearAllTrades}
                disabled={isClearing}
                className="danger-button data-btn"
              >
                <Trash2 size={15} /> {isClearing ? "Clearing..." : "Reset All Trades"}
              </button>
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary-button">
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
