import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { journalDb } from "../src/features/journal/db/journalDb";
import {
  calculateDashboardMetrics,
  calculateRMultiple,
} from "../src/features/journal/lib/calculations";
import { Trade } from "../src/features/journal/types/trade";

const makeTrade = (overrides: Partial<Trade>): Trade => ({
  id: Math.random().toString(36).slice(2),
  tradeDate: "2024-01-01",
  instrument: "BANKNIFTY",
  segment: "OPTIONS",
  entryTime: "2024-01-01T09:20:00.000Z",
  exitTime: "2024-01-01T09:40:00.000Z",
  buyPrice: 100,
  sellPrice: 120,
  quantity: 1,
  charges: 0,
  netPnl: 20,
  strategyId: "s1",
  status: "SUCCESSFUL",
  createdAt: "2024-01-01T09:20:00.000Z",
  updatedAt: "2024-01-01T09:40:00.000Z",
  ...overrides,
});

describe("calculateRMultiple for shorts", () => {
  it("handles an explicit short (SELL side, stop above entry)", () => {
    const trade = makeTrade({
      side: "SELL",
      sellPrice: 100,
      buyPrice: 90,
      stopLoss: 105,
    });
    expect(calculateRMultiple(trade)).toBeCloseTo(2);
  });

  it("infers a short when side is missing and stop is above entry", () => {
    const trade = makeTrade({ sellPrice: 100, buyPrice: 110, stopLoss: 105 });
    expect(calculateRMultiple(trade)).toBeCloseTo(-2);
  });

  it("returns null for a long with a stop above entry", () => {
    const trade = makeTrade({ side: "BUY", stopLoss: 110 });
    expect(calculateRMultiple(trade)).toBeNull();
  });

  it("still computes longs", () => {
    const trade = makeTrade({ buyPrice: 100, sellPrice: 120, stopLoss: 90 });
    expect(calculateRMultiple(trade)).toBeCloseTo(2);
  });
});

describe("streaks with unparseable dates", () => {
  it("sorts invalid dates last and keeps streaks stable", () => {
    const win = (id: string, entryTime: string) =>
      makeTrade({ id, entryTime, tradeDate: "bad", netPnl: 10 });
    const loss = makeTrade({
      id: "l",
      entryTime: "2024-01-02T09:00:00.000Z",
      netPnl: -10,
    });
    const trades = [
      win("bad1", "not-a-date"),
      win("a", "2024-01-01T09:00:00.000Z"),
      loss,
      win("bad2", "garbage"),
    ];
    const m1 = calculateDashboardMetrics(trades, []);
    const m2 = calculateDashboardMetrics([...trades].reverse(), []);
    expect(m1.maxWinStreak).toBe(2);
    expect(m1.maxLossStreak).toBe(1);
    expect(m2.maxLossStreak).toBe(1);
  });
});

describe("journalDb storage robustness", () => {
  let store: Map<string, string>;
  let failWrites: boolean;

  beforeEach(() => {
    store = new Map();
    failWrites = false;
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        if (failWrites) throw new Error("QuotaExceededError");
        store.set(k, v);
      },
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("returns true on success and false (notifying listeners) on failure", () => {
    const listener = vi.fn();
    const off = journalDb.onWriteError(listener);
    expect(journalDb.write("k", { a: 1 })).toBe(true);
    failWrites = true;
    expect(journalDb.write("k", { a: 2 })).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);
    off();
  });

  it("tolerates corrupt JSON", () => {
    store.set("k", "{oops");
    expect(journalDb.read("k", "fallback")).toBe("fallback");
  });

  it("runs migrations once and stamps the schema version", () => {
    const step = vi.fn();
    journalDb.migrate([step, step], 2);
    expect(step).toHaveBeenCalledTimes(2);
    expect(journalDb.read<number>("schema-version", 0)).toBe(2);
    journalDb.migrate([step, step], 2);
    expect(step).toHaveBeenCalledTimes(2);
  });
});
