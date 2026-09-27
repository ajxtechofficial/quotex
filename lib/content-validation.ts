const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

export function normalizeYouTubeVideoId(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const input = value.trim();
  if (YOUTUBE_ID_PATTERN.test(input)) {
    return input;
  }

  try {
    const url = new URL(input);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return null;
    }

    if (url.hostname === "youtu.be") {
      const id = url.pathname.slice(1);
      return YOUTUBE_ID_PATTERN.test(id) ? id : null;
    }

    if (url.hostname === "www.youtube.com" || url.hostname === "youtube.com" || url.hostname === "m.youtube.com") {
      if (url.pathname === "/watch") {
        const id = url.searchParams.get("v");
        return id && YOUTUBE_ID_PATTERN.test(id) ? id : null;
      }

      const embedMatch = url.pathname.match(/^\/embed\/([A-Za-z0-9_-]{11})$/);
      return embedMatch?.[1] ?? null;
    }
  } catch {
    return null;
  }

  return null;
}

export function youtubeEmbedUrl(videoId: string) {
  return `https://www.youtube.com/embed/${videoId}`;
}

export function requiredText(value: unknown, field: string, maxLength: number) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maxLength) {
    throw new Error(`Invalid ${field}`);
  }
  return value.trim();
}

export function optionalText(value: unknown, maxLength: number) {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  if (typeof value !== "string" || value.trim().length > maxLength) {
    throw new Error("Invalid content");
  }
  return value.trim();
}

export function parseSortOrder(value: unknown) {
  if (value === undefined || value === null || value === "") {
    return 0;
  }
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0 || number > 100000) {
    throw new Error("Invalid sort order");
  }
  return number;
}

export function parseBoolean(value: unknown, field: string) {
  if (typeof value !== "boolean") {
    throw new Error(`Invalid ${field}`);
  }
  return value;
}

export function parseFiniteNumber(value: unknown, field: string, options?: { min?: number; max?: number }) {
  const number = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  if (!Number.isFinite(number) || options?.min !== undefined && number < options.min || options?.max !== undefined && number > options.max) {
    throw new Error(`Invalid ${field}`);
  }
  return number;
}

export function parseDate(value: unknown, field: string) {
  if (value === undefined || value === null || value === "") {
    return new Date();
  }
  const date = new Date(typeof value === "string" || typeof value === "number" ? value : NaN);
  if (!Number.isFinite(date.getTime())) {
    throw new Error(`Invalid ${field}`);
  }
  return date;
}
