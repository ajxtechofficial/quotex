import { beforeEach, describe, expect, it, vi } from "vitest";

const { prisma, requireApprovedUser } = vi.hoisted(() => ({
  prisma: { trade: { create: vi.fn() } },
  requireApprovedUser: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ default: prisma }));
vi.mock("@/lib/auth", () => ({ requireApprovedUser }));

import { POST } from "@/app/api/trades/route";

describe("trade route ownership and validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireApprovedUser.mockResolvedValue({ id: "member-a", role: "MEMBER" });
    prisma.trade.create.mockResolvedValue({ id: "trade-a", userId: "member-a" });
  });

  it("derives ownership from the authenticated user and ignores spoofed userId", async () => {
    const request = new Request("http://localhost/api/trades", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        userId: "member-b",
        assetPair: "EUR/USD",
        direction: "BUY",
        amount: 10,
        income: 18,
      }),
    });
    const response = await POST(request as never);
    expect(response.status).toBe(201);
    expect(prisma.trade.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ userId: "member-a" }),
    }));
  });

  it("rejects invalid numeric and date input", async () => {
    const request = new Request("http://localhost/api/trades", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        assetPair: "EUR/USD",
        direction: "BUY",
        amount: "Infinity",
      }),
    });
    const response = await POST(request as never);
    expect(response.status).toBe(400);
    expect(prisma.trade.create).not.toHaveBeenCalled();
  });
});
