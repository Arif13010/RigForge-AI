import { BuildSelection, Product } from '../types';

export interface PerformanceEstimate {
  tierLabel: string;
  tierBadgeColor: string;
  summaryText: string;
  resolutionRatings: {
    res1080p: { fps: string; quality: string; rating: 'Unplayable' | 'Fair' | 'Great' | 'Ultra' };
    res1440p: { fps: string; quality: string; rating: 'Unplayable' | 'Fair' | 'Great' | 'Ultra' };
    res4k: { fps: string; quality: string; rating: 'Unplayable' | 'Fair' | 'Great' | 'Ultra' };
  };
  workloadRatings: {
    videoEditing: string;
    threeDRendering: string;
    multitasking: string;
  };
  disclaimer: string;
}

export function calculateEstimatedPerformance(build: BuildSelection): PerformanceEstimate {
  const cpu = build.cpu?.category === 'cpu' ? build.cpu : undefined;
  const gpu = build.gpu?.category === 'gpu' ? build.gpu : undefined;
  const ram = build.ram?.category === 'ram' ? build.ram : undefined;

  const selectedCount = Object.values(build).filter(Boolean).length;

  if (!cpu && !gpu) {
    return {
      tierLabel: 'Incomplete Build',
      tierBadgeColor: 'bg-white/10 text-white/50 border-white/20',
      summaryText: 'Select a CPU and GPU to view real-time estimated performance metrics.',
      resolutionRatings: {
        res1080p: { fps: '--', quality: 'Pending Parts', rating: 'Unplayable' },
        res1440p: { fps: '--', quality: 'Pending Parts', rating: 'Unplayable' },
        res4k: { fps: '--', quality: 'Pending Parts', rating: 'Unplayable' },
      },
      workloadRatings: {
        videoEditing: 'Select CPU & RAM',
        threeDRendering: 'Select GPU',
        multitasking: 'Select RAM',
      },
      disclaimer: 'Estimates generated once key hardware (CPU & GPU) are selected.',
    };
  }

  const gpuPrice = gpu?.price || 0;
  const cpuPrice = cpu?.price || 0;
  const ramGb = ram?.capacityGb || 16;

  // Calculate composite score
  const score = gpuPrice * 1.5 + cpuPrice * 0.8 + (ramGb >= 32 ? 100 : 0);

  if (score > 1300 || gpuPrice >= 800) {
    return {
      tierLabel: '4K Ultra & Workstation Beast',
      tierBadgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
      summaryText: 'Top-tier performance designed for uncompromised 4K ray-traced gaming, high-framerate 1440p, and heavy 4K/8K workstation rendering.',
      resolutionRatings: {
        res1080p: { fps: '240+ FPS', quality: 'Max / Competitive', rating: 'Ultra' },
        res1440p: { fps: '160+ FPS', quality: 'Ultra Ray-Tracing', rating: 'Ultra' },
        res4k: { fps: '85-120 FPS', quality: 'High / DLSS / FSR', rating: 'Ultra' },
      },
      workloadRatings: {
        videoEditing: 'Pro 4K/8K Timelines & Multi-layer Effects',
        threeDRendering: 'Blender / Cycles GPU Accelerated Fast Render',
        multitasking: `${ramGb}GB RAM — Heavy Docker / Multi-Monitor Studio`,
      },
      disclaimer: 'Estimated performance based on synthetic component benchmarks & game profile averages. Actual FPS varies by resolution & graphics settings.',
    };
  } else if (score > 700 || gpuPrice >= 350) {
    return {
      tierLabel: '1440p High-Refresh Sweet Spot',
      tierBadgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      summaryText: 'Excellent high-FPS 1440p gaming machine. Smooth frame rates in AAA titles and esports games, with strong 4K video editing capability.',
      resolutionRatings: {
        res1080p: { fps: '180+ FPS', quality: 'Ultra Settings', rating: 'Ultra' },
        res1440p: { fps: '100-140 FPS', quality: 'High / Ultra', rating: 'Great' },
        res4k: { fps: '50-70 FPS', quality: 'Medium / Upscaled', rating: 'Fair' },
      },
      workloadRatings: {
        videoEditing: 'Smooth 4K Timeline scrubbing & 1080p export',
        threeDRendering: 'Capable 3D viewports & CUDA/ROCm rendering',
        multitasking: `${ramGb}GB RAM — Multi-tab browsing & background streams`,
      },
      disclaimer: 'Estimated performance based on synthetic component benchmarks & game profile averages. Actual FPS varies by resolution & graphics settings.',
    };
  } else if (score > 350 || gpuPrice >= 180) {
    return {
      tierLabel: '1080p Esports & Budget Champ',
      tierBadgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
      summaryText: 'Great value build for 1080p gaming in competitive titles like Fortnite, Valorant, and COD, plus everyday media creation.',
      resolutionRatings: {
        res1080p: { fps: '100-140 FPS', quality: 'High Settings', rating: 'Great' },
        res1440p: { fps: '60-80 FPS', quality: 'Medium Settings', rating: 'Fair' },
        res4k: { fps: '30-45 FPS', quality: 'Low / Upscaled', rating: 'Unplayable' },
      },
      workloadRatings: {
        videoEditing: 'Fast 1080p video clips & YouTube editing',
        threeDRendering: 'Basic 3D modeling & CAD viewports',
        multitasking: `${ramGb}GB RAM — Everyday workspace & office apps`,
      },
      disclaimer: 'Estimated performance based on synthetic component benchmarks & game profile averages. Actual FPS varies by resolution & graphics settings.',
    };
  } else {
    return {
      tierLabel: 'Entry Level / Everyday Office',
      tierBadgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      summaryText: 'Entry-level configuration suited for light 1080p esports, web browsing, homework, and home office productivity.',
      resolutionRatings: {
        res1080p: { fps: '60-90 FPS', quality: 'Low / Medium Esports', rating: 'Fair' },
        res1440p: { fps: '30-45 FPS', quality: 'Low Settings', rating: 'Unplayable' },
        res4k: { fps: '20 FPS', quality: 'Not Recommended', rating: 'Unplayable' },
      },
      workloadRatings: {
        videoEditing: 'Basic 1080p video cutting',
        threeDRendering: 'Light 2D/3D design',
        multitasking: `${ramGb}GB RAM — Web browsing & documents`,
      },
      disclaimer: 'Estimated performance based on synthetic component benchmarks & game profile averages. Actual FPS varies by resolution & graphics settings.',
    };
  }
}
