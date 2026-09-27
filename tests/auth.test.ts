import { beforeEach, describe, expect, it, vi } from "vitest";

const { prisma, getUser } = vi.hoisted(() => ({
  prisma: {
    user: { findUnique: vi.fn() },
    accessRequest: { findFirst: vi.fn() },
  },
  getUser: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ default: prisma }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({ auth: { getUser } })),
}));

import { getAuthenticatedUser, requireAdmin, requireApprovedUser, requireAuthenticatedUser } from "@/lib/auth";

describe("authorization helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects unauthenticated requests", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(getAuthenticatedUser()).resolves.toBeNull();
    await expect(requireAuthenticatedUser()).rejects.toThrow("AUTHENTICATION_REQUIRED");
  });

  it.each([
    ["PENDING", "APPROVAL_REQUIRED"],
    ["REJECTED", "APPROVAL_REQUIRED"],
    ["SUSPENDED", "APPROVAL_REQUIRED"],
  ])("blocks %s members from approved resources", async (status, error) => {
    getUser.mockResolvedValue({ data: { user: { id: "supabase-member" } }, error: null });
    prisma.user.findUnique.mockResolvedValue({ id: "member-a", role: "MEMBER", status });
    prisma.accessRequest.findFirst.mockResolvedValue(null);
    await expect(requireApprovedUser()).rejects.toThrow(error);
  });

  it("allows an approved member but not a member to use admin helpers", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "supabase-member" } }, error: null });
    prisma.user.findUnique.mockResolvedValue({ id: "member-a", role: "MEMBER", status: "APPROVED" });
    prisma.accessRequest.findFirst.mockResolvedValue({ status: "APPROVED" });
    await expect(requireApprovedUser()).resolves.toMatchObject({ id: "member-a" });
    await expect(requireAdmin()).rejects.toThrow("ADMIN_REQUIRED");
  });

  it("allows the server-side admin role to access admin helpers", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "supabase-admin" } }, error: null });
    prisma.user.findUnique.mockResolvedValue({ id: "admin", role: "ADMIN", status: "PENDING" });
    await expect(requireAdmin()).resolves.toMatchObject({ id: "admin", role: "ADMIN" });
    await expect(requireApprovedUser()).resolves.toMatchObject({ id: "admin" });
  });
});
