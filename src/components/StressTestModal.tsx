import React, { useState, useEffect } from 'react';
import {
  X,
  Flame,
  Zap,
  Gauge,
  Activity,
  Cpu,
  Tv,
  Fan,
  Volume2,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  RotateCcw,
  Sparkles,
  ArrowUpRight,
  TrendingUp,
  Info,
  Play,
  Check,
  ShoppingCart,
  Maximize2,
} from 'lucide-react';
import { BuildSelection, Product, CpuProduct, GpuProduct, PsuProduct, CoolerProduct, CaseProduct } from '../types';
import { runStressTestSimulation, WorkloadType, StressTestResult } from '../utils/stressTestEngine';

interface StressTestModalProps {
  isOpen: boolean;
  onClose: () => void;
  selections: BuildSelection;
  onOpenExportBuild?: () => void;
}

const SIMULATION_STEPS = [
  'Spinning up CPU Prime95 Blend Test & AVX2 instructions...',
  'Engaging GPU FurMark 4K Stress Matrix & VRAM saturation...',
  'Analyzing Power Supply 12V rail transient voltage spikes...',
  'Measuring VRM thermal saturation & chassis airflow...',
  'Compiling Stress Resilience & Acoustic Footprint Report...',
];

export const StressTestModal: React.FC<StressTestModalProps> = ({
  isOpen,
  onClose,
  selections,
  onOpenExportBuild,
}) => {
  const [workload, setWorkload] = useState<WorkloadType>('gaming');
  const [isRunningSim, setIsRunningSim] = useState(false);
  const [simStepIndex, setSimStepIndex] = useState(0);
  const [simProgress, setSimProgress] = useState(100);
  const [hasRunAnimation, setHasRunAnimation] = useState(false);

  const cpu = selections.cpu as CpuProduct | undefined;
  const gpu = selections.gpu as GpuProduct | undefined;
  const psu = selections.psu as PsuProduct | undefined;
  const cooler = selections.cooler as CoolerProduct | undefined;
  const pcCase = selections.case as CaseProduct | undefined;

  const result: StressTestResult = runStressTestSimulation(selections, workload);

  const handleRunSimulation = () => {
    setIsRunningSim(true);
    setSimStepIndex(0);
    setSimProgress(0);

    const intervalMs = 600;
    let step = 0;

    const timer = setInterval(() => {
      step += 1;
      setSimStepIndex(step);
      setSimProgress(Math.min(100, Math.round((step / SIMULATION_STEPS.length) * 100)));

      if (step >= SIMULATION_STEPS.length) {
        clearInterval(timer);
        setTimeout(() => {
          setIsRunningSim(false);
          setHasRunAnimation(true);
        }, 300);
      }
    }, intervalMs);
  };

  useEffect(() => {
    if (isOpen && !hasRunAnimation) {
      handleRunSimulation();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-4xl bg-[#0b0b0e] border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] mx-auto">
        {/* Modal Header */}
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 bg-black/60 border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center text-orange-400 shrink-0">
              <Flame className="w-5 h-5 animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold uppercase tracking-wider text-white font-display truncate">
                  Sustained Load Stress Test Preview
                </h2>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-orange-500/20 text-orange-300 border border-orange-500/30">
                  Pre-Purchase Telemetry
                </span>
              </div>
              <p className="text-xs text-white/50 truncate">
                Simulated real-world thermal, power, and fan noise analysis under full load
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleRunSimulation}
              disabled={isRunningSim}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-orange-500/20 hover:bg-orange-500/30 text-orange-300 border border-orange-500/40 rounded-xl text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
              title="Re-run simulation"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isRunningSim ? 'animate-spin' : ''}`} />
              <span>Re-Simulate</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 text-white/40 hover:text-white rounded-xl hover:bg-white/5 transition-colors cursor-pointer shrink-0"
              aria-label="Close Stress Test Preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Workload Preset Selector Bar */}
        <div className="px-4 py-3 bg-black/40 border-b border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-orange-400 shrink-0" />
            <span className="text-xs font-bold text-white uppercase tracking-wide">
              Target Workload:
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
            <button
              onClick={() => {
                setWorkload('gaming');
                if (!isRunningSim) handleRunSimulation();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer border flex items-center gap-1.5 shrink-0 ${
                workload === 'gaming'
                  ? 'bg-orange-500/20 border-orange-500 text-orange-300 font-bold shadow-md shadow-orange-500/10'
                  : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span>🎮</span>
              <span>Heavy Gaming (4K/1440p)</span>
            </button>

            <button
              onClick={() => {
                setWorkload('rendering');
                if (!isRunningSim) handleRunSimulation();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer border flex items-center gap-1.5 shrink-0 ${
                workload === 'rendering'
                  ? 'bg-orange-500/20 border-orange-500 text-orange-300 font-bold shadow-md shadow-orange-500/10'
                  : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span>🎬</span>
              <span>4K Render & 3D Export</span>
            </button>

            <button
              onClick={() => {
                setWorkload('torture');
                if (!isRunningSim) handleRunSimulation();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer border flex items-center gap-1.5 shrink-0 ${
                workload === 'torture'
                  ? 'bg-orange-500/20 border-orange-500 text-orange-300 font-bold shadow-md shadow-orange-500/10'
                  : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span>⚡</span>
              <span>Synthetic Torture (Prime95)</span>
            </button>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Active Simulation Loading State */}
          {isRunningSim ? (
            <div className="py-12 px-4 rounded-2xl bg-black/60 border border-orange-500/30 text-center space-y-4 animate-pulse">
              <div className="w-12 h-12 rounded-2xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 mx-auto">
                <Flame className="w-6 h-6 animate-bounce" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="text-sm sm:text-base font-bold text-white uppercase tracking-wider font-display">
                  Executing Stress Simulation
                </h3>
                <p className="text-xs text-orange-300 font-mono">
                  {SIMULATION_STEPS[Math.min(simStepIndex, SIMULATION_STEPS.length - 1)]}
                </p>
              </div>

              {/* Progress Bar */}
              <div className="max-w-md mx-auto space-y-1">
                <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden border border-white/10">
                  <div
                    className="bg-gradient-to-r from-orange-500 to-amber-400 h-full transition-all duration-300 rounded-full"
                    style={{ width: `${simProgress}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] font-mono text-white/40">
                  <span>Simulating Load...</span>
                  <span>{simProgress}%</span>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Overall Score & Concrete Experience Box */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-orange-950/20 via-black to-slate-950 border border-orange-500/30 shadow-xl space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-orange-500/20 border border-orange-500/40 flex flex-col items-center justify-center shrink-0">
                      <span className="text-lg font-black text-orange-400 font-mono leading-none">
                        {result.stressScore}
                      </span>
                      <span className="text-[9px] font-mono uppercase text-orange-300/80">/100</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-white font-display uppercase tracking-wide">
                          Stress Resilience Score
                        </h3>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${
                            result.stressScore >= 80
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                              : result.stressScore >= 60
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                              : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          }`}
                        >
                          {result.stressScore >= 80 ? 'Excellent' : result.stressScore >= 60 ? 'Fair' : 'Thermal / Power Warning'}
                        </span>
                      </div>
                      <p className="text-xs text-white/60">
                        {cpu?.name || 'Selected CPU'} + {gpu?.name || 'Selected GPU'} under {result.workloadLabel}
                      </p>
                    </div>
                  </div>

                  <div className="text-left sm:text-right font-mono text-xs text-white/70">
                    <div>Estimated Power Draw: <span className="font-bold text-amber-400">~{result.totalSystemWatts}W</span></div>
                    <div className="text-[11px] text-white/40">Peak Spikes: ~{result.transientSpikeWatts}W</div>
                  </div>
                </div>

                {/* "What using this PC will actually feel like" Box */}
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-orange-300 uppercase tracking-wide">
                    <Sparkles className="w-3.5 h-3.5 text-orange-400" />
                    <span>What using this PC will actually feel like</span>
                  </div>
                  <p className="text-xs text-white/90 leading-relaxed font-light">
                    "{result.experienceSummary}"
                  </p>
                </div>
              </div>

              {/* 3 Main Diagnostic Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. PSU Power Load Meter */}
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-amber-400" />
                      <h4 className="text-xs font-bold uppercase text-white tracking-wider">PSU Load</h4>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${result.psuBadgeColor}`}>
                      {result.psuStatus}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between items-baseline text-xs">
                      <span className="text-white/60">Capacity Used:</span>
                      <span className="font-mono font-bold text-white text-sm">
                        {result.psuLoadPercentage}%
                      </span>
                    </div>
                    <div className="w-full bg-white/10 rounded-full h-2.5 overflow-hidden border border-white/10">
                      <div
                        className={`h-full transition-all duration-500 rounded-full ${
                          result.psuLoadPercentage > 95
                            ? 'bg-rose-500'
                            : result.psuLoadPercentage > 85
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, result.psuLoadPercentage)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] font-mono text-white/50">
                      <span>Draw: {result.totalSystemWatts}W</span>
                      <span>PSU Rating: {result.psuWattage}W</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-white/60 leading-normal border-t border-white/5 pt-2">
                    {psu
                      ? `${psu.brand} ${psu.name} (${psu.wattage}W ${psu.efficiencyRating})`
                      : 'No PSU selected (using 650W baseline estimate)'}
                  </p>
                </div>

                {/* 2. CPU Thermal & Clock Retention */}
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-orange-400" />
                      <h4 className="text-xs font-bold uppercase text-white tracking-wider">CPU Temp</h4>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        result.cpuThermalStatus === 'Cool'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : result.cpuThermalStatus === 'Warm'
                          ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                          : result.cpuThermalStatus === 'Hot'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      }`}
                    >
                      {result.cpuThermalStatus}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between items-baseline text-xs">
                      <span className="text-white/60">Peak Temperature:</span>
                      <span
                        className={`font-mono font-bold text-sm ${
                          result.cpuPeakTempC >= 90
                            ? 'text-rose-400'
                            : result.cpuPeakTempC >= 80
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        ~{result.cpuPeakTempC}°C
                      </span>
                    </div>

                    <div className="w-full bg-white/10 rounded-full h-2.5 overflow-hidden border border-white/10">
                      <div
                        className={`h-full transition-all duration-500 rounded-full ${
                          result.cpuPeakTempC >= 90
                            ? 'bg-rose-500'
                            : result.cpuPeakTempC >= 80
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, (result.cpuPeakTempC / 105) * 100)}%` }}
                      />
                    </div>

                    <div className="flex justify-between text-[11px] font-mono text-white/50">
                      <span>Boost Speed Retained:</span>
                      <span className="text-emerald-300 font-bold">{result.cpuClockRetentionPct}%</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-white/60 leading-normal border-t border-white/5 pt-2">
                    Cooler: {cooler ? `${cooler.name} (${result.coolerTdp}W rating)` : 'Stock / Baseline Air Cooler'}
                  </p>
                </div>

                {/* 3. GPU Temp & Acoustic Decibels */}
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Volume2 className="w-4 h-4 text-cyan-400" />
                      <h4 className="text-xs font-bold uppercase text-white tracking-wider">Fan Noise</h4>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold border bg-cyan-500/20 text-cyan-300 border-cyan-500/40">
                      ~{result.noiseDb} dBA
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between items-baseline text-xs">
                      <span className="text-white/60">Noise Rating:</span>
                      <span className="font-mono text-xs font-bold text-white truncate max-w-[130px]">
                        {result.noiseCategory}
                      </span>
                    </div>

                    <div className="w-full bg-white/10 rounded-full h-2.5 overflow-hidden border border-white/10">
                      <div
                        className="bg-cyan-400 h-full transition-all duration-500 rounded-full"
                        style={{ width: `${Math.min(100, (result.noiseDb / 50) * 100)}%` }}
                      />
                    </div>

                    <div className="flex justify-between text-[11px] font-mono text-white/50">
                      <span>GPU Temp: ~{result.gpuPeakTempC}°C</span>
                      <span>Fan RPM: {result.gpuFanSpeedPct}%</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-white/60 leading-normal border-t border-white/5 pt-2">
                    GPU: {gpu ? `${gpu.brand} ${gpu.name}` : 'Integrated / Generic GPU'}
                  </p>
                </div>
              </div>

              {/* Warnings & Actionable Recommendations */}
              {(result.warnings.length > 0 || result.optimizations.length > 0) && (
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-3">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-400" />
                    <span>Stress Telemetry Findings & Pre-Purchase Tips</span>
                  </h4>

                  <div className="space-y-2">
                    {result.warnings.map((warn, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-200"
                      >
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>{warn}</span>
                      </div>
                    ))}

                    {result.optimizations.map((opt, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-2.5 text-xs text-emerald-200"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{opt}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-black/60 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2 text-white/50 font-mono text-[11px]">
            <Info className="w-3.5 h-3.5 text-orange-400 shrink-0" />
            <span>Simulated stress profiles based on TDP ratios & thermal dissipation models.</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {onOpenExportBuild && (
              <button
                onClick={() => {
                  onClose();
                  onOpenExportBuild();
                }}
                className="flex-1 sm:flex-initial px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/10"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Proceed to Buy / Export</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-medium rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
