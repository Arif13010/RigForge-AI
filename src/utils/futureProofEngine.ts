import { BuildSelection, CategoryType, ExplanationTone, FutureProofResult } from '../types';

interface ComponentScore {
  category: CategoryType;
  name: string;
  score: number;
  reasonBeginner: string;
  reasonEnthusiast: string;
  suggestedUpgrade: string;
}

export function calculateFutureProofScore(
  build: BuildSelection,
  tone: ExplanationTone = 'beginner',
  estimatedSystemWattage: number = 350
): FutureProofResult {
  const scores: ComponentScore[] = [];

  // 1. GPU
  const gpu = build.gpu;
  if (!gpu || gpu.category !== 'gpu') {
    scores.push({
      category: 'gpu',
      name: 'No Dedicated GPU',
      score: 25,
      reasonBeginner: 'Without a dedicated graphics card, your PC uses integrated graphics which struggles with new games.',
      reasonEnthusiast: 'Integrated graphics lack dedicated VRAM and compute pipeline for 1080p/1440p modern rasterization.',
      suggestedUpgrade: 'Add a dedicated graphics card with at least 12GB VRAM (e.g., RTX 4070 or RX 7800 XT).',
    });
  } else {
    const vram = gpu.vramGb || 8;
    if (vram < 8) {
      scores.push({
        category: 'gpu',
        name: gpu.name,
        score: 35,
        reasonBeginner: 'Your graphics card has less than 8GB of video memory, like a small canvas that gets filled quickly by new games.',
        reasonEnthusiast: 'Sub-8GB VRAM buffer causes heavy texture swapping to system RAM over PCIe bus in modern titles.',
        suggestedUpgrade: 'Upgrade to a 12GB+ VRAM GPU to avoid texture stuttering in future software.',
      });
    } else if (vram === 8) {
      scores.push({
        category: 'gpu',
        name: gpu.name,
        score: 55,
        reasonBeginner: '8GB of video memory is fine today, but new games are starting to need a larger canvas for high graphics settings.',
        reasonEnthusiast: '8GB VRAM allocation limits 1440p/4K high-res texture packs and ray tracing feature sets.',
        suggestedUpgrade: 'Upgrade to a 12GB or 16GB VRAM GPU (e.g. RX 7800 XT / RTX 4070 Super) for multi-year high-texture longevity.',
      });
    } else if (vram < 16) {
      scores.push({
        category: 'gpu',
        name: gpu.name,
        score: 82,
        reasonBeginner: 'Your GPU has plenty of video memory to handle detailed game worlds for years to come.',
        reasonEnthusiast: `${vram}GB VRAM buffer provides ample headroom for high-density framebuffer targets and DLSS/FSR framegen.`,
        suggestedUpgrade: 'No immediate upgrade needed; step up to a 16GB+ flagship GPU when target resolution increases.',
      });
    } else {
      scores.push({
        category: 'gpu',
        name: gpu.name,
        score: 100,
        reasonBeginner: 'Top-tier graphics card memory that can handle giant game worlds without slowing down.',
        reasonEnthusiast: '16GB+ VRAM buffer ensures maximum lifespan for 4K ray tracing, AI models, and heavy rendering workloads.',
        suggestedUpgrade: 'GPU is fully future-proofed for 5+ years.',
      });
    }
  }

  // 2. RAM
  const ram = build.ram;
  if (!ram || ram.category !== 'ram') {
    scores.push({
      category: 'ram',
      name: 'No RAM Selected',
      score: 20,
      reasonBeginner: 'Without RAM, your PC cannot store temporary working memory.',
      reasonEnthusiast: 'Missing RAM prevents system boot and execution pool initialization.',
      suggestedUpgrade: 'Select a 32GB (2x16GB) DDR5 RAM kit.',
    });
  } else {
    const cap = ram.capacityGb || 16;
    const isDdr5 = ram.ramType === 'DDR5';
    if (cap < 16) {
      scores.push({
        category: 'ram',
        name: ram.name,
        score: 30,
        reasonBeginner: 'Under 16GB of memory is like having a tiny desk: opening browser tabs and games together will clog it up.',
        reasonEnthusiast: 'Sub-16GB capacity triggers aggressive Windows pagefile swapping, causing severe 1% low frame drops.',
        suggestedUpgrade: 'Upgrade to at least 16GB (or ideally 32GB) RAM kit.',
      });
    } else if (cap === 16) {
      scores.push({
        category: 'ram',
        name: ram.name,
        score: isDdr5 ? 68 : 55,
        reasonBeginner: '16GB of memory gives you a comfortable desk for today, but modern apps and games like having more room to stretch out.',
        reasonEnthusiast: `16GB ${ram.ramType} capacity meets current minimum game baselines but leaves little buffer for background apps.`,
        suggestedUpgrade: 'Double memory capacity to 32GB (2x16GB) to comfortably handle future multitasking and games.',
      });
    } else if (cap < 32) {
      scores.push({
        category: 'ram',
        name: ram.name,
        score: isDdr5 ? 85 : 75,
        reasonBeginner: 'Good memory capacity that keeps your computer running smoothly with multiple apps open.',
        reasonEnthusiast: `${cap}GB ${ram.ramType} dual-channel configuration provides great bandwidth and memory capacity.`,
        suggestedUpgrade: 'Expand to 32GB+ when running virtual machines or heavy 4K video editing.',
      });
    } else {
      scores.push({
        category: 'ram',
        name: ram.name,
        score: isDdr5 ? 100 : 85,
        reasonBeginner: 'Huge memory desk space! You can open dozens of tabs, stream, and play heavy games all at once.',
        reasonEnthusiast: `${cap}GB ${ram.ramType} high-speed memory ensures maximum throughput for multi-threaded workloads.`,
        suggestedUpgrade: 'RAM capacity is fully future-proofed for years.',
      });
    }
  }

  // 3. CPU
  const cpu = build.cpu;
  if (!cpu || cpu.category !== 'cpu') {
    scores.push({
      category: 'cpu',
      name: 'No Processor Selected',
      score: 20,
      reasonBeginner: 'Without a CPU, your computer has no brain to process instructions.',
      reasonEnthusiast: 'Missing CPU host processor prevents motherboard initialization and instruction pipeline scheduling.',
      suggestedUpgrade: 'Select a modern 6-core or 8-core CPU.',
    });
  } else {
    const cores = cpu.cores || 6;
    if (cores < 6) {
      scores.push({
        category: 'cpu',
        name: cpu.name,
        score: 40,
        reasonBeginner: 'Fewer than 6 workers in your computer brain means heavy new games can cause traffic jams.',
        reasonEnthusiast: 'Quad-core architecture limits thread scheduling concurrency in modern games optimized for 8+ threads.',
        suggestedUpgrade: 'Upgrade to an 8-core CPU (e.g., Ryzen 7 7800X3D or Core i7-13700K).',
      });
    } else if (cores === 6) {
      scores.push({
        category: 'cpu',
        name: cpu.name,
        score: 72,
        reasonBeginner: '6 brain workers is a solid team for gaming today, though heavy background tasks will test their limits in a couple of years.',
        reasonEnthusiast: '6-core / 12-thread CPU is excellent for current 1080p/1440p gaming but has less thread margin for heavy background processing.',
        suggestedUpgrade: 'Upgrade to an 8-core processor when stepping up to heavier multitasking or streaming.',
      });
    } else if (cores <= 8) {
      scores.push({
        category: 'cpu',
        name: cpu.name,
        score: 90,
        reasonBeginner: '8 brain workers provide a fast team that handles gaming, Discord, and streaming without breaking a sweat.',
        reasonEnthusiast: '8-core high-IPC architecture matches current console target thread count and optimizes frame-pacing stability.',
        suggestedUpgrade: 'CPU is well-balanced for 4+ years of gaming and creative software.',
      });
    } else {
      scores.push({
        category: 'cpu',
        name: cpu.name,
        score: 100,
        reasonBeginner: 'A massive team of brain workers that handles heavy 3D rendering and gaming effortlessly.',
        reasonEnthusiast: `${cores}-core / ${cpu.threads || cores * 2}-thread CPU offers exceptional multi-threaded compute density.`,
        suggestedUpgrade: 'CPU thread capacity is fully future-proofed.',
      });
    }
  }

  // 4. Storage
  const storage = build.storage;
  if (!storage || storage.category !== 'storage') {
    scores.push({
      category: 'storage',
      name: 'No Storage Selected',
      score: 20,
      reasonBeginner: 'Without storage, there is nowhere to keep your games or digital files.',
      reasonEnthusiast: 'Missing primary storage drive prevents operating system installation.',
      suggestedUpgrade: 'Add a 1TB or 2TB NVMe PCIe M.2 SSD.',
    });
  } else {
    const cap = storage.capacityGb || 500;
    const isNvme = storage.storageType === 'NVMe';
    if (cap < 1000) {
      scores.push({
        category: 'storage',
        name: storage.name,
        score: 42,
        reasonBeginner: 'Under 1TB of storage is like a tiny backpack — 3 modern games will completely fill it up.',
        reasonEnthusiast: `${cap}GB storage volume fills rapidly given current 100GB+ AAA installation sizes.`,
        suggestedUpgrade: 'Add a secondary 2TB NVMe SSD for game library expansion.',
      });
    } else if (!isNvme) {
      scores.push({
        category: 'storage',
        name: storage.name,
        score: 58,
        reasonBeginner: 'SATA drives are reliable, but NVMe drives load game worlds much faster like instant filing cabinets.',
        reasonEnthusiast: 'SATA interface (550MB/s cap) lacks DirectStorage NVMe high-throughput I/O pipelines.',
        suggestedUpgrade: 'Add a Gen4 NVMe M.2 SSD (5000MB/s+) for instantaneous game load times.',
      });
    } else if (cap < 2000) {
      scores.push({
        category: 'storage',
        name: storage.name,
        score: 82,
        reasonBeginner: '1TB NVMe drive loads games instantly and holds a comfortable collection of titles.',
        reasonEnthusiast: '1TB Gen4 NVMe drive supports DirectStorage throughput and offers fast boot/load times.',
        suggestedUpgrade: 'Add an additional 2TB NVMe drive when library grows.',
      });
    } else {
      scores.push({
        category: 'storage',
        name: storage.name,
        score: 100,
        reasonBeginner: 'Vast storage space with super-fast load speeds for dozens of heavy games.',
        reasonEnthusiast: `${cap >= 2000 ? Math.round(cap / 1000) : cap}TB NVMe drive delivers high I/O throughput for DirectStorage assets.`,
        suggestedUpgrade: 'Storage speed and capacity are fully future-proofed.',
      });
    }
  }

  // 5. Motherboard Platform
  const mobo = build.motherboard;
  if (!mobo || mobo.category !== 'motherboard') {
    scores.push({
      category: 'motherboard',
      name: 'No Motherboard Selected',
      score: 20,
      reasonBeginner: 'Without a motherboard, your components have no circuit board to connect to.',
      reasonEnthusiast: 'Missing motherboard host logic board prevents bus inter-component communication.',
      suggestedUpgrade: 'Select a modern motherboard with DDR5 support.',
    });
  } else {
    const isDdr5 = mobo.ramType === 'DDR5';
    const isPcie5 = mobo.pcieVersion === '5.0';
    if (!isDdr5) {
      scores.push({
        category: 'motherboard',
        name: mobo.name,
        score: 60,
        reasonBeginner: 'Previous-generation motherboard limits how far you can upgrade your CPU and memory in the future.',
        reasonEnthusiast: 'DDR4 motherboard socket platform is end-of-life, restricting drop-in CPU and RAM upgrade paths.',
        suggestedUpgrade: 'Transition to a modern DDR5 motherboard platform for multi-generation upgrade compatibility.',
      });
    } else if (!isPcie5) {
      scores.push({
        category: 'motherboard',
        name: mobo.name,
        score: 88,
        reasonBeginner: 'Modern DDR5 motherboard that will easily support future processor and memory upgrades.',
        reasonEnthusiast: 'DDR5 motherboard platform with PCIe 4.0 provides excellent bandwidth and CPU upgrade longevity.',
        suggestedUpgrade: 'No upgrade needed; platform supports current and next-gen hardware.',
      });
    } else {
      scores.push({
        category: 'motherboard',
        name: mobo.name,
        score: 100,
        reasonBeginner: 'Latest motherboard standard with top-speed connections for future parts.',
        reasonEnthusiast: 'PCIe 5.0 and DDR5 platform provides maximum PCIe lane bandwidth for next-gen GPUs and SSDs.',
        suggestedUpgrade: 'Motherboard platform is fully future-proofed.',
      });
    }
  }

  // 6. Power Supply (PSU)
  const psu = build.psu;
  if (!psu || psu.category !== 'psu') {
    scores.push({
      category: 'psu',
      name: 'No Power Supply Selected',
      score: 20,
      reasonBeginner: 'Without a power supply, your computer has no power source.',
      reasonEnthusiast: 'Missing PSU host power distribution unit.',
      suggestedUpgrade: 'Select a 750W+ 80+ Gold power supply.',
    });
  } else {
    const wattage = psu.wattage || 600;
    const headroom = wattage / (estimatedSystemWattage || 350);
    const gpuNeeds12Vhpwr = Boolean(
      gpu && gpu.category === 'gpu' && /12vhpwr|16-pin/i.test(gpu.powerConnectors || '')
    );
    const psuHasAtx3 = /atx\s*3|pcie\s*5|12vhpwr/i.test(`${psu.name} ${psu.description}`);
    if (headroom < 1.15) {
      scores.push({
        category: 'psu',
        name: psu.name,
        score: 45,
        reasonBeginner: 'Power supply is close to its limit like a full electrical breaker — future upgrade parts won’t fit.',
        reasonEnthusiast: `Wattage capacity (${wattage}W) provides less than 15% transient power spike headroom over system draw (${estimatedSystemWattage}W).`,
        suggestedUpgrade: 'Upgrade PSU to an 850W 80+ Gold ATX 3.0 modular power supply for safe GPU upgrade room.',
      });
    } else if (gpuNeeds12Vhpwr && (!psu.modular || !psuHasAtx3)) {
      scores.push({
        category: 'psu',
        name: psu.name,
        score: 68,
        reasonBeginner: 'Your graphics card uses a newer 16-pin power plug, while this power supply is older/non-modular and relies on adapters.',
        reasonEnthusiast: `${psu.name} lacks native ATX 3.0 / 12VHPWR cabling for ${gpu?.name} and is non-modular, limiting transient spike resilience and clean cable routing.`,
        suggestedUpgrade: 'Step up to an 850W 80+ Gold ATX 3.0 modular PSU with native 12VHPWR (e.g., MSI MAG A850GL or Corsair RM850e).',
      });
    } else if (headroom < 1.35) {
      scores.push({
        category: 'psu',
        name: psu.name,
        score: 75,
        reasonBeginner: 'Good power supply with enough juice for current parts and a minor upgrade.',
        reasonEnthusiast: `${wattage}W PSU gives a clean ~20-30% power buffer over estimated ${estimatedSystemWattage}W system load.`,
        suggestedUpgrade: 'Upgrade to 850W+ when installing a high-wattage flagship GPU in the future.',
      });
    } else {
      scores.push({
        category: 'psu',
        name: psu.name,
        score: 100,
        reasonBeginner: 'Generous power supply capacity that easily powers high-end upgrade parts in the future.',
        reasonEnthusiast: `${wattage}W PSU provides >35% efficiency curve headroom and power spike protection for future upgrades.`,
        suggestedUpgrade: 'Power supply is fully future-proofed.',
      });
    }
  }

  // Identify the weakest link (limiting component)
  scores.sort((a, b) => a.score - b.score);
  const weakest = scores[0];

  const avgScore = Math.round(scores.reduce((acc, curr) => acc + curr.score, 0) / scores.length);
  // Overall score formula: minimum score heavily caps the upper bound
  const overallScore = Math.min(100, Math.max(10, Math.round(weakest.score * 0.55 + avgScore * 0.45)));

  // Map 0-100 score to estimated years (1.0 to 5.5 years)
  const estimatedYears = Math.min(5.5, Math.max(1.0, Math.round((0.8 + (overallScore / 100) * 4.7) * 10) / 10));

  const explanation =
    weakest.score >= 95
      ? tone === 'beginner'
        ? 'All core parts meet modern longevity standards with no immediate bottleneck for 5+ years.'
        : 'Every scored subsystem (VRAM, DDR5 capacity, core count, NVMe, platform, PSU headroom) clears current 5-year longevity baselines.'
      : tone === 'beginner'
      ? weakest.reasonBeginner
      : weakest.reasonEnthusiast;

  return {
    score: overallScore,
    estimatedYears,
    limitingComponent: weakest.category,
    limitingComponentName: weakest.score >= 95 ? 'None (All Balanced)' : weakest.name,
    limitingComponentReason: explanation,
    suggestedUpgrade:
      weakest.score >= 95
        ? 'No urgent upgrade needed — monitor GPU and PSU headroom only if moving to a flagship next-gen card.'
        : weakest.suggestedUpgrade,
    explanation,
  };
}
