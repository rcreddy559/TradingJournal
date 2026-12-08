import { describe, expect, it } from "vitest";
import {
  generateUniqueImageName,
  isSafeImageName,
  sanitizeBaseName,
  validateImageFile,
  IMAGE_MAX_BYTES,
} from "../src/features/journal/lib/imageUpload";
import { csvToTrades, tradesToCsv } from "../src/features/journal/lib/tradesFile";
import { Trade } from "../src/features/journal/types/trade";

describe("image upload helpers", () => {
  it("sanitizes names and blocks traversal", () => {
    expect(sanitizeBaseName("..\\..\\My Chart (1).PNG")).toBe("my-chart-1");
    expect(sanitizeBaseName("....")).toBe("trade");
  });

  it("generates unique names with extension from MIME type", () => {
    const a = generateUniqueImageName("x.exe", "image/png", 1, "aaaa1111");
    const b = generateUniqueImageName("x.exe", "image/png", 1, "bbbb2222");
    expect(a).toBe("x-1-aaaa1111.png");
    expect(a).not.toBe(b);
    expect(isSafeImageName(a)).toBe(true);
    expect(() => generateUniqueImageName("a", "text/html")).toThrow();
  });

  it("rejects unsafe served names", () => {
    expect(isSafeImageName("../trades.csv")).toBe(false);
    expect(isSafeImageName("a/b-1-ab.png")).toBe(false);
  });

  it("validates type and size", () => {
    expect(validateImageFile("image/png", 10)).toBeNull();
    expect(validateImageFile("application/pdf", 10)).not.toBeNull();
    expect(validateImageFile("image/png", IMAGE_MAX_BYTES + 1)).not.toBeNull();
  });
});

describe("imageUrl CSV mapping", () => {
  const base = {
    id: "1",
    tradeDate: "2026-01-01",
    instrument: "NIFTY",
    segment: "OPTIONS",
    side: "BUY",
    buyPrice: 1,
    sellPrice: 2,
    quantity: 1,
    charges: 0,
    netPnl: 1,
    tags: [],
    strategyId: "s",
    status: "SUCCESSFUL",
    notes: "",
    createdAt: "",
    updatedAt: "",
  } as unknown as Trade;

  it("round-trips imageUrl", () => {
    const [t] = csvToTrades(
      tradesToCsv([{ ...base, imageUrl: "/assets/images/a-1-ab.png" }]),
    );
    expect(t.imageUrl).toBe("/assets/images/a-1-ab.png");
  });

  it("reads legacy CSV without the column", () => {
    const [t] = csvToTrades("id,tradeDate\n1,2026-01-01\n");
    expect(t.id).toBe("1");
    expect(t.imageUrl).toBeUndefined();
  });
});
