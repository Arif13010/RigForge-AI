import { BuildSelection, CategoryType, Product } from '../types';
import { formatPrice, CurrencyCode } from './currency';

/**
 * Deterministically auto-fills any empty slots in a partial PC build
 * while respecting already-chosen parts (socket, RAM type, case clearances, wattage).
 */
export function autoCompleteRemainingBuild(
  current: BuildSelection,
  catalog: Product[]
): BuildSelection {
  const next: BuildSelection = { ...current };

  const cpus = catalog.filter((p): p is Extract<Product, { category: 'cpu' }> => p.category === 'cpu');
  const mobos = catalog.filter(
    (p): p is Extract<Product, { category: 'motherboard' }> => p.category === 'motherboard'
  );
  const rams = catalog.filter((p): p is Extract<Product, { category: 'ram' }> => p.category === 'ram');
  const gpus = catalog.filter((p): p is Extract<Product, { category: 'gpu' }> => p.category === 'gpu');
  const storages = catalog.filter(
    (p): p is Extract<Product, { category: 'storage' }> => p.category === 'storage'
  );
  const psus = catalog.filter((p): p is Extract<Product, { category: 'psu' }> => p.category === 'psu');
  const cases = catalog.filter((p): p is Extract<Product, { category: 'case' }> => p.category === 'case');
  const coolers = catalog.filter(
    (p): p is Extract<Product, { category: 'cooler' }> => p.category === 'cooler'
  );

  // 1. CPU (align with selected motherboard socket if motherboard is already picked)
  if (!next.cpu) {
    const moboSocket = next.motherboard?.category === 'motherboard' ? next.motherboard.socket : undefined;
    const pool = moboSocket ? cpus.filter((c) => c.socket === moboSocket) : cpus;
    const preferred =
      pool.find((c) => c.id === 'cpu-3') ||
      pool.find((c) => c.id === 'cpu-1') ||
      [...pool].sort((a, b) => a.price - b.price)[Math.floor(pool.length / 2)] ||
      cpus[0];
    if (preferred) next.cpu = preferred;
  }

  // 2. Motherboard (match CPU socket and RAM generation if RAM is already picked)
  if (!next.motherboard && next.cpu?.category === 'cpu') {
    const cpuSocket = next.cpu.socket;
    const ramType = next.ram?.category === 'ram' ? next.ram.ramType : undefined;
    const matching = mobos
      .filter((m) => m.socket === cpuSocket && (!ramType || m.ramType === ramType))
      .sort((a, b) => a.price - b.price);
    const fallback = mobos.filter((m) => m.socket === cpuSocket).sort((a, b) => a.price - b.price);
    if (matching[0] || fallback[0]) next.motherboard = matching[0] || fallback[0];
  }

  // 3. RAM (match motherboard RAM type, prefer 32GB kit when affordable)
  if (!next.ram) {
    const moboRam = next.motherboard?.category === 'motherboard' ? next.motherboard.ramType : 'DDR5';
    const matching = rams
      .filter((r) => r.ramType === moboRam)
      .sort((a, b) => a.price - b.price);
    const preferred = matching.find((r) => r.capacityGb >= 32) || matching[0] || rams[0];
    if (preferred) next.ram = preferred;
  }

  // 4. GPU (match case maxGpuLength if case already picked)
  if (!next.gpu) {
    const maxLen = next.case?.category === 'case' ? next.case.maxGpuLengthMm : 360;
    const fitting = gpus.filter((g) => g.lengthMm <= maxLen);
    const preferred =
      fitting.find((g) => g.id === 'gpu-1') ||
      fitting.find((g) => g.id === 'gpu-2') ||
      fitting[0] ||
      gpus[0];
    if (preferred) next.gpu = preferred;
  }

  // 5. Storage
  if (!next.storage) {
    next.storage = storages.find((s) => s.capacityGb >= 1000) || storages[0];
  }

  // 6. Cooler (match CPU socket & TDP + case cooler clearance)
  if (!next.cooler && next.cpu?.category === 'cpu') {
    const cpuSocket = next.cpu.socket.toLowerCase();
    const cpuTdp = next.cpu.tdpWatts;
    const maxAirHeight = next.case?.category === 'case' ? next.case.maxCpuCoolerHeightMm : 170;
    const matching = coolers
      .filter(
        (c) =>
          c.supportedSockets.some((s) => s.toLowerCase() === cpuSocket) &&
          c.maxTdpWatts >= cpuTdp &&
          (c.coolerType !== 'Air' || c.heightOrRadiatorMm <= maxAirHeight)
      )
      .sort((a, b) => a.price - b.price);
    next.cooler = matching[0] || coolers[0];
  }

  // 7. Case (fit motherboard, GPU length, air cooler height)
  if (!next.case) {
    const formFactor = next.motherboard?.category === 'motherboard' ? next.motherboard.formFactor : undefined;
    const gpuLen = next.gpu?.category === 'gpu' ? next.gpu.lengthMm : 280;
    const coolerH =
      next.cooler?.category === 'cooler' && next.cooler.coolerType === 'Air'
        ? next.cooler.heightOrRadiatorMm
        : 155;
    const matching = cases
      .filter(
        (c) =>
          (!formFactor || c.supportedFormFactors.includes(formFactor)) &&
          c.maxGpuLengthMm >= gpuLen &&
          c.maxCpuCoolerHeightMm >= coolerH
      )
      .sort((a, b) => a.price - b.price);
    next.case = matching[0] || cases[0];
  }

  // 8. PSU (cover CPU + GPU + 180W + GPU recommended PSU)
  if (!next.psu) {
    const cpuTdp = next.cpu?.category === 'cpu' ? next.cpu.tdpWatts : 105;
    const gpuTdp = next.gpu?.category === 'gpu' ? next.gpu.tdpWatts : 200;
    const gpuRec = next.gpu?.category === 'gpu' ? next.gpu.recommendedPsuWattage : 550;
    const needed = Math.max(cpuTdp + gpuTdp + 180, gpuRec);
    const matching = psus.filter((p) => p.wattage >= needed).sort((a, b) => a.price - b.price);
    next.psu = matching[0] || [...psus].sort((a, b) => b.wattage - a.wattage)[0];
  }

  return next;
}

/**
 * Generates a PCPartPicker-style Markdown / Reddit table for sharing.
 */
export function buildMarkdownTable(
  selections: BuildSelection,
  totalUsd: number,
  currency: CurrencyCode
): string {
  const labels: [CategoryType, string][] = [
    ['cpu', 'CPU'],
    ['cooler', 'CPU Cooler'],
    ['motherboard', 'Motherboard'],
    ['ram', 'Memory'],
    ['storage', 'Storage'],
    ['gpu', 'Video Card'],
    ['case', 'Case'],
    ['psu', 'Power Supply'],
  ];

  const rows = labels.map(([cat, label]) => {
    const p = selections[cat];
    return `| **${label}** | ${p ? p.name : '*Not Selected*'} | ${p ? formatPrice(p.price, currency) : '—'} |`;
  });

  return [
    `[RigForge AI Build](https://rigforge-ai.vercel.app)`,
    '',
    '| Type | Item | Price |',
    '| :--- | :--- | ---: |',
    ...rows,
    `| | **Total** | **${formatPrice(totalUsd, currency)}** |`,
  ].join('\n');
}
