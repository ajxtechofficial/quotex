import { AccessRequestStatus } from "@prisma/client";

export const MIN_TRADER_ID_LENGTH = 1;
export const MAX_TRADER_ID_LENGTH = 128;

export function normalizeTraderId(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }

  const traderId = value.trim();

  if (
    traderId.length < MIN_TRADER_ID_LENGTH ||
    traderId.length > MAX_TRADER_ID_LENGTH
  ) {
    return null;
  }

  return traderId;
}

export function getRequestState(
  request:
    | { status: AccessRequestStatus; traderId: string; createdAt: Date; rejectionReason: string | null }
    | null
) {
  if (!request) {
    return { status: "NOT_SUBMITTED" as const };
  }

  return {
    status: request.status,
    traderId: request.traderId,
    createdAt: request.createdAt,
    rejectionReason: request.rejectionReason,
  };
}
