import { describe, expect, it } from "vitest";
import { csvToTrades, tradesToCsv } from "../src/features/journal/lib/tradesFile";
import { Trade } from "../src/features/journal/types/trade";

describe("trades CSV round trip", () => {
  it("preserves all fields including commas, quotes and tags", () => {
    const trade: Trade = {
      id: "t1",
      tradeDate: "2026-01-02",
      instrument: "NIFTY50",
      segment: "OPTIONS",
      strikePrice: 22000,
      optionType: "CE",
      entryTime: "09:20",
      exitTime: "09:40",
      buyPrice: 100.5,
      sellPrice: 120,
      quantity: 50,
      charges: 20,
      netPnl: 955,
      tags: ["a", "b"],
      strategyId: "strategy-orb",
      status: "SUCCESSFUL",
      notes: 'said "go", then\nwent',
      createdAt: "2026-01-02T00:00:00.000Z",
      updatedAt: "2026-01-02T00:00:00.000Z",
    };
    expect(csvToTrades(tradesToCsv([trade]))).toEqual([trade]);
    expect(csvToTrades("")).toEqual([]);
  });
});
