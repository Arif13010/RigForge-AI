import { BuildSelection, CategoryType, CompatibilityIssue, CompatibilityReport, Product } from '../types';

const CORE_CATEGORIES: CategoryType[] = [
  'cpu',
  'motherboard',
  'ram',
  'gpu',
  'storage',
  'psu',
  'case',
  'cooler',
];

export function validateBuildCompatibility(build: BuildSelection, catalog?: Product[]): CompatibilityReport {
  const issues: CompatibilityIssue[] = [];

  const cpu = build.cpu?.category === 'cpu' ? build.cpu : undefined;
  const motherboard = build.motherboard?.category === 'motherboard' ? build.motherboard : undefined;
  const ram = build.ram?.category === 'ram' ? build.ram : undefined;
  const gpu = build.gpu?.category === 'gpu' ? build.gpu : undefined;
  const storage = build.storage?.category === 'storage' ? build.storage : undefined;
  const psu = build.psu?.category === 'psu' ? build.psu : undefined;
  const pcCase = build.case?.category === 'case' ? build.case : undefined;
  const cooler = build.cooler?.category === 'cooler' ? build.cooler : undefined;

  // Calculate Metrics
  const cpuTdp = cpu?.tdpWatts || 0;
  const gpuTdp = gpu?.tdpWatts || 0;
  const baseSystemWattage = 75; // motherboard, fans, storage, RAM
  const totalTdpWatts = cpuTdp + gpuTdp;
  const estimatedSystemWattage = totalTdpWatts + baseSystemWattage;

  let recommendedPsuWattage = Math.max(
    estimatedSystemWattage + 120,
    gpu?.recommendedPsuWattage || 500
  );

  // Catalog lookup map for live prices
  const catalogMap = catalog ? new Map<string, Product>(catalog.map((p) => [p.id, p])) : null;

  // STRICTLY calculate selected core parts only (8 core categories)
  const selectedCoreProducts: Product[] = CORE_CATEGORIES
    .map((cat) => {
      const selected = build[cat];
      if (!selected) return null;
      if (catalogMap) {
        return catalogMap.get(selected.id) || selected;
      }
      return selected;
    })
    .filter(Boolean) as Product[];

  const totalPrice = selectedCoreProducts.reduce((sum, item) => sum + (Number(item.price) || 0), 0);

  // 1. CPU Socket ↔ Motherboard Socket
  if (cpu && motherboard) {
    if (cpu.socket.toLowerCase() !== motherboard.socket.toLowerCase()) {
      issues.push({
        id: 'cpu-mobo-socket',
        category: 'cpu',
        severity: 'blocker',
        title: 'CPU Socket Incompatibility',
        description: `The CPU socket (${cpu.socket}) does not match the motherboard socket (${motherboard.socket}). They cannot be physically installed together.`,
        affectedCategories: ['cpu', 'motherboard'],
        suggestion: `Choose a motherboard with socket ${cpu.socket} or a CPU with socket ${motherboard.socket}.`,
      });
    }
  }

  // 2. RAM Type ↔ Motherboard RAM Type
  if (ram && motherboard) {
    if (ram.ramType !== motherboard.ramType) {
      issues.push({
        id: 'ram-mobo-type',
        category: 'ram',
        severity: 'blocker',
        title: 'RAM Generation Mismatch',
        description: `The RAM is ${ram.ramType}, but the motherboard only supports ${motherboard.ramType}. RAM slots are physically key-notch locked.`,
        affectedCategories: ['ram', 'motherboard'],
        suggestion: `Select ${motherboard.ramType} RAM for this motherboard.`,
      });
    }

    if (ram.capacityGb > motherboard.maxRamGb) {
      issues.push({
        id: 'ram-mobo-capacity',
        category: 'ram',
        severity: 'blocker',
        title: 'RAM Capacity Exceeds Motherboard Maximum',
        description: `Selected RAM (${ram.capacityGb}GB) exceeds the motherboard's maximum supported capacity (${motherboard.maxRamGb}GB).`,
        affectedCategories: ['ram', 'motherboard'],
        suggestion: `Choose a RAM kit with ${motherboard.maxRamGb}GB or less.`,
      });
    }

    if (ram.moduleCount > motherboard.maxRamSlots) {
      issues.push({
        id: 'ram-mobo-slots',
        category: 'ram',
        severity: 'blocker',
        title: 'Too Many RAM Sticks for Motherboard Slots',
        description: `Selected RAM kit includes ${ram.moduleCount} modules, but ${motherboard.name} only has ${motherboard.maxRamSlots} DIMM slots.`,
        affectedCategories: ['ram', 'motherboard'],
        suggestion: `Pick a ${motherboard.maxRamSlots}-stick or fewer RAM kit, or a motherboard with ${ram.moduleCount}+ DIMM slots.`,
      });
    }
  }

  // 3. Motherboard Form Factor ↔ Case Supported Form Factors
  if (motherboard && pcCase) {
    if (!pcCase.supportedFormFactors.includes(motherboard.formFactor)) {
      issues.push({
        id: 'mobo-case-formfactor',
        category: 'motherboard',
        severity: 'blocker',
        title: 'Motherboard Does Not Fit in Case',
        description: `The ${motherboard.formFactor} motherboard is too large or lacks standoff mounts for the ${pcCase.name} case (supports: ${pcCase.supportedFormFactors.join(', ')}).`,
        affectedCategories: ['motherboard', 'case'],
        suggestion: `Pick an ${pcCase.supportedFormFactors.join(' or ')} motherboard or a larger case.`,
      });
    }
  }

  // 4. GPU Length ↔ Case Max GPU Clearance
  if (gpu && pcCase) {
    if (gpu.lengthMm > pcCase.maxGpuLengthMm) {
      issues.push({
        id: 'gpu-case-clearance',
        category: 'gpu',
        severity: 'blocker',
        title: 'Graphics Card Too Long for Case',
        description: `The GPU length (${gpu.lengthMm}mm) exceeds the case's maximum GPU clearance (${pcCase.maxGpuLengthMm}mm).`,
        affectedCategories: ['gpu', 'case'],
        suggestion: `Choose a dual-fan or shorter GPU under ${pcCase.maxGpuLengthMm}mm, or a larger case.`,
      });
    }
  }

  // 5. CPU Cooler Clearance & Socket
  if (cooler) {
    if (cpu) {
      const socketMatch = cooler.supportedSockets.some(
        (s) => s.toLowerCase() === cpu.socket.toLowerCase()
      );
      if (!socketMatch) {
        issues.push({
          id: 'cooler-cpu-socket',
          category: 'cooler',
          severity: 'blocker',
          title: 'Cooler Socket Mounting Incompatibility',
          description: `The CPU cooler does not include bracket hardware for socket ${cpu.socket} (supports: ${cooler.supportedSockets.join(', ')}).`,
          affectedCategories: ['cooler', 'cpu'],
          suggestion: `Select a CPU cooler that explicitly lists ${cpu.socket} bracket support.`,
        });
      }

      if (cpu.tdpWatts > cooler.maxTdpWatts + 25) {
        issues.push({
          id: 'cooler-tdp-insufficient',
          category: 'cooler',
          severity: 'blocker',
          title: 'Cooler Thermal Capacity Insufficient for CPU',
          description: `${cpu.name} (${cpu.tdpWatts}W TDP) exceeds ${cooler.name}'s ${cooler.maxTdpWatts}W cooling rating, which will trigger severe thermal throttling under sustained load.`,
          affectedCategories: ['cooler', 'cpu'],
          suggestion: `Upgrade to a dual-tower air cooler or 240mm/360mm AIO rated for ${cpu.tdpWatts}W+ TDP.`,
        });
      } else if (cpu.tdpWatts > cooler.maxTdpWatts) {
        issues.push({
          id: 'cooler-tdp-warning',
          category: 'cooler',
          severity: 'warning',
          title: 'Tight CPU Cooler Thermal Headroom',
          description: `${cpu.name} (${cpu.tdpWatts}W TDP) sits slightly above ${cooler.name}'s ${cooler.maxTdpWatts}W rating. Peak boost clocks may run warm under all-core renders.`,
          affectedCategories: ['cooler', 'cpu'],
          suggestion: `Consider a higher-capacity cooler rated for ${cpu.tdpWatts + 30}W+ TDP for quieter fan curves.`,
        });
      }
    }

    if (pcCase) {
      if (cooler.coolerType === 'Air') {
        if (cooler.heightOrRadiatorMm > pcCase.maxCpuCoolerHeightMm) {
          issues.push({
            id: 'cooler-case-height',
            category: 'cooler',
            severity: 'blocker',
            title: 'Air Cooler Too Tall for Case Side Panel',
            description: `The air cooler height (${cooler.heightOrRadiatorMm}mm) exceeds the case's CPU cooler height limit (${pcCase.maxCpuCoolerHeightMm}mm).`,
            affectedCategories: ['cooler', 'case'],
            suggestion: `Pick an air cooler shorter than ${pcCase.maxCpuCoolerHeightMm}mm or an AIO liquid cooler.`,
          });
        }
      } else {
        // AIO Radiator Check warning only for compact non-ATX cases
        if (cooler.heightOrRadiatorMm > 240 && !pcCase.supportedFormFactors.includes('ATX')) {
          issues.push({
            id: 'cooler-case-radiator',
            category: 'cooler',
            severity: 'warning',
            title: 'AIO Radiator Fit Warning',
            description: `A ${cooler.heightOrRadiatorMm}mm liquid cooler radiator may not fit inside compact ${pcCase.supportedFormFactors.join('/')} chassis (${pcCase.name}). Check top/front radiator clearance.`,
            affectedCategories: ['cooler', 'case'],
            suggestion: `Switch to a 240mm AIO or verify ${cooler.heightOrRadiatorMm}mm radiator clearance in ${pcCase.name}.`,
          });
        }
      }
    }
  }

  // 6. Power Supply Wattage Validation
  if (psu) {
    if (psu.wattage < estimatedSystemWattage) {
      issues.push({
        id: 'psu-wattage-underpowered',
        category: 'psu',
        severity: 'blocker',
        title: 'Power Supply Underpowered (System Will Crash Under Load)',
        description: `Selected PSU is ${psu.wattage}W, but peak estimated system load is ${estimatedSystemWattage}W. Under high gaming/render loads, the PC will trip power protection shutoffs.`,
        affectedCategories: ['psu', 'gpu', 'cpu'],
        suggestion: `Upgrade to at least a ${recommendedPsuWattage}W 80+ Gold power supply.`,
      });
    } else if (psu.wattage < recommendedPsuWattage) {
      issues.push({
        id: 'psu-wattage-headroom-warning',
        category: 'psu',
        severity: 'warning',
        title: 'Limited Power Supply Headroom',
        description: `Your PSU is ${psu.wattage}W. While it covers baseline wattage (${estimatedSystemWattage}W), transient power spikes from high-end graphics cards recommend a ${recommendedPsuWattage}W PSU for stability.`,
        affectedCategories: ['psu', 'gpu'],
        suggestion: `Consider a ${recommendedPsuWattage}W PSU for optimal power transient safety.`,
      });
    }
  }

  // 7. Storage NVMe M.2 Slot Check
  if (storage && motherboard) {
    if (storage.storageType === 'NVMe' && motherboard.m2Slots < 1) {
      issues.push({
        id: 'storage-m2-slots',
        category: 'storage',
        severity: 'blocker',
        title: 'No M.2 Slots Available on Motherboard',
        description: `You selected an NVMe M.2 SSD, but the motherboard has ${motherboard.m2Slots} M.2 slots.`,
        affectedCategories: ['storage', 'motherboard'],
        suggestion: `Choose a motherboard with at least 1 M.2 slot or switch to a SATA 2.5" SSD.`,
      });
    }
  }

  // 8. Display Output Check (CPU without iGPU needs discrete GPU)
  if (cpu && !gpu && !cpu.integratedGraphics) {
    issues.push({
      id: 'cpu-no-igpu-display',
      category: 'gpu',
      severity: 'warning',
      title: 'No Display Output Without a Graphics Card',
      description: `${cpu.name} does not include integrated graphics. The PC will not output video to a monitor until a dedicated GPU is installed.`,
      affectedCategories: ['gpu', 'cpu'],
      suggestion: 'Select a discrete graphics card in the GPU slot or switch to a CPU with integrated graphics.',
    });
  }

  // 9. PCIe 5.0 GPU on PCIe 4.0 Motherboard Advisory
  if (gpu && motherboard && gpu.pcieVersion === '5.0' && motherboard.pcieVersion === '4.0') {
    issues.push({
      id: 'gpu-mobo-pcie-gen',
      category: 'motherboard',
      severity: 'warning',
      title: 'PCIe 5.0 GPU Running at PCIe 4.0 Speeds',
      description: `${gpu.name} supports PCIe 5.0 x16, while ${motherboard.name} runs PCIe 4.0. It is fully backward compatible with minimal (~1-2%) bandwidth impact.`,
      affectedCategories: ['motherboard', 'gpu'],
      suggestion: 'Optional: pick a PCIe 5.0 motherboard if you want full next-gen slot bandwidth.',
    });
  }

  const hasBlockers = issues.some((i) => i.severity === 'blocker');
  const hasWarnings = issues.some((i) => i.severity === 'warning');

  return {
    isCompatible: !hasBlockers,
    hasWarnings,
    issues,
    metrics: {
      totalTdpWatts,
      estimatedSystemWattage,
      recommendedPsuWattage,
      totalPrice,
    },
  };
}
