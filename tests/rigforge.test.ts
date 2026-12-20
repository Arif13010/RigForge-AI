import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { INITIAL_PRODUCTS } from '../src/data/seedCatalog.js';
import type { BuildSelection, CpuProduct, GpuProduct, MotherboardProduct, RamProduct } from '../src/types.js';
import { validateBuildCompatibility } from '../src/utils/compatibilityEngine.js';
import { computeBuildAdvisor } from '../src/utils/buildAdvisor.js';
import { buildComparisonMatrix, computeSpecScore } from '../src/utils/partComparison.js';
import { generateLocalAssistantReply } from '../src/utils/aiAssistantEngine.js';
import { USD_TO_INR_RATE, convertPrice, formatPrice, getUsdToInrRate, setLiveUsdToInrRate } from '../src/utils/currency.js';
import { buildTrustedRetailerLinks, generateBuyhatkeInsights } from '../src/utils/buyhatkeEngine.js';

describe('Catalog & Currency Utilities', () => {
  it('loads 105 distinct catalog products with positive pricing', () => {
    assert.ok(INITIAL_PRODUCTS.length >= 100, `expected >=100 products, got ${INITIAL_PRODUCTS.length}`);
    const ids = new Set(INITIAL_PRODUCTS.map((p) => p.id));
    assert.equal(ids.size, INITIAL_PRODUCTS.length, 'product IDs must be unique');
    for (const product of INITIAL_PRODUCTS) {
      assert.ok(product.price > 0, `expected positive price for ${product.id}`);
      assert.ok(product.name.trim().length > 0, `expected non-empty name for ${product.id}`);
    }
  });

  it('converts and formats INR and USD consistently', () => {
    setLiveUsdToInrRate(USD_TO_INR_RATE);
    assert.equal(USD_TO_INR_RATE, 93);
    assert.equal(convertPrice(100, 'USD'), 100);
    assert.equal(convertPrice(100, 'INR'), 9300);
    assert.equal(formatPrice(100, 'USD'), '$100');
    assert.match(formatPrice(100, 'INR'), /^₹9,300$/);

    setLiveUsdToInrRate(92.67);
    assert.equal(getUsdToInrRate(), 92.67);
    assert.equal(convertPrice(100, 'INR'), 9270);
    setLiveUsdToInrRate(USD_TO_INR_RATE);
  });
});

describe('Compatibility Engine & Build Advisor', () => {
  const am5Cpu = INITIAL_PRODUCTS.find((p) => p.category === 'cpu' && p.socket === 'AM5') as CpuProduct;
  const am5Mobo = INITIAL_PRODUCTS.find((p) => p.category === 'motherboard' && p.socket === 'AM5') as MotherboardProduct;
  const lga1700Mobo = INITIAL_PRODUCTS.find((p) => p.category === 'motherboard' && p.socket === 'LGA1700') as MotherboardProduct;
  const ddr5Ram = INITIAL_PRODUCTS.find((p) => p.category === 'ram' && p.ramType === 'DDR5') as RamProduct;
  const gpu = INITIAL_PRODUCTS.find((p) => p.category === 'gpu') as GpuProduct;

  it('validates a matched AM5 build cleanly', () => {
    const build: BuildSelection = {
      cpu: am5Cpu,
      motherboard: am5Mobo,
      ram: ddr5Ram,
      gpu,
    };
    const report = validateBuildCompatibility(build, INITIAL_PRODUCTS);
    assert.equal(report.isCompatible, true);
    assert.equal(report.issues.filter((i) => i.severity === 'blocker').length, 0);
    assert.ok(report.metrics.totalPrice > 0);
    assert.ok(report.metrics.estimatedSystemWattage > 75);
  });

  it('detects CPU and motherboard socket mismatches', () => {
    const build: BuildSelection = {
      cpu: am5Cpu,
      motherboard: lga1700Mobo,
    };
    const report = validateBuildCompatibility(build, INITIAL_PRODUCTS);
    assert.equal(report.isCompatible, false);
    assert.ok(report.issues.some((i) => i.id === 'cpu-mobo-socket' && i.severity === 'blocker'));
  });

  it('produces balance score, benchmarks, and smart fixes for mismatched builds', () => {
    const build: BuildSelection = {
      cpu: am5Cpu,
      motherboard: lga1700Mobo,
      gpu,
    };
    const advisor = computeBuildAdvisor(build, INITIAL_PRODUCTS, ['Gaming']);
    assert.ok(advisor.balanceScore >= 0 && advisor.balanceScore <= 100);
    assert.ok(advisor.benchmarks.length > 0);
    assert.ok(advisor.smartFixes.length > 0);
  });
});

describe('Smartprix-Style Part Comparator & Local AI Assistant', () => {
  it('computes bounded spec scores and highlights advantages across GPUs', () => {
    const gpus = INITIAL_PRODUCTS.filter((p) => p.category === 'gpu').slice(0, 3);
    assert.equal(gpus.length, 3);
    for (const item of gpus) {
      const score = computeSpecScore(item);
      assert.ok(score >= 45 && score <= 99, `unexpected specScore ${score}`);
    }

    const matrix = buildComparisonMatrix(gpus, {}, 'INR');
    assert.equal(matrix.specScores.length, 3);
    assert.equal(matrix.advantagesByProduct.length, 3);
    assert.ok(matrix.sections.length >= 3);
    assert.ok(matrix.topScoreIndices.length >= 1);
  });

  it('generates deterministic local assistant analysis in selected currency', () => {
    const cpu = INITIAL_PRODUCTS.find((p) => p.category === 'cpu');
    const gpu = INITIAL_PRODUCTS.find((p) => p.category === 'gpu');
    const reply = generateLocalAssistantReply({
      question: 'Check compatibility and PSU recommendation for this build',
      selections: { cpu, gpu },
      catalog: INITIAL_PRODUCTS,
      currency: 'INR',
    });
    assert.ok(reply.text.length > 20);
    assert.ok(['fact', 'recommendation', 'analysis'].includes(reply.confidenceTag));
  });
});

describe('Trusted Retailers & Buyhatke Price Intelligence', () => {
  it('returns only Amazon, Flipkart, and Newegg for both IN and US regions', () => {
    const allowed = new Set(['Amazon', 'Amazon.in', 'Flipkart', 'Newegg', 'Newegg Global']);
    const bannedPattern = /mdcomputers|vedant|primeabgb|best\s*buy|elitehubs/i;

    for (const region of ['IN', 'US'] as const) {
      const links = buildTrustedRetailerLinks('AMD Ryzen 7 7800X3D', 369, region);
      assert.equal(links.length, 3);
      assert.equal(links.filter((r) => r.isBestDeal).length, 1);
      for (const r of links) {
        assert.ok(allowed.has(r.name), `unexpected retailer ${r.name}`);
        assert.ok(!bannedPattern.test(r.name) && !bannedPattern.test(r.url), `banned store found: ${r.name}`);
      }
    }
  });

  it('generates Buyhatke price history, stats, verdict, and offers', () => {
    const sample = INITIAL_PRODUCTS.find((p) => p.id === 'gpu-1')!;
    const result = generateBuyhatkeInsights(sample, 'IN', [
      { date: '2026-12-20', price: sample.price, source: 'logged' },
    ]);
    assert.ok(result.priceHistory.length >= 10);
    assert.ok(result.stats.allTimeLow <= result.stats.average90d);
    assert.ok(result.stats.average90d <= result.stats.allTimeHigh);
    assert.ok(result.stats.buyScore >= 0 && result.stats.buyScore <= 100);
    assert.ok(['BUY_NOW', 'FAIR_PRICE', 'WAIT'].includes(result.stats.verdict));
    assert.equal(result.offers.length, 3);
    assert.ok(result.offers.every((o) => ['Amazon', 'Flipkart', 'Newegg'].includes(o.store)));
  });

  it('catches real red flags (non-ATX 3.0 PSU, 240mm AIO on 9950X, B650 BIOS, RAM share) on Syeda build', () => {
    const byId = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));
    const build: BuildSelection = {
      cpu: byId.get('cpu-7'),
      cooler: byId.get('cooler-7'),
      motherboard: byId.get('mobo-1'),
      ram: byId.get('ram-1'),
      storage: byId.get('storage-1'),
      gpu: byId.get('gpu-9'),
      case: byId.get('case-7'),
      psu: byId.get('psu-7'),
    };
    const redFlagReply = generateLocalAssistantReply({
      question: 'any redflags',
      selections: build,
      catalog: INITIAL_PRODUCTS,
      currency: 'INR',
    });
    const verifyReply = generateLocalAssistantReply({
      question: 'Check all my components, verify it everything is right or not',
      selections: build,
      catalog: INITIAL_PRODUCTS,
      currency: 'INR',
    });
    assert.notEqual(redFlagReply.text, verifyReply.text);
    assert.match(redFlagReply.text, /12VHPWR|ATX 3\.0/i);
    assert.match(redFlagReply.text, /240mm|360mm/i);
    assert.match(redFlagReply.text, /BIOS/i);
    assert.match(verifyReply.text, /Slot-by-slot verification/i);
    assert.ok(redFlagReply.suggestedActions?.some((a) => a.type === 'apply_part'));
  });

  it('answers RAM 1080p questions directly and catches Hyper 212 / B760 / 16GB / Q300L red flags', () => {
    const byId = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));
    const build: BuildSelection = {
      cpu: byId.get('cpu-4'),       // i7-14700K
      cooler: byId.get('cooler-9'), // Hyper 212 Black
      motherboard: byId.get('mobo-13'), // B760M DS3H DDR4
      ram: byId.get('ram-2'),       // 16GB DDR4
      storage: byId.get('storage-5'), // Kingston NV2
      gpu: byId.get('gpu-7'),       // RX 7900 XTX
      case: byId.get('case-3'),     // MasterBox Q300L
      psu: byId.get('psu-2'),       // MSI MAG A850GL
    };
    const ramReply = generateLocalAssistantReply({
      question: 'is DDR4 16GB good for 1080p gaming',
      selections: build,
      catalog: INITIAL_PRODUCTS,
      currency: 'INR',
    });
    assert.doesNotMatch(ramReply.text, /Slot-by-slot verification/i);
    assert.match(ramReply.text, /16GB DDR4/i);
    assert.match(ramReply.text, /overkill/i);

    const flagsReply = generateLocalAssistantReply({
      question: 'any red flags?',
      selections: build,
      catalog: INITIAL_PRODUCTS,
      currency: 'INR',
    });
    assert.match(flagsReply.text, /Under-Sized Air Cooler/i);
    assert.match(flagsReply.text, /Unlocked K-Series/i);
    assert.match(flagsReply.text, /16GB RAM/i);
    assert.match(flagsReply.text, /Airflow Hotspot/i);
  });
});
