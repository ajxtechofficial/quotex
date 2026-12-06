import type { UserRole, UserStatus } from "@prisma/client";
import type { getRequestState } from "./access-requests";

export type OnboardingUser = { role: UserRole; status: UserStatus };
type RequestState = ReturnType<typeof getRequestState>;
export type OnboardingRequest =
  | Extract<RequestState, { status: "NOT_SUBMITTED" }>
  | Omit<Exclude<RequestState, { status: "NOT_SUBMITTED" }>, "createdAt">;

export function getOnboardingView(user: OnboardingUser, request: OnboardingRequest) {
  if (user.role === "ADMIN") return { status: "REDIRECT", href: "/admin" } as const;
  if (user.status === "SUSPENDED") return { status: "SUSPENDED" } as const;
  if (user.status === "APPROVED" && request.status === "APPROVED") {
    return { status: "REDIRECT", href: "/" } as const;
  }
  if (request.status === "PENDING") return { status: "PENDING", traderId: request.traderId } as const;
  if (request.status === "REJECTED") return { status: "REJECTED", reason: request.rejectionReason } as const;
  return { status: "NOT_SUBMITTED" } as const;
}
