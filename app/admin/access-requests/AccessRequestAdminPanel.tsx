"use client";

import { useEffect, useState } from "react";

type AccessRequest = {
  id: string;
  traderId: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectionReason: string | null;
  createdAt: string;
  user: { name: string | null; email: string };
};

export default function AccessRequestAdminPanel() {
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [error, setError] = useState("");

  async function loadRequests() {
    const response = await fetch("/api/admin/access-requests");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load requests.");
    setRequests(data.requests);
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      loadRequests().catch((loadError) =>
        setError(loadError instanceof Error ? loadError.message : "Unable to load requests.")
      );
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  async function review(id: string, action: "approve" | "reject") {
    const rejectionReason =
      action === "reject" ? window.prompt("Optional rejection reason:")?.trim() || null : null;
    const response = await fetch(`/api/admin/access-requests/${id}/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: action === "reject" ? JSON.stringify({ rejectionReason }) : undefined,
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Unable to update request.");
      return;
    }
    await loadRequests();
  }

  return (
    <section>
      {error && <p role="alert">{error}</p>}
      {requests.length === 0 ? (
        <p>No access requests found.</p>
      ) : (
        <ul>
          {requests.map((request) => (
            <li key={request.id}>
              <strong>{request.user.name || request.user.email}</strong>
              <span> {request.traderId} · {request.status}</span>
              <small> {new Date(request.createdAt).toLocaleString()}</small>
              {request.rejectionReason && <p>Reason: {request.rejectionReason}</p>}
              {request.status === "PENDING" && (
                <>
                  <button type="button" onClick={() => review(request.id, "approve")}>Approve</button>
                  <button type="button" onClick={() => review(request.id, "reject")}>Reject</button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
