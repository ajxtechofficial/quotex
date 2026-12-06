import { expect, it } from "vitest";
import { getRequestState } from "@/lib/access-requests";
import { getOnboardingView, type OnboardingUser } from "@/lib/onboarding";

const pendingMember: OnboardingUser = { role: "MEMBER", status: "PENDING" };
const saved = {
  traderId: "trader-123",
  createdAt: new Date("2026-12-07T00:00:00Z"),
  rejectionReason: null,
};
const unsubmitted = getRequestState(null);
const pending = getRequestState({ ...saved, status: "PENDING" });
const approved = getRequestState({ ...saved, status: "APPROVED" });
const rejected = getRequestState({ ...saved, status: "REJECTED", rejectionReason: "Confirm your ID" });

it("shows the form for a new pending member who has never submitted a request", () => {
  expect(getOnboardingView(pendingMember, unsubmitted)).toEqual({ status: "NOT_SUBMITTED" });
});

it("shows pending review with the Trader ID from the saved request", () => {
  expect(getOnboardingView(pendingMember, pending)).toEqual({ status: "PENDING", traderId: saved.traderId });
});

it("shows the rejection reason and allows resubmission", () => {
  expect(getOnboardingView({ ...pendingMember, status: "REJECTED" }, rejected))
    .toEqual({ status: "REJECTED", reason: "Confirm your ID" });
  expect(getOnboardingView({ ...pendingMember, status: "REJECTED" }, pending).status).toBe("PENDING");
});

it("redirects only an approved member with an approved request to the journal", () => {
  const member = { ...pendingMember, status: "APPROVED" } as const;
  expect(getOnboardingView(member, approved)).toEqual({ status: "REDIRECT", href: "/" });
  expect(getOnboardingView(member, unsubmitted).status).toBe("NOT_SUBMITTED");
  expect(getOnboardingView(pendingMember, approved).status).not.toBe("REDIRECT");
});

it.each([unsubmitted, pending, rejected, approved])("blocks a suspended account with a $status request", (request) => {
  expect(getOnboardingView({ ...pendingMember, status: "SUSPENDED" }, request)).toEqual({ status: "SUSPENDED" });
});

it("redirects administrators to their own dashboard", () => {
  expect(getOnboardingView({ ...pendingMember, role: "ADMIN" }, unsubmitted)).toEqual({ status: "REDIRECT", href: "/admin" });
});
