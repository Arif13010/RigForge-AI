import { BuildSelection, CategoryType, ProactiveSoftSuggestion } from '../types';

export function detectProactiveSuggestions(
  build: BuildSelection,
  primaryUseCases: string[] = []
): ProactiveSoftSuggestion[] {
  const suggestions: ProactiveSoftSuggestion[] = [];

  const cpu = build.cpu?.category === 'cpu' ? build.cpu : undefined;
  const gpu = build.gpu?.category === 'gpu' ? build.gpu : undefined;
  const ram = build.ram?.category === 'ram' ? build.ram : undefined;
  const storage = build.storage?.category === 'storage' ? build.storage : undefined;
  const psu = build.psu?.category === 'psu' ? build.psu : undefined;

  // 1. Bottleneck Analysis (CPU vs GPU Tier Imbalance)
  if (cpu && gpu) {
    if (cpu.price > gpu.price * 2.2 && gpu.price < 300) {
      suggestions.push({
        id: 'soft-cpu-gpu-imbalance-heavy-cpu',
        type: 'bottleneck',
        title: 'PROACTIVE SOFT SUGGESTION: CPU/GPU Performance Bottleneck',
        description: `You paired a high-tier CPU (${cpu.name}, $${cpu.price}) with an entry GPU (${gpu.name}, $${gpu.price}). In gaming and 3D rendering, your graphics card will hit 100% load while the CPU stays mostly idle.`,
        impact: 'high',
        recommendation: `Consider allocating ~$100-$150 from the CPU toward a faster graphics card for 35%+ higher frame rates.`,
        affectedCategories: ['cpu', 'gpu'],
      });
    } else if (gpu.price > cpu.price * 3.8 && cpu.price < 180) {
      suggestions.push({
        id: 'soft-cpu-gpu-imbalance-heavy-gpu',
        type: 'bottleneck',
        title: 'PROACTIVE SOFT SUGGESTION: High-End GPU / Entry CPU Bottleneck',
        description: `Your GPU (${gpu.name}) is significantly more powerful than your CPU (${cpu.name}). In high-FPS competitive games or CPU-bound titles, the CPU may limit maximum frame rates and 1% low frame consistency.`,
        impact: 'medium',
        recommendation: `Stepping up to a mid-range 6-core or 8-core CPU will unlock smoother frame times with this GPU.`,
        affectedCategories: ['cpu', 'gpu'],
      });
    }
  }

  // 2. Single-Channel RAM Detection
  if (ram) {
    if (ram.moduleCount === 1) {
      suggestions.push({
        id: 'soft-ram-single-channel',
        type: 'ram_channel',
        title: 'PROACTIVE SOFT SUGGESTION: Single-Channel RAM Bandwidth Penalty',
        description: `A single stick of ${ram.capacityGb}GB RAM operates in single-channel mode, halving memory bandwidth compared to dual-channel (2x sticks).`,
        impact: 'medium',
        recommendation: `Switch to a 2x${Math.round(ram.capacityGb / 2)}GB RAM kit to gain 10-18% higher gaming FPS and smoother multitasking.`,
        affectedCategories: ['ram'],
      });
    }

    // 3. RAM Capacity Soft Warning for Heavy Use Cases
    const heavyWorkloads = [
      'gaming_1440p_4k',
      'video_editing',
      'rendering_3d',
      'data_science',
      'virtualization',
    ];
    const isHeavyWorkloadSelected = primaryUseCases.some((u) => heavyWorkloads.includes(u));

    if (ram.capacityGb < 32 && isHeavyWorkloadSelected) {
      suggestions.push({
        id: 'soft-ram-capacity-heavy',
        type: 'ram_capacity',
        title: 'PROACTIVE SOFT SUGGESTION: 32GB RAM Recommended for Workloads',
        description: `Your selected build has ${ram.capacityGb}GB RAM. For modern 1440p/4K gaming, 4K timeline editing, or 3D rendering, 16GB can cause disk swapping and stutter.`,
        impact: 'medium',
        recommendation: `Upgrade to a 32GB (2x16GB) RAM kit for smoother project loading and headroom.`,
        affectedCategories: ['ram'],
      });
    }
  }

  // 4. VRAM Soft Warning
  if (gpu) {
    const isHighResOrEditing = primaryUseCases.some((u) =>
      ['gaming_1440p_4k', 'video_editing', 'rendering_3d'].includes(u)
    );
    if (gpu.vramGb < 8 && isHighResOrEditing) {
      suggestions.push({
        id: 'soft-vram-caution',
        type: 'vram',
        title: 'PROACTIVE SOFT SUGGESTION: Limited GPU VRAM',
        description: `Your graphics card has ${gpu.vramGb}GB VRAM. High-resolution texture packs in modern AAA titles or 4K video effects frequently consume 8GB+ VRAM.`,
        impact: 'medium',
        recommendation: `Consider a GPU with at least 8GB to 12GB VRAM for high-texture stability.`,
        affectedCategories: ['gpu'],
      });
    }
  }

  // 5. Storage Space Soft Warning
  if (storage) {
    if (storage.capacityGb <= 512) {
      suggestions.push({
        id: 'soft-storage-capacity',
        type: 'storage',
        title: 'PROACTIVE SOFT SUGGESTION: Storage Capacity Constraint',
        description: `500GB SSD fill up very quickly after installing Windows (~40GB) and 2-3 modern AAA titles (80-150GB each).`,
        impact: 'low',
        recommendation: `A 1TB NVMe SSD usually costs only ~$25 more and doubles your storage capacity.`,
        affectedCategories: ['storage'],
      });
    }
  }

  // 6. Power Supply Headroom Soft Warning
  if (psu && cpu && gpu) {
    const totalTdp = (cpu.tdpWatts || 65) + (gpu.tdpWatts || 150) + 75;
    if (psu.wattage < totalTdp * 1.2) {
      suggestions.push({
        id: 'soft-psu-buffer',
        type: 'psu_buffer',
        title: 'PROACTIVE SOFT SUGGESTION: Power Supply Surge Buffer',
        description: `Your ${psu.wattage}W PSU covers base estimated draw (${totalTdp}W), but leaves less than 20% buffer for transient power spikes when gaming.`,
        impact: 'medium',
        recommendation: `A ${Math.ceil((totalTdp * 1.3) / 50) * 50}W PSU provides optimal energy efficiency and fan acoustic curves.`,
        affectedCategories: ['psu'],
      });
    }
  }

  return suggestions;
}
