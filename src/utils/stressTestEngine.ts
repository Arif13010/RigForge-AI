import { BuildSelection, CpuProduct, GpuProduct, PsuProduct, CoolerProduct, CaseProduct, RamProduct, MotherboardProduct } from '../types';

export type WorkloadType = 'gaming' | 'rendering' | 'torture';

export interface StressTestResult {
  workload: WorkloadType;
  workloadLabel: string;
  hasCpu: boolean;
  hasGpu: boolean;
  hasPsu: boolean;
  hasCooler: boolean;
  
  // Power metrics
  cpuWatts: number;
  gpuWatts: number;
  systemBaseWatts: number;
  totalSystemWatts: number;
  transientSpikeWatts: number;
  psuWattage: number;
  psuLoadPercentage: number;
  psuStatus: 'Optimal' | 'Moderate' | 'Near Limit' | 'Overloaded';
  psuBadgeColor: string;

  // Thermal metrics
  coolerTdp: number;
  cpuPeakTempC: number;
  cpuThermalStatus: 'Cool' | 'Warm' | 'Hot' | 'Throttling';
  cpuClockRetentionPct: number; // 100% = max boost, 85% = throttling
  gpuPeakTempC: number;
  gpuFanSpeedPct: number;
  
  // Acoustic & VRM
  noiseDb: number;
  noiseCategory: string;
  vrmTempC: number;
  
  // Composite score & narrative
  stressScore: number; // 0-100
  experienceSummary: string;
  warnings: string[];
  optimizations: string[];
}

export function runStressTestSimulation(
  build: BuildSelection,
  workload: WorkloadType = 'gaming'
): StressTestResult {
  const cpu = build.cpu as CpuProduct | undefined;
  const gpu = build.gpu as GpuProduct | undefined;
  const psu = build.psu as PsuProduct | undefined;
  const cooler = build.cooler as CoolerProduct | undefined;
  const pcCase = build.case as CaseProduct | undefined;
  const ram = build.ram as RamProduct | undefined;
  const motherboard = build.motherboard as MotherboardProduct | undefined;

  const hasCpu = !!cpu;
  const hasGpu = !!gpu;
  const hasPsu = !!psu;
  const hasCooler = !!cooler;

  // Base power figures (defaults if missing)
  const cpuBaseTdp = cpu?.tdpWatts || (hasCpu ? 105 : 65);
  const gpuBaseTdp = gpu?.tdpWatts || (hasGpu ? 220 : 75);
  const psuWattage = psu?.wattage || 650;

  // Workload multipliers
  let cpuPowerMult = 1.0;
  let gpuPowerMult = 1.0;
  let workloadLabel = 'Heavy Gaming (1440p/4K Ultra)';

  if (workload === 'rendering') {
    cpuPowerMult = 1.35; // All-core boost PL2
    gpuPowerMult = 1.05;
    workloadLabel = '4K Video Render & 3D Export';
  } else if (workload === 'torture') {
    cpuPowerMult = 1.55; // Prime95 AVX/AVX2 max stress
    gpuPowerMult = 1.20; // FurMark power limit unlocked
    workloadLabel = 'Extreme Synthetic Torture Test (Prime95 + FurMark)';
  } else {
    // Gaming
    cpuPowerMult = 0.75; // Gaming rarely loads all CPU cores 100%
    gpuPowerMult = 1.0; // GPU is at 99-100% utilization
  }

  const cpuWatts = Math.round(cpuBaseTdp * cpuPowerMult);
  const gpuWatts = Math.round(gpuBaseTdp * gpuPowerMult);
  const systemBaseWatts = 65; // Motherboard, RAM, Storage, Fans
  const totalSystemWatts = cpuWatts + gpuWatts + systemBaseWatts;
  const transientSpikeWatts = Math.round(totalSystemWatts * 1.18);

  // PSU Load calculation
  const psuLoadPercentage = Math.round((totalSystemWatts / psuWattage) * 100);
  let psuStatus: StressTestResult['psuStatus'] = 'Optimal';
  let psuBadgeColor = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';

  if (psuLoadPercentage > 100) {
    psuStatus = 'Overloaded';
    psuBadgeColor = 'bg-rose-500/20 text-rose-300 border-rose-500/40';
  } else if (psuLoadPercentage >= 88) {
    psuStatus = 'Near Limit';
    psuBadgeColor = 'bg-amber-500/20 text-amber-300 border-amber-500/40';
  } else if (psuLoadPercentage >= 75) {
    psuStatus = 'Moderate';
    psuBadgeColor = 'bg-blue-500/20 text-blue-300 border-blue-500/40';
  }

  // Cooler capacity estimation
  let coolerTdp = cooler?.maxTdpWatts || 95; // Default stock cooler ~95W
  if (!cooler) {
    if (coolerTdp < cpuBaseTdp) {
      coolerTdp = Math.max(65, cpuBaseTdp - 20); // Under-spec'd stock cooler
    }
  }

  // Case airflow multiplier
  let caseThermalMult = 1.0;
  if (pcCase) {
    const nameLower = (pcCase.name || '').toLowerCase();
    if (nameLower.includes('mesh') || nameLower.includes('airflow')) {
      caseThermalMult = 0.92; // Great airflow
    } else if (nameLower.includes('glass') || nameLower.includes('silent') || nameLower.includes('itx')) {
      caseThermalMult = 1.12; // Restricted airflow or compact volume
    }
  }

  // CPU Thermal calculation
  const ambientTemp = 22;
  const thermalRatio = cpuWatts / Math.max(coolerTdp, 50);
  let cpuPeakTempC = Math.round(ambientTemp + thermalRatio * 45 * caseThermalMult);
  
  // Cap realistic temp range
  cpuPeakTempC = Math.max(38, Math.min(102, cpuPeakTempC));

  let cpuThermalStatus: StressTestResult['cpuThermalStatus'] = 'Cool';
  let cpuClockRetentionPct = 100;

  if (cpuPeakTempC >= 95) {
    cpuThermalStatus = 'Throttling';
    cpuClockRetentionPct = Math.max(78, Math.round(100 - (cpuPeakTempC - 92) * 2.5));
  } else if (cpuPeakTempC >= 85) {
    cpuThermalStatus = 'Hot';
    cpuClockRetentionPct = 96;
  } else if (cpuPeakTempC >= 75) {
    cpuThermalStatus = 'Warm';
    cpuClockRetentionPct = 100;
  } else {
    cpuThermalStatus = 'Cool';
    cpuClockRetentionPct = 100;
  }

  // GPU Thermal & Fan Noise calculation
  const gpuThermalRatio = gpuWatts / 280;
  let gpuPeakTempC = Math.round(ambientTemp + gpuThermalRatio * 48 * caseThermalMult);
  gpuPeakTempC = Math.max(42, Math.min(89, gpuPeakTempC));

  const gpuFanSpeedPct = Math.min(100, Math.max(35, Math.round((gpuPeakTempC / 88) * 100)));
  
  // Acoustic noise level in dBA
  let noiseDb = Math.round(28 + (gpuFanSpeedPct / 100) * 16 + (cpuPeakTempC > 80 ? 3 : 0));
  noiseDb = Math.min(48, Math.max(26, noiseDb));

  let noiseCategory = 'Whisper Quiet (<32 dBA)';
  if (noiseDb >= 43) {
    noiseCategory = 'Loud Fan Spin (>43 dBA)';
  } else if (noiseDb >= 38) {
    noiseCategory = 'Audible Fans (38-42 dBA)';
  } else if (noiseDb >= 32) {
    noiseCategory = 'Gentle Hum (32-37 dBA)';
  }

  // VRM Temp
  const vrmTempC = Math.round(ambientTemp + (cpuWatts / 180) * 42 * caseThermalMult);

  // Warnings and Optimizations lists
  const warnings: string[] = [];
  const optimizations: string[] = [];

  if (psuLoadPercentage > 100) {
    warnings.push(`PSU OVERLOAD: System power draw (~${totalSystemWatts}W) exceeds PSU capacity (${psuWattage}W). High risk of sudden emergency shutdowns.`);
    optimizations.push(`Upgrade Power Supply to at least an 80+ Gold rated ${Math.ceil((transientSpikeWatts * 1.25) / 50) * 50}W PSU.`);
  } else if (psuLoadPercentage >= 88) {
    warnings.push(`PSU NEAR LIMIT: PSU will run at ${psuLoadPercentage}% load under heavy stress. Power spikes (~${transientSpikeWatts}W) leave under 10% headroom.`);
    optimizations.push(`Consider a ${Math.ceil((totalSystemWatts * 1.3) / 50) * 50}W PSU for quieter fan curves and longevity.`);
  }

  if (cpuThermalStatus === 'Throttling') {
    warnings.push(`THERMAL THROTTLING: CPU temperature will peak at ~${cpuPeakTempC}°C under load. Clocks will drop to ~${cpuClockRetentionPct}% of maximum boost speed.`);
    optimizations.push(`Upgrade CPU cooler to a high-performance Dual-Tower Air Cooler or 240mm/360mm AIO Liquid Cooler.`);
  } else if (cpuThermalStatus === 'Hot') {
    warnings.push(`HIGH CPU TEMPS: CPU will reach ~${cpuPeakTempC}°C during sustained stress, driving high CPU fan speeds.`);
    optimizations.push(`Adding higher-CFM case intake fans or a larger cooler will drop CPU temperatures by 6-10°C.`);
  }

  if (!hasPsu) {
    warnings.push(`No PSU selected yet. Stress test calculations are currently using a 650W placeholder baseline.`);
  }

  if (!hasCooler) {
    warnings.push(`No aftermarket CPU cooler selected. Using stock/default thermal baseline specs.`);
  }

  // Calculate composite stress resilience score (0 - 100)
  let psuPoints = Math.max(0, 100 - (psuLoadPercentage > 80 ? (psuLoadPercentage - 80) * 3 : 0));
  let cpuThermalPoints = Math.max(0, 100 - (cpuPeakTempC > 72 ? (cpuPeakTempC - 72) * 2.8 : 0));
  let gpuThermalPoints = Math.max(0, 100 - (gpuPeakTempC > 70 ? (gpuPeakTempC - 70) * 2.5 : 0));

  let stressScore = Math.round(psuPoints * 0.4 + cpuThermalPoints * 0.35 + gpuThermalPoints * 0.25);
  stressScore = Math.min(100, Math.max(15, stressScore));

  // Construct real-world narrative summary
  let experienceSummary = '';
  if (psuLoadPercentage <= 75 && cpuPeakTempC < 78 && gpuPeakTempC < 75) {
    experienceSummary = `Under ${workloadLabel.toLowerCase()}, your power supply will run at a relaxed ~${psuLoadPercentage}% capacity (${totalSystemWatts}W draw). Your CPU will stay cool at ~${cpuPeakTempC}°C with zero thermal throttling, maintaining 100% boost clock speeds while system fans produce a whisper-quiet ~${noiseDb} dBA hum under your desk.`;
  } else if (psuLoadPercentage <= 88 && cpuPeakTempC < 88) {
    experienceSummary = `Under ${workloadLabel.toLowerCase()}, your PSU will operate at ~${psuLoadPercentage}% capacity, keeping well within safety limits. The CPU will reach ~${cpuPeakTempC}°C under sustained load with minor fan ramping (~${noiseDb} dBA audible hum), holding ${cpuClockRetentionPct}% of its max performance potential without emergency throttling.`;
  } else {
    experienceSummary = `Under ${workloadLabel.toLowerCase()}, your system will operate near its thermal and electrical boundaries (~${psuLoadPercentage}% PSU load, ~${totalSystemWatts}W total draw). Your CPU will reach ~${cpuPeakTempC}°C, triggering fan speeds of ~${noiseDb} dBA and potential ${100 - cpuClockRetentionPct}% clock speed throttling during prolonged sessions.`;
  }

  return {
    workload,
    workloadLabel,
    hasCpu,
    hasGpu,
    hasPsu,
    hasCooler,
    cpuWatts,
    gpuWatts,
    systemBaseWatts,
    totalSystemWatts,
    transientSpikeWatts,
    psuWattage,
    psuLoadPercentage,
    psuStatus,
    psuBadgeColor,
    coolerTdp,
    cpuPeakTempC,
    cpuThermalStatus,
    cpuClockRetentionPct,
    gpuPeakTempC,
    gpuFanSpeedPct,
    noiseDb,
    noiseCategory,
    vrmTempC,
    stressScore,
    experienceSummary,
    warnings,
    optimizations,
  };
}
