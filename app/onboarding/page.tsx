"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type RequestState =
  | { status: "NOT_SUBMITTED" }
  | {
      status: "PENDING" | "APPROVED" | "REJECTED";
      traderId: string;
      createdAt: string;
      rejectionReason: string | null;
    };

export default function OnboardingPage() {
  const router = useRouter();
  const [request, setRequest] = useState<RequestState | null>(null);
  const [userStatus, setUserStatus] = useState<string | null>(null);
  const [traderId, setTraderId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadStatus = useCallback(async () => {
    const [userResponse, requestResponse] = await Promise.all([
      fetch("/api/auth/me"),
      fetch("/api/access-requests/me"),
    ]);
    const userData = await userResponse.json();
    const requestData = await requestResponse.json();
    if (userResponse.status === 401 || requestResponse.status === 401) {
      router.replace("/login");
      return;
    }
    if (!userResponse.ok || !requestResponse.ok) {
      throw new Error(userData.error || requestData.error || "Unable to load access status.");
    }
    setUserStatus(userData.user.status);
    setRequest(requestData.request);
    if (requestData.request?.traderId) {
      setTraderId(requestData.request.traderId);
    }
    if (userData.user.role === "ADMIN") {
      router.replace("/admin");
    } else if (userData.user.status === "APPROVED") {
      router.replace("/");
    }
  }, [router]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      loadStatus()
        .catch((loadError) =>
          setError(loadError instanceof Error ? loadError.message : "Unable to load access request.")
        )
        .finally(() => setLoading(false));
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadStatus]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedTraderId = traderId.trim();
    if (!normalizedTraderId) {
      setError("Enter your Quotex Trader ID.");
      return;
    }
    if (normalizedTraderId.length > 128) {
      setError("Quotex Trader ID must be 128 characters or fewer.");
      return;
    }
    setSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/access-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ traderId: normalizedTraderId }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Unable to submit access request.");
      }
      setRequest(data.request);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to submit access request.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <main><p>Loading access status...</p></main>;

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  if (userStatus === "SUSPENDED") {
    return (
      <main>
        <h1>Access suspended</h1>
        <p>Access to protected trading journal functionality is currently unavailable.</p>
        <button type="button" onClick={handleLogout}>Log out</button>
      </main>
    );
  }

  if (request?.status === "PENDING" || userStatus === "PENDING" && request?.status !== "REJECTED") {
    return (
      <main>
        <h1>Access pending</h1>
        <p>Your access request is currently being reviewed.</p>
        <p>Approval normally takes 24–48 hours.</p>
        <p>Quotex Trader ID: {request && request.status !== "NOT_SUBMITTED" ? request.traderId : traderId}</p>
        <p>Status: Pending review</p>
        <button type="button" onClick={() => { setLoading(true); setError(""); loadStatus().catch((e) => setError(e.message)).finally(() => setLoading(false)); }} disabled={loading}>Check access status</button>
        <button type="button" onClick={handleLogout}>Log out</button>
      </main>
    );
  }

  if (request?.status === "APPROVED") {
    return (
      <main>
        <h1>Access approved</h1>
        <p>Your access request has been approved.</p>
        <button type="button" onClick={() => router.replace("/")}>Open dashboard</button>
        <button type="button" onClick={handleLogout}>Log out</button>
      </main>
    );
  }

  return (
    <main>
      <h1>{request?.status === "REJECTED" ? "Access request rejected" : "Request journal access"}</h1>
      {request?.status === "REJECTED" && (
        <>
          <p>Your previous request was rejected.</p>
          {request.rejectionReason && <p>Reason: {request.rejectionReason}</p>}
          <p>You may submit a new request below.</p>
        </>
      )}
      <p>Your Quotex Trader ID is required to request access to the trading journal.</p>
      <form onSubmit={handleSubmit}>
        <label>
          Quotex Trader ID
          <input value={traderId} onChange={(event) => setTraderId(event.target.value)} maxLength={128} required />
        </label>
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={submitting}>
          {submitting ? "Submitting..." : "Request Access"}
        </button>
      </form>
      <p>Approval normally takes 24–48 hours.</p>
      <button type="button" onClick={handleLogout}>Log out</button>
    </main>
  );
}
