import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { createServerClient } = vi.hoisted(() => ({ createServerClient: vi.fn() }));
vi.mock("@supabase/ssr", () => ({ createServerClient }));

import { proxy } from "../proxy";

const site = "https://journal.example.com";

beforeEach(() => {
  createServerClient.mockReset();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "placeholder-public-key");
  vi.stubEnv("NODE_ENV", "production");
});

afterEach(() => vi.unstubAllEnvs());

describe("session proxy", () => {
  it("forwards refreshed cookies downstream and keeps every cookie write private", async () => {
    createServerClient.mockImplementation((_url, _key, { cookies }) => ({
      auth: {
        async getUser() {
          cookies.setAll(
            [{ name: "session", value: "fresh", options: { secure: true, sameSite: "lax" } }],
            { "Cache-Control": "private, no-store", Expires: "0", Pragma: "no-cache" },
          );
          cookies.setAll([{ name: "second", value: "refreshed", options: {} }], {});
        },
      },
    }));

    const response = await proxy(new NextRequest(site + "/admin", {
      headers: { cookie: "session=old" },
    }));

    expect(response.headers.get("x-middleware-request-cookie")).toContain("session=fresh");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("expires")).toBe("0");
    expect(response.headers.get("pragma")).toBe("no-cache");
    expect(response.cookies.get("session")).toMatchObject({ value: "fresh", secure: true, sameSite: "lax" });
    expect(response.cookies.get("second")?.value).toBe("refreshed");
  });

  it("rejects cross-origin API mutations before session handling", async () => {
    const response = await proxy(new NextRequest(site + "/api/trades", {
      method: "POST",
      headers: { origin: "https://other.example.com", "sec-fetch-site": "same-site" },
    }));

    expect(response.status).toBe(403);
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it("allows same-origin API mutations and leaves database health independent of Auth", async () => {
    createServerClient.mockReturnValue({ auth: { getUser: vi.fn() } });

    const response = await proxy(new NextRequest("https://localhost/api/auth/logout", {
      method: "POST",
      headers: { host: "journal.example.com", origin: site, "sec-fetch-site": "same-origin" },
    }));
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(createServerClient).toHaveBeenCalledTimes(1);

    await proxy(new NextRequest(site + "/api/health"));
    expect(createServerClient).toHaveBeenCalledTimes(1);
  });
});
