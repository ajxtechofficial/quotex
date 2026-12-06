import { beforeEach, describe, expect, it, vi } from "vitest";

const { prisma } = vi.hoisted(() => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
    },
  },
}));

vi.mock("@/lib/prisma", () => ({ default: prisma }));

import { provisionApplicationUser } from "@/lib/auth-provisioning";

const supabaseUser = (id: string, email = "Trader@Example.com") => ({
  id,
  email,
  app_metadata: {},
  user_metadata: { full_name: "Trader Example" },
  aud: "authenticated",
  created_at: "2026-01-01T00:00:00.000Z",
});

describe("application account provisioning", () => {
  beforeEach(() => vi.clearAllMocks());

  it("updates the already-linked account without changing authorization fields", async () => {
    prisma.user.findUnique.mockResolvedValueOnce({
      id: "user-a",
      supabaseId: "supabase-a",
      name: null,
      role: "MEMBER",
      status: "APPROVED",
    });
    prisma.user.update.mockResolvedValue({ id: "user-a", role: "MEMBER", status: "APPROVED" });
    await provisionApplicationUser(supabaseUser("supabase-a"));
    expect(prisma.user.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "user-a" },
      data: expect.not.objectContaining({ role: expect.anything(), status: expect.anything() }),
    }));
  });

  it("refuses an email already linked to a different Supabase identity", async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: "user-a", supabaseId: "supabase-other" });
    await expect(provisionApplicationUser(supabaseUser("supabase-attacker"))).rejects.toThrow(
      "already linked",
    );
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it("requires email confirmation before linking an existing user", async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: "legacy-user", supabaseId: null });

    await expect(provisionApplicationUser(supabaseUser("supabase-a"))).rejects.toThrow("verified email");
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it("links a verified identity only while the existing account is unclaimed or linked to that identity", async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: "legacy-user", supabaseId: null });

    await provisionApplicationUser({
      ...supabaseUser("supabase-a"),
      email_confirmed_at: "2026-01-01T00:00:00.000Z",
    });

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: {
        id: "legacy-user",
        OR: [{ supabaseId: null }, { supabaseId: "supabase-a" }],
      },
      data: { supabaseId: "supabase-a" },
    });
  });

  it("creates a new member from the trusted Supabase identity", async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({ id: "user-new", role: "MEMBER", status: "PENDING" });
    await provisionApplicationUser(supabaseUser("supabase-new"));
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        supabaseId: "supabase-new",
        email: "trader@example.com",
        name: "Trader Example",
      }),
    });
  });
});
