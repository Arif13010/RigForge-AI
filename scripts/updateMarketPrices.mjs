import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const CATALOG_PATH = path.join(ROOT, 'data', 'catalog.json');
const SEED_PATH = path.join(ROOT, 'src', 'data', 'seedCatalog.ts');
const COMMUNITY_PATH = path.join(ROOT, 'data', 'community_builds.json');
const META_PATH = path.join(ROOT, 'data', 'pricing_meta.json');
const HISTORY_PATH = path.join(ROOT, 'data', 'price_history.json');

const DRY_RUN = process.argv.includes('--dry-run');
const FX_ONLY = process.argv.includes('--fx-only');
const MAX_SINGLE_SWING_RATIO = 0.45; // Reject >45% single-run jumps to guard against bad scrapes/accessories

async function fetchJson(url, timeoutMs = 10000) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'RigForge-AI-AutoUpdater/1.0' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
  return res.json();
}

export async function fetchLiveUsdToInr() {
  const providers = [
    {
      name: 'open.er-api.com',
      run: async () => {
        const d = await fetchJson('https://open.er-api.com/v6/latest/USD');
        const rate = Number(d?.rates?.INR);
        if (!Number.isFinite(rate) || rate < 50 || rate > 150) throw new Error('Invalid INR rate');
        return {
          rate: Math.round(rate * 100) / 100,
          source: 'open.er-api.com',
          updatedAt: d?.time_last_update_utc ? new Date(d.time_last_update_utc).toISOString() : new Date().toISOString(),
        };
      },
    },
    {
      name: 'api.frankfurter.dev',
      run: async () => {
        const d = await fetchJson('https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR');
        const rate = Number(d?.rates?.INR);
        if (!Number.isFinite(rate) || rate < 50 || rate > 150) throw new Error('Invalid INR rate');
        return {
          rate: Math.round(rate * 100) / 100,
          source: 'api.frankfurter.dev',
          updatedAt: d?.date ? new Date(`${d.date}T00:00:00Z`).toISOString() : new Date().toISOString(),
        };
      },
    },
    {
      name: 'api.coinbase.com',
      run: async () => {
        const d = await fetchJson('https://api.coinbase.com/v2/exchange-rates?currency=USD');
        const rate = Number(d?.data?.rates?.INR);
        if (!Number.isFinite(rate) || rate < 50 || rate > 150) throw new Error('Invalid INR rate');
        return {
          rate: Math.round(rate * 100) / 100,
          source: 'api.coinbase.com',
          updatedAt: new Date().toISOString(),
        };
      },
    },
  ];

  const errors = [];
  for (const provider of providers) {
    try {
      return await provider.run();
    } catch (err) {
      errors.push(`${provider.name}: ${err.message}`);
    }
  }
  throw new Error(`All FX providers failed: ${errors.join('; ')}`);
}

async function fetchBatchPricesWithGeminiSearch(productsBatch, apiKey) {
  const { GoogleGenAI } = await import('@google/genai');
  const ai = new GoogleGenAI({ apiKey });
  const dateLabel = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const listText = productsBatch.map((p) => `- ${p.id}: ${p.name} (current baseline: $${p.price})`).join('\n');

  const prompt = `
Today is ${dateLabel}. Use live web search to find the current typical NEW retail price in whole USD strictly from TRUSTED major retailers ONLY: Amazon (amazon.com / amazon.in converted to USD), Newegg (newegg.com), and Flipkart (flipkart.com converted to USD). Do NOT use small local shops, eBay used listings, scalper outliers, or accessories.

Products:
${listText}

Respond ONLY with a valid JSON object mapping each product id to its current integer USD street price from Amazon, Newegg, or Flipkart, or null if you could not verify it. No markdown fences or extra text. Example:
{"cpu-1": 369, "gpu-1": 649}
`.trim();

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      temperature: 0.1,
    },
  });

  const raw = (response?.text || '').trim();
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error(`No JSON object returned by Gemini search batch`);
  }
  return JSON.parse(match[0]);
}

function syncSeedCatalogFile(catalog) {
  let seed = fs.readFileSync(SEED_PATH, 'utf8');
  for (const item of catalog) {
    const priceRx = new RegExp(`(id:\\s*'${item.id}'[\\s\\S]*?price:\\s*)(\\d+)`);
    if (priceRx.test(seed)) {
      seed = seed.replace(priceRx, `$1${item.price}`);
    }
    const updRx = new RegExp(`(id:\\s*'${item.id}'[\\s\\S]*?lastUpdated:\\s*')([^']*)(')`);
    if (updRx.test(seed)) {
      seed = seed.replace(updRx, `$1${item.lastUpdated}$3`);
    }
  }
  fs.writeFileSync(SEED_PATH, seed, 'utf8');
}

function syncCommunityBuildTotals(catalog) {
  if (!fs.existsSync(COMMUNITY_PATH)) return;
  const byId = new Map(catalog.map((p) => [p.id, p]));
  const builds = JSON.parse(fs.readFileSync(COMMUNITY_PATH, 'utf8'));
  let updated = false;
  for (const b of builds) {
    const entries = Object.values(b.selections || {});
    if (entries.length === 0) continue;
    const sum = entries.reduce((acc, id) => acc + (byId.get(id)?.price || 0), 0);
    if (sum > 0 && b.totalPrice !== sum) {
      b.totalPrice = sum;
      b.targetBudget = Math.ceil((sum + 50) / 100) * 100;
      updated = true;
    }
  }
  if (updated) {
    fs.writeFileSync(COMMUNITY_PATH, JSON.stringify(builds, null, 2) + '\n', 'utf8');
  }
}

function appendPriceHistorySnapshots(catalog, isoTimestamp) {
  const dateKey = isoTimestamp.slice(0, 10);
  const store = fs.existsSync(HISTORY_PATH)
    ? JSON.parse(fs.readFileSync(HISTORY_PATH, 'utf8'))
    : {};
  for (const item of catalog) {
    const list = Array.isArray(store[item.id]) ? store[item.id] : [];
    const idx = list.findIndex((pt) => pt.date === dateKey);
    const point = { date: dateKey, price: Math.round(item.price), source: 'logged' };
    if (idx >= 0) {
      list[idx] = point;
    } else {
      list.push(point);
    }
    list.sort((a, b) => a.date.localeCompare(b.date));
    store[item.id] = list.slice(-180);
  }
  fs.writeFileSync(HISTORY_PATH, JSON.stringify(store, null, 2) + '\n', 'utf8');
}

async function main() {
  const nowIso = new Date().toISOString();
  const prevMeta = fs.existsSync(META_PATH)
    ? JSON.parse(fs.readFileSync(META_PATH, 'utf8'))
    : {};
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));

  // 1. Live FX sync (zero API key required)
  let fxResult = null;
  try {
    fxResult = await fetchLiveUsdToInr();
    console.log(`[FX] Live USD/INR = ${fxResult.rate} via ${fxResult.source} (${fxResult.updatedAt})`);
  } catch (err) {
    console.warn(`[FX] Warning: ${err.message}`);
  }

  // 2. Live hardware SKU price sync (uses free-tier GEMINI_API_KEY + Google Search grounding when available)
  const apiKey = process.env.GEMINI_API_KEY;
  let updatedSkuCount = 0;
  let rejectedSkuCount = 0;
  let priceSyncSource = prevMeta.priceSyncSource || 'Curated Dec 2026 baseline';
  let catalogUpdatedAt = prevMeta.catalogUpdatedAt || catalog[0]?.lastUpdated || nowIso;

  if (!FX_ONLY && apiKey) {
    console.log(`[Prices] Syncing ${catalog.length} SKUs via Gemini Search grounding...`);
    const batchSize = 18;
    for (let i = 0; i < catalog.length; i += batchSize) {
      const batch = catalog.slice(i, i + batchSize);
      try {
        const prices = await fetchBatchPricesWithGeminiSearch(batch, apiKey);
        for (const item of batch) {
          const candidate = Number(prices?.[item.id]);
          if (!Number.isFinite(candidate) || candidate <= 0) continue;
          const rounded = Math.round(candidate);
          const swing = Math.abs(rounded - item.price) / Math.max(item.price, 1);
          if (swing > MAX_SINGLE_SWING_RATIO) {
            console.warn(
              `[Guardrail] Rejected ${item.id} (${item.name}): $${item.price} -> $${rounded} (${Math.round(swing * 100)}% swing)`
            );
            rejectedSkuCount++;
            continue;
          }
          if (rounded !== item.price) {
            console.log(`[Price] ${item.id} ${item.name}: $${item.price} -> $${rounded}`);
            item.price = rounded;
            updatedSkuCount++;
          }
          item.lastUpdated = nowIso;
        }
      } catch (err) {
        console.warn(`[Prices] Batch ${i / batchSize + 1} skipped: ${err.message}`);
      }
      // Small delay to stay inside free-tier RPM limits
      if (i + batchSize < catalog.length) {
        await new Promise((r) => setTimeout(r, 2500));
      }
    }
    priceSyncSource = 'Gemini Google Search Grounding';
    catalogUpdatedAt = nowIso;
  } else if (!FX_ONLY) {
    console.log(
      '[Prices] GEMINI_API_KEY not set — FX synced automatically; add free-tier GEMINI_API_KEY to GitHub Secrets for daily 105-SKU web price discovery.'
    );
  }

  const nextMeta = {
    usdToInrRate: fxResult ? fxResult.rate : prevMeta.usdToInrRate || 93,
    fxSource: fxResult ? fxResult.source : prevMeta.fxSource || 'static-fallback',
    fxUpdatedAt: fxResult ? fxResult.updatedAt : prevMeta.fxUpdatedAt || nowIso,
    catalogUpdatedAt,
    catalogCount: catalog.length,
    priceSyncSource,
    priceSyncEnabled: Boolean(apiKey),
    lastAutoRunAt: nowIso,
    lastUpdatedSkuCount: updatedSkuCount,
    lastRejectedSkuCount: rejectedSkuCount,
  };

  if (DRY_RUN) {
    console.log('[DRY RUN] Would write pricing_meta.json:', JSON.stringify(nextMeta, null, 2));
    return;
  }

  if (updatedSkuCount > 0 || (!FX_ONLY && apiKey)) {
    fs.writeFileSync(CATALOG_PATH, JSON.stringify(catalog, null, 2) + '\n', 'utf8');
    syncSeedCatalogFile(catalog);
    syncCommunityBuildTotals(catalog);
    appendPriceHistorySnapshots(catalog, nowIso);
  }
  fs.writeFileSync(META_PATH, JSON.stringify(nextMeta, null, 2) + '\n', 'utf8');
  console.log(
    `[Done] FX=₹${nextMeta.usdToInrRate}/$ (${nextMeta.fxSource}) | Updated SKUs=${updatedSkuCount} | Rejected outliers=${rejectedSkuCount}`
  );
}

main().catch((err) => {
  console.error('[Updater failed]', err);
  process.exit(1);
});
