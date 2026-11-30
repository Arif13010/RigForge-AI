import { CategoryType, Product } from '../types';

export interface BulkImportRowResult {
  rowNumber: number;
  idOrSku: string;
  name: string;
  category: string;
  status: 'success_created' | 'success_updated' | 'failed';
  message: string;
}

export interface BulkImportReport {
  totalProcessed: number;
  successCount: number;
  createdCount: number;
  updatedCount: number;
  failedCount: number;
  rowResults: BulkImportRowResult[];
}

/**
 * Parses raw CSV string into an array of key-value objects.
 */
export function parseCsvToObjects(csvText: string): Record<string, any>[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) return [];

  // Parse headers
  const headers = parseCsvLine(lines[0]).map((h) => h.trim());

  const results: Record<string, any>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i]);
    if (values.length === 0) continue;

    const rowObj: Record<string, any> = {};
    headers.forEach((header, index) => {
      let val = values[index] !== undefined ? values[index].trim() : '';
      // Unquote string if wrapped in quotes
      if (val.startsWith('"') && val.endsWith('"')) {
        val = val.substring(1, val.length - 1).replace(/""/g, '"');
      }
      rowObj[header] = val;
    });

    results.push(rowObj);
  }

  return results;
}

function parseCsvLine(text: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (inQuotes && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      result.push(cur);
      cur = '';
    } else {
      cur += c;
    }
  }
  result.push(cur);
  return result;
}

const VALID_CATEGORIES: CategoryType[] = [
  'cpu',
  'motherboard',
  'ram',
  'gpu',
  'storage',
  'psu',
  'case',
  'cooler',
];

/**
 * Validates, maps, and upserts bulk products into catalog array.
 */
export function processBulkImport(
  existingCatalog: Product[],
  rawDataArray: any[]
): { updatedCatalog: Product[]; report: BulkImportReport } {
  const rowResults: BulkImportRowResult[] = [];
  const catalogMap = new Map<string, Product>();
  const skuMap = new Map<string, string>(); // sku -> productId

  // Index existing catalog
  existingCatalog.forEach((prod) => {
    catalogMap.set(prod.id, prod);
    if (prod.sku) {
      skuMap.set(prod.sku, prod.id);
    }
  });

  let createdCount = 0;
  let updatedCount = 0;
  let failedCount = 0;

  rawDataArray.forEach((raw, idx) => {
    const rowNum = idx + 1;
    if (!raw || typeof raw !== 'object') {
      failedCount++;
      rowResults.push({
        rowNumber: rowNum,
        idOrSku: 'N/A',
        name: 'Invalid Object',
        category: 'N/A',
        status: 'failed',
        message: 'Row is not a valid JSON object or CSV row',
      });
      return;
    }

    // Required fields check
    const name = (raw.name || raw.Name || raw.title || raw.Title || '').toString().trim();
    const brand = (raw.brand || raw.Brand || raw.manufacturer || raw.Manufacturer || '').toString().trim();
    const categoryRaw = (raw.category || raw.Category || '').toString().trim().toLowerCase();
    const rawPrice = raw.price !== undefined ? raw.price : raw.Price;
    const price = Number(rawPrice);

    if (!name) {
      failedCount++;
      rowResults.push({
        rowNumber: rowNum,
        idOrSku: raw.id || raw.sku || 'N/A',
        name: 'Missing Name',
        category: categoryRaw || 'unknown',
        status: 'failed',
        message: 'Required field "name" is missing or empty',
      });
      return;
    }

    if (!brand) {
      failedCount++;
      rowResults.push({
        rowNumber: rowNum,
        idOrSku: raw.id || raw.sku || 'N/A',
        name,
        category: categoryRaw || 'unknown',
        status: 'failed',
        message: 'Required field "brand" is missing or empty',
      });
      return;
    }

    if (!categoryRaw || !VALID_CATEGORIES.includes(categoryRaw as CategoryType)) {
      failedCount++;
      rowResults.push({
        rowNumber: rowNum,
        idOrSku: raw.id || raw.sku || 'N/A',
        name,
        category: categoryRaw || 'invalid',
        status: 'failed',
        message: `Invalid or missing "category". Must be one of: ${VALID_CATEGORIES.join(', ')}`,
      });
      return;
    }

    if (isNaN(price) || price < 0) {
      failedCount++;
      rowResults.push({
        rowNumber: rowNum,
        idOrSku: raw.id || raw.sku || 'N/A',
        name,
        category: categoryRaw,
        status: 'failed',
        message: `Invalid "price" value (${rawPrice}). Price must be a non-negative number.`,
      });
      return;
    }

    const category = categoryRaw as CategoryType;
    const sku = (raw.sku || raw.SKU || '').toString().trim();
    const providedId = (raw.id || raw.ID || '').toString().trim();

    // Determine target ID (Upsert logic)
    let targetId = '';
    if (providedId && catalogMap.has(providedId)) {
      targetId = providedId;
    } else if (sku && skuMap.has(sku)) {
      targetId = skuMap.get(sku)!;
    } else {
      targetId = providedId || `${category}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    }

    const isExisting = catalogMap.has(targetId);
    const existingObj: any = isExisting ? catalogMap.get(targetId) : undefined;

    const description =
      raw.description ||
      raw.Description ||
      existingObj?.description ||
      `High-performance ${brand} ${name} component.`;

    const imageUrl =
      raw.imageUrl ||
      raw.imageurl ||
      raw.ImageUrl ||
      existingObj?.imageUrl ||
      'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=600&auto=format&fit=crop&q=80';

    const stockStatus = raw.stockStatus || raw.StockStatus || existingObj?.stockStatus || 'In Stock';
    const estimated = raw.estimated !== undefined ? Boolean(raw.estimated) : false;

    // Construct product object preserving category-specific specs
    const baseProduct: any = {
      ...existingObj,
      id: targetId,
      sku: sku || existingObj?.sku || undefined,
      name,
      brand,
      category,
      price,
      imageUrl,
      description,
      stockStatus,
      estimated,
      lastUpdated: new Date().toISOString(),
    };

    // Parse category specs
    if (category === 'cpu') {
      baseProduct.socket = raw.socket || raw.Socket || existingObj?.socket || 'AM5';
      baseProduct.cores = Number(raw.cores || raw.Cores || existingObj?.cores || 8);
      baseProduct.threads = Number(raw.threads || raw.Threads || existingObj?.threads || 16);
      baseProduct.baseClockGhz = Number(raw.baseClockGhz || raw.BaseClock || existingObj?.baseClockGhz || 3.5);
      baseProduct.boostClockGhz = Number(raw.boostClockGhz || raw.BoostClock || existingObj?.boostClockGhz || 5.0);
      baseProduct.tdpWatts = Number(raw.tdpWatts || raw.TdpWatts || raw.tdp || existingObj?.tdpWatts || 105);
      baseProduct.integratedGraphics = raw.integratedGraphics !== undefined ? Boolean(raw.integratedGraphics) : true;
    } else if (category === 'motherboard') {
      baseProduct.socket = raw.socket || raw.Socket || existingObj?.socket || 'AM5';
      baseProduct.chipset = raw.chipset || raw.Chipset || existingObj?.chipset || 'B650';
      baseProduct.formFactor = raw.formFactor || raw.FormFactor || existingObj?.formFactor || 'ATX';
      baseProduct.ramType = raw.ramType || raw.RamType || existingObj?.ramType || 'DDR5';
      baseProduct.maxRamSlots = Number(raw.maxRamSlots || existingObj?.maxRamSlots || 4);
      baseProduct.maxRamGb = Number(raw.maxRamGb || existingObj?.maxRamGb || 128);
      baseProduct.pcieVersion = raw.pcieVersion || existingObj?.pcieVersion || '4.0';
      baseProduct.m2Slots = Number(raw.m2Slots || existingObj?.m2Slots || 3);
    } else if (category === 'ram') {
      baseProduct.ramType = raw.ramType || raw.RamType || existingObj?.ramType || 'DDR5';
      baseProduct.capacityGb = Number(raw.capacityGb || raw.CapacityGb || existingObj?.capacityGb || 32);
      baseProduct.speedMhz = Number(raw.speedMhz || raw.SpeedMhz || existingObj?.speedMhz || 6000);
      baseProduct.moduleCount = Number(raw.moduleCount || existingObj?.moduleCount || 2);
    } else if (category === 'gpu') {
      baseProduct.vramGb = Number(raw.vramGb || raw.VramGb || existingObj?.vramGb || 12);
      baseProduct.lengthMm = Number(raw.lengthMm || raw.LengthMm || existingObj?.lengthMm || 260);
      baseProduct.powerConnectors = raw.powerConnectors || existingObj?.powerConnectors || '2x 8-pin';
      baseProduct.recommendedPsuWattage = Number(
        raw.recommendedPsuWattage || raw.RecommendedPsu || existingObj?.recommendedPsuWattage || 650
      );
      baseProduct.pcieVersion = raw.pcieVersion || existingObj?.pcieVersion || '4.0';
      baseProduct.tdpWatts = Number(raw.tdpWatts || raw.tdp || existingObj?.tdpWatts || 220);
    } else if (category === 'storage') {
      baseProduct.storageType = raw.storageType || existingObj?.storageType || 'NVMe';
      baseProduct.capacityGb = Number(raw.capacityGb || existingObj?.capacityGb || 1000);
      baseProduct.interface = raw.interface || existingObj?.interface || 'PCIe 4.0 x4';
      baseProduct.readSpeedMbps = Number(raw.readSpeedMbps || existingObj?.readSpeedMbps || 5000);
    } else if (category === 'psu') {
      baseProduct.wattage = Number(raw.wattage || raw.Wattage || existingObj?.wattage || 750);
      baseProduct.efficiencyRating = raw.efficiencyRating || existingObj?.efficiencyRating || '80+ Gold';
      baseProduct.modular = raw.modular !== undefined ? Boolean(raw.modular) : true;
    } else if (category === 'case') {
      baseProduct.supportedFormFactors = raw.supportedFormFactors
        ? (typeof raw.supportedFormFactors === 'string' ? raw.supportedFormFactors.split(',') : raw.supportedFormFactors)
        : existingObj?.supportedFormFactors || ['ATX', 'mATX', 'ITX'];
      baseProduct.maxGpuLengthMm = Number(raw.maxGpuLengthMm || existingObj?.maxGpuLengthMm || 360);
      baseProduct.maxCpuCoolerHeightMm = Number(raw.maxCpuCoolerHeightMm || existingObj?.maxCpuCoolerHeightMm || 165);
      baseProduct.includedFans = Number(raw.includedFans || existingObj?.includedFans || 2);
    } else if (category === 'cooler') {
      baseProduct.coolerType = raw.coolerType || existingObj?.coolerType || 'Air';
      baseProduct.heightOrRadiatorMm = Number(raw.heightOrRadiatorMm || existingObj?.heightOrRadiatorMm || 155);
      baseProduct.supportedSockets = raw.supportedSockets
        ? (typeof raw.supportedSockets === 'string' ? raw.supportedSockets.split(',') : raw.supportedSockets)
        : existingObj?.supportedSockets || ['AM5', 'AM4', 'LGA1700'];
      baseProduct.maxTdpWatts = Number(raw.maxTdpWatts || existingObj?.maxTdpWatts || 220);
    }

    catalogMap.set(targetId, baseProduct as Product);
    if (sku) skuMap.set(sku, targetId);

    if (isExisting) {
      updatedCount++;
      rowResults.push({
        rowNumber: rowNum,
        idOrSku: targetId,
        name,
        category,
        status: 'success_updated',
        message: `Updated existing product (ID: ${targetId}, Price: $${price})`,
      });
    } else {
      createdCount++;
      rowResults.push({
        rowNumber: rowNum,
        idOrSku: targetId,
        name,
        category,
        status: 'success_created',
        message: `Created new catalog product (ID: ${targetId}, Price: $${price})`,
      });
    }
  });

  const updatedCatalog = Array.from(catalogMap.values());

  const report: BulkImportReport = {
    totalProcessed: rawDataArray.length,
    successCount: createdCount + updatedCount,
    createdCount,
    updatedCount,
    failedCount,
    rowResults,
  };

  return { updatedCatalog, report };
}

/**
 * Generates sample CSV template string
 */
export function generateSampleCsvTemplate(): string {
  return `id,sku,name,brand,category,price,socket,ramType,formFactor,capacityGb,vramGb,wattage,coolerType,estimated
cpu-sample-01,SKU-9800X3D,AMD Ryzen 7 9800X3D,AMD,cpu,479,AM5,,,,,Air,false
mobo-sample-01,SKU-B650E,ASUS ROG Strix B650E-F,ASUS,motherboard,279,AM5,DDR5,ATX,,,,false
ram-sample-01,SKU-DDR5-32,G.Skill Trident Z5 Neo 32GB,G.Skill,ram,119,,DDR5,,32,,,false
gpu-sample-01,SKU-4070TS,NVIDIA GeForce RTX 4070 Ti Super,NVIDIA,gpu,799,,,,16,,false
psu-sample-01,SKU-PSU-850,Corsair RM850x 850W 80+ Gold,Corsair,psu,129,,,,,,850,,false
case-sample-01,SKU-[CASE]-4000D,Corsair 4000D Airflow,Corsair,case,104,,,ATX,,,,,false`;
}

/**
 * Generates sample JSON template string
 */
export function generateSampleJsonTemplate(): string {
  const sample = [
    {
      id: 'cpu-sample-01',
      sku: 'SKU-9800X3D',
      name: 'AMD Ryzen 7 9800X3D',
      brand: 'AMD',
      category: 'cpu',
      price: 479,
      socket: 'AM5',
      cores: 8,
      threads: 16,
      baseClockGhz: 4.7,
      boostClockGhz: 5.2,
      tdpWatts: 120,
      estimated: false,
    },
    {
      id: 'mobo-sample-01',
      sku: 'SKU-B650E',
      name: 'ASUS ROG Strix B650E-F Gaming WiFi',
      brand: 'ASUS',
      category: 'motherboard',
      price: 279,
      socket: 'AM5',
      chipset: 'B650E',
      formFactor: 'ATX',
      ramType: 'DDR5',
      maxRamSlots: 4,
      maxRamGb: 128,
      estimated: false,
    },
    {
      id: 'gpu-sample-01',
      sku: 'SKU-4070TS',
      name: 'NVIDIA GeForce RTX 4070 Ti Super 16GB',
      brand: 'NVIDIA',
      category: 'gpu',
      price: 799,
      vramGb: 16,
      lengthMm: 285,
      recommendedPsuWattage: 750,
      tdpWatts: 285,
      estimated: false,
    },
  ];
  return JSON.stringify(sample, null, 2);
}
