import type {
  BuildSelection,
  CaseProduct,
  CoolerProduct,
  CpuProduct,
  GpuProduct,
  MotherboardProduct,
  Product,
  PsuProduct,
  RamProduct,
  StorageProduct,
} from '../types.js';
import { validateBuildCompatibility } from './compatibilityEngine.js';
import { CurrencyCode, convertPrice, formatPrice } from './currency.js';

export interface ComparisonRow {
  id: string;
  label: string;
  values: string[];
  isDifferent: boolean;
  winningIndices: number[];
}

export interface ComparisonSection {
  title: string;
  rows: ComparisonRow[];
}

export interface ProductAdvantages {
  productId: string;
  specScore: number;
  advantages: string[];
}

export interface ComparisonMatrixResult {
  specScores: number[];
  topScoreIndices: number[];
  bestValueIndices: number[];
  advantagesByProduct: ProductAdvantages[];
  sections: ComparisonSection[];
}

function clampScore(value: number): number {
  return Math.max(45, Math.min(99, Math.round(value)));
}

export function computeSpecScore(product: Product): number {
  switch (product.category) {
    case 'cpu': {
      const p = product as CpuProduct;
      const x3dBonus = p.name.toLowerCase().includes('x3d') ? 10 : 0;
      return clampScore(50 + p.cores * 1.45 + p.boostClockGhz * 4.2 + x3dBonus);
    }
    case 'gpu': {
      const p = product as GpuProduct;
      const pcieBonus = p.pcieVersion === '5.0' ? 4 : 0;
      return clampScore(52 + p.vramGb * 1.65 + p.tdpWatts * 0.055 + pcieBonus);
    }
    case 'motherboard': {
      const p = product as MotherboardProduct;
      const ddr5Bonus = p.ramType === 'DDR5' ? 10 : 0;
      const pcieBonus = p.pcieVersion === '5.0' ? 6 : 0;
      return clampScore(58 + p.m2Slots * 4.5 + p.maxRamSlots * 2.5 + ddr5Bonus + pcieBonus);
    }
    case 'ram': {
      const p = product as RamProduct;
      const ddr5Bonus = p.ramType === 'DDR5' ? 10 : 0;
      const dualBonus = p.moduleCount >= 2 ? 6 : 0;
      return clampScore(50 + Math.min(64, p.capacityGb) * 0.45 + p.speedMhz / 650 + ddr5Bonus + dualBonus);
    }
    case 'storage': {
      const p = product as StorageProduct;
      const nvmeBonus = p.storageType === 'NVMe' ? 14 : 0;
      const speedBonus = p.readSpeedMbps ? Math.min(18, p.readSpeedMbps / 450) : 4;
      return clampScore(52 + Math.min(4000, p.capacityGb) / 220 + nvmeBonus + speedBonus);
    }
    case 'psu': {
      const p = product as PsuProduct;
      const effMap: Record<PsuProduct['efficiencyRating'], number> = {
        '80+ Bronze': 4,
        '80+ Gold': 10,
        '80+ Platinum': 14,
        '80+ Titanium': 18,
      };
      const modBonus = p.modular ? 6 : 0;
      return clampScore(52 + Math.min(1200, p.wattage) / 45 + (effMap[p.efficiencyRating] || 6) + modBonus);
    }
    case 'case': {
      const p = product as CaseProduct;
      const formBonus = p.supportedFormFactors.includes('ATX') ? 8 : 3;
      return clampScore(
        52 +
          p.maxGpuLengthMm / 24 +
          p.maxCpuCoolerHeightMm / 18 +
          (p.includedFans || 0) * 3 +
          formBonus
      );
    }
    case 'cooler': {
      const p = product as CoolerProduct;
      const aioBonus = p.coolerType.includes('360') ? 8 : p.coolerType.includes('240') ? 5 : 2;
      return clampScore(52 + Math.min(360, p.maxTdpWatts) / 10 + p.supportedSockets.length * 1.5 + aioBonus);
    }
    default:
      return 75;
  }
}

function numericWinners(values: number[], mode: 'max' | 'min'): number[] {
  if (values.length < 2) return [];
  const allEqual = values.every((v) => v === values[0]);
  if (allEqual) return [];
  const target = mode === 'max' ? Math.max(...values) : Math.min(...values);
  return values.reduce<number[]>((acc, v, idx) => {
    if (v === target) acc.push(idx);
    return acc;
  }, []);
}

function makeRow(
  id: string,
  label: string,
  values: string[],
  winningIndices: number[] = []
): ComparisonRow {
  const normalized = values.map((v) => v.trim().toLowerCase());
  const isDifferent = new Set(normalized).size > 1;
  return {
    id,
    label,
    values,
    isDifferent,
    winningIndices: isDifferent ? winningIndices : [],
  };
}

export function buildComparisonMatrix(
  products: Product[],
  activeSelections: BuildSelection = {},
  currency: CurrencyCode = 'INR'
): ComparisonMatrixResult {
  if (products.length === 0) {
    return {
      specScores: [],
      topScoreIndices: [],
      bestValueIndices: [],
      advantagesByProduct: [],
      sections: [],
    };
  }

  const specScores = products.map((p) => computeSpecScore(p));
  const topScoreIndices = numericWinners(specScores, 'max');
  const valueRatios = products.map((p, idx) => specScores[idx] / Math.max(p.price, 1));
  const bestValueIndices = numericWinners(valueRatios, 'max');

  const prices = products.map((p) => p.price);
  const priceWinners = numericWinners(prices, 'min');

  const compatStatuses = products.map((p) => {
    const candidate: BuildSelection = { ...activeSelections, [p.category]: p };
    const report = validateBuildCompatibility(candidate);
    const blocker = report.issues.find((i) => i.severity === 'blocker');
    return {
      compatible: report.isCompatible,
      label: report.isCompatible
        ? report.hasWarnings
          ? 'Fits (With Advisory)'
          : '100% Compatible'
        : `Conflict: ${blocker?.title || 'Incompatible'}`,
    };
  });

  const compatWinners = compatStatuses.some((c) => c.compatible) && compatStatuses.some((c) => !c.compatible)
    ? compatStatuses.reduce<number[]>((acc, c, i) => {
        if (c.compatible) acc.push(i);
        return acc;
      }, [])
    : [];

  const overviewRows: ComparisonRow[] = [
    makeRow(
      'price',
      'Price',
      products.map((p) => formatPrice(p.price, currency)),
      priceWinners
    ),
    makeRow(
      'spec-score',
      'Smart Spec Score',
      specScores.map((s) => `${s} / 100`),
      topScoreIndices
    ),
    makeRow(
      'brand',
      'Brand',
      products.map((p) => p.brand)
    ),
    makeRow(
      'stock',
      'Availability',
      products.map((p) => p.stockStatus || 'In Stock')
    ),
  ];

  const specRows: ComparisonRow[] = [];
  const category = products[0].category;

  if (category === 'cpu') {
    const items = products as CpuProduct[];
    specRows.push(
      makeRow('socket', 'Socket', items.map((p) => p.socket)),
      makeRow(
        'cores',
        'Cores / Threads',
        items.map((p) => `${p.cores} Cores / ${p.threads} Threads`),
        numericWinners(items.map((p) => p.cores), 'max')
      ),
      makeRow(
        'base-clock',
        'Base Clock',
        items.map((p) => `${p.baseClockGhz} GHz`),
        numericWinners(items.map((p) => p.baseClockGhz), 'max')
      ),
      makeRow(
        'boost-clock',
        'Boost Clock',
        items.map((p) => `${p.boostClockGhz} GHz`),
        numericWinners(items.map((p) => p.boostClockGhz), 'max')
      ),
      makeRow(
        'tdp',
        'TDP (Power & Heat)',
        items.map((p) => `${p.tdpWatts} W`),
        numericWinners(items.map((p) => p.tdpWatts), 'min')
      ),
      makeRow(
        'igpu',
        'Integrated Graphics',
        items.map((p) => (p.integratedGraphics ? 'Yes (Built-in)' : 'No (Requires GPU)')),
        items.some((p) => p.integratedGraphics) && items.some((p) => !p.integratedGraphics)
          ? items.reduce<number[]>((acc, p, idx) => (p.integratedGraphics ? [...acc, idx] : acc), [])
          : []
      )
    );
  } else if (category === 'gpu') {
    const items = products as GpuProduct[];
    specRows.push(
      makeRow(
        'vram',
        'VRAM Memory',
        items.map((p) => `${p.vramGb} GB`),
        numericWinners(items.map((p) => p.vramGb), 'max')
      ),
      makeRow(
        'length',
        'Card Length',
        items.map((p) => `${p.lengthMm} mm`),
        numericWinners(items.map((p) => p.lengthMm), 'min')
      ),
      makeRow(
        'tdp',
        'Board TDP',
        items.map((p) => `${p.tdpWatts} W`),
        numericWinners(items.map((p) => p.tdpWatts), 'min')
      ),
      makeRow(
        'rec-psu',
        'Recommended PSU',
        items.map((p) => `${p.recommendedPsuWattage} W`),
        numericWinners(items.map((p) => p.recommendedPsuWattage), 'min')
      ),
      makeRow('connectors', 'Power Connectors', items.map((p) => p.powerConnectors)),
      makeRow(
        'pcie',
        'PCIe Interface',
        items.map((p) => `PCIe ${p.pcieVersion}`),
        numericWinners(items.map((p) => (p.pcieVersion === '5.0' ? 5 : 4)), 'max')
      )
    );
  } else if (category === 'motherboard') {
    const items = products as MotherboardProduct[];
    specRows.push(
      makeRow('socket', 'CPU Socket', items.map((p) => p.socket)),
      makeRow('chipset', 'Chipset', items.map((p) => p.chipset)),
      makeRow('form-factor', 'Form Factor', items.map((p) => p.formFactor)),
      makeRow(
        'ram-type',
        'Memory Standard',
        items.map((p) => p.ramType),
        numericWinners(items.map((p) => (p.ramType === 'DDR5' ? 5 : 4)), 'max')
      ),
      makeRow(
        'max-ram',
        'RAM Capacity & Slots',
        items.map((p) => `${p.maxRamSlots} Slots · up to ${p.maxRamGb}GB`),
        numericWinners(items.map((p) => p.maxRamGb), 'max')
      ),
      makeRow(
        'm2-slots',
        'M.2 NVMe Slots',
        items.map((p) => `${p.m2Slots} Slots`),
        numericWinners(items.map((p) => p.m2Slots), 'max')
      ),
      makeRow(
        'pcie',
        'PCIe Version',
        items.map((p) => `PCIe ${p.pcieVersion}`),
        numericWinners(items.map((p) => (p.pcieVersion === '5.0' ? 5 : 4)), 'max')
      )
    );
  } else if (category === 'ram') {
    const items = products as RamProduct[];
    specRows.push(
      makeRow(
        'ram-type',
        'Generation',
        items.map((p) => p.ramType),
        numericWinners(items.map((p) => (p.ramType === 'DDR5' ? 5 : 4)), 'max')
      ),
      makeRow(
        'capacity',
        'Total Capacity',
        items.map((p) => `${p.capacityGb} GB`),
        numericWinners(items.map((p) => p.capacityGb), 'max')
      ),
      makeRow(
        'speed',
        'Memory Speed',
        items.map((p) => `${p.speedMhz} MHz`),
        numericWinners(items.map((p) => p.speedMhz), 'max')
      ),
      makeRow(
        'kit',
        'Channel Layout',
        items.map((p) => `${p.moduleCount}x ${Math.round(p.capacityGb / Math.max(p.moduleCount, 1))}GB`),
        numericWinners(items.map((p) => (p.moduleCount >= 2 ? 2 : 1)), 'max')
      )
    );
  } else if (category === 'storage') {
    const items = products as StorageProduct[];
    specRows.push(
      makeRow(
        'type',
        'Technology',
        items.map((p) => p.storageType),
        numericWinners(items.map((p) => (p.storageType === 'NVMe' ? 2 : 1)), 'max')
      ),
      makeRow(
        'capacity',
        'Capacity',
        items.map((p) => (p.capacityGb >= 1000 ? `${p.capacityGb / 1000} TB` : `${p.capacityGb} GB`)),
        numericWinners(items.map((p) => p.capacityGb), 'max')
      ),
      makeRow('interface', 'Interface', items.map((p) => p.interface)),
      makeRow(
        'read-speed',
        'Seq. Read Speed',
        items.map((p) => (p.readSpeedMbps ? `${p.readSpeedMbps.toLocaleString()} MB/s` : 'N/A')),
        numericWinners(items.map((p) => p.readSpeedMbps || 0), 'max')
      )
    );
  } else if (category === 'psu') {
    const items = products as PsuProduct[];
    const effRank: Record<PsuProduct['efficiencyRating'], number> = {
      '80+ Bronze': 1,
      '80+ Gold': 2,
      '80+ Platinum': 3,
      '80+ Titanium': 4,
    };
    specRows.push(
      makeRow(
        'wattage',
        'Continuous Wattage',
        items.map((p) => `${p.wattage} W`),
        numericWinners(items.map((p) => p.wattage), 'max')
      ),
      makeRow(
        'efficiency',
        'Efficiency Certification',
        items.map((p) => p.efficiencyRating),
        numericWinners(items.map((p) => effRank[p.efficiencyRating] || 1), 'max')
      ),
      makeRow(
        'modular',
        'Modular Cabling',
        items.map((p) => (p.modular ? 'Fully Modular' : 'Fixed / Non-Modular')),
        numericWinners(items.map((p) => (p.modular ? 1 : 0)), 'max')
      )
    );
  } else if (category === 'case') {
    const items = products as CaseProduct[];
    specRows.push(
      makeRow('form-factors', 'Motherboard Support', items.map((p) => p.supportedFormFactors.join(', '))),
      makeRow(
        'max-gpu',
        'Max GPU Clearance',
        items.map((p) => `${p.maxGpuLengthMm} mm`),
        numericWinners(items.map((p) => p.maxGpuLengthMm), 'max')
      ),
      makeRow(
        'max-cooler',
        'Max Air Cooler Height',
        items.map((p) => `${p.maxCpuCoolerHeightMm} mm`),
        numericWinners(items.map((p) => p.maxCpuCoolerHeightMm), 'max')
      ),
      makeRow(
        'fans',
        'Included Fans',
        items.map((p) => `${p.includedFans || 0} Fans`),
        numericWinners(items.map((p) => p.includedFans || 0), 'max')
      )
    );
  } else if (category === 'cooler') {
    const items = products as CoolerProduct[];
    specRows.push(
      makeRow('type', 'Cooler Type', items.map((p) => p.coolerType)),
      makeRow('size', 'Height / Radiator', items.map((p) => `${p.heightOrRadiatorMm} mm`)),
      makeRow(
        'max-tdp',
        'Cooling Capacity',
        items.map((p) => `${p.maxTdpWatts} W TDP`),
        numericWinners(items.map((p) => p.maxTdpWatts), 'max')
      ),
      makeRow(
        'sockets',
        'Supported Sockets',
        items.map((p) => p.supportedSockets.join(', ')),
        numericWinners(items.map((p) => p.supportedSockets.length), 'max')
      )
    );
  }

  const compatRows: ComparisonRow[] = [
    makeRow(
      'build-fit',
      'Fit in Your Active Build',
      compatStatuses.map((c) => c.label),
      compatWinners
    ),
    makeRow(
      'notes',
      'Overview',
      products.map((p) => p.description)
    ),
  ];

  const allSections: ComparisonSection[] = [
    { title: 'Overview & Pricing', rows: overviewRows },
    { title: `${category.toUpperCase()} Specifications`, rows: specRows },
    { title: 'Build Compatibility & Summary', rows: compatRows },
  ];

  // Generate Smartprix-style "Why X is better" quantified bullet advantages
  const minPrice = Math.min(...prices);
  const advantagesByProduct: ProductAdvantages[] = products.map((p, idx) => {
    const adv: string[] = [];
    if (priceWinners.includes(idx) && products.length > 1) {
      const nextBestPrice = Math.min(...prices.filter((_, j) => j !== idx));
      const savingsUsd = nextBestPrice - p.price;
      if (savingsUsd > 0) {
        const convertedSavings = convertPrice(savingsUsd, currency);
        const sym = currency === 'INR' ? '₹' : '$';
        const loc = currency === 'INR' ? 'en-IN' : 'en-US';
        adv.push(`${sym}${convertedSavings.toLocaleString(loc)} cheaper (${formatPrice(p.price, currency)})`);
      }
    }
    for (const sec of allSections) {
      for (const row of sec.rows) {
        if (row.id === 'price' || row.id === 'spec-score') continue;
        if (row.winningIndices.includes(idx) && adv.length < 4) {
          adv.push(`${row.label}: ${row.values[idx]}`);
        }
      }
    }
    if (adv.length === 0) {
      adv.push(`Balanced ${p.brand} option at ${formatPrice(p.price, currency)}`);
    }
    return {
      productId: p.id,
      specScore: specScores[idx],
      advantages: adv.slice(0, 4),
    };
  });

  return {
    specScores,
    topScoreIndices,
    bestValueIndices,
    advantagesByProduct,
    sections: allSections,
  };
}
