import { Product } from '../types';

export function getSpecReasoning(product: Product): {
  headline: string;
  reasons: string[];
} {
  if (product.category === 'cpu') {
    return {
      headline: `Spec Analysis for ${product.brand} ${product.socket} Architecture`,
      reasons: [
        `Socket ${product.socket} ensures direct compatibility with matching ${product.socket} motherboards and official chipset power phases.`,
        `${product.cores} Cores / ${product.threads} Threads with ${product.boostClockGhz}GHz boost clock provide smooth multitasking and fast game frame-time delivery.`,
        `${product.tdpWatts}W TDP specification dictates cooling requirements—matches standard 120mm+ air or liquid coolers easily.`,
        product.integratedGraphics
          ? `Includes integrated graphics for boot diagnostics and display output without a dedicated GPU.`
          : `Pure compute design without iGPU, optimizing thermal dissipation for primary cores.`,
      ],
    };
  }

  if (product.category === 'gpu') {
    return {
      headline: `GPU Spec Analysis & Thermal Footprint`,
      reasons: [
        `${product.vramGb}GB VRAM buffer handles high-resolution texture allocation and post-processing filters without memory paging stutter.`,
        `${product.lengthMm}mm physical card length requires a PC case with at least ${product.lengthMm + 10}mm GPU clearance.`,
        `${product.tdpWatts}W board power requires a minimum ${product.recommendedPsuWattage}W power supply with dedicated PCIe power cables.`,
        `PCIe ${product.pcieVersion} interface delivers full Gen${product.pcieVersion} x16 bus bandwidth to the motherboard.`,
      ],
    };
  }

  if (product.category === 'motherboard') {
    return {
      headline: `Motherboard Chipset & Connectivity Analysis`,
      reasons: [
        `${product.socket} socket matches corresponding ${product.socket} CPUs with hardware-level pin alignment.`,
        `${product.formFactor} form factor determines PC case mounting standoff alignment.`,
        `Supports ${product.ramType} memory up to ${product.maxRamGb}GB for high-bandwidth system throughput.`,
        `Equipped with ${product.m2Slots}x M.2 NVMe slots for ultra-fast storage expansion.`,
      ],
    };
  }

  if (product.category === 'ram') {
    return {
      headline: `Memory Bandwidth & Capacity Specs`,
      reasons: [
        `${product.capacityGb}GB total capacity in a ${product.moduleCount}x stick kit operates in dual-channel mode for double the memory bus width.`,
        `${product.ramType} technology running at ${product.speedMhz}MHz provides rapid data transfer rates to the CPU memory controller.`,
      ],
    };
  }

  if (product.category === 'storage') {
    return {
      headline: `Storage Throughput & Endurance Specs`,
      reasons: [
        `${product.storageType} M.2 form factor mounts flush onto motherboard M.2 slots without SATA cables.`,
        product.readSpeedMbps
          ? `Sequential read speeds up to ${product.readSpeedMbps} MB/s ensure sub-3-second game load times and instant file transfers.`
          : `High-bandwidth interface for reliable system boot and application launch speeds.`,
        `${product.capacityGb >= 1000 ? `${product.capacityGb / 1000}TB` : `${product.capacityGb}GB`} capacity provides ample space for OS, applications, and games.`,
      ],
    };
  }

  if (product.category === 'psu') {
    return {
      headline: `Power Delivery & Efficiency Rating`,
      reasons: [
        `${product.wattage}W total power output provides ample continuous wattage for CPU and GPU peak power draw.`,
        `80+ ${product.efficiencyRating} certification guarantees 80%+ energy efficiency under typical load, reducing waste heat.`,
        product.modular
          ? `Fully modular cable design allows connecting only required cables, maximizing case airflow.`
          : `Fixed cable harness offers cost savings while providing all necessary ATX/PCIe power connectors.`,
      ],
    };
  }

  if (product.category === 'case') {
    return {
      headline: `Chassis Dimensions & Clearance Specs`,
      reasons: [
        `Supports motherboards up to ${Array.isArray(product.supportedFormFactors) ? product.supportedFormFactors.join(', ') : 'ATX'} form factors.`,
        `Generous ${product.maxGpuLengthMm}mm GPU clearance accommodates long multi-fan graphics cards.`,
        `Accommodates CPU coolers up to ${product.maxCpuCoolerHeightMm}mm tall.`,
        `Includes ${product.includedFans || 0} pre-installed cooling fans for baseline chassis airflow.`,
      ],
    };
  }

  if (product.category === 'cooler') {
    const isAio = product.coolerType.includes('AIO');
    return {
      headline: `Thermal Dissipation & Socket Compatibility`,
      reasons: [
        `${isAio ? 'AIO Liquid Cooler' : 'Air Cooler'} rated to dissipate up to ${product.maxTdpWatts}W TDP.`,
        `${product.heightOrRadiatorMm}mm ${isAio ? 'radiator size' : 'cooler height'} fits matching case mounts.`,
        `Includes mounting brackets for ${Array.isArray(product.supportedSockets) ? product.supportedSockets.join(', ') : 'modern CPU'} sockets.`,
      ],
    };
  }

  return {
    headline: `Component Spec Overview`,
    reasons: ['Quality hardware component meeting system specifications.'],
  };
}
