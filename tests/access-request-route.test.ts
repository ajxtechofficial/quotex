import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireAuthenticatedUser } = vi.hoisted(() => ({
  requireAuthenticatedUser: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ requireAuthenticatedUser }));
vi.mock("@/lib/prisma", () => ({ default: { accessRequest: { findFirst: vi.fn() }, $transaction: vi.fn() } }));

import { POST } from "@/app/api/access-requests/route";

describe("access-request route", () => {
  beforeEach(() => vi.clearAllMocks());

  it("blocks suspended users before changing their status", async () => {
    requireAuthenticatedUser.mockResolvedValue({
      id: "suspended-member",
      status: "SUSPENDED",
      role: "MEMBER",
    });
    const response = await POST(new Request("http://localhost/api/access-requests", {
      method: "POST",
      body: JSON.stringify({ traderId: "trader-123" }),
      headers: { "content-type": "application/json" },
    }));
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      error: "Access is suspended. Contact the administrator.",
    });
  });
});
