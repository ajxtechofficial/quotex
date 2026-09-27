import { describe, expect, it } from "vitest";
import {
  normalizeYouTubeVideoId,
  parseBoolean,
  parseDate,
  parseFiniteNumber,
  parseSortOrder,
  requiredText,
} from "@/lib/content-validation";

describe("content validation", () => {
  it("accepts supported YouTube identifiers and URLs only", () => {
    const id = "dQw4w9WgXcQ";
    expect(normalizeYouTubeVideoId(id)).toBe(id);
    expect(normalizeYouTubeVideoId(`https://www.youtube.com/watch?v=${id}`)).toBe(id);
    expect(normalizeYouTubeVideoId(`https://youtu.be/${id}`)).toBe(id);
    expect(normalizeYouTubeVideoId(`https://www.youtube.com/embed/${id}`)).toBe(id);
    expect(normalizeYouTubeVideoId("https://evil.example/video")).toBeNull();
    expect(normalizeYouTubeVideoId("javascript:alert(1)")).toBeNull();
    expect(normalizeYouTubeVideoId("data:text/html,hello")).toBeNull();
  });

  it("rejects untrusted truthy values for booleans", () => {
    expect(parseBoolean(true, "published")).toBe(true);
    expect(parseBoolean(false, "published")).toBe(false);
    expect(() => parseBoolean("false", "published")).toThrow("Invalid published");
  });

  it("rejects non-finite and out-of-range numbers", () => {
    expect(parseFiniteNumber("10.5", "amount", { min: 0 })).toBe(10.5);
    expect(() => parseFiniteNumber("NaN", "amount")).toThrow("Invalid amount");
    expect(() => parseFiniteNumber("Infinity", "amount")).toThrow("Invalid amount");
    expect(() => parseFiniteNumber(-1, "amount", { min: 0 })).toThrow("Invalid amount");
  });

  it("validates dates and text bounds", () => {
    expect(parseDate("2026-01-01T00:00:00Z", "date")).toBeInstanceOf(Date);
    expect(() => parseDate("not-a-date", "date")).toThrow("Invalid date");
    expect(requiredText("  strategy  ", "title", 20)).toBe("strategy");
    expect(() => requiredText("<script>alert(1)</script>", "title", 10)).toThrow("Invalid title");
  });

  it("bounds sort order", () => {
    expect(parseSortOrder(0)).toBe(0);
    expect(parseSortOrder(100000)).toBe(100000);
    expect(() => parseSortOrder(-1)).toThrow("Invalid sort order");
    expect(() => parseSortOrder("false")).toThrow("Invalid sort order");
  });
});
