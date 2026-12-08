import Papa from "papaparse";
import { Trade } from "../types/trade";

const COLUMNS: (keyof Trade)[] = [
  "id",
  "tradeDate",
  "instrument",
  "segment",
  "strikePrice",
  "optionType",
  "side",
  "entryTime",
  "exitTime",
  "buyPrice",
  "sellPrice",
  "quantity",
  "charges",
  "netPnl",
  "stopLoss",
  "target",
  "tags",
  "screenshot",
  "imageUrl",
  "strategyId",
  "status",
  "notes",
  "emotionBefore",
  "emotionAfter",
  "confidenceScore",
  "mistakeType",
  "executionQuality",
  "entryReason",
  "exitReason",
  "lessonLearned",
  "createdAt",
  "updatedAt",
];

const NUMERIC = new Set<keyof Trade>([
  "strikePrice",
  "buyPrice",
  "sellPrice",
  "quantity",
  "charges",
  "netPnl",
  "stopLoss",
  "target",
  "confidenceScore",
]);

/** Serializes trades losslessly (all fields) to the CSV stored in assets/. */
export const tradesToCsv = (trades: Trade[]): string =>
  Papa.unparse({
    fields: COLUMNS as string[],
    data: trades.map((trade) =>
      COLUMNS.map((column) => {
        const value = trade[column];
        if (value === undefined || value === null) return "";
        return Array.isArray(value) ? JSON.stringify(value) : value;
      }),
    ),
  });

export const csvToTrades = (csv: string): Trade[] => {
  const { data } = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: true,
  });
  return data
    .filter((row) => row.id)
    .map((row) => {
      const trade: Record<string, unknown> = {};
      for (const column of COLUMNS) {
        const raw = row[column];
        if (raw === undefined || raw === "") continue;
        if (NUMERIC.has(column)) {
          const num = Number(raw);
          if (Number.isFinite(num)) trade[column] = num;
        } else if (column === "tags") {
          try {
            trade[column] = JSON.parse(raw);
          } catch {
            trade[column] = [];
          }
        } else {
          trade[column] = raw;
        }
      }
      return trade as unknown as Trade;
    });
};
