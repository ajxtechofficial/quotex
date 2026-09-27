import { describe, expect, it } from "vitest";
import { MAX_TRADER_ID_LENGTH, normalizeTraderId } from "@/lib/access-requests";

describe("access request validation", () => {
  it("normalizes valid Trader IDs and rejects oversized input", () => {
    expect(normalizeTraderId("  trader-123 ")).toBe("trader-123");
    expect(normalizeTraderId("")).toBeNull();
    expect(normalizeTraderId("x".repeat(MAX_TRADER_ID_LENGTH + 1))).toBeNull();
    expect(normalizeTraderId({})).toBeNull();
  });
});
