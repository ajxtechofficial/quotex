import { describe, expect, it } from "vitest";
import { CsvValidationError, MAX_CSV_ROWS, parseCSV } from "@/lib/csvParser";

const headers = "Info,Profit,ID,Open time,Open Price,Close Time,Close Price,Type,Amount,Income";
const row = "EUR/USD,80,id-1,2026-01-01T00:00:00Z,1,2026-01-01T00:01:00Z,1.1,BUY,10,18";

describe("CSV trade validation", () => {
  it("parses valid rows and preserves data as non-executable text", async () => {
    const result = await parseCSV(`${headers}\n${row}`);
    expect(result.trades).toHaveLength(1);
    expect(result.trades[0].quotexId).toBe("id-1");
    expect(result.rejectedRows).toBe(0);
  });

  it("rejects empty, NUL-containing, malformed, and missing-header input", async () => {
    await expect(parseCSV("")).rejects.toBeInstanceOf(CsvValidationError);
    await expect(parseCSV(`${headers}\n${row}\u0000`)).rejects.toBeInstanceOf(CsvValidationError);
    await expect(parseCSV("wrong,headers")).rejects.toThrow("headers");
  });

  it("rejects malformed row values while retaining valid rows", async () => {
    const result = await parseCSV(`${headers}\n${row}\nEUR/USD,NaN,id-2,invalid,1,2026-01-01,1,BUY,10,18`);
    expect(result.trades).toHaveLength(1);
    expect(result.rejectedRows).toBe(1);
  });

  it("enforces the row limit", async () => {
    const csv = `${headers}\n${Array.from({ length: MAX_CSV_ROWS + 1 }, (_, index) => row.replace("id-1", `id-${index}`)).join("\n")}`;
    await expect(parseCSV(csv)).rejects.toThrow("row limit");
  });

  it("rejects close times before open times", async () => {
    await expect(parseCSV(`${headers}\n${row.replace("2026-01-01T00:01:00Z", "2025-01-01T00:01:00Z")}`))
      .rejects.toThrow("no valid trade");
  });
});
