import ListedScript from "./listedScript.model.js";
import { normalizeScriptName } from "../utils/scriptNormalizer.js";
import AppErrorClass from "../../../common/Utils/AppErrorClass.js";
import logger from "../../../common/Utils/logger.js";

const KITE_EXCHANGE_URLS = [
  { exchange: "NSE", url: "https://api.kite.trade/instruments/NSE" },
  { exchange: "BSE", url: "https://api.kite.trade/instruments/BSE" },
];
const STALE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const BULK_BATCH_SIZE = 2500;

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

const parseKiteInstrumentsCsv = (csvText, expectedExchange) => {
  const lines = csvText.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) {
    throw new AppErrorClass(`Kite ${expectedExchange} CSV response was empty`, 502);
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const exTokenIdx = headers.indexOf("exchange_token");
  const symbolIdx = headers.indexOf("tradingsymbol");
  const nameIdx = headers.indexOf("name");
  const segmentIdx = headers.indexOf("segment");
  const exchangeIdx = headers.indexOf("exchange");

  if (symbolIdx === -1 || nameIdx === -1) {
    throw new AppErrorClass(
      `Kite ${expectedExchange} CSV format invalid: tradingsymbol or name missing`,
      502
    );
  }

  const seenSymbols = new Set();
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const segment = segmentIdx !== -1 ? (cols[segmentIdx] || "").trim().toUpperCase() : "";
    if (segment === "INDICES") continue;

    const symbol = (cols[symbolIdx] || "").trim().toUpperCase();
    const companyName = (cols[nameIdx] || "").trim();
    if (!symbol || !companyName) continue;

    // Deduplicate within same exchange file if duplicate symbols appear
    if (seenSymbols.has(symbol)) continue;
    seenSymbols.add(symbol);

    const normalizedSymbol = normalizeScriptName(symbol);
    const normalizedCompanyName = normalizeScriptName(companyName);
    if (!normalizedSymbol && !normalizedCompanyName) continue;

    const exchange =
      exchangeIdx !== -1 && cols[exchangeIdx]
        ? cols[exchangeIdx].trim().toUpperCase()
        : expectedExchange;

    rows.push({
      symbol,
      companyName,
      normalizedSymbol: normalizedSymbol || symbol.toLowerCase(),
      normalizedCompanyName: normalizedCompanyName || companyName.toLowerCase(),
      exchange,
      exchangeToken: exTokenIdx !== -1 ? (cols[exTokenIdx] || "").trim() : "",
    });
  }

  return rows;
};

const fetchExchangeFromKite = async ({ exchange, url }) => {
  const response = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      Accept: "text/csv,text/plain,*/*",
    },
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} fetching ${exchange} instruments`);
  }

  const csvText = await response.text();
  return parseKiteInstrumentsCsv(csvText, exchange);
};

export const syncListedScriptsService = async () => {
  if (activeSyncPromise) {
    return await activeSyncPromise;
  }

  activeSyncPromise = (async () => {
    const fetchResults = await Promise.allSettled(
      KITE_EXCHANGE_URLS.map((source) => fetchExchangeFromKite(source))
    );

    const allRows = [];
    const counts = { NSE: 0, BSE: 0 };
    const errors = [];

    fetchResults.forEach((res, idx) => {
      const ex = KITE_EXCHANGE_URLS[idx].exchange;
      if (res.status === "fulfilled") {
        counts[ex] = res.value.length;
        allRows.push(...res.value);
      } else {
        const msg = res.reason?.message || String(res.reason);
        errors.push({ exchange: ex, error: msg });
        logger.warn(`Kite ${ex} sync failed: ${msg}`);
      }
    });

    if (allRows.length === 0) {
      throw new AppErrorClass(
        `Failed to sync NSE and BSE instruments: ${errors.map((e) => e.error).join("; ")}`,
        502
      );
    }

    const syncedAt = new Date();
    let upsertedCount = 0;
    let modifiedCount = 0;

    for (let i = 0; i < allRows.length; i += BULK_BATCH_SIZE) {
      const batch = allRows.slice(i, i + BULK_BATCH_SIZE);
      const ops = batch.map((item) => ({
        updateOne: {
          filter: { symbol: item.symbol, exchange: item.exchange },
          update: {
            $set: {
              companyName: item.companyName,
              normalizedSymbol: item.normalizedSymbol,
              normalizedCompanyName: item.normalizedCompanyName,
              exchangeToken: item.exchangeToken,
              isActive: true,
              lastSyncedAt: syncedAt,
            },
          },
          upsert: true,
        },
      }));

      const bulkRes = await ListedScript.bulkWrite(ops, { ordered: false });
      upsertedCount += bulkRes.upsertedCount || 0;
      modifiedCount += bulkRes.modifiedCount || 0;
    }

    logger.info(
      `ListedScript sync completed (NSE: ${counts.NSE}, BSE: ${counts.BSE}, upserted: ${upsertedCount}, modified: ${modifiedCount})`
    );

    return {
      totalSynced: allRows.length,
      nseCount: counts.NSE,
      bseCount: counts.BSE,
      upsertedCount,
      modifiedCount,
      errors,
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
  const [nseLatest, bseLatest] = await Promise.all([
    ListedScript.findOne({ exchange: "NSE" })
      .sort({ lastSyncedAt: -1 })
      .select("lastSyncedAt")
      .lean(),
    ListedScript.findOne({ exchange: "BSE" })
      .sort({ lastSyncedAt: -1 })
      .select("lastSyncedAt")
      .lean(),
  ]);

  if (!nseLatest || !bseLatest) {
    // Missing either exchange: await sync so both NSE & BSE are available
    try {
      await syncListedScriptsService();
    } catch (err) {
      logger.warn(`Initial NSE/BSE ListedScript sync failed: ${err.message}`);
    }
    return;
  }

  const oldestLatestMs = Math.min(
    new Date(nseLatest.lastSyncedAt).getTime(),
    new Date(bseLatest.lastSyncedAt).getTime()
  );

  if (Date.now() - oldestLatestMs > STALE_TTL_MS) {
    // Non-blocking background refresh when cached data is already available
    syncListedScriptsService().catch((err) =>
      logger.warn(`Background NSE/BSE ListedScript refresh failed: ${err.message}`)
    );
  }
};

export const suggestListedScriptsService = async ({ q = "", limit = 15 } = {}) => {
  await ensureFreshListedScripts();

  const trimmed = typeof q === "string" ? q.trim() : "";
  const safeLimit = Math.min(Math.max(Number(limit) || 15, 1), 30);

  if (!trimmed) {
    const docs = await ListedScript.find({ isActive: true })
      .sort({ symbol: 1 })
      .limit(safeLimit * 2)
      .select("symbol companyName exchange exchangeToken")
      .lean();
    return mergeAndRankSuggestions(docs, "", "", safeLimit);
  }

  const normalized = normalizeScriptName(trimmed);
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const orConditions = [
    { symbol: { $regex: escaped, $options: "i" } },
    { companyName: { $regex: escaped, $options: "i" } },
  ];

  if (/^\d+$/.test(trimmed)) {
    orConditions.push({ exchangeToken: { $regex: `^${escaped}` } });
  }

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
    .sort({ symbol: 1, exchange: 1 })
    .limit(Math.max(safeLimit * 12, 200))
    .select(
      "symbol companyName exchange exchangeToken normalizedSymbol normalizedCompanyName"
    )
    .lean();

  return mergeAndRankSuggestions(candidates, trimmed, normalized, safeLimit);
};

const mergeAndRankSuggestions = (candidates, trimmed, normalized, safeLimit) => {
  const mergedMap = new Map();

  for (const item of candidates) {
    const key = item.symbol;
    if (!mergedMap.has(key)) {
      mergedMap.set(key, {
        symbol: item.symbol,
        companyName: item.companyName,
        exchanges: new Set([item.exchange]),
        exchangeToken: item.exchangeToken || "",
        normalizedSymbol: item.normalizedSymbol,
        normalizedCompanyName: item.normalizedCompanyName,
      });
    } else {
      const existing = mergedMap.get(key);
      existing.exchanges.add(item.exchange);
      // Prefer NSE company name if available, or longer cleaner name
      if (item.exchange === "NSE" && item.companyName) {
        existing.companyName = item.companyName;
      }
      if (!existing.exchangeToken && item.exchangeToken) {
        existing.exchangeToken = item.exchangeToken;
      }
    }
  }

  const merged = Array.from(mergedMap.values());
  const upperQuery = trimmed.toUpperCase();

  merged.sort((a, b) => {
    const score = (item) => {
      if (!upperQuery) return 5;
      if (item.symbol === upperQuery) return 0;
      if (item.exchangeToken && item.exchangeToken === trimmed) return 0;
      if (item.symbol.startsWith(upperQuery)) return 1;
      if (normalized && item.normalizedSymbol.startsWith(normalized)) return 2;
      if (item.companyName.toUpperCase().startsWith(upperQuery)) return 3;
      if (normalized && item.normalizedCompanyName.startsWith(normalized)) return 4;
      return 5;
    };
    const diff = score(a) - score(b);
    return diff !== 0 ? diff : a.symbol.localeCompare(b.symbol);
  });

  return merged.slice(0, safeLimit).map((item) => {
    const exList = ["NSE", "BSE"].filter((ex) => item.exchanges.has(ex));
    return {
      symbol: item.symbol,
      companyName: item.companyName,
      exchange: exList.join(" • ") || Array.from(item.exchanges).join(" • "),
      bseScripCode: item.exchanges.has("BSE") ? item.exchangeToken : undefined,
    };
  });
};

export const getListedScriptsStatusService = async () => {
  const [totalScripts, nseCount, bseCount, latest] = await Promise.all([
    ListedScript.countDocuments({ isActive: true }),
    ListedScript.countDocuments({ isActive: true, exchange: "NSE" }),
    ListedScript.countDocuments({ isActive: true, exchange: "BSE" }),
    ListedScript.findOne({})
      .sort({ lastSyncedAt: -1 })
      .select("lastSyncedAt")
      .lean(),
  ]);

  return {
    totalScripts,
    nseCount,
    bseCount,
    lastSyncedAt: latest?.lastSyncedAt || null,
  };
};
