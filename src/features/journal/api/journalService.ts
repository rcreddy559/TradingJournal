import { journalDb } from "../db/journalDb";
import { csvToTrades, tradesToCsv } from "../lib/tradesFile";
import {
  AppSettings,
  ChartExercise,
  InstrumentDef,
  Strategy,
  Trade,
  TraderProfile,
} from "../types/trade";

const STRATEGIES_KEY = "trading-journal-strategies-v1";
const INSTRUMENTS_KEY = "trading-journal-instruments-v1";
const EXERCISES_KEY = "trading-journal-exercises-v1";
const SETTINGS_KEY = "trading-journal-settings-v1";
const PROFILE_KEY = "trading-journal-profile-v1";
const DAY_NOTES_KEY = "trading-journal-day-notes-v1";

export const DEFAULT_SETTINGS: AppSettings = {
  dailyLossLimit: 5000,
  maxTradesPerDay: 5,
};

export const DEFAULT_INSTRUMENTS: InstrumentDef[] = [
  {
    id: "instrument-banknifty",
    symbol: "BANKNIFTY",
    name: "Bank Nifty",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "instrument-nifty50",
    symbol: "NIFTY50",
    name: "Nifty 50",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "instrument-mcx-crude",
    symbol: "MCX_CRUDE",
    name: "MCX Crude Oil",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
];

export const DEFAULT_STRATEGIES: Strategy[] = [
  {
    id: "strategy-orb",
    name: "Opening Range Breakout",
    rules:
      "Mark the first 15-minute high/low. Enter on a breakout with volume confirmation.",
    timeframe: "INTRADAY",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "strategy-vwap-scalp",
    name: "VWAP Scalping",
    rules:
      "Trade pullbacks to VWAP in the direction of trend. Quick targets, tight stops.",
    timeframe: "SCALPING",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "strategy-trend-following",
    name: "Trend Following",
    rules:
      "Enter on higher highs / lower lows aligned with the 20 & 50 EMA. Trail the stop.",
    timeframe: "INTRADAY",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "strategy-support-resistance",
    name: "Support / Resistance Reversal",
    rules:
      "Fade key levels with a confirmation candle and a defined invalidation point.",
    timeframe: "INTRADAY",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "strategy-gap-fade",
    name: "Gap Fade",
    rules: "Fade exhausted opening gaps back toward the previous close.",
    timeframe: "SCALPING",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "strategy-rsi-market-structure-zones-pro",
    name: "RSI Market Structure Zones Pro",
    rules:
      "Combine RSI momentum with market structure (HH/HL, LH/LL) and supply/demand zones. Enter on a zone retest when RSI confirms the structure break.",
    timeframe: "INTRADAY",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "strategy-cpr-narrow-breakout",
    name: "Narrow CPR Breakout",
    rules:
      "Narrow CPR (TC-BC close together) signals a trending day. Enter on a breakout above TC for longs or below BC for shorts with volume.",
    timeframe: "INTRADAY",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "strategy-cpr-wide-range",
    name: "Wide CPR Range",
    rules:
      "Wide CPR signals a range-bound/sideways day. Fade moves: buy near BC support, sell near TC resistance.",
    timeframe: "INTRADAY",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "strategy-cpr-virgin",
    name: "Virgin CPR",
    rules:
      "Untouched (virgin) CPR from the prior day acts as a strong magnet/reversal zone. Trade reversals as price tests the virgin pivot.",
    timeframe: "INTRADAY",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "strategy-cpr-pivot-bounce",
    name: "CPR Pivot Bounce",
    rules:
      "Use the central pivot (PP) as dynamic support/resistance. Enter on a confirmation candle bouncing off PP toward R1/S1.",
    timeframe: "SCALPING",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "strategy-cpr-trend-continuation",
    name: "CPR Trend Continuation",
    rules:
      "Price holding above CPR stays bullish; below CPR stays bearish. Add to the move on pullbacks to TC (long) or BC (short).",
    timeframe: "INTRADAY",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "strategy-cpr-two-day-overlap",
    name: "Two-Day CPR Overlap",
    rules:
      "Overlapping CPR vs the previous day signals sideways/non-trending; higher CPR signals bullish, lower CPR bearish. Trade in that bias.",
    timeframe: "INTRADAY",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "strategy-cpr-tc-bc-rejection",
    name: "CPR TC/BC Rejection",
    rules:
      "Fade rejections at Top Central (TC) for shorts and Bottom Central (BC) for longs, with stop just beyond the level.",
    timeframe: "SCALPING",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "strategy-cpr-pivot-confluence",
    name: "CPR + Pivot Confluence",
    rules:
      "Take high-probability trades where CPR levels align with classic pivots (R1/R2/S1/S2) or prior day high/low.",
    timeframe: "INTRADAY",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "strategy-swing-positional",
    name: "Swing Positional",
    rules:
      "Hold multi-session positions based on higher-timeframe structure and momentum.",
    timeframe: "POSITIONAL",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
];

const normalizeSettings = (settings: AppSettings): AppSettings => {
  return {
    dailyLossLimit: Number.isFinite(settings.dailyLossLimit)
      ? settings.dailyLossLimit
      : DEFAULT_SETTINGS.dailyLossLimit,
    maxTradesPerDay: Number.isFinite(settings.maxTradesPerDay)
      ? settings.maxTradesPerDay
      : DEFAULT_SETTINGS.maxTradesPerDay,
  };
};

// Trades live only in assets/trades.csv (served by the Vite plugin); this is
// the in-memory copy, filled by loadTrades() at startup.
const TRADES_ENDPOINT = "/api/trades";
let tradesCache: Trade[] = [];
let tradesWriteQueue: Promise<void> = Promise.resolve();

const getTrades = (): Trade[] => tradesCache;

const loadTrades = async (): Promise<Trade[]> => {
  try {
    const response = await fetch(TRADES_ENDPOINT);
    if (response.ok) tradesCache = csvToTrades(await response.text());
  } catch {
    // Server unavailable: keep whatever is in memory.
  }
  return tradesCache;
};

const saveTrades = (trades: Trade[]): void => {
  tradesCache = trades;
  const csv = tradesToCsv(trades);
  tradesWriteQueue = tradesWriteQueue.then(async () => {
    try {
      const response = await fetch(TRADES_ENDPOINT, {
        method: "PUT",
        headers: { "Content-Type": "text/csv" },
        body: csv,
      });
      if (!response.ok) throw new Error(String(response.status));
    } catch (error) {
      console.error("Failed to save trades to assets/trades.csv", error);
    }
  });
};

const getStrategies = (): Strategy[] => {
  return journalDb.read<Strategy[]>(STRATEGIES_KEY, DEFAULT_STRATEGIES);
};

const saveStrategies = (strategies: Strategy[]): void => {
  journalDb.write(STRATEGIES_KEY, strategies);
};

const getInstruments = (): InstrumentDef[] => {
  const stored = journalDb.read<InstrumentDef[] | null>(INSTRUMENTS_KEY, null);
  if (!stored || stored.length === 0) return DEFAULT_INSTRUMENTS;
  return stored;
};

const saveInstruments = (instruments: InstrumentDef[]): void => {
  journalDb.write(INSTRUMENTS_KEY, instruments);
};

const getExercises = (): ChartExercise[] => {
  return journalDb.read<ChartExercise[]>(EXERCISES_KEY, []);
};

const saveExercises = (exercises: ChartExercise[]): void => {
  journalDb.write(EXERCISES_KEY, exercises);
};

const getSettings = (): AppSettings => {
  const settings = journalDb.read<AppSettings | null>(SETTINGS_KEY, null);
  if (!settings) return DEFAULT_SETTINGS;
  return normalizeSettings(settings);
};

const saveSettings = (settings: AppSettings): void => {
  journalDb.write(SETTINGS_KEY, normalizeSettings(settings));
};

const getProfile = (): TraderProfile | null => {
  return journalDb.read<TraderProfile | null>(PROFILE_KEY, null);
};

const saveProfile = (profile: TraderProfile): void => {
  journalDb.write(PROFILE_KEY, profile);
};

const deleteProfile = (): void => {
  journalDb.write<TraderProfile | null>(PROFILE_KEY, null);
};

const getDayNotes = (): Record<string, string> => {
  return journalDb.read<Record<string, string>>(DAY_NOTES_KEY, {});
};

const saveDayNotes = (notes: Record<string, string>): void => {
  journalDb.write(DAY_NOTES_KEY, notes);
};

export const journalService = {
  getTrades,
  loadTrades,
  saveTrades,
  getStrategies,
  saveStrategies,
  getInstruments,
  saveInstruments,
  getExercises,
  saveExercises,
  getSettings,
  saveSettings,
  getProfile,
  saveProfile,
  deleteProfile,
  getDayNotes,
  saveDayNotes,
};
