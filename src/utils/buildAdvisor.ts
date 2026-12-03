import type {
  BuildSelection,
  CategoryType,
  CompatibilityIssue,
  CpuProduct,
  GpuProduct,
  Product,
  PsuProduct,
  RamProduct,
  StorageProduct,
} from '../types.js';
import { validateBuildCompatibility } from './compatibilityEngine.js';
import { detectProactiveSuggestions } from './proactiveSuggestionsEngine.js';

export interface SmartFixSuggestion {
  id: string;
  title: string;
  description: string;
  severity: 'blocker' | 'warning' | 'optimization';
  targetCategory: CategoryType;
  replacementProduct?: Product;
  priceDelta?: number;
}

export interface BenchmarkEntry {
  title: string;
  subtitle: string;
  metric: string;
  tier: 'Ultra' | 'Great' | 'Fair' | 'Limited';
}

export interface BuildAdvisorReport {
  balanceScore: number;
  bottleneckStatus: 'Balanced' | 'CPU-Bound' | 'GPU-Bound' | 'Incomplete';
  bottleneckSummary: string;
  cpuLoadPct: number;
  gpuLoadPct: number;
  benchmarks: BenchmarkEntry[];
  smartFixes: SmartFixSuggestion[];
}

function findBestCompatibleCandidate(
  build: BuildSelection,
  catalog: Product[],
  category: CategoryType,
  predicate: (p: Product) => boolean,
  scoreFn: (p: Product) => number = (p) => p.price
): Product | undefined {
  const candidates = catalog
    .filter((p) => p.category === category && p.id !== build[category]?.id && predicate(p))
    .sort((a, b) => scoreFn(a) - scoreFn(b));

  for (const candidate of candidates) {
    const trial: BuildSelection = { ...build, [category]: candidate };
    if (validateBuildCompatibility(trial).isCompatible) {
      return candidate;
    }
  }
  return undefined;
}

function estimateBenchmarkSuite(
  cpu?: CpuProduct,
  gpu?: GpuProduct,
  ram?: RamProduct
): BenchmarkEntry[] {
  if (!cpu && !gpu) return [];

  const gpuScore = gpu
    ? gpu.price * 1.15 + (gpu.vramGb || 8) * 18 + (gpu.tdpWatts || 150) * 0.4
    : 75;
  const cpuScore = cpu
    ? cpu.cores * 22 + (cpu.boostClockGhz || 4.0) * 32 + (cpu.name.includes('X3D') ? 160 : 0)
    : 120;
  const ramBonus = (ram?.capacityGb || 16) >= 32 ? 1.06 : (ram?.moduleCount || 2) === 1 ? 0.9 : 1.0;

  const esportsFps = Math.round(Math.min(540, Math.max(75, (cpuScore * 0.55 + gpuScore * 0.35) * 0.72 * ramBonus)));
  const aaa1440Fps = Math.round(Math.min(220, Math.max(28, (gpuScore * 0.78 + cpuScore * 0.22) * 0.145 * ramBonus)));
  const fourKFps = Math.round(Math.min(145, Math.max(18, (gpuScore * 0.88 + cpuScore * 0.12) * 0.088 * ramBonus)));

  const tierForFps = (fps: number, high: number, mid: number): BenchmarkEntry['tier'] =>
    fps >= high ? 'Ultra' : fps >= mid ? 'Great' : fps >= mid * 0.65 ? 'Fair' : 'Limited';

  const creatorScore = cpuScore * 0.55 + gpuScore * 0.35 + ((ram?.capacityGb || 16) >= 32 ? 140 : 40);
  const creatorRating =
    creatorScore >= 780
      ? { metric: 'Pro 4K/8K', tier: 'Ultra' as const }
      : creatorScore >= 520
      ? { metric: 'Fast 4K', tier: 'Great' as const }
      : creatorScore >= 340
      ? { metric: 'Smooth 1080p', tier: 'Fair' as const }
      : { metric: 'Light Edits', tier: 'Limited' as const };

  return [
    {
      title: 'Valorant / CS2',
      subtitle: '1080p Competitive',
      metric: `${esportsFps} FPS`,
      tier: tierForFps(esportsFps, 240, 144),
    },
    {
      title: 'Cyberpunk 2077',
      subtitle: '1440p High',
      metric: `${aaa1440Fps} FPS`,
      tier: tierForFps(aaa1440Fps, 100, 65),
    },
    {
      title: 'AAA Ray-Traced',
      subtitle: '4K DLSS / FSR',
      metric: `${fourKFps} FPS`,
      tier: tierForFps(fourKFps, 75, 50),
    },
    {
      title: 'Blender / Resolve',
      subtitle: 'Render & Export',
      metric: creatorRating.metric,
      tier: creatorRating.tier,
    },
  ];
}

export function computeBuildAdvisor(
  build: BuildSelection,
  catalog: Product[],
  primaryUseCases: string[] = []
): BuildAdvisorReport {
  const cpu = build.cpu?.category === 'cpu' ? build.cpu : undefined;
  const gpu = build.gpu?.category === 'gpu' ? build.gpu : undefined;
  const ram = build.ram?.category === 'ram' ? build.ram : undefined;
  const psu = build.psu?.category === 'psu' ? build.psu : undefined;
  const pcCase = build.case?.category === 'case' ? build.case : undefined;
  const cooler = build.cooler?.category === 'cooler' ? build.cooler : undefined;
  const mobo = build.motherboard?.category === 'motherboard' ? build.motherboard : undefined;
  const storage = build.storage?.category === 'storage' ? build.storage : undefined;

  const compat = validateBuildCompatibility(build, catalog);
  const proactive = detectProactiveSuggestions(build, primaryUseCases);

  // 1. CPU vs GPU balance
  let balanceScore = 0;
  let bottleneckStatus: BuildAdvisorReport['bottleneckStatus'] = 'Incomplete';
  let bottleneckSummary = 'Select both a CPU and GPU to evaluate frame-time balance and bottleneck headroom.';
  let cpuLoadPct = 0;
  let gpuLoadPct = 0;

  if (cpu && gpu) {
    const cpuTier = cpu.cores * 20 + cpu.boostClockGhz * 25 + (cpu.name.includes('X3D') ? 140 : 0) + cpu.price * 0.25;
    const gpuTier = gpu.price * 0.72 + (gpu.vramGb || 8) * 16 + (gpu.tdpWatts || 150) * 0.35;
    const ratio = gpuTier / Math.max(cpuTier, 1);

    if (ratio > 1.75) {
      bottleneckStatus = 'CPU-Bound';
      balanceScore = Math.max(48, Math.round(100 - (ratio - 1.55) * 32));
      cpuLoadPct = 95;
      gpuLoadPct = Math.max(68, Math.round(98 - (ratio - 1.55) * 18));
      bottleneckSummary = `${gpu.name} outpaces ${cpu.name} in high-FPS 1080p scenes; stepping up CPU cores/cache will lift 1% low frame stability.`;
    } else if (ratio < 0.72) {
      bottleneckStatus = 'GPU-Bound';
      balanceScore = Math.max(52, Math.round(100 - (0.85 - ratio) * 45));
      cpuLoadPct = Math.max(42, Math.round(ratio * 78));
      gpuLoadPct = 99;
      bottleneckSummary = `${cpu.name} has ample headroom over ${gpu.name}; at 1440p/4K your graphics card is the primary frame-rate limiter.`;
    } else {
      bottleneckStatus = 'Balanced';
      balanceScore = Math.min(99, Math.round(96 - Math.abs(ratio - 1.15) * 18));
      cpuLoadPct = 76;
      gpuLoadPct = 96;
      bottleneckSummary = `${cpu.name} and ${gpu.name} form a well-matched pairing with clean CPU frame-pacing and high GPU utilization.`;
    }
  }

  // 2. Actionable Smart Fixes (from compatibility issues + proactive suggestions)
  const smartFixes: SmartFixSuggestion[] = [];
  const seenIds = new Set<string>();

  const pushFix = (fix: SmartFixSuggestion) => {
    if (seenIds.has(fix.id)) return;
    seenIds.add(fix.id);
    smartFixes.push(fix);
  };

  for (const issue of compat.issues) {
    let targetCategory: CategoryType = issue.affectedCategories[0] || 'cpu';
    let replacement: Product | undefined;

    if (issue.id === 'cpu-mobo-socket' && cpu) {
      targetCategory = 'motherboard';
      replacement = findBestCompatibleCandidate(
        build,
        catalog,
        'motherboard',
        (m) => m.category === 'motherboard' && m.socket.toLowerCase() === cpu.socket.toLowerCase()
      );
    } else if ((issue.id === 'ram-mobo-type' || issue.id === 'ram-mobo-capacity' || issue.id === 'ram-mobo-slots') && mobo) {
      targetCategory = 'ram';
      replacement = findBestCompatibleCandidate(
        build,
        catalog,
        'ram',
        (r) =>
          r.category === 'ram' &&
          r.ramType === mobo.ramType &&
          r.capacityGb <= mobo.maxRamGb &&
          r.moduleCount <= mobo.maxRamSlots &&
          r.capacityGb >= 16
      );
    } else if (issue.id === 'mobo-case-formfactor' && mobo) {
      targetCategory = 'case';
      replacement = findBestCompatibleCandidate(
        build,
        catalog,
        'case',
        (c) => c.category === 'case' && c.supportedFormFactors.includes(mobo.formFactor)
      );
    } else if (issue.id === 'gpu-case-clearance' && gpu) {
      targetCategory = 'case';
      replacement = findBestCompatibleCandidate(
        build,
        catalog,
        'case',
        (c) => c.category === 'case' && c.maxGpuLengthMm >= gpu.lengthMm
      );
    } else if (
      (issue.id === 'cooler-cpu-socket' ||
        issue.id === 'cooler-case-height' ||
        issue.id === 'cooler-tdp-insufficient' ||
        issue.id === 'cooler-tdp-warning' ||
        issue.id === 'cooler-case-radiator') &&
      cpu
    ) {
      targetCategory = 'cooler';
      replacement = findBestCompatibleCandidate(
        build,
        catalog,
        'cooler',
        (cl) =>
          cl.category === 'cooler' &&
          cl.supportedSockets.some((s) => s.toLowerCase() === cpu.socket.toLowerCase()) &&
          cl.maxTdpWatts >= cpu.tdpWatts &&
          (!pcCase || cl.coolerType !== 'Air' || cl.heightOrRadiatorMm <= pcCase.maxCpuCoolerHeightMm)
      );
    } else if (issue.id === 'psu-wattage-underpowered' || issue.id === 'psu-wattage-headroom-warning') {
      targetCategory = 'psu';
      replacement = findBestCompatibleCandidate(
        build,
        catalog,
        'psu',
        (p) => p.category === 'psu' && p.wattage >= compat.metrics.recommendedPsuWattage
      );
    } else if (issue.id === 'cpu-no-igpu-display') {
      targetCategory = 'gpu';
      replacement = findBestCompatibleCandidate(
        build,
        catalog,
        'gpu',
        (g) => g.category === 'gpu' && (!pcCase || g.lengthMm <= pcCase.maxGpuLengthMm)
      );
    }

    const currentPrice = build[targetCategory]?.price || 0;
    pushFix({
      id: `compat-${issue.id}`,
      title: issue.title,
      description: issue.suggestion || issue.description,
      severity: issue.severity,
      targetCategory,
      replacementProduct: replacement,
      priceDelta: replacement ? replacement.price - currentPrice : undefined,
    });
  }

  for (const s of proactive) {
    let targetCategory: CategoryType = s.affectedCategories[0] || 'ram';
    let replacement: Product | undefined;

    if (s.type === 'ram_channel' || s.type === 'ram_capacity') {
      targetCategory = 'ram';
      const wantedCap = s.type === 'ram_capacity' ? 32 : Math.max(16, ram?.capacityGb || 16);
      replacement = findBestCompatibleCandidate(
        build,
        catalog,
        'ram',
        (r) =>
          r.category === 'ram' &&
          r.moduleCount >= 2 &&
          r.capacityGb >= wantedCap &&
          (!mobo || (r.ramType === mobo.ramType && r.moduleCount <= mobo.maxRamSlots))
      );
    } else if (s.type === 'storage') {
      targetCategory = 'storage';
      replacement = findBestCompatibleCandidate(
        build,
        catalog,
        'storage',
        (st) => st.category === 'storage' && st.storageType === 'NVMe' && st.capacityGb >= 1000
      );
    } else if (s.type === 'psu_buffer' && psu) {
      targetCategory = 'psu';
      replacement = findBestCompatibleCandidate(
        build,
        catalog,
        'psu',
        (p) => p.category === 'psu' && p.wattage >= Math.max(compat.metrics.recommendedPsuWattage, psu.wattage + 100)
      );
    } else if (s.type === 'vram' && gpu) {
      targetCategory = 'gpu';
      replacement = findBestCompatibleCandidate(
        build,
        catalog,
        'gpu',
        (g) =>
          g.category === 'gpu' &&
          g.vramGb >= 12 &&
          (!pcCase || g.lengthMm <= pcCase.maxGpuLengthMm)
      );
    }

    const currentPrice = build[targetCategory]?.price || 0;
    pushFix({
      id: s.id,
      title: s.title.replace(/^PROACTIVE SOFT SUGGESTION:\s*/i, ''),
      description: s.recommendation,
      severity: 'optimization',
      targetCategory,
      replacementProduct: replacement,
      priceDelta: replacement ? replacement.price - currentPrice : undefined,
    });
  }

  return {
    balanceScore,
    bottleneckStatus,
    bottleneckSummary,
    cpuLoadPct,
    gpuLoadPct,
    benchmarks: estimateBenchmarkSuite(cpu, gpu, ram),
    smartFixes: smartFixes.slice(0, 5),
  };
}
