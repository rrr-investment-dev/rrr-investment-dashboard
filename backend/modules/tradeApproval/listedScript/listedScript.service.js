import ListedScript from "./listedScript.model.js";
import { normalizeScriptName } from "../utils/scriptNormalizer.js";
import AppErrorClass from "../../../common/Utils/AppErrorClass.js";
import logger from "../../../common/Utils/logger.js";

const NSE_EQUITY_CSV_URL =
  "https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv";
const STALE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

let activeSyncPromise = null;

/**
 * Parse a single CSV line handling quoted values and embedded commas.
 */
const parseCsvLine = (line) => {
  const result = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
};

const parseNseEquityCsv = (csvText) => {
  const lines = csvText.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) {
    throw new AppErrorClass("NSE CSV response was empty or invalid", 502);
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.trim().toUpperCase());
  const symbolIdx = headers.indexOf("SYMBOL");
  const companyIdx = headers.indexOf("NAME OF COMPANY");
  const seriesIdx = headers.indexOf("SERIES");
  const isinIdx = headers.indexOf("ISIN NUMBER");

  if (symbolIdx === -1 || companyIdx === -1) {
    throw new AppErrorClass(
      "NSE CSV format changed: SYMBOL or NAME OF COMPANY column missing",
      502
    );
  }

  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const symbol = (cols[symbolIdx] || "").trim().toUpperCase();
    const companyName = (cols[companyIdx] || "").trim();
    if (!symbol || !companyName) continue;

    const normalizedSymbol = normalizeScriptName(symbol);
    const normalizedCompanyName = normalizeScriptName(companyName);
    if (!normalizedSymbol && !normalizedCompanyName) continue;

    rows.push({
      symbol,
      companyName,
      normalizedSymbol: normalizedSymbol || symbol.toLowerCase(),
      normalizedCompanyName: normalizedCompanyName || companyName.toLowerCase(),
      exchange: "NSE",
      series: seriesIdx !== -1 ? (cols[seriesIdx] || "").trim() : "",
      isin: isinIdx !== -1 ? (cols[isinIdx] || "").trim().toUpperCase() : "",
    });
  }

  return rows;
};

export const syncListedScriptsService = async () => {
  if (activeSyncPromise) {
    return await activeSyncPromise;
  }

  activeSyncPromise = (async () => {
    const response = await fetch(NSE_EQUITY_CSV_URL, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/csv,text/plain,*/*",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      throw new AppErrorClass(
        `Failed to fetch NSE equity list (HTTP ${response.status})`,
        502
      );
    }

    const csvText = await response.text();
    const parsedRows = parseNseEquityCsv(csvText);

    if (parsedRows.length === 0) {
      throw new AppErrorClass("No equity records parsed from NSE CSV", 502);
    }

    const syncedAt = new Date();
    const ops = parsedRows.map((item) => ({
      updateOne: {
        filter: { symbol: item.symbol, exchange: item.exchange },
        update: {
          $set: {
            companyName: item.companyName,
            normalizedSymbol: item.normalizedSymbol,
            normalizedCompanyName: item.normalizedCompanyName,
            series: item.series,
            isin: item.isin,
            isActive: true,
            lastSyncedAt: syncedAt,
          },
        },
        upsert: true,
      },
    }));

    const bulkRes = await ListedScript.bulkWrite(ops, { ordered: false });

    logger.info(
      `ListedScript sync completed: ${parsedRows.length} rows processed (upserted: ${bulkRes.upsertedCount}, modified: ${bulkRes.modifiedCount})`
    );

    return {
      totalSynced: parsedRows.length,
      upsertedCount: bulkRes.upsertedCount || 0,
      modifiedCount: bulkRes.modifiedCount || 0,
      lastSyncedAt: syncedAt,
    };
  })();

  try {
    return await activeSyncPromise;
  } finally {
    activeSyncPromise = null;
  }
};

const ensureFreshListedScripts = async () => {
  const latest = await ListedScript.findOne({})
    .sort({ lastSyncedAt: -1 })
    .select("lastSyncedAt")
    .lean();

  if (!latest) {
    // Collection is empty: await initial sync so first search has data
    try {
      await syncListedScriptsService();
    } catch (err) {
      logger.warn(`Initial ListedScript sync failed: ${err.message}`);
    }
    return;
  }

  const ageMs = Date.now() - new Date(latest.lastSyncedAt).getTime();
  if (ageMs > STALE_TTL_MS) {
    // Non-blocking background refresh when cached data is already available
    syncListedScriptsService().catch((err) =>
      logger.warn(`Background ListedScript refresh failed: ${err.message}`)
    );
  }
};

export const suggestListedScriptsService = async ({ q = "", limit = 15 } = {}) => {
  await ensureFreshListedScripts();

  const trimmed = typeof q === "string" ? q.trim() : "";
  const safeLimit = Math.min(Math.max(Number(limit) || 15, 1), 30);

  if (!trimmed) {
    return await ListedScript.find({ isActive: true })
      .sort({ symbol: 1 })
      .limit(safeLimit)
      .select("symbol companyName exchange isin series")
      .lean();
  }

  const normalized = normalizeScriptName(trimmed);
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const orConditions = [
    { symbol: { $regex: escaped, $options: "i" } },
    { companyName: { $regex: escaped, $options: "i" } },
  ];

  if (normalized) {
    orConditions.push(
      { normalizedSymbol: { $regex: normalized, $options: "i" } },
      { normalizedCompanyName: { $regex: normalized, $options: "i" } }
    );
  }

  const candidates = await ListedScript.find({
    isActive: true,
    $or: orConditions,
  })
    .limit(safeLimit * 3)
    .select("symbol companyName exchange isin series normalizedSymbol normalizedCompanyName")
    .lean();

  // Rank exact & prefix symbol matches first, then prefix company matches
  const upperQuery = trimmed.toUpperCase();
  candidates.sort((a, b) => {
    const score = (item) => {
      if (item.symbol === upperQuery) return 0;
      if (item.symbol.startsWith(upperQuery)) return 1;
      if (normalized && item.normalizedSymbol.startsWith(normalized)) return 2;
      if (item.companyName.toUpperCase().startsWith(upperQuery)) return 3;
      if (normalized && item.normalizedCompanyName.startsWith(normalized)) return 4;
      return 5;
    };
    const diff = score(a) - score(b);
    return diff !== 0 ? diff : a.symbol.localeCompare(b.symbol);
  });

  return candidates.slice(0, safeLimit).map(({ symbol, companyName, exchange, isin, series }) => ({
    symbol,
    companyName,
    exchange,
    isin,
    series,
  }));
};

export const getListedScriptsStatusService = async () => {
  const [totalScripts, latest] = await Promise.all([
    ListedScript.countDocuments({ isActive: true }),
    ListedScript.findOne({})
      .sort({ lastSyncedAt: -1 })
      .select("lastSyncedAt")
      .lean(),
  ]);

  return {
    totalScripts,
    lastSyncedAt: latest?.lastSyncedAt || null,
  };
};
