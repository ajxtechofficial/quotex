"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getOnboardingView, type OnboardingRequest, type OnboardingUser } from "@/lib/onboarding";

const panel = "glass-panel mx-auto my-auto grid w-[min(30rem,calc(100%-2rem))] gap-4 p-6";
const heading = "text-2xl font-bold";
const muted = "text-sm text-[var(--muted)]";

export default function OnboardingPage() {
  const router = useRouter();
  const [view, setView] = useState<ReturnType<typeof getOnboardingView> | null>(null);
  const [traderId, setTraderId] = useState("");
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    setSubmitError("");

    try {
      const [userResponse, requestResponse] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/access-requests/me"),
      ]);
      if (userResponse.status === 401 || requestResponse.status === 401) {
        router.replace("/login");
        return;
      }
      if (!userResponse.ok || !requestResponse.ok) {
        throw new Error("Unable to load access status.");
      }
      const { user }: { user: OnboardingUser } = await userResponse.json();
      const { request }: { request: OnboardingRequest } = await requestResponse.json();
      const nextView = getOnboardingView(user, request);
      setView(nextView);
      if (request.status === "REJECTED") setTraderId(request.traderId);
      if (nextView.status === "REDIRECT") router.replace(nextView.href);
    } catch {
      setLoadError("Unable to load access status. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timeoutId = window.setTimeout(loadStatus, 0);
    return () => window.clearTimeout(timeoutId);
  }, [loadStatus]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedTraderId = traderId.trim();
    if (!normalizedTraderId || normalizedTraderId.length > 128) {
      setSubmitError(normalizedTraderId ? "Quotex Trader ID must be 128 characters or fewer." : "Enter your Quotex Trader ID.");
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      const response = await fetch("/api/access-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ traderId: normalizedTraderId }),
      });
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to submit access request.");
      if (data.request?.status !== "PENDING" || typeof data.request.traderId !== "string" || !data.request.traderId.trim()) {
        throw new Error("Unable to confirm submission. Please check your access status.");
      }
      setView({ status: "PENDING", traderId: data.request.traderId });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Unable to submit access request.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  if (loading || view?.status === "REDIRECT" || (!view && !loadError)) {
    return <main className={panel}><p role="status">Loading access status...</p></main>;
  }

  return (
    <main className={panel}>
      {loadError ? (
        <>
          <h1 className={heading}>Access status unavailable</h1>
          <p role="alert" className="text-sm text-[var(--red)]">{loadError}</p>
          <button type="button" className="primary-button" onClick={loadStatus}>Try again</button>
        </>
      ) : view?.status === "SUSPENDED" ? (
        <>
          <h1 className={heading}>Access suspended</h1>
          <p className={muted}>Access to protected trading journal functionality is currently unavailable.</p>
        </>
      ) : view?.status === "PENDING" ? (
        <>
          <h1 className={heading}>Access pending</h1>
          <p className={muted}>Your access request is currently being reviewed. Approval normally takes 24–48 hours.</p>
          <p className="break-all text-sm">Quotex Trader ID: {view.traderId}</p>
          <button type="button" className="primary-button" onClick={loadStatus}>Check access status</button>
        </>
      ) : view ? (
        <>
          <h1 className={heading}>{view.status === "REJECTED" ? "Access request rejected" : "Request journal access"}</h1>
          {view.status === "REJECTED" && (
            <div className={muted}>
              {view.reason && <p className="break-words">Reason: {view.reason}</p>}
              <p>You may submit a new request below.</p>
            </div>
          )}
          <p className={muted}>Your Quotex Trader ID is required to request access to the trading journal.</p>
          <form onSubmit={handleSubmit}>
            <label className="form-group">
              Quotex Trader ID
              <input className="modal-input" value={traderId} onChange={(event) => setTraderId(event.target.value)} maxLength={128} required />
            </label>
            {submitError && <p role="alert" className="mb-4 text-sm text-[var(--red)]">{submitError}</p>}
            <button type="submit" className="primary-button w-full" disabled={submitting}>
              {submitting ? "Submitting..." : "Request Access"}
            </button>
          </form>
          <p className={muted}>Approval normally takes 24–48 hours.</p>
        </>
      ) : null}
      <button type="button" className="secondary-button" onClick={handleLogout}>Log out</button>
    </main>
  );
}
