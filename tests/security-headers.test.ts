import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("security headers", () => {
  it("defines the baseline security headers in Next configuration", async () => {
    const config = await readFile(new URL("../next.config.js", import.meta.url), "utf8");
    expect(config).toContain('X-Content-Type-Options", value: "nosniff"');
    expect(config).toContain('Referrer-Policy", value: "strict-origin-when-cross-origin"');
    expect(config).toContain('Permissions-Policy", value: "camera=(), microphone=(), geolocation=()"');
    expect(config).toContain('X-Frame-Options", value: "SAMEORIGIN"');
  });
});
