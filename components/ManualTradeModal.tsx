"use client";

import { useState } from "react";
import { X, PlusCircle, ArrowUpRight, ArrowDownRight, DollarSign, Clock, Percent } from "lucide-react";

interface ManualTradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTradeAdded: () => void;
}

export function ManualTradeModal({ isOpen, onClose, onTradeAdded }: ManualTradeModalProps) {
  const [assetPair, setAssetPair] = useState("EUR/USD (OTC)");
  const [direction, setDirection] = useState<"Up" | "Down">("Up");
  const [amount, setAmount] = useState<number>(5);
  const [profitRate, setProfitRate] = useState<number>(85);
  const [result, setResult] = useState<"WIN" | "LOSS" | "TIE">("WIN");
  const [entryPrice, setEntryPrice] = useState<string>("1.15000");
  const [exitPrice, setExitPrice] = useState<string>("1.15020");
  const [duration, setDuration] = useState<number>(60);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  // Calculate gross payout based on result
  const calculatedPayout =
    result === "WIN"
      ? amount + (amount * profitRate) / 100
      : result === "TIE"
      ? amount
      : 0;

  const netProfit = calculatedPayout - amount;

  const popularPairs = [
    "EUR/USD (OTC)",
    "USD/CAD (OTC)",
    "USD/EGP (OTC)",
    "USD/PKR (OTC)",
    "GBP/JPY",
    "EUR/JPY",
    "AUD/CAD (OTC)",
    "USD/JPY",
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const now = new Date();
      const openTime = now.toISOString();
      const closeTime = new Date(now.getTime() + duration * 1000).toISOString();

      const response = await fetch("/api/trades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assetPair: assetPair.trim(),
          direction,
          amount,
          income: calculatedPayout,
          profitRate,
          entryPrice: parseFloat(entryPrice) || 0,
          exitPrice: parseFloat(exitPrice) || 0,
          duration,
          openTime,
          closeTime,
          result,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to add trade");
      }

      onTradeAdded();
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to add trade");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content glass-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <div className="modal-icon-badge">
              <PlusCircle size={20} className="modal-icon" />
            </div>
            <div>
              <h3>Log New Trade</h3>
              <p>Record a trade manually to update your journal and analytics</p>
            </div>
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        {error && <div className="message error-message">{error}</div>}

        <form onSubmit={handleSubmit} className="manual-trade-form">
          {/* Asset Selection */}
          <div className="form-group">
            <label>Asset Pair</label>
            <input
              type="text"
              value={assetPair}
              onChange={(e) => setAssetPair(e.target.value)}
              placeholder="e.g. EUR/USD (OTC)"
              required
              className="modal-input"
            />
            <div className="quick-pair-tags">
              {popularPairs.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`pair-tag ${assetPair === p ? "selected" : ""}`}
                  onClick={() => setAssetPair(p)}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Direction & Result */}
          <div className="form-row-2">
            <div className="form-group">
              <label>Direction</label>
              <div className="toggle-group">
                <button
                  type="button"
                  className={`toggle-btn call ${direction === "Up" ? "active" : ""}`}
                  onClick={() => setDirection("Up")}
                >
                  <ArrowUpRight size={16} /> UP / CALL
                </button>
                <button
                  type="button"
                  className={`toggle-btn put ${direction === "Down" ? "active" : ""}`}
                  onClick={() => setDirection("Down")}
                >
                  <ArrowDownRight size={16} /> DOWN / PUT
                </button>
              </div>
            </div>

            <div className="form-group">
              <label>Trade Outcome</label>
              <div className="toggle-group">
                <button
                  type="button"
                  className={`toggle-btn win ${result === "WIN" ? "active" : ""}`}
                  onClick={() => setResult("WIN")}
                >
                  WIN
                </button>
                <button
                  type="button"
                  className={`toggle-btn loss ${result === "LOSS" ? "active" : ""}`}
                  onClick={() => setResult("LOSS")}
                >
                  LOSS
                </button>
                <button
                  type="button"
                  className={`toggle-btn tie ${result === "TIE" ? "active" : ""}`}
                  onClick={() => setResult("TIE")}
                >
                  TIE
                </button>
              </div>
            </div>
          </div>

          {/* Stake Amount & Profit Rate */}
          <div className="form-row-2">
            <div className="form-group">
              <label>Stake Amount ($)</label>
              <div className="input-with-icon">
                <DollarSign size={15} />
                <input
                  type="number"
                  min="1"
                  step="0.5"
                  value={amount}
                  onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                  required
                  className="modal-input"
                />
              </div>
            </div>

            <div className="form-group">
              <label>Payout Rate (%)</label>
              <div className="input-with-icon">
                <Percent size={15} />
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={profitRate}
                  onChange={(e) => setProfitRate(parseFloat(e.target.value) || 0)}
                  required
                  className="modal-input"
                />
              </div>
            </div>
          </div>

          {/* Duration & Prices */}
          <div className="form-row-3">
            <div className="form-group">
              <label>Duration (Seconds)</label>
              <div className="input-with-icon">
                <Clock size={15} />
                <input
                  type="number"
                  min="5"
                  value={duration}
                  onChange={(e) => setDuration(parseInt(e.target.value) || 60)}
                  className="modal-input"
                />
              </div>
            </div>

            <div className="form-group">
              <label>Entry Price</label>
              <input
                type="number"
                step="0.00001"
                value={entryPrice}
                onChange={(e) => setEntryPrice(e.target.value)}
                className="modal-input"
              />
            </div>

            <div className="form-group">
              <label>Exit Price</label>
              <input
                type="number"
                step="0.00001"
                value={exitPrice}
                onChange={(e) => setExitPrice(e.target.value)}
                className="modal-input"
              />
            </div>
          </div>

          {/* Live Preview Box */}
          <div className={`trade-preview-box ${result.toLowerCase()}`}>
            <div className="preview-item">
              <span className="preview-label">Net Profit / Loss:</span>
              <strong className={netProfit >= 0 ? "profit" : "loss"}>
                {netProfit >= 0 ? `+$${netProfit.toFixed(2)}` : `-$${Math.abs(netProfit).toFixed(2)}`}
              </strong>
            </div>
            <div className="preview-item">
              <span className="preview-label">Total Payout:</span>
              <span>${calculatedPayout.toFixed(2)}</span>
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" disabled={loading || amount <= 0} className="primary-button">
              {loading ? "Logging Trade..." : "+ Save Trade"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
