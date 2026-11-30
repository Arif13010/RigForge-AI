import {
  BuildSelection,
  GpuProduct,
  PsuProduct,
  RamProduct,
  StorageProduct,
  UpgradePathReport,
} from '../types';

export function generateLocalUpgradePath(
  selections: BuildSelection,
  primaryUseCases: string[] = []
): UpgradePathReport {
  const useCasesStr =
    primaryUseCases.length > 0 ? primaryUseCases.join(', ') : 'Gaming & Productivity';

  const ram = selections.ram as RamProduct | undefined;
  const storage = selections.storage as StorageProduct | undefined;
  const gpu = selections.gpu as GpuProduct | undefined;
  const cpu = selections.cpu;
  const psu = selections.psu as PsuProduct | undefined;

  const steps = [];

  // Step 1 (6 Months) - RAM upgrade if low, or Storage
  const ramCap = ram?.capacityGb || 16;
  if (!ram || ramCap < 32) {
    steps.push({
      timeline: '6 Months',
      category: 'ram',
      currentPart: ram?.name || '16GB RAM',
      suggestedUpgrade: '32GB (2x16GB) DDR5 6000MHz CL30',
      estimatedCost: 105,
      performanceGainPercent: 22,
      valueRating: 'Very High' as const,
      rationale: `Upgrading to 32GB high-speed RAM eliminates memory paging stutters and keeps multi-tasking smooth during ${useCasesStr}.`,
    });
  } else {
    steps.push({
      timeline: '6 Months',
      category: 'storage',
      currentPart: storage?.name || '500GB/1TB SSD',
      suggestedUpgrade: '2TB PCIe 4.0 NVMe M.2 SSD (7000MB/s)',
      estimatedCost: 139,
      performanceGainPercent: 18,
      valueRating: 'Very High' as const,
      rationale: `Adding a 2TB Gen4 NVMe drive dramatically speeds up game loading times and asset indexing for ${useCasesStr}.`,
    });
  }

  // Step 2 (12 Months) - Storage, Power Supply, or CPU
  if (steps[0].category !== 'storage') {
    steps.push({
      timeline: '12 Months',
      category: 'storage',
      currentPart: storage?.name || 'Primary Storage Drive',
      suggestedUpgrade: '2TB PCIe 4.0 NVMe M.2 SSD',
      estimatedCost: 139,
      performanceGainPercent: 18,
      valueRating: 'High' as const,
      rationale: 'Provides high-throughput dedicated NVMe scratch disk and game library expansion.',
    });
  } else if (!psu || (psu.wattage || 600) < 750) {
    steps.push({
      timeline: '12 Months',
      category: 'psu',
      currentPart: psu?.name || 'Current Power Supply',
      suggestedUpgrade: '850W 80+ Gold Fully Modular ATX 3.0 PSU',
      estimatedCost: 125,
      performanceGainPercent: 12,
      valueRating: 'High' as const,
      rationale: 'Provides clean electrical headroom and transient spike safety for higher wattage next-gen GPU upgrades.',
    });
  } else {
    steps.push({
      timeline: '12 Months',
      category: 'cpu',
      currentPart: cpu?.name || 'Current CPU',
      suggestedUpgrade: 'Next-Gen 8-Core High-IPC Processor',
      estimatedCost: 289,
      performanceGainPercent: 28,
      valueRating: 'High' as const,
      rationale: 'Upgrading processor compute density stabilizes 1% low frame rates and heavy compilation tasks.',
    });
  }

  // Step 3 (18 Months) - GPU
  const gpuVram = gpu?.vramGb || 8;
  steps.push({
    timeline: '18 Months',
    category: 'gpu',
    currentPart: gpu?.name || 'Current Graphics Card',
    suggestedUpgrade: gpuVram < 12 ? '16GB VRAM High-End Graphics Card' : 'Next-Gen Flagship GPU',
    estimatedCost: 529,
    performanceGainPercent: 38,
    valueRating: 'High' as const,
    rationale: `Upgrading the graphics card unlocks higher resolution textures, Ray Tracing, and DLSS/FSR frame generation for future ${useCasesStr} titles.`,
  });

  return {
    primaryTarget: 'Memory Capacity & GPU Longevity',
    overview: `For your ${useCasesStr} targets, upgrading memory bandwidth and expanding fast NVMe storage will yield immediate stability, followed by a GPU step-up for long-term resolution scaling.`,
    steps,
  };
}
