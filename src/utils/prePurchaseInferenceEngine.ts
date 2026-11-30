import { BuildSelection, CategoryType, CompatibilityReport, CpuProduct, GpuProduct, MotherboardProduct, PsuProduct, CaseProduct, RamProduct, CoolerProduct, Product } from '../types';

export interface PointedQuestion {
  id: string;
  title: string;
  question: string;
  contextTag: string;
  severity: 'critical' | 'warning' | 'info';
  targetCategory?: CategoryType;
  suggestedActionLabel?: string;
  affirmativeLabel: string;
  impactExplanation: string;
}

export function generatePrePurchaseCheckpoint(
  selections: BuildSelection,
  compatibilityReport?: CompatibilityReport
): PointedQuestion[] {
  const candidates: PointedQuestion[] = [];

  const cpu = selections.cpu as CpuProduct | undefined;
  const gpu = selections.gpu as GpuProduct | undefined;
  const motherboard = selections.motherboard as MotherboardProduct | undefined;
  const ram = selections.ram as RamProduct | undefined;
  const psu = selections.psu as PsuProduct | undefined;
  const pcCase = selections.case as CaseProduct | undefined;
  const cooler = selections.cooler as CoolerProduct | undefined;
  const storage = selections.storage as Product | undefined;

  // 1. Case Fans / Airflow Gap
  if (pcCase) {
    const includedFans = (pcCase as any).includedFanCount ?? 1;
    const caseNameLower = pcCase.name.toLowerCase();
    const hasZeroOrOneFan = includedFans <= 1 || caseNameLower.includes('no fan') || caseNameLower.includes('bare');
    
    if (hasZeroOrOneFan) {
      candidates.push({
        id: 'case-fans',
        title: 'Case Fans & Airflow Gap',
        question: `Your selected case (${pcCase.name}) comes with ${includedFans === 0 ? 'no' : 'only 1'} pre-installed fan — did you know you will likely need to buy 2–3 case fans separately for safe operating temperatures?`,
        contextTag: 'Thermal & Cooling',
        severity: 'warning',
        targetCategory: 'case',
        suggestedActionLabel: 'Review Case / Add Fans',
        affirmativeLabel: 'I already have extra fans / I know',
        impactExplanation: 'Without sufficient airflow, heat builds up inside the chassis, forcing GPU and CPU fans to run at 100% noise levels.',
      });
    }
  }

  // 2. High TDP CPU without Aftermarket Cooler
  if (cpu && !cooler) {
    const cpuNameLower = cpu.name.toLowerCase();
    const isHighTdpOrUnlocked = 
      cpu.tdpWatts >= 105 || 
      cpuNameLower.includes('k') || 
      cpuNameLower.includes('x3d') || 
      cpuNameLower.includes('ryzen 7 7') || 
      cpuNameLower.includes('ryzen 9') || 
      cpuNameLower.includes('i7') || 
      cpuNameLower.includes('i9');

    candidates.push({
      id: 'missing-cooler',
      title: 'Missing CPU Cooler',
      question: `You picked a high-performance ${cpu.brand} ${cpu.name} (${cpu.tdpWatts}W TDP) which does not include a stock heatsink, and no CPU cooler is selected in your build — did you know your system cannot boot or run without a dedicated cooler?`,
      contextTag: 'System Vital',
      severity: 'critical',
      targetCategory: 'cooler',
      suggestedActionLabel: 'Select a CPU Cooler',
      affirmativeLabel: 'I will buy an AIO / Air cooler separately',
      impactExplanation: 'Modern high-end CPUs reach 100°C in seconds without an attached thermal solution, triggering instant safety shutdowns.',
    });
  }

  // 3. Single-Channel Memory (1x RAM Stick)
  if (ram) {
    const ramNameLower = ram.name.toLowerCase();
    const isSingleStick = ramNameLower.includes('1x') || ramNameLower.includes('single') || (ram as any).modules === 1;

    if (isSingleStick) {
      candidates.push({
        id: 'single-channel-ram',
        title: 'Single-Channel Memory Bottleneck',
        question: `You selected a single memory stick (${ram.name}) — did you know running a dual-channel kit (2x8GB or 2x16GB) increases CPU gaming frame rates by up to 15-20%?`,
        contextTag: 'Performance Optimization',
        severity: 'warning',
        targetCategory: 'ram',
        suggestedActionLabel: 'Switch to Dual-Channel RAM',
        affirmativeLabel: 'I plan to add a second matching stick later',
        impactExplanation: 'Single-channel memory halves the bandwidth between the CPU and system RAM, causing micro-stutters in modern games.',
      });
    }
  }

  // 4. Motherboard Wi-Fi & Bluetooth Missing
  if (motherboard) {
    const moboNameLower = motherboard.name.toLowerCase();
    const hasWifi = (motherboard as any).hasWifi || moboNameLower.includes('wifi') || moboNameLower.includes('wi-fi') || moboNameLower.includes('ax') || moboNameLower.includes('ac');

    if (!hasWifi) {
      candidates.push({
        id: 'motherboard-wifi',
        title: 'No Built-In Wi-Fi or Bluetooth',
        question: `Your chosen motherboard (${motherboard.name}) does NOT have built-in Wi-Fi or Bluetooth — will you be connecting directly via Ethernet cable, or do you need a Wi-Fi card adapter?`,
        contextTag: 'Network Connectivity',
        severity: 'info',
        targetCategory: 'motherboard',
        suggestedActionLabel: 'Select Wi-Fi Motherboard',
        affirmativeLabel: 'I will use an Ethernet cable',
        impactExplanation: 'Without onboard Wi-Fi, wireless internet and Bluetooth wireless gaming controllers/headphones will not work out of the box.',
      });
    }
  }

  // 5. Heavy GPU Physical Sag / Length
  if (gpu) {
    const isHeavyGpu = gpu.lengthMm >= 310 || gpu.tdpWatts >= 280 || gpu.name.toLowerCase().includes('4080') || gpu.name.toLowerCase().includes('4090') || gpu.name.toLowerCase().includes('7900');

    if (isHeavyGpu) {
      candidates.push({
        id: 'gpu-sag',
        title: 'Heavy GPU Sag & Support Bracket',
        question: `Your GPU (${gpu.name}) is ${gpu.lengthMm}mm long and weighs ~1.5kg+ — did you know heavy GPUs sag over time and can strain PCIe slot solder joints without a support bracket?`,
        contextTag: 'Physical Clearance & Reliability',
        severity: 'info',
        targetCategory: 'gpu',
        suggestedActionLabel: 'Review GPU Specs',
        affirmativeLabel: 'I will use an anti-sag GPU support pillar',
        impactExplanation: 'Long triple-fan graphics cards flex under gravity, potentially cracking motherboard PCB traces over months of use.',
      });
    }
  }

  // 6. PSU Tight Power Headroom / Efficiency
  if (psu && compatibilityReport) {
    const loadPct = Math.round((compatibilityReport.metrics.estimatedSystemWattage / psu.wattage) * 100);
    if (loadPct >= 80) {
      candidates.push({
        id: 'psu-power-headroom',
        title: 'PSU Power Headroom Limit',
        question: `Your estimated power draw (~${compatibilityReport.metrics.estimatedSystemWattage}W) uses ${loadPct}% of your ${psu.wattage}W power supply — did you know modern GPUs have brief transient power spikes that could push this near limits?`,
        contextTag: 'Power Delivery & Stability',
        severity: 'warning',
        targetCategory: 'psu',
        suggestedActionLabel: 'Upgrade Power Supply Wattage',
        affirmativeLabel: 'I am okay with this headroom',
        impactExplanation: 'Power supplies running above 80% capacity operate at higher fan noise levels and higher heat output.',
      });
    }
  }

  // 7. Non-Modular PSU in Small / Compact Case
  if (psu && pcCase) {
    const isCompactCase = pcCase.supportedFormFactors.includes('ITX') && !pcCase.supportedFormFactors.includes('ATX');
    if (isCompactCase && !psu.modular) {
      candidates.push({
        id: 'compact-case-psu',
        title: 'Non-Modular PSU in Compact Case',
        question: `You selected a non-modular PSU inside a compact ${pcCase.supportedFormFactors.join('/')} chassis — did you know unused thick power cables will be hard to tuck away and could block chassis airflow?`,
        contextTag: 'Cable Management',
        severity: 'warning',
        targetCategory: 'psu',
        suggestedActionLabel: 'Switch to Fully Modular PSU',
        affirmativeLabel: 'I will manage the extra cables',
        impactExplanation: 'Compact cases have limited basement space; non-modular cabling makes panel closing and airflow routing challenging.',
      });
    }
  }

  // 8. Low Storage Capacity for Gaming
  if (storage) {
    const capGb = (storage as any).capacityGb || 500;
    if (capGb <= 512) {
      candidates.push({
        id: 'low-storage',
        title: 'Storage Drive Capacity Limit',
        question: `Your build currently has only ${capGb}GB of storage — after Windows and 2-3 AAA games (e.g., Call of Duty, Cyberpunk), your drive will be nearly full. Did you consider a 1TB drive?`,
        contextTag: 'Storage Capacity',
        severity: 'info',
        targetCategory: 'storage',
        suggestedActionLabel: 'Upgrade to 1TB / 2TB SSD',
        affirmativeLabel: 'I will add another drive later',
        impactExplanation: 'Solid State Drives slow down significantly when filled past 85-90% capacity due to wear leveling constraints.',
      });
    }
  }

  // 9. Front Panel USB Type-C Header Match
  if (pcCase && motherboard) {
    const caseHasUsbC = pcCase.name.toLowerCase().includes('c') || pcCase.description.toLowerCase().includes('type-c');
    const moboHasUsbCHeader = motherboard.description.toLowerCase().includes('type-c') || motherboard.description.toLowerCase().includes('gen2');

    if (caseHasUsbC && !moboHasUsbCHeader) {
      candidates.push({
        id: 'usb-c-header',
        title: 'Front-Panel USB-C Header Match',
        question: `Your case includes a front-panel USB Type-C port, but your motherboard may lack a dedicated internal Type-E front header — did you know the front USB-C port will need an internal adapter?`,
        contextTag: 'Front Panel I/O',
        severity: 'info',
        targetCategory: 'motherboard',
        suggestedActionLabel: 'Check Motherboard Headers',
        affirmativeLabel: 'I know / I will use an internal adapter',
        impactExplanation: 'Without the matching motherboard header, front USB-C ports remain inert unless adapted from USB 3.0 headers.',
      });
    }
  }

  // Fallback 1: Monitor / Resolution Pairing
  if (candidates.length < 2 && gpu) {
    const gpuTier = gpu.price >= 500 ? '4K / 1440p High Refresh' : '1080p / 1440p Esports';
    candidates.push({
      id: 'monitor-pairing',
      title: 'Display Monitor Resolution Match',
      question: `Your ${gpu.brand} ${gpu.name} is engineered for ${gpuTier} gaming — do you already have a high-refresh rate (144Hz+) monitor to take full advantage of this graphics card?`,
      contextTag: 'Display & Visuals',
      severity: 'info',
      targetCategory: 'gpu',
      suggestedActionLabel: 'Review GPU Performance',
      affirmativeLabel: 'I have a compatible high-refresh monitor',
      impactExplanation: 'Pairing a top-tier GPU with a basic 60Hz office monitor limits your visible frame rate to 60 FPS regardless of GPU power.',
    });
  }

  // Fallback 2: Assembly Tools & Thermal Paste
  if (candidates.length < 3) {
    candidates.push({
      id: 'assembly-tools',
      title: 'Assembly Tools & Thermal Compound',
      question: `Are you building this PC yourself? Do you have a #2 Phillips screwdriver, zip ties for cable management, and thermal paste ready for assembly day?`,
      contextTag: 'Build Preparedness',
      severity: 'info',
      suggestedActionLabel: 'View Assembly Guide',
      affirmativeLabel: 'I have my toolkit and thermal paste ready',
      impactExplanation: 'Having basic magnetic tools and cable ties handy prevents frustration during the 1-2 hour PC assembly process.',
    });
  }

  // Fallback 3: OS Installation Media
  if (candidates.length < 3) {
    candidates.push({
      id: 'os-license',
      title: 'Windows 11 OS Installation USB',
      question: `Do you have a Windows 11 installation USB flash drive ready to boot your new PC after physical assembly is complete?`,
      contextTag: 'Software & OS',
      severity: 'info',
      suggestedActionLabel: 'Prepare Windows 11 USB',
      affirmativeLabel: 'I have a bootable Windows USB ready',
      impactExplanation: 'You will need an 8GB+ USB flash drive prepared via Microsoft Media Creation Tool to install the operating system.',
    });
  }

  // Sort candidates by severity: critical > warning > info
  const severityRank = { critical: 0, warning: 1, info: 2 };
  candidates.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);

  // Return top 2 to 3 pointed questions
  return candidates.slice(0, 3);
}
