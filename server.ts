import express from 'express';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { GoogleGenAI } from '@google/genai';
import { INITIAL_PRODUCTS } from './src/data/seedCatalog.js';
import { validateBuildCompatibility } from './src/utils/compatibilityEngine.js';
import { detectProactiveSuggestions } from './src/utils/proactiveSuggestionsEngine.js';
import { processBulkImport, parseCsvToObjects } from './src/utils/bulkImportHelper.js';
import { calculateFutureProofScore } from './src/utils/futureProofEngine.js';
import { buildAssistantContextSummary, generateLocalAssistantReply } from './src/utils/aiAssistantEngine.js';
import { formatPrice, setLiveUsdToInrRate, USD_TO_INR_RATE, type CurrencyCode } from './src/utils/currency.js';
import {
  AiBuildPreferences,
  BuildSelection,
  CategoryType,
  LivePriceData,
  Product,
  SavedBuild,
  PriceAlert,
  CommunityBuild,
  ExplanationTone,
  FutureProofResult,
  PricingMeta,
} from './src/types.js';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '10mb' }));

// --- Gemini Client Initialization ---
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('GEMINI_API_KEY environment variable is missing.');
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

async function generateAiContentWithFallback(
  ai: GoogleGenAI,
  params: {
    contents: string;
    jsonOutput?: boolean;
    models?: string[];
  }
): Promise<string | null> {
  const modelsToTry = params.models || ['gemini-2.5-flash', 'gemini-3.6-flash'];
  const timeoutMs = process.env.VERCEL ? 5500 : 12000;

  for (const model of modelsToTry) {
    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model,
          contents: params.contents,
          config: params.jsonOutput ? { responseMimeType: 'application/json' } : undefined,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Gemini timeout after ${timeoutMs}ms`)), timeoutMs)
        ),
      ]);
      if (response && response.text) {
        return response.text;
      }
    } catch (err: any) {
      const msg = err?.message || String(err);
      const isQuota = err?.status === 429 || msg.includes('429') || msg.includes('quota') || msg.includes('RESOURCE_EXHAUSTED');
      if (isQuota) {
        console.warn(`[Gemini API 429 Quota Exceeded on ${model}] - trying next fallback model or local reasoning.`);
      } else {
        console.warn(`[Gemini API error on ${model}]:`, msg);
      }
    }
  }
  return null;
}

// --- In-Memory / File Database Management ---
const SEED_DATA_DIR = path.join(process.cwd(), 'data');
const DATA_DIR = process.env.VERCEL ? path.join(os.tmpdir(), 'rigforge-data') : SEED_DATA_DIR;

function ensureWritableDir(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch (err) {
    console.error('Error creating data directory:', err);
  }
}

function readJsonStore<T>(filename: string, fallback: T): T {
  const writablePath = path.join(DATA_DIR, filename);
  const seedPath = path.join(SEED_DATA_DIR, filename);

  for (const candidate of [writablePath, seedPath]) {
    try {
      if (fs.existsSync(candidate)) {
        return JSON.parse(fs.readFileSync(candidate, 'utf-8')) as T;
      }
    } catch (err) {
      console.error(`Error loading ${filename} from ${candidate}:`, err);
    }
  }
  return fallback;
}

function writeJsonStore<T>(filename: string, data: T): void {
  try {
    ensureWritableDir();
    fs.writeFileSync(path.join(DATA_DIR, filename), JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error(`Error saving ${filename}:`, err);
  }
}

function loadCommunityBuilds(): CommunityBuild[] {
  return readJsonStore<CommunityBuild[]>('community_builds.json', []);
}

function saveCommunityBuilds(builds: CommunityBuild[]): void {
  writeJsonStore('community_builds.json', builds);
}

function loadCatalog(): Product[] {
  const loaded = readJsonStore<Product[] | null>('catalog.json', null);
  if (loaded) return loaded;
  saveCatalog(INITIAL_PRODUCTS);
  return INITIAL_PRODUCTS;
}

function saveCatalog(products: Product[]): void {
  writeJsonStore('catalog.json', products);
}

function loadSavedBuilds(): SavedBuild[] {
  return readJsonStore<SavedBuild[]>('saved_builds.json', []);
}

function saveBuilds(builds: SavedBuild[]): void {
  writeJsonStore('saved_builds.json', builds);
}

function loadPriceAlerts(): PriceAlert[] {
  return readJsonStore<PriceAlert[]>('price_alerts.json', []);
}

function savePriceAlerts(alerts: PriceAlert[]): void {
  writeJsonStore('price_alerts.json', alerts);
}

const FX_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

function loadPricingMeta(): PricingMeta {
  const fallback: PricingMeta = {
    usdToInrRate: USD_TO_INR_RATE,
    fxSource: 'default-baseline',
    fxUpdatedAt: new Date().toISOString(),
    catalogUpdatedAt: '2026-12-20T12:00:00Z',
    catalogCount: INITIAL_PRODUCTS.length,
    priceSyncSource: 'Curated market baseline',
    priceSyncEnabled: Boolean(process.env.GEMINI_API_KEY),
  };
  return readJsonStore<PricingMeta>('pricing_meta.json', fallback);
}

function savePricingMeta(meta: PricingMeta): void {
  writeJsonStore('pricing_meta.json', meta);
}

async function fetchLiveFxRate(): Promise<{ rate: number; source: string; updatedAt: string }> {
  const providers: { name: string; run: () => Promise<{ rate: number; source: string; updatedAt: string }> }[] = [
    {
      name: 'open.er-api.com',
      run: async () => {
        const res = await fetch('https://open.er-api.com/v6/latest/USD', {
          headers: { 'User-Agent': 'RigForge-AI/1.0' },
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const d = (await res.json()) as any;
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
        const res = await fetch('https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR', {
          headers: { 'User-Agent': 'RigForge-AI/1.0' },
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const d = (await res.json()) as any;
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
        const res = await fetch('https://api.coinbase.com/v2/exchange-rates?currency=USD', {
          headers: { 'User-Agent': 'RigForge-AI/1.0' },
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const d = (await res.json()) as any;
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

  const errs: string[] = [];
  for (const p of providers) {
    try {
      return await p.run();
    } catch (err: any) {
      errs.push(`${p.name}: ${err?.message || err}`);
    }
  }
  throw new Error(`All FX providers failed (${errs.join('; ')})`);
}

async function getOrRefreshPricingMeta(force = false): Promise<PricingMeta> {
  const catalog = loadCatalog();
  let meta = loadPricingMeta();
  const ageMs = Date.now() - (Date.parse(meta.lastAutoRunAt || meta.fxUpdatedAt || '') || 0);
  const shouldRefresh = force || !meta.usdToInrRate || ageMs > FX_CACHE_TTL_MS;

  if (shouldRefresh) {
    try {
      const fx = await fetchLiveFxRate();
      meta = {
        ...meta,
        usdToInrRate: fx.rate,
        fxSource: fx.source,
        fxUpdatedAt: fx.updatedAt,
        lastAutoRunAt: new Date().toISOString(),
      };
      savePricingMeta(meta);
    } catch (err: any) {
      console.warn('[Pricing FX refresh fallback]:', err?.message || err);
    }
  }

  setLiveUsdToInrRate(meta.usdToInrRate || USD_TO_INR_RATE);
  return {
    ...meta,
    catalogCount: catalog.length,
    catalogUpdatedAt: catalog[0]?.lastUpdated || meta.catalogUpdatedAt,
    priceSyncEnabled: Boolean(meta.priceSyncEnabled || process.env.GEMINI_API_KEY),
  };
}

// Global state cache
let productsStore: Product[] = loadCatalog();
let savedBuildsStore: SavedBuild[] = loadSavedBuilds();

// --- Live Price Comparison Function (Stub) ---
/**
 * fetchLivePrice(productId)
 * Integration point for real price-comparison API (e.g. licensed pricing/retailer API).
 * Stubbed with realistic multi-retailer mock data for now.
 */
export async function fetchLivePrice(productId: string, region: 'IN' | 'US' = 'IN'): Promise<LivePriceData> {
  const catalog = loadCatalog();
  const product = catalog.find((p) => p.id === productId);
  const basePrice = product ? product.price : 100;
  const productName = product ? product.name : 'Unknown Product';
  const q = encodeURIComponent(productName);

  if (region === 'IN') {
    return {
      productId,
      productName,
      bestPrice: basePrice,
      retailers: [
        {
          name: 'MDComputers',
          price: basePrice,
          inStock: true,
          url: `https://mdcomputers.in/?route=product/search&search=${q}`,
          shipping: 'Pan-India Express Delivery',
        },
        {
          name: 'Vedant Computers',
          price: Math.round(basePrice * 1.01),
          inStock: true,
          url: `https://www.vedantcomputers.com/index.php?route=product/search&search=${q}`,
          shipping: 'Free Shipping on Orders ₹5,000+',
        },
        {
          name: 'PrimeABGB',
          price: Math.round(basePrice * 1.02),
          inStock: true,
          url: `https://www.primeabgb.com/?post_type=product&s=${q}`,
          shipping: 'Mumbai Dispatch · GST Invoice',
        },
        {
          name: 'Amazon.in',
          price: Math.round(basePrice * 1.04),
          inStock: true,
          url: `https://www.amazon.in/s?k=${q}`,
          shipping: 'Prime Delivery Available',
        },
      ],
      lastChecked: new Date().toISOString(),
      catalogLastUpdated: product?.lastUpdated,
      isEstimated: true,
    };
  }

  return {
    productId,
    productName,
    bestPrice: basePrice,
    retailers: [
      {
        name: 'Amazon',
        price: basePrice,
        inStock: true,
        url: `https://www.amazon.com/s?k=${q}`,
        shipping: 'Free Prime Shipping',
      },
      {
        name: 'Newegg',
        price: Math.round(basePrice * 1.02),
        inStock: true,
        url: `https://www.newegg.com/p/pl?d=${q}`,
        shipping: 'Standard Free Shipping',
      },
      {
        name: 'Best Buy',
        price: Math.round(basePrice * 1.05),
        inStock: true,
        url: `https://www.bestbuy.com/site/searchpage.jsp?st=${q}`,
        shipping: 'Store Pickup or Free Shipping',
      },
    ],
    lastChecked: new Date().toISOString(),
    catalogLastUpdated: product?.lastUpdated,
    isEstimated: true,
  };
}

// --- REST API ENDPOINTS ---

// 0. Live FX & Catalog Pricing Sync Status
app.get('/api/pricing/status', async (_req, res) => {
  try {
    const meta = await getOrRefreshPricingMeta(false);
    res.json(meta);
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to read pricing status' });
  }
});

app.post('/api/pricing/refresh', async (_req, res) => {
  try {
    const meta = await getOrRefreshPricingMeta(true);
    res.json({ success: true, pricingMeta: meta, catalog: loadCatalog() });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to refresh pricing rate' });
  }
});

// 1. Get Products (Filterable)
app.get('/api/products', (req, res) => {
  let list = loadCatalog();
  const { category, brand, search, socket, ramType, formFactor, maxPrice } = req.query;

  if (category && typeof category === 'string') {
    list = list.filter((p) => p.category === category);
  }
  if (brand && typeof brand === 'string' && brand !== 'all') {
    list = list.filter((p) => p.brand.toLowerCase() === brand.toLowerCase());
  }
  if (search && typeof search === 'string') {
    const q = search.toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }
  if (socket && typeof socket === 'string' && socket !== 'all') {
    list = list.filter((p) => 'socket' in p && p.socket.toLowerCase() === socket.toLowerCase());
  }
  if (ramType && typeof ramType === 'string' && ramType !== 'all') {
    list = list.filter((p) => 'ramType' in p && p.ramType === ramType);
  }
  if (formFactor && typeof formFactor === 'string' && formFactor !== 'all') {
    list = list.filter((p) => {
      if ('formFactor' in p) return p.formFactor === formFactor;
      if ('supportedFormFactors' in p) return p.supportedFormFactors.includes(formFactor as any);
      return true;
    });
  }
  if (maxPrice && !isNaN(Number(maxPrice))) {
    list = list.filter((p) => p.price <= Number(maxPrice));
  }

  res.json(list);
});

// 2. Get Single Product
app.get('/api/products/:id', (req, res) => {
  const catalog = loadCatalog();
  const product = catalog.find((p) => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  res.json(product);
});

// 3. Live Price Comparison Stub API
app.get('/api/products/live-price/:id', async (req, res) => {
  try {
    const region = req.query.region === 'US' ? 'US' : 'IN';
    const data = await fetchLivePrice(req.params.id, region);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to fetch live price' });
  }
});

// 4. Admin Add Product
app.post('/api/products', (req, res) => {
  const newProduct: Product = req.body;
  if (!newProduct.id || !newProduct.name || !newProduct.category || !newProduct.price) {
    return res.status(400).json({ error: 'Missing required product fields' });
  }

  newProduct.lastUpdated = new Date().toISOString();
  newProduct.estimated = false;

  const catalog = loadCatalog();
  const existingIdx = catalog.findIndex((p) => p.id === newProduct.id);
  if (existingIdx >= 0) {
    catalog[existingIdx] = newProduct;
  } else {
    catalog.push(newProduct);
  }

  saveCatalog(catalog);
  productsStore = catalog;
  res.status(201).json(newProduct);
});

// 5. Admin Edit Product
app.put('/api/products/:id', (req, res) => {
  const catalog = loadCatalog();
  const idx = catalog.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const updated = {
    ...catalog[idx],
    ...req.body,
    lastUpdated: new Date().toISOString(),
  };

  catalog[idx] = updated;
  saveCatalog(catalog);
  productsStore = catalog;
  res.json(updated);
});

// 6. Admin Delete Product
app.delete('/api/products/:id', (req, res) => {
  let catalog = loadCatalog();
  catalog = catalog.filter((p) => p.id !== req.params.id);
  saveCatalog(catalog);
  productsStore = catalog;
  res.json({ success: true });
});

// 7. Admin Bulk Import (JSON or CSV)
app.post('/api/products/bulk-import', (req, res) => {
  let itemsToImport: any[] = [];

  if (typeof req.body === 'string') {
    // CSV or raw JSON string
    const trimmed = req.body.trim();
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        itemsToImport = Array.isArray(parsed) ? parsed : [parsed];
      } catch (e: any) {
        return res.status(400).json({ error: `Invalid JSON format: ${e.message}` });
      }
    } else {
      itemsToImport = parseCsvToObjects(trimmed);
    }
  } else if (Array.isArray(req.body)) {
    itemsToImport = req.body;
  } else if (req.body && typeof req.body === 'object' && Array.isArray(req.body.items)) {
    itemsToImport = req.body.items;
  } else if (req.body && typeof req.body === 'object' && typeof req.body.csvText === 'string') {
    const trimmed = req.body.csvText.trim();
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        itemsToImport = Array.isArray(parsed) ? parsed : [parsed];
      } catch (e: any) {
        return res.status(400).json({ error: `Invalid JSON format: ${e.message}` });
      }
    } else {
      itemsToImport = parseCsvToObjects(trimmed);
    }
  } else {
    return res.status(400).json({ error: 'Expected an array of products or CSV/JSON text content' });
  }

  const currentCatalog = loadCatalog();
  const { updatedCatalog, report } = processBulkImport(itemsToImport, currentCatalog);

  saveCatalog(updatedCatalog);
  productsStore = updatedCatalog;

  res.json({
    success: true,
    report,
    totalProductsInCatalog: updatedCatalog.length,
  });
});

// 8. Deterministic Compatibility Validation
app.post('/api/compatibility/validate', (req, res) => {
  const selections: Record<CategoryType, string> = req.body.selections || {};
  const primaryUseCases: string[] = req.body.primaryUseCases || [];
  const catalog = loadCatalog();
  const catalogMap = new Map(catalog.map((p) => [p.id, p]));

  const build: BuildSelection = {};
  for (const [cat, id] of Object.entries(selections)) {
    if (id) {
      const p = catalogMap.get(id as string);
      if (p) build[cat as CategoryType] = p as any;
    }
  }

  const report = validateBuildCompatibility(build);
  const proactiveSuggestions = detectProactiveSuggestions(build, primaryUseCases);

  res.json({
    ...report,
    proactiveSuggestions,
  });
});

// 9. AI Explain Build
app.post('/api/ai/explain-build', async (req, res) => {
  try {
    const { selections, compatibilityReport, tone = 'beginner' } = req.body;
    const catalog = loadCatalog();
    const catalogMap = new Map(catalog.map((p) => [p.id, p]));

    const buildList = Object.entries(selections || {})
      .map(([cat, id]) => {
        const p = catalogMap.get(id as string);
        return p ? `${cat.toUpperCase()}: ${p.name} ($${p.price})` : null;
      })
      .filter(Boolean);

    const isBeginner = tone === 'beginner';

    const prompt = `
You are an expert PC building guide speaking in ${isBeginner ? 'BEGINNER MODE (Use plain-language relatable analogies like RAM = desk space, VRAM = canvas size, CPU = kitchen workers, PSU = breaker box; avoid raw technical jargon without clear everyday comparisons)' : 'ENTHUSIAST MODE (Use precise technical specifications, actual timings, bandwidth figures, PCIe generation specs, phase counts, and wattage overhead calculations)'}.

Here is the selected PC build:
${buildList.join('\n')}

Deterministic Compatibility Status:
Compatible: ${compatibilityReport?.isCompatible ? 'YES' : 'NO'}
Issues flagged: ${JSON.stringify(compatibilityReport?.issues || [])}
Estimated Load Wattage: ${compatibilityReport?.metrics?.estimatedSystemWattage || 'N/A'}W
Recommended PSU: ${compatibilityReport?.metrics?.recommendedPsuWattage || 'N/A'}W
Total Cost: $${compatibilityReport?.metrics?.totalPrice || 0}

Please provide a structured response in valid JSON with these fields:
1. "overview": A 2-3 sentence summary of what this build is capable of.
2. "whyItWorks": A bulleted array of 3-4 explanations matching ${tone} mode of how key components (CPU + GPU, RAM + Mobo, PSU) complement each other.
3. "issueExplanations": An array of advice matching ${tone} mode for any warnings or blocker issues (empty array if perfectly compatible).
4. "assemblyGuide": An array of 6 step-by-step numbered tips tailored specifically to this build.

Respond ONLY with JSON without markdown formatting.
`;

    const fallbackResponse = {
      overview: `This custom build features current-generation components capable of outstanding gaming and productivity performance.`,
      whyItWorks: [
        'The CPU and GPU combination offers high frame rates with excellent energy efficiency.',
        'Selected RAM capacity and motherboard bandwidth ensure smooth multitasking.',
        'Power supply and cooling capacity cover system requirements cleanly.',
      ],
      issueExplanations: compatibilityReport?.issues?.map((i: any) => i.description) || [],
      assemblyGuide: [
        'Unbox motherboard and open CPU socket latch.',
        'Align CPU golden triangle marker and gently place in socket.',
        'Install RAM modules in DIMM slots until you hear a solid click.',
        'Mount M.2 SSD and CPU cooler with thermal paste.',
        'Secure motherboard into case standoffs and connect power supply cables.',
        'Insert GPU into top PCIe slot and connect 8-pin/16-pin power.',
      ],
    };

    const ai = getGeminiClient();
    if (ai) {
      const text = await generateAiContentWithFallback(ai, { contents: prompt, jsonOutput: true });
      if (text) {
        try {
          const parsed = JSON.parse(text);
          return res.json(parsed);
        } catch (e) {
          console.warn('Failed to parse AI explain JSON, using fallback response');
        }
      }
    }

    return res.json(fallbackResponse);
  } catch (err: any) {
    console.error('AI Explain error:', err);
    res.status(500).json({ error: 'Failed to generate AI explanation' });
  }
});

// 10. AI Budget & Use Case Recommendation Endpoint
const USE_CASE_MAP: Record<
  string,
  {
    name: string;
    minBudget: number;
    gpuDemand: number;
    cpuDemand: number;
    minRamGb: number;
    minVramGb: number;
    needFastNvme: boolean;
  }
> = {
  gaming_1080p: {
    name: 'Gaming (1080p)',
    minBudget: 850,
    gpuDemand: 35,
    cpuDemand: 25,
    minRamGb: 16,
    minVramGb: 8,
    needFastNvme: false,
  },
  gaming_1440p_4k: {
    name: 'Gaming (1440p/4K, high-end)',
    minBudget: 1400,
    gpuDemand: 48,
    cpuDemand: 25,
    minRamGb: 32,
    minVramGb: 12,
    needFastNvme: false,
  },
  video_editing: {
    name: 'Video Editing',
    minBudget: 1350,
    gpuDemand: 30,
    cpuDemand: 35,
    minRamGb: 32,
    minVramGb: 12,
    needFastNvme: true,
  },
  streaming: {
    name: 'Streaming / Content Creation',
    minBudget: 1250,
    gpuDemand: 35,
    cpuDemand: 30,
    minRamGb: 32,
    minVramGb: 12,
    needFastNvme: false,
  },
  rendering_3d: {
    name: '3D Rendering / CAD / Engineering',
    minBudget: 1550,
    gpuDemand: 42,
    cpuDemand: 35,
    minRamGb: 32,
    minVramGb: 12,
    needFastNvme: true,
  },
  music_production: {
    name: 'Music Production',
    minBudget: 1050,
    gpuDemand: 15,
    cpuDemand: 40,
    minRamGb: 32,
    minVramGb: 4,
    needFastNvme: true,
  },
  graphic_design: {
    name: 'Graphic Design / Digital Art',
    minBudget: 1000,
    gpuDemand: 25,
    cpuDemand: 30,
    minRamGb: 32,
    minVramGb: 8,
    needFastNvme: true,
  },
  programming: {
    name: 'Programming / Software Development',
    minBudget: 1050,
    gpuDemand: 15,
    cpuDemand: 40,
    minRamGb: 32,
    minVramGb: 4,
    needFastNvme: true,
  },
  data_science: {
    name: 'Data Science / Machine Learning',
    minBudget: 1650,
    gpuDemand: 48,
    cpuDemand: 30,
    minRamGb: 32,
    minVramGb: 12,
    needFastNvme: true,
  },
  virtualization: {
    name: 'Virtualization / Home Server / NAS',
    minBudget: 1150,
    gpuDemand: 15,
    cpuDemand: 45,
    minRamGb: 32,
    minVramGb: 4,
    needFastNvme: true,
  },
  general_use: {
    name: 'General Use / Web Browsing / Office',
    minBudget: 800,
    gpuDemand: 15,
    cpuDemand: 20,
    minRamGb: 16,
    minVramGb: 4,
    needFastNvme: false,
  },
  student: {
    name: 'Student / School Work',
    minBudget: 800,
    gpuDemand: 15,
    cpuDemand: 20,
    minRamGb: 16,
    minVramGb: 4,
    needFastNvme: false,
  },
  htpc: {
    name: 'Home Theater / Media Center (HTPC)',
    minBudget: 850,
    gpuDemand: 15,
    cpuDemand: 20,
    minRamGb: 16,
    minVramGb: 4,
    needFastNvme: false,
  },
  emulation: {
    name: 'Emulation / Retro Gaming',
    minBudget: 950,
    gpuDemand: 25,
    cpuDemand: 40,
    minRamGb: 16,
    minVramGb: 8,
    needFastNvme: false,
  },
  compact_silent: {
    name: 'Silent / Low-Power / Compact Build',
    minBudget: 1000,
    gpuDemand: 25,
    cpuDemand: 25,
    minRamGb: 16,
    minVramGb: 6,
    needFastNvme: false,
  },
};

app.post('/api/ai/recommend-build', async (req, res) => {
  try {
    const {
      budget,
      primaryUseCases: rawUseCases,
      useCase: fallbackUseCase,
      brandPreference,
      ignoreBudgetWarning,
      currency = 'INR',
    } = req.body;
    const displayCurrency: CurrencyCode = currency === 'USD' ? 'USD' : 'INR';

    const budgetVal = Number(budget) || 1500;
    const primaryUseCases: string[] =
      Array.isArray(rawUseCases) && rawUseCases.length > 0
        ? rawUseCases
        : fallbackUseCase
        ? [fallbackUseCase]
        : ['gaming_1440p_4k'];

    const catalog = loadCatalog();

    const selectedUseCaseDefs = primaryUseCases.map(
      (id) =>
        USE_CASE_MAP[id] || {
          name: id,
          minBudget: 600,
          gpuDemand: 25,
          cpuDemand: 25,
          minRamGb: 16,
          minVramGb: 8,
          needFastNvme: false,
        }
    );

    const highestSingleMinBudget = Math.max(...selectedUseCaseDefs.map((d) => d.minBudget));
    const heavyDemandCount = selectedUseCaseDefs.filter((d) => d.minBudget >= 1100).length;
    const combinedMinBudget =
      highestSingleMinBudget + (heavyDemandCount > 1 ? (heavyDemandCount - 1) * 200 : 0);

    // Budget Feasibility Check
    if (budgetVal < combinedMinBudget && !ignoreBudgetWarning) {
      const selectedNamesStr = selectedUseCaseDefs.map((d) => d.name).join(', ');
      return res.json({
        budgetWarning: {
          isTooLow: true,
          minRecommendedBudget: combinedMinBudget,
          message: `Your target budget of ${formatPrice(budgetVal, displayCurrency)} is too low for the combined demands of: ${selectedNamesStr}. To avoid severe performance bottlenecks, we recommend a budget of at least ${formatPrice(combinedMinBudget, displayCurrency)} or deselecting high-end workstation use cases.`,
        },
      });
    }

    const maxGpuDemand = Math.max(...selectedUseCaseDefs.map((d) => d.gpuDemand));
    const maxCpuDemand = Math.max(...selectedUseCaseDefs.map((d) => d.cpuDemand));
    const maxRamGb = Math.max(...selectedUseCaseDefs.map((d) => d.minRamGb));
    const maxVramGb = Math.max(...selectedUseCaseDefs.map((d) => d.minVramGb));
    const needFastNvme = selectedUseCaseDefs.some((d) => d.needFastNvme);

    const isGamingHeavy =
      primaryUseCases.some((u) => u.startsWith('gaming_')) &&
      !primaryUseCases.some((u) =>
        ['video_editing', 'rendering_3d', 'virtualization', 'data_science', 'music_production'].includes(u)
      );

    // Component Catalog Pools
    const cpus = catalog.filter((p) => p.category === 'cpu') as any[];
    const mobos = catalog.filter((p) => p.category === 'motherboard') as any[];
    const rams = catalog.filter((p) => p.category === 'ram') as any[];
    const gpus = catalog.filter((p) => p.category === 'gpu') as any[];
    const storages = catalog.filter((p) => p.category === 'storage') as any[];
    const psus = catalog.filter((p) => p.category === 'psu') as any[];
    const cases = catalog.filter((p) => p.category === 'case') as any[];
    const coolers = catalog.filter((p) => p.category === 'cooler') as any[];

    // Rank CPUs by workload suitability (avoid overpaying for high-core workstation CPUs on gaming-only builds)
    const scoreCpu = (cpu: any): number => {
      const name = String(cpu.name || '').toLowerCase();
      const cores = Number(cpu.cores || 6);
      const boost = Number(cpu.boostClockGhz || 4.0);
      const isX3d = name.includes('x3d');

      if (isGamingHeavy) {
        // Gaming prioritizes 6-8+ fast cores, X3D cache, and strong single-core boost
        const coreBonus = Math.min(cores, 12) * 8;
        const lowCorePenalty = cores < 6 ? -85 : 0;
        const x3dBonus = isX3d ? 55 : 0;
        const socketBonus = cpu.socket === 'AM5' ? 14 : cpu.socket === 'LGA1851' ? 8 : 0;
        const pricePenalty = cpu.price * 0.08;
        return boost * 18 + coreBonus + x3dBonus + socketBonus + lowCorePenalty - pricePenalty;
      }

      // Productivity / creator / mixed workloads reward core count + boost clock
      const coreScore = Math.min(cores, 24) * 7.5;
      const lowCorePenalty = cores < 6 ? -90 : 0;
      return boost * 12 + coreScore + (isX3d ? 10 : 0) + lowCorePenalty - cpu.price * 0.05;
    };

    const scoreGpu = (gpu: any): number => {
      const vram = Number(gpu.vramGb || 8);
      const vramBonus = vram >= maxVramGb ? 30 : (vram - maxVramGb) * 8;
      // Use sub-linear price scaling so flagship GPUs don't force an underpowered CPU bottleneck
      return Math.sqrt(Math.max(gpu.price, 1)) * 6.5 + vramBonus;
    };

    let filteredCpus = [...cpus];
    if (brandPreference === 'amd') {
      const amdCpus = filteredCpus.filter((c) => c.brand === 'AMD');
      if (amdCpus.length > 0) filteredCpus = amdCpus;
    } else if (brandPreference === 'intel') {
      const intelCpus = filteredCpus.filter((c) => c.brand === 'Intel');
      if (intelCpus.length > 0) filteredCpus = intelCpus;
    }

    let filteredGpus = [...gpus];
    if (brandPreference === 'nvidia') {
      const nvGpus = filteredGpus.filter((g) => g.brand === 'NVIDIA');
      if (nvGpus.length > 0) filteredGpus = nvGpus;
    } else if (brandPreference === 'amd') {
      const amdGpus = filteredGpus.filter((g) => g.brand === 'AMD');
      if (amdGpus.length > 0) filteredGpus = amdGpus;
    }

    // Cap CPU share reasonably so gaming builds don't overspend on CPU + expensive motherboard
    const maxCpuShare = isGamingHeavy ? 0.21 : Math.min(0.32, Math.max(0.2, maxCpuDemand / 100));
    const maxGpuShare = Math.max(0.24, maxGpuDemand / 100);

    const pickSupportForPlatform = (cpu: any, gpu: any) => {
      // Pick best-value compatible motherboard
      const compatMobos = mobos
        .filter((m) => m.socket === cpu.socket)
        .sort((a, b) => a.price - b.price);
      const mobo = compatMobos[0] || mobos[0];

      // Pick compatible RAM meeting minRamGb, preferring cheapest valid kit
      const compatRams = rams.filter((r) => r.ramType === mobo?.ramType);
      const validRams = compatRams
        .filter((r) => r.capacityGb >= maxRamGb)
        .sort((a, b) => a.price - b.price);
      const ram =
        validRams[0] ||
        [...compatRams].sort((a, b) => b.capacityGb - a.capacityGb || a.price - b.price)[0] ||
        rams[0];

      // Pick storage matching workload
      const sortedStorages = [...storages].sort((a, b) => a.price - b.price);
      const storage = needFastNvme
        ? sortedStorages.find((s) => s.capacityGb >= 1000 && (s.readSpeedMbps || 0) >= 6000) ||
          sortedStorages.find((s) => s.capacityGb >= 1000) ||
          sortedStorages[0]
        : sortedStorages.find((s) => s.capacityGb >= 1000) || sortedStorages[0];

      // Pick cooler compatible with CPU socket & TDP
      const compatCoolers = coolers
        .filter((c) =>
          c.supportedSockets?.some((s: string) => s.toLowerCase() === String(cpu.socket).toLowerCase())
        )
        .sort((a, b) => a.price - b.price);
      const adequateCoolers = compatCoolers.filter((c) => (c.maxTdpWatts || 150) >= (cpu.tdpWatts || 65));
      const cooler = adequateCoolers[0] || compatCoolers[0] || coolers[0];

      // Pick case fitting motherboard form factor, GPU length, and cooler height
      const compatCases = cases
        .filter((cs) => {
          const formOk = !mobo || cs.supportedFormFactors?.includes(mobo.formFactor);
          const gpuOk = !gpu || (cs.maxGpuLengthMm || 350) >= (gpu.lengthMm || 250);
          const coolerOk =
            !cooler ||
            cooler.coolerType !== 'Air' ||
            (cs.maxCpuCoolerHeightMm || 165) >= (cooler.heightOrRadiatorMm || 155);
          return formOk && gpuOk && coolerOk;
        })
        .sort((a, b) => a.price - b.price);
      const pcCase = compatCases[0] || [...cases].sort((a, b) => a.price - b.price)[0];

      // Pick PSU with headroom
      const reqWattage = (cpu.tdpWatts || 100) + (gpu.tdpWatts || 200) + 180;
      const compatPsus = psus
        .filter((p) => p.wattage >= Math.max(reqWattage, gpu.recommendedPsuWattage || 500))
        .sort((a, b) => a.price - b.price);
      const psu = compatPsus[0] || [...psus].sort((a, b) => b.wattage - a.wattage)[0];

      const totalPrice =
        (cpu?.price || 0) +
        (mobo?.price || 0) +
        (ram?.price || 0) +
        (gpu?.price || 0) +
        (storage?.price || 0) +
        (psu?.price || 0) +
        (pcCase?.price || 0) +
        (cooler?.price || 0);

      return { cpu, mobo, ram, gpu, storage, psu, pcCase, cooler, totalPrice };
    };

    // Evaluate all (CPU, GPU) pairs that stay within target budget (or closest if budget is tight)
    const candidates: ReturnType<typeof pickSupportForPlatform>[] = [];
    for (const cpu of filteredCpus) {
      if (cpu.price > budgetVal * Math.max(maxCpuShare, 0.25) && filteredCpus.length > 1) {
        // Still allow evaluating if nothing cheaper fits, handled via fallback below
      }
      for (const gpu of filteredGpus) {
        candidates.push(pickSupportForPlatform(cpu, gpu));
      }
    }

    const withinBudget = candidates.filter((c) => {
      if (c.totalPrice > budgetVal) return false;
      const report = validateBuildCompatibility({
        cpu: c.cpu,
        motherboard: c.mobo,
        ram: c.ram,
        gpu: c.gpu,
        storage: c.storage,
        psu: c.psu,
        case: c.pcCase,
        cooler: c.cooler,
      });
      return report.isCompatible;
    });
    const budgetCompatibleFallback =
      withinBudget.length > 0
        ? withinBudget
        : candidates.filter((c) => c.totalPrice <= budgetVal);
    const balancedPool =
      budgetVal >= 1200
        ? budgetCompatibleFallback.filter((c) => (c.cpu.cores || 0) >= 6 && c.gpu.price / Math.max(c.cpu.price, 1) <= 4.2)
        : budgetCompatibleFallback;
    const pool =
      balancedPool.length > 0
        ? balancedPool
        : budgetCompatibleFallback.length > 0
        ? budgetCompatibleFallback
        : [...candidates].sort((a, b) => a.totalPrice - b.totalPrice).slice(0, 5);

    const scoreCandidate = (c: ReturnType<typeof pickSupportForPlatform>): number => {
      const cpuWithinCap = c.cpu.price <= budgetVal * maxCpuShare ? 20 : -20;
      const gpuWithinCap = c.gpu.price <= budgetVal * (maxGpuShare + 0.08) ? 10 : 0;
      const balanceRatio = c.gpu.price / Math.max(c.cpu.price, 1);
      const balancePenalty =
        isGamingHeavy && balanceRatio > 3.8
          ? -(balanceRatio - 3.8) * 35
          : !isGamingHeavy && balanceRatio > 3.2
          ? -(balanceRatio - 3.2) * 35
          : 0;
      const budgetUtilization =
        c.totalPrice <= budgetVal ? (c.totalPrice / budgetVal) * 28 : -(c.totalPrice - budgetVal) * 0.5;
      const cpuWeight = isGamingHeavy ? 1.05 : 1.3;
      const gpuWeight = isGamingHeavy ? 1.15 : 0.95;

      return (
        scoreCpu(c.cpu) * cpuWeight +
        scoreGpu(c.gpu) * gpuWeight +
        cpuWithinCap +
        gpuWithinCap +
        balancePenalty +
        budgetUtilization
      );
    };

    pool.sort((a, b) => scoreCandidate(b) - scoreCandidate(a));
    const best = pool[0] || pickSupportForPlatform(cpus[0], gpus[0]);

    const selectedCpu = best.cpu;
    const selectedMobo = best.mobo;
    const selectedRam = best.ram;
    const selectedGpu = best.gpu;
    const selectedStorage = best.storage;
    const selectedPsu = best.psu;
    const selectedCase = best.pcCase;
    const selectedCooler = best.cooler;

    const recommendedSelections: Record<string, string> = {
      cpu: selectedCpu.id,
      motherboard: selectedMobo.id,
      ram: selectedRam.id,
      gpu: selectedGpu.id,
      storage: selectedStorage.id,
      psu: selectedPsu.id,
      case: selectedCase.id,
      cooler: selectedCooler.id,
    };

    const selectedNames = selectedUseCaseDefs.map((d) => d.name).join(', ');

    const prompt = `
User Target Budget: $${budgetVal}
Selected Primary Use Cases: ${selectedNames}
Brand Preference: ${brandPreference || 'any'}

Selected Components:
- CPU: ${selectedCpu.name} ($${selectedCpu.price})
- Motherboard: ${selectedMobo.name} ($${selectedMobo.price})
- RAM: ${selectedRam.capacityGb}GB ${selectedRam.ramType} ($${selectedRam.price})
- GPU: ${selectedGpu.name} ($${selectedGpu.price})
- Storage: ${selectedStorage.name} ($${selectedStorage.price})
- Power Supply: ${selectedPsu.name} ($${selectedPsu.price})
- Case: ${selectedCase.name} ($${selectedCase.price})
- Cooler: ${selectedCooler.name} ($${selectedCooler.price})

Write a beginner-friendly breakdown explaining how this exact component combination intelligently satisfies ALL selected use cases (${selectedNames}) for a $${budgetVal} budget.

IMPORTANT INSTRUCTIONS:
1. In the "componentHighlights" object, EXPLICITLY state which selected use case(s) drove each component choice (e.g., "We prioritized the graphics card for your ${selectedUseCaseDefs[0]?.name} selection while equipping ${selectedRam.capacityGb}GB RAM to handle ${selectedUseCaseDefs[1]?.name || 'heavy multitasking'}").
2. Keep explanation text clear, conversational, and direct.

Return valid JSON with keys:
1. "title": Catchy title reflecting the selected use cases and budget.
2. "reasoning": 2-3 sentences explaining how the budget was allocated across your selected workloads.
3. "componentHighlights": Object with keys "cpu", "gpu", "ram", "storage" mapping to 1 sentence explaining which selected use case(s) drove that part choice.

Respond ONLY with valid JSON.
`;

    const ai = getGeminiClient();
    const formattedBudget = formatPrice(budgetVal, displayCurrency);
    let aiExplanation = {
      title: `${selectedUseCaseDefs[0]?.name || 'Custom'} Blended Build (${formattedBudget})`,
      reasoning: `To satisfy your combined ${selectedNames} workloads within a ${formattedBudget} budget, we balanced GPU graphics rendering power with a fast multi-core CPU and ${selectedRam.capacityGb}GB RAM.`,
      componentHighlights: {
        cpu: `Selected ${selectedCpu.name} to deliver responsive single-core and multi-threaded performance for ${selectedNames}.`,
        gpu: `${selectedGpu.name} delivers high graphical throughput and VRAM allocation tailored for your ${selectedNames} requirements.`,
        ram: `Equipped ${selectedRam.capacityGb}GB of ${selectedRam.ramType} RAM to handle memory-intensive demands across your selected use cases without slowdowns.`,
        storage: `Fast NVMe SSD storage ensures rapid file access, fast boot times, and smooth timeline loading.`,
      },
    };

    if (ai) {
      const text = await generateAiContentWithFallback(ai, { contents: prompt, jsonOutput: true });
      if (text) {
        try {
          aiExplanation = JSON.parse(text);
        } catch (e) {
          console.warn('Failed to parse AI recommendation JSON, using local explanation');
        }
      }
    }

    res.json({
      selections: recommendedSelections,
      explanation: aiExplanation,
      primaryUseCases,
    });
  } catch (err: any) {
    console.error('AI Recommend build error:', err);
    res.status(500).json({ error: 'Failed to generate build recommendation' });
  }
});

// 11. AI Free-Text & Calibrated Chat Endpoint
app.post('/api/ai/chat', async (req, res) => {
  try {
    const {
      messages,
      question,
      selections,
      primaryUseCases,
      tone = 'beginner',
      currency = 'INR',
    } = req.body as {
      messages?: { sender: string; text: string }[];
      question?: string;
      selections?: Record<string, string>;
      primaryUseCases?: string[];
      tone?: ExplanationTone;
      currency?: CurrencyCode;
    };
    const catalog = loadCatalog();
    const catalogMap = new Map(catalog.map((p) => [p.id, p]));

    const buildSelection: BuildSelection = {};
    Object.entries(selections || {}).forEach(([cat, id]) => {
      const p = catalogMap.get(id as string);
      if (p) buildSelection[cat as CategoryType] = p;
    });

    const useCasesStr =
      Array.isArray(primaryUseCases) && primaryUseCases.length > 0
        ? primaryUseCases.join(', ')
        : 'General PC Building & Gaming';

    const latestUserMessage =
      question || (Array.isArray(messages) && messages.length > 0 ? messages[messages.length - 1]?.text : '') || '';

    const localAnalysis = generateLocalAssistantReply({
      question: latestUserMessage,
      selections: buildSelection,
      catalog,
      primaryUseCases,
      tone,
      currency,
    });

    const groundedContext = buildAssistantContextSummary(buildSelection, catalog, primaryUseCases, currency);
    const recentHistory = Array.isArray(messages)
      ? messages
          .slice(-6)
          .map((m) => `${m.sender === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
          .join('\n')
      : '';

    const isBeginner = tone === 'beginner';

    const prompt = `
You are RigForge AI's confidence-calibrated PC Hardware Assistant speaking in ${
      isBeginner
        ? 'BEGINNER MODE (plain-English explanations, relatable analogies like RAM = desk space, PSU = breaker box; clear and friendly)'
        : 'ENTHUSIAST MODE (precise hardware specs, VRM/PCIe bandwidth, VRAM capacity, frame pacing, transient wattage headroom)'
    }.
Preferred Display Currency: ${currency} (${currency === 'INR' ? 'use ₹ INR' : 'use $ USD'}).
User Primary Workloads: ${useCasesStr}

VERIFIED LIVE BUILD TELEMETRY (GROUND TRUTH — NEVER CONTRADICT):
${groundedContext}

${recentHistory ? `Recent Conversation:\n${recentHistory}\n` : ''}
Current User Question: "${latestUserMessage}"

CONFIDENCE-CALIBRATION RULES:
1. Distinguish [HARD FACT] (socket compatibility, physical clearance mm, RAM DDR/slots, wattage math from the telemetry above) from [AI RECOMMENDATION] (FPS estimates, value judgments, upgrade advice).
2. Reference the user's ACTUAL parts and prices in ${currency} when present. Never invent compatibility passes if conflicts exist in the telemetry above.
3. Keep the answer concise, structured, and scannable (2-5 sentences or short bullet points; you may use **bold** for key part names and numbers).

JSON Output Format:
{
  "text": "Full calibrated response text...",
  "confidenceTag": "fact" | "recommendation" | "analysis"
}
Respond ONLY with valid JSON.
`;

    const ai = getGeminiClient();
    if (ai) {
      const text = await generateAiContentWithFallback(ai, { contents: prompt, jsonOutput: true });
      if (text) {
        try {
          const parsed = JSON.parse(text);
          return res.json({
            text: parsed.text || text,
            confidenceTag: parsed.confidenceTag || localAnalysis.confidenceTag,
            relatedParts: localAnalysis.relatedParts,
            suggestedActions: localAnalysis.suggestedActions,
          });
        } catch {
          return res.json({
            text,
            confidenceTag: localAnalysis.confidenceTag,
            relatedParts: localAnalysis.relatedParts,
            suggestedActions: localAnalysis.suggestedActions,
          });
        }
      }
    }

    return res.json(localAnalysis);
  } catch (err: any) {
    console.error('AI Chat Error:', err);
    res.status(500).json({
      text: '[AI RECOMMENDATION]: I encountered a brief connection issue. Check your compatibility report or ask again in a moment!',
      confidenceTag: 'recommendation',
    });
  }
});

app.post('/api/ai/ask-question', async (req, res) => {
  // Legacy alias calling build-aware assistant engine
  try {
    const { question, selections, tone = 'beginner', currency = 'INR' } = req.body;
    const ai = getGeminiClient();
    const catalog = loadCatalog();
    const catalogMap = new Map(catalog.map((p) => [p.id, p]));
    const buildSelection: BuildSelection = {};
    Object.entries(selections || {}).forEach(([cat, id]) => {
      const p = catalogMap.get(id as string);
      if (p) buildSelection[cat as CategoryType] = p;
    });

    const localAnalysis = generateLocalAssistantReply({
      question: question || '',
      selections: buildSelection,
      catalog,
      tone,
      currency,
    });
    const groundedContext = buildAssistantContextSummary(buildSelection, catalog, [], currency);

    const prompt = `
You are a confidence-calibrated RigForge AI Assistant (${tone} mode, currency ${currency}).
VERIFIED LIVE BUILD TELEMETRY:
${groundedContext}

User Question: "${question}"

RULES:
- Distinguish [HARD FACT] (physical/math rules) from [AI RECOMMENDATION] (opinions/trends).
- Keep response under 4 sentences and reference actual parts when selected.
`;

    if (ai) {
      const text = await generateAiContentWithFallback(ai, { contents: prompt });
      if (text) {
        return res.json({ answer: text });
      }
    }

    return res.json({
      answer: localAnalysis.text,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to process question' });
  }
});

// 12. AI 6-12 Month Upgrade Path Endpoint
app.post('/api/ai/upgrade-path', async (req, res) => {
  let fallbackPath: any = {
    primaryTarget: 'Memory Capacity & Storage Expansion',
    overview: 'Expanding RAM and adding fast secondary NVMe storage will provide the most cost-effective performance gains.',
    steps: [
      {
        timeline: '6 Months',
        category: 'ram',
        currentPart: 'Current RAM',
        suggestedUpgrade: '32GB (2x16GB) High-Speed DDR5 RAM',
        estimatedCost: 75,
        performanceGainPercent: 22,
        valueRating: 'Very High',
        rationale: 'Doubling memory bandwidth and capacity prevents background application stutter and accelerates render timelines.',
      },
      {
        timeline: '12 Months',
        category: 'storage',
        currentPart: 'Primary SSD',
        suggestedUpgrade: '2TB PCIe 4.0 NVMe M.2 SSD',
        estimatedCost: 110,
        performanceGainPercent: 15,
        valueRating: 'High',
        rationale: 'Provides high-speed dedicated scratch disk storage for large game libraries and high-bitrate video projects.',
      },
      {
        timeline: '18 Months',
        category: 'gpu',
        currentPart: 'Current GPU',
        suggestedUpgrade: 'Next-Gen Mid-Range Graphics Card',
        estimatedCost: 450,
        performanceGainPercent: 35,
        valueRating: 'High',
        rationale: 'Upgrading the GPU down the line unlocks higher resolution textures and Ray Tracing performance for future AAA titles.',
      },
    ],
  };

  try {
    const { selections, primaryUseCases } = req.body;
    const catalog = loadCatalog();
    const catalogMap = new Map(catalog.map((p) => [p.id, p]));

    const buildParts: { cat: string; name: string; price: number }[] = [];
    Object.entries(selections || {}).forEach(([cat, id]) => {
      const p = catalogMap.get(id as string);
      if (p) buildParts.push({ cat, name: p.name, price: p.price });
    });

    const buildListStr = buildParts
      .map((p) => `${p.cat.toUpperCase()}: ${p.name} ($${p.price})`)
      .join('\n');

    const useCasesStr = Array.isArray(primaryUseCases) && primaryUseCases.length > 0
      ? primaryUseCases.join(', ')
      : 'General Use & Gaming';

    const prompt = `
You are an expert PC hardware upgrade strategist.
Current Build Components:
${buildListStr || 'No parts selected.'}

Target Primary Use Cases: ${useCasesStr}

Task: Evaluate this build and generate a prioritized 6-12 month upgrade path focusing on maximum PERFORMANCE GAIN PER DOLLAR.

Return valid JSON with:
1. "primaryTarget": A 3-5 word summary of the main performance bottleneck to address over time (e.g., "Memory Capacity & GPU Upgrade").
2. "overview": A concise 2-sentence explanation of the upgrade roadmap.
3. "steps": An array of 3 prioritized upgrade steps. Each step must be an object with:
   - "timeline": "6 Months", "12 Months", or "18 Months"
   - "category": "ram" | "gpu" | "storage" | "cooler" | "cpu" | "psu"
   - "currentPart": Name of current part or "None"
   - "suggestedUpgrade": Specific recommended part upgrade name
   - "estimatedCost": Estimated price in USD (number)
   - "performanceGainPercent": Estimated % performance improvement (number, e.g. 25)
   - "valueRating": "Very High" | "High" | "Moderate"
   - "rationale": 1-2 sentence explanation of why this upgrade gives the best ROI for ${useCasesStr}.

Respond ONLY with valid JSON.
`;

    fallbackPath = {
      primaryTarget: 'Memory Capacity & Storage Expansion',
      overview: `For your ${useCasesStr} workload, expanding RAM and adding fast secondary NVMe storage will provide the most cost-effective performance gains over the next 12 months.`,
      steps: [
        {
          timeline: '6 Months',
          category: 'ram',
          currentPart: buildParts.find((p) => p.cat === 'ram')?.name || 'Current RAM',
          suggestedUpgrade: '32GB (2x16GB) High-Speed DDR5 RAM',
          estimatedCost: 75,
          performanceGainPercent: 22,
          valueRating: 'Very High',
          rationale: 'Doubling memory bandwidth and capacity prevents background application stutter and accelerates render timelines.',
        },
        {
          timeline: '12 Months',
          category: 'storage',
          currentPart: buildParts.find((p) => p.cat === 'storage')?.name || 'Primary SSD',
          suggestedUpgrade: '2TB PCIe 4.0 NVMe M.2 SSD',
          estimatedCost: 110,
          performanceGainPercent: 15,
          valueRating: 'High',
          rationale: 'Provides high-speed dedicated scratch disk storage for large game libraries and high-bitrate video projects.',
        },
        {
          timeline: '18 Months',
          category: 'gpu',
          currentPart: buildParts.find((p) => p.cat === 'gpu')?.name || 'Current GPU',
          suggestedUpgrade: 'Next-Gen Mid-Range Graphics Card',
          estimatedCost: 450,
          performanceGainPercent: 35,
          valueRating: 'High',
          rationale: 'Upgrading the GPU down the line unlocks higher resolution textures and Ray Tracing performance for future AAA titles.',
        },
      ],
    };

    const ai = getGeminiClient();
    if (ai) {
      const text = await generateAiContentWithFallback(ai, { contents: prompt, jsonOutput: true });
      if (text) {
        try {
          const parsed = JSON.parse(text);
          return res.json(parsed);
        } catch (e) {
          console.warn('Failed to parse AI upgrade path JSON, using fallback');
        }
      }
    }

    res.json(fallbackPath);
  } catch (err: any) {
    console.error('Upgrade Path Error:', err);
    res.json(fallbackPath);
  }
});

// 12. Saved Builds Endpoints
app.get('/api/builds', (req, res) => {
  res.json(loadSavedBuilds());
});

app.get('/api/builds/:id', (req, res) => {
  const builds = loadSavedBuilds();
  const build = builds.find((b) => b.id === req.params.id);
  if (!build) return res.status(404).json({ error: 'Build not found' });
  res.json(build);
});

app.post('/api/builds', (req, res) => {
  const {
    title,
    selections,
    targetBudget,
    primaryUseCases: rawUseCases,
    useCase,
    totalCost,
    compatibilityStatus,
  } = req.body;
  if (!selections) {
    return res.status(400).json({ error: 'Missing build selections' });
  }

  const primaryUseCases: string[] =
    Array.isArray(rawUseCases) && rawUseCases.length > 0
      ? rawUseCases
      : useCase
      ? [useCase]
      : [];

  const builds = loadSavedBuilds();
  const newBuild: SavedBuild = {
    id: `build-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: title || `Custom Build ${builds.length + 1}`,
    createdAt: new Date().toISOString(),
    targetBudget,
    primaryUseCases,
    useCase: primaryUseCases[0] || undefined,
    selections,
    totalCost: totalCost || 0,
    compatibilityStatus: compatibilityStatus || 'ok',
  };

  builds.unshift(newBuild);
  saveBuilds(builds);
  savedBuildsStore = builds;
  res.status(201).json(newBuild);
});

// 13. Future-Proof Score Endpoint
app.post('/api/ai/future-proof', async (req, res) => {
  try {
    const { selections, tone = 'beginner', estimatedSystemWattage } = req.body;
    const catalog = loadCatalog();
    const catalogMap = new Map(catalog.map((p) => [p.id, p]));

    const build: BuildSelection = {};
    if (selections && typeof selections === 'object') {
      Object.entries(selections).forEach(([cat, val]) => {
        if (typeof val === 'string') {
          const prod = catalogMap.get(val);
          if (prod) build[cat as CategoryType] = prod;
        } else if (val && typeof val === 'object' && 'id' in val) {
          const prod = catalogMap.get((val as any).id) || (val as Product);
          build[cat as CategoryType] = prod;
        }
      });
    }

    const fpResult = calculateFutureProofScore(build, tone as ExplanationTone, estimatedSystemWattage || 350);

    const ai = getGeminiClient();
    if (ai) {
      const prompt = `
You are an expert PC building consultant explaining the lifespan of a build in ONE single sentence.
Build Limiting Factor: ${fpResult.limitingComponentName} (${fpResult.limitingComponent})
Score: ${fpResult.score}/100, Estimated lifespan: ~${fpResult.estimatedYears} years.
Suggested Upgrade: ${fpResult.suggestedUpgrade}
Target Tone Mode: ${tone === 'beginner' ? 'Beginner Mode (Use plain-language relatable analogies like desk space, kitchen workers, canvas size, breaker box. Avoid raw technical jargon)' : 'Enthusiast Mode (Use precise hardware specs, bandwidth, timings, VRAM memory bus, frame pacing)'}.

Task: Write ONE single sentence explaining why this component limits longevity and how the upgrade extends it. Do not include markdown or quotes.
`;
      const aiText = await generateAiContentWithFallback(ai, { contents: prompt });
      if (aiText && aiText.trim()) {
        fpResult.explanation = aiText.trim();
      }
    }

    res.json(fpResult);
  } catch (err: any) {
    console.error('Future proof calculation error:', err);
    res.status(500).json({ error: 'Failed to calculate future proof score' });
  }
});

// 14. Community Gallery Endpoints
app.get('/api/community-builds', (req, res) => {
  const builds = loadCommunityBuilds();
  res.json(builds);
});

app.post('/api/community-builds', (req, res) => {
  try {
    const {
      title,
      authorName,
      targetBudget,
      totalPrice,
      primaryUseCases,
      selections,
      tone,
      futureProofScore,
      estimatedYears,
      notes,
    } = req.body;

    if (!selections || !title) {
      return res.status(400).json({ error: 'Missing title or build selections' });
    }

    const communityBuilds = loadCommunityBuilds();
    const newBuild: CommunityBuild = {
      id: `comm-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: title.trim(),
      authorName: (authorName || 'Anonymous Builder').trim(),
      createdAt: new Date().toISOString(),
      targetBudget: targetBudget ? Number(targetBudget) : undefined,
      totalPrice: totalPrice ? Number(totalPrice) : 0,
      primaryUseCases: Array.isArray(primaryUseCases) ? primaryUseCases : [],
      selections,
      tone: tone || 'beginner',
      futureProofScore,
      estimatedYears,
      notes: notes ? String(notes).trim() : undefined,
    };

    communityBuilds.unshift(newBuild);
    saveCommunityBuilds(communityBuilds);
    res.status(201).json(newBuild);
  } catch (err: any) {
    console.error('Error publishing community build:', err);
    res.status(500).json({ error: 'Failed to publish community build' });
  }
});

// 13. Price Alert Endpoints
app.get('/api/price-alerts', (req, res) => {
  const alerts = loadPriceAlerts();
  const catalog = loadCatalog();
  const catalogMap = new Map(catalog.map((p) => [p.id, p]));

  // Sync current prices from catalog
  const syncedAlerts = alerts.map((a) => {
    const prod = catalogMap.get(a.productId);
    if (prod) {
      const isNowTriggered = prod.price <= a.targetPrice;
      return {
        ...a,
        currentPrice: prod.price,
        triggered: a.triggered || isNowTriggered,
        triggeredAt: a.triggered ? a.triggeredAt : isNowTriggered ? new Date().toISOString() : undefined,
      };
    }
    return a;
  });

  savePriceAlerts(syncedAlerts);
  res.json(syncedAlerts);
});

app.post('/api/price-alerts', (req, res) => {
  const { productId, targetPrice } = req.body;
  if (!productId || typeof targetPrice !== 'number') {
    return res.status(400).json({ error: 'Missing productId or targetPrice' });
  }

  const catalog = loadCatalog();
  const product = catalog.find((p) => p.id === productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  let alerts = loadPriceAlerts();
  const existingIdx = alerts.findIndex((a) => a.productId === productId);

  const isTriggered = product.price <= targetPrice;

  if (existingIdx >= 0) {
    alerts[existingIdx] = {
      ...alerts[existingIdx],
      targetPrice,
      currentPrice: product.price,
      triggered: isTriggered,
      triggeredAt: isTriggered ? new Date().toISOString() : undefined,
    };
  } else {
    const newAlert: PriceAlert = {
      id: `alert-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      productId: product.id,
      productName: product.name,
      category: product.category,
      initialPrice: product.price,
      targetPrice,
      currentPrice: product.price,
      triggered: isTriggered,
      createdAt: new Date().toISOString(),
      triggeredAt: isTriggered ? new Date().toISOString() : undefined,
    };
    alerts.unshift(newAlert);
  }

  savePriceAlerts(alerts);
  res.json({ success: true, alerts });
});

app.delete('/api/price-alerts/:productId', (req, res) => {
  let alerts = loadPriceAlerts();
  alerts = alerts.filter((a) => a.productId !== req.params.productId);
  savePriceAlerts(alerts);
  res.json({ success: true, alerts });
});

app.post('/api/price-alerts/simulate-drop', (req, res) => {
  const { productId, dropPercent } = req.body;
  const catalog = loadCatalog();
  let alerts = loadPriceAlerts();

  const newlyTriggeredAlerts: PriceAlert[] = [];
  const pct = dropPercent || 15; // default 15% drop

  if (productId) {
    // Drop specified product
    const idx = catalog.findIndex((p) => p.id === productId);
    if (idx >= 0) {
      const prod = catalog[idx];
      const newPrice = Math.max(1, Math.round(prod.price * (1 - pct / 100)));
      catalog[idx] = { ...prod, price: newPrice, lastUpdated: new Date().toISOString() };
    }
  } else if (alerts.length > 0) {
    // Drop prices for active alert products to guarantee drop below target
    alerts.forEach((alert) => {
      const idx = catalog.findIndex((p) => p.id === alert.productId);
      if (idx >= 0) {
        const prod = catalog[idx];
        const newPrice = Math.max(1, Math.round(alert.targetPrice * 0.95)); // drop 5% below target price!
        catalog[idx] = { ...prod, price: newPrice, lastUpdated: new Date().toISOString() };
      }
    });
  } else {
    // If no alert specified and no alerts exist, pick 2 popular products in catalog to drop price
    const sampleIds = [catalog[0]?.id, catalog[1]?.id].filter(Boolean);
    sampleIds.forEach((id) => {
      const idx = catalog.findIndex((p) => p.id === id);
      if (idx >= 0) {
        const prod = catalog[idx];
        const newPrice = Math.max(1, Math.round(prod.price * 0.85));
        catalog[idx] = { ...prod, price: newPrice, lastUpdated: new Date().toISOString() };
      }
    });
  }

  // Update catalog in storage
  saveCatalog(catalog);
  productsStore = catalog;

  // Re-evaluate alerts
  alerts = alerts.map((a) => {
    const prod = catalog.find((p) => p.id === a.productId);
    if (prod) {
      const isNowTriggered = prod.price <= a.targetPrice;
      const wasTriggered = a.triggered;

      const updated = {
        ...a,
        currentPrice: prod.price,
        triggered: isNowTriggered,
        triggeredAt: isNowTriggered ? a.triggeredAt || new Date().toISOString() : undefined,
      };

      if (isNowTriggered && !wasTriggered) {
        newlyTriggeredAlerts.push(updated);
      }
      return updated;
    }
    return a;
  });

  savePriceAlerts(alerts);

  res.json({
    success: true,
    alerts,
    newlyTriggeredAlerts,
    catalog,
  });
});

// --- Vite Middleware or Static Production Serving ---
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RigForge AI server running on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export { app };
export default app;
