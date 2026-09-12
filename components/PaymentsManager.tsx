"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, CreditCard, ArrowDownLeft, ArrowUpRight, CheckCircle2, RefreshCw } from "lucide-react";

interface Payment {
  id: string;
  transactionId: string;
  type: "Deposit" | "Withdrawal";
  amount: number;
  paymentSystem: string;
  status: string;
  date: string;
}

export function PaymentsManager({ onPaymentsChanged }: { onPaymentsChanged?: () => void }) {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // Form states
  const [transactionId, setTransactionId] = useState("");
  const [type, setType] = useState<"Deposit" | "Withdrawal">("Deposit");
  const [amount, setAmount] = useState<number>(50);
  const [paymentSystem, setPaymentSystem] = useState("Binance Pay");
  const [dateTime, setDateTime] = useState(() => new Date().toISOString().slice(0, 16));
  const [formLoading, setFormLoading] = useState(false);

  async function loadPayments() {
    try {
      setLoading(true);
      const res = await fetch("/api/payments");
      const data = await res.json();
      setPayments(Array.isArray(data.payments) ? data.payments : []);
    } catch (e) {
      console.error("Error loading payments:", e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(loadPayments, 0);
    return () => window.clearTimeout(timeoutId);
  }, []);

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);

    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactionId: transactionId || String(Date.now()),
          type,
          amount,
          paymentSystem,
          status: "Successed",
          date: new Date(dateTime).toISOString(),
        }),
      });

      if (res.ok) {
        setIsModalOpen(false);
        setTransactionId("");
        loadPayments();
        if (onPaymentsChanged) onPaymentsChanged();
      }
    } catch (e) {
      alert("Failed to add payment transaction.");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to remove this transaction record?")) return;

    try {
      const res = await fetch(`/api/payments?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        loadPayments();
        if (onPaymentsChanged) onPaymentsChanged();
      }
    } catch (e) {
      alert("Failed to delete transaction.");
    }
  };

  const resetAllPayments = async () => {
    if (!confirm("Are you sure you want to permanently delete all payment data? This action cannot be undone.")) return;
    if (!confirm("Please confirm a second time: reset all payment transactions?")) return;

    setIsResetting(true);
    try {
      const response = await fetch("/api/payments?all=true", { method: "DELETE" });

      if (!response.ok) {
        throw new Error("Failed to reset payment data");
      }

      setPayments([]);
      if (onPaymentsChanged) onPaymentsChanged();
    } catch (error) {
      console.error("Error resetting payment data:", error);
      alert("Failed to reset payment data. Please try again.");
    } finally {
      setIsResetting(false);
    }
  };

  const totalDeposited = payments
    .filter((p) => p.type === "Deposit" && p.status === "Successed")
    .reduce((sum, p) => sum + p.amount, 0);

  const totalWithdrawn = payments
    .filter((p) => p.type === "Withdrawal" && p.status === "Successed")
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="payments-container">
      {/* Summary Cards */}
      <div className="payments-summary-strip glass-panel">
        <div className="summary-item">
          <span className="summary-label">Total Deposits</span>
          <strong className="summary-val green-text">+${totalDeposited.toFixed(2)}</strong>
          <small className="muted-text">{payments.filter((p) => p.type === "Deposit").length} Transactions</small>
        </div>
        <div className="summary-item">
          <span className="summary-label">Total Withdrawals</span>
          <strong className="summary-val red-text">-${totalWithdrawn.toFixed(2)}</strong>
          <small className="muted-text">{payments.filter((p) => p.type === "Withdrawal").length} Transactions</small>
        </div>
        <div className="summary-item">
          <span className="summary-label">Net Funded Capital</span>
          <strong className="summary-val cyan-text">${(totalDeposited - totalWithdrawn).toFixed(2)}</strong>
          <small className="muted-text">Total capital deposited into Quotex</small>
        </div>
      </div>

      {/* Action Bar */}
      <div className="payments-top-bar">
        <div>
          <h2>Payment & Deposit History</h2>
          <p className="muted-text">
            Official Quotex payment transactions syncing your exact account balance trajectory.
          </p>
        </div>
        <div className="journal-action-buttons">
          <button className="primary-button" onClick={() => setIsModalOpen(true)}>
            <Plus size={15} /> Add Transaction
          </button>
          <button
            className="danger-button"
            onClick={resetAllPayments}
            disabled={isResetting || !payments.length}
          >
            <Trash2 size={15} /> {isResetting ? "Deleting..." : "Delete All Payments"}
          </button>
          <button className="icon-button" onClick={loadPayments} title="Refresh">
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {/* Transactions Table */}
      {loading ? (
        <div className="loading">Loading transactions...</div>
      ) : payments.length === 0 ? (
        <div className="empty-state">
          <CreditCard size={32} className="cyan-text" />
          <h3>No Transactions Recorded</h3>
          <p>Add your Quotex deposits or withdrawals to synchronize your balance curve.</p>
        </div>
      ) : (
        <div className="journal-table-wrapper">
          <table className="journal-table">
            <thead>
              <tr>
                <th className="th-asset">Transaction ID</th>
                <th className="th-time">Date and Time</th>
                <th className="th-result">Status</th>
                <th className="th-direction">Transaction Type</th>
                <th className="th-asset">Payment System</th>
                <th className="th-profit">Amount</th>
                <th className="th-action">Action</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="journal-row">
                  <td className="cell-asset">
                    <strong className="font-mono">{p.transactionId}</strong>
                  </td>
                  <td className="cell-time">{new Date(p.date).toLocaleString()}</td>
                  <td className="cell-result">
                    <span className="result-badge win">
                      <CheckCircle2 size={12} style={{ display: "inline", marginRight: 4 }} />
                      {p.status}
                    </span>
                  </td>
                  <td className="cell-direction">
                    <span className={`direction-badge ${p.type === "Deposit" ? "up" : "down"}`}>
                      {p.type === "Deposit" ? <ArrowDownLeft size={13} style={{ display: "inline", marginRight: 2 }} /> : <ArrowUpRight size={13} style={{ display: "inline", marginRight: 2 }} />}
                      {p.type}
                    </span>
                  </td>
                  <td className="cell-asset">{p.paymentSystem}</td>
                  <td className={`cell-profit ${p.type === "Deposit" ? "profit" : "loss"}`}>
                    {p.type === "Deposit" ? `+$${p.amount.toFixed(2)}` : `-$${p.amount.toFixed(2)}`}
                  </td>
                  <td className="cell-action">
                    <button onClick={() => handleDelete(p.id)} className="delete-btn" title="Delete transaction">
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal for adding deposit / withdrawal */}
      {isModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content glass-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-wrap">
                <div className="modal-icon-badge">
                  <CreditCard size={20} />
                </div>
                <div>
                  <h3>Record Payment Transaction</h3>
                  <p>Add a deposit or withdrawal from your Quotex account</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleAddPayment} className="manual-trade-form">
              <div className="form-group">
                <label>Transaction ID</label>
                <input
                  type="text"
                  placeholder="e.g. 128356035"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  className="modal-input"
                />
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label>Transaction Type</label>
                  <div className="toggle-group">
                    <button
                      type="button"
                      className={`toggle-btn call ${type === "Deposit" ? "active" : ""}`}
                      onClick={() => setType("Deposit")}
                    >
                      Deposit (+)
                    </button>
                    <button
                      type="button"
                      className={`toggle-btn put ${type === "Withdrawal" ? "active" : ""}`}
                      onClick={() => setType("Withdrawal")}
                    >
                      Withdrawal (-)
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label>Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={amount}
                    onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                    required
                    className="modal-input"
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label>Payment System</label>
                  <select
                    value={paymentSystem}
                    onChange={(e) => setPaymentSystem(e.target.value)}
                    className="modal-input"
                  >
                    <option value="Binance Pay">Binance Pay</option>
                    <option value="Crypto (USDT/BTC)">Crypto (USDT/BTC)</option>
                    <option value="Bank Card">Bank Card / Visa / MC</option>
                    <option value="Perfect Money">Perfect Money</option>
                    <option value="Easypaisa / Jazzcash">Easypaisa / Jazzcash</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Date and Time</label>
                  <input
                    type="datetime-local"
                    value={dateTime}
                    onChange={(e) => setDateTime(e.target.value)}
                    required
                    className="modal-input"
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" disabled={formLoading} className="primary-button">
                  {formLoading ? "Saving..." : "+ Save Transaction"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
