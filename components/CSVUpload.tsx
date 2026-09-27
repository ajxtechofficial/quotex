"use client";

import { useState, ChangeEvent, FormEvent } from "react";
import { Upload, CheckCircle, AlertCircle, FileText, Download, ArrowRight } from "lucide-react";

interface UploadProps {
  onUploadComplete?: () => void;
  onNavigateToJournal?: () => void;
}

export function CSVUpload({ onUploadComplete, onNavigateToJournal }: UploadProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.name.toLowerCase().endsWith(".csv")) {
        setSelectedFile(null);
        setError("Please select a CSV file.");
        return;
      }
      if (file.size >= 500 * 1024) {
        setSelectedFile(null);
        setError("File must be smaller than 500 KB.");
        return;
      }
      setSelectedFile(file);
      setMessage("");
      setError("");
    }
  };

  const handleDownloadSample = () => {
    const sampleHeader = "Info,Profit,ID,Open time,Open Price,Close Time,Close Price,Type,Amount,Income\n";
    const sampleRow1 = 'EUR/USD (OTC),85%,sample-001,2026-08-29 18:30:00,1.15240,2026-08-29 18:31:00,1.15280,Up,10,18.50\n';
    const sampleRow2 = 'USD/CAD (OTC),90%,sample-002,2026-08-29 18:25:00,1.38500,2026-08-29 18:26:00,1.38460,Down,10,19.00\n';
    const sampleRow3 = 'USD/JPY,82%,sample-003,2026-08-29 18:20:00,159.200,2026-08-29 18:21:00,159.180,Up,10,0.00\n';

    const blob = new Blob([sampleHeader + sampleRow1 + sampleRow2 + sampleRow3], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample_quotex_trades.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedFile) {
      setError("Please select a valid Quotex CSV file.");
      return;
    }

    setIsLoading(true);
    setMessage("");
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch("/api/trades", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to upload CSV");
        return;
      }

      setMessage(`✓ Successfully processed! ${data.importedCount || 0} new trades imported.`);
      setSelectedFile(null);
      (e.target as HTMLFormElement).reset();

      if (onUploadComplete) {
        onUploadComplete();
      }
    } catch (err) {
      setError("Error uploading file. Please verify CSV format and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="upload-wrapper">
      <div className="upload-card glass-panel">
        <form onSubmit={handleSubmit} className="upload-form">
          <label className={`upload-area ${selectedFile ? "file-selected" : ""}`} htmlFor="quotex-csv-file">
            <Upload className="upload-icon" size={36} />
            {selectedFile ? (
              <div className="selected-file-info">
                <FileText size={24} className="cyan-text" />
                <h3>{selectedFile.name}</h3>
                <p>{(selectedFile.size / 1024).toFixed(1)} KB · Ready to Import</p>
              </div>
            ) : (
              <>
                <h3>Drop your Quotex CSV here or click to browse</h3>
                <p>Supports standard Quotex trade history export (.csv)</p>
              </>
            )}
            <input
              id="quotex-csv-file"
              type="file"
              name="file"
              accept=".csv"
              onChange={handleFileChange}
              className="file-input"
              disabled={isLoading}
            />
          </label>

          {error && (
            <div className="message error-message">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          {message && (
            <div className="message success-message">
              <CheckCircle size={16} />
              <span>{message}</span>
              {onNavigateToJournal && (
                <button type="button" className="view-journal-link" onClick={onNavigateToJournal}>
                  View Journal <ArrowRight size={13} />
                </button>
              )}
            </div>
          )}

          <div className="upload-actions-row">
            <button
              type="submit"
              disabled={isLoading || !selectedFile}
              className="upload-button primary-button"
            >
              {isLoading ? "Importing Trades..." : "Process & Import CSV"}
            </button>
          </div>
        </form>
      </div>

      {/* Guide & Sample Download Box */}
      <div className="upload-guide-card glass-panel">
        <h4>How to export from Quotex:</h4>
        <ol className="guide-steps">
          <li>Log in to your <strong>Quotex</strong> trading account.</li>
          <li>Navigate to <strong>Trades History</strong> (Account / Transactions tab).</li>
          <li>Select your date range and click <strong>Download / Export to CSV</strong>.</li>
          <li>Upload the raw exported <code>.csv</code> file above directly.</li>
        </ol>

        <button type="button" className="secondary-button sample-download-btn" onClick={handleDownloadSample}>
          <Download size={14} /> Download Sample Quotex CSV
        </button>
      </div>
    </div>
  );
}
