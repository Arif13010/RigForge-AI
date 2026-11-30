import React, { useState, useMemo } from 'react';
import { Lightbulb, ChevronLeft, ChevronRight, Zap, Thermometer, ShieldAlert, Cpu, Sparkles, CheckCircle2, Info } from 'lucide-react';
import { BuildSelection, CompatibilityReport, PsuProduct, CoolerProduct } from '../types';

interface QuickTipsProps {
  selections: BuildSelection;
  metrics: CompatibilityReport['metrics'];
}

export interface BuildTip {
  id: string;
  category: 'psu' | 'cooling' | 'ram' | 'gpu' | 'storage' | 'general';
  title: string;
  advice: string;
  badge: string;
  severity?: 'info' | 'warning' | 'recommended';
}

export const QuickTips: React.FC<QuickTipsProps> = ({ selections, metrics }) => {
  const [currentTipIndex, setCurrentTipIndex] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);

  // Dynamically generate build-specific advice rules
  const tips: BuildTip[] = useMemo(() => {
    const list: BuildTip[] = [];

    // 1. PSU Wattage Headroom Rule
    const estWattage = metrics.estimatedSystemWattage || 0;
    const recPsuWattage = metrics.recommendedPsuWattage || Math.round(estWattage * 1.25);

    if (selections.psu && 'wattage' in selections.psu) {
      const psu = selections.psu as PsuProduct;
      if (psu.wattage < Math.round(estWattage * 1.2)) {
        list.push({
          id: 'psu-headroom-low',
          category: 'psu',
          title: 'PSU Headroom Warning',
          advice: `Your ${psu.wattage}W PSU has less than 20% headroom over your ~${estWattage}W draw. Ensure your PSU exceeds estimated draw by at least 20% to prevent unexpected shutdowns during transient power spikes.`,
          badge: 'Power & Safety',
          severity: 'warning',
        });
      } else {
        list.push({
          id: 'psu-headroom-ok',
          category: 'psu',
          title: 'Power Supply Headroom',
          advice: `Your ${psu.wattage}W PSU provides healthy headroom over estimated ${estWattage}W draw. This ensures optimal efficiency and stability during peak gaming or rendering loads.`,
          badge: 'Power & Efficiency',
          severity: 'recommended',
        });
      }
    } else if (estWattage > 0) {
      list.push({
        id: 'psu-general',
        category: 'psu',
        title: 'PSU Selection Rule',
        advice: `Your estimated draw is ~${estWattage}W. Target a power supply rated for at least ${recPsuWattage}W (80+ Gold certified) to comfortably handle transient power spikes.`,
        badge: 'Power Sizing',
        severity: 'info',
      });
    }

    // 2. CPU Cooling Rule
    if (selections.cpu) {
      const isHighEndCpu =
        selections.cpu.name.toLowerCase().includes('i9') ||
        selections.cpu.name.toLowerCase().includes('i7') ||
        selections.cpu.name.toLowerCase().includes('ryzen 9') ||
        selections.cpu.name.toLowerCase().includes('7900') ||
        selections.cpu.name.toLowerCase().includes('14900');

      if (isHighEndCpu) {
        const cooler = selections.cooler && 'coolerType' in selections.cooler ? (selections.cooler as CoolerProduct) : null;
        if (!cooler || cooler.coolerType.toLowerCase() === 'air') {
          list.push({
            id: 'cpu-thermal-high',
            category: 'cooling',
            title: 'High-TDP Thermal Management',
            advice: `High-performance CPUs like the ${selections.cpu.name} generate heavy thermal output under multi-core loads. Consider a 280mm/360mm Liquid AIO cooler or dual-tower air cooler.`,
            badge: 'Thermal Advice',
            severity: 'recommended',
          });
        } else {
          list.push({
            id: 'cpu-liquid-ok',
            category: 'cooling',
            title: 'AIO Liquid Cooling Match',
            advice: `Great pairing! Liquid AIO cooling helps maintain low boost clock temperatures on high-end CPUs under prolonged heavy tasks.`,
            badge: 'Thermal Optimizing',
            severity: 'recommended',
          });
        }
      } else {
        list.push({
          id: 'cpu-cooling-general',
          category: 'cooling',
          title: 'Thermal Paste & Mounting',
          advice: 'Always clean the CPU heat spreader with isopropyl alcohol before applying thermal paste, and apply firm, even cross-pattern mounting pressure.',
          badge: 'Assembly Tip',
          severity: 'info',
        });
      }
    }

    // 3. RAM Dual-Channel Rule
    if (selections.ram) {
      list.push({
        id: 'ram-channel',
        category: 'ram',
        title: 'RAM Slot Placement',
        advice: 'For 2-stick RAM kits on 4-slot motherboards, always install in slots A2 and B2 (slots 2 & 4 from CPU socket) to enable dual-channel memory bandwidth and XMP/EXPO profiles.',
        badge: 'Memory Speed',
        severity: 'info',
      });
    }

    // 4. GPU Sag & PCIe Cable Rule
    if (selections.gpu) {
      const isHeavyGpu =
        selections.gpu.name.toLowerCase().includes('4090') ||
        selections.gpu.name.toLowerCase().includes('4080') ||
        selections.gpu.name.toLowerCase().includes('7900 xt');

      if (isHeavyGpu) {
        list.push({
          id: 'gpu-sag',
          category: 'gpu',
          title: 'GPU Anti-Sag Support',
          advice: `Large triple-fan GPUs like the ${selections.gpu.name} put significant weight on the motherboard PCIe slot. Use a GPU anti-sag support bracket to prevent warping.`,
          badge: 'Structural Safety',
          severity: 'warning',
        });
      }

      list.push({
        id: 'gpu-power-cables',
        category: 'gpu',
        title: 'PCIe Cable Wiring',
        advice: 'Always use separate, direct PCIe power cables from your PSU to your GPU rather than single daisy-chained pig-tail splitters for maximum current stability.',
        badge: 'Wiring Best Practice',
        severity: 'info',
      });
    }

    // 5. M.2 NVMe Storage Rule
    if (selections.storage) {
      list.push({
        id: 'storage-heatsink',
        category: 'storage',
        title: 'M.2 NVMe Cooling',
        advice: 'High-speed PCIe Gen4 and Gen5 NVMe SSDs can throttle under sustained writes. Ensure you mount the SSD beneath your motherboard\'s metal heatsink shield.',
        badge: 'Storage Performance',
        severity: 'info',
      });
    }

    // 6. Case Airflow Rule
    if (selections.case) {
      list.push({
        id: 'case-airflow',
        category: 'general',
        title: 'Positive Pressure Airflow',
        advice: 'Configure more intake fans than exhaust fans to create positive air pressure inside your case. This forces air out through chassis cracks and reduces dust buildup.',
        badge: 'Airflow Optimization',
        severity: 'info',
      });
    }

    // Fallback general tip
    if (list.length === 0) {
      list.push({
        id: 'general-first-step',
        category: 'general',
        title: 'System Building Rule of Thumb',
        advice: 'Start your build with the Motherboard, CPU, RAM, and M.2 SSD installed on the motherboard box before placing it into the chassis for easier cable routing.',
        badge: 'Build Prep',
        severity: 'info',
      });
    }

    return list;
  }, [selections, metrics]);

  const currentTip = tips[currentTipIndex % tips.length] || tips[0];

  const handleNext = () => {
    setCurrentTipIndex((prev) => (prev + 1) % tips.length);
  };

  const handlePrev = () => {
    setCurrentTipIndex((prev) => (prev - 1 + tips.length) % tips.length);
  };

  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-3.5 space-y-2.5 transition-all">
      {/* Tip Header Bar */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <Lightbulb className="w-3.5 h-3.5 fill-amber-400" />
          </div>
          <span className="font-bold text-white uppercase tracking-wider text-[11px]">
            Quick Build Tip
          </span>
          <span className="px-1.5 py-0.5 text-[9px] font-mono bg-white/10 text-white/60 rounded font-bold">
            {currentTipIndex + 1}/{tips.length}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-[10px] text-emerald-400 hover:text-emerald-300 font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 transition-colors cursor-pointer"
          >
            {isExpanded ? 'Collapse' : 'Show All'}
          </button>
          {!isExpanded && (
            <div className="flex items-center gap-0.5">
              <button
                onClick={handlePrev}
                className="p-1 text-white/40 hover:text-white rounded hover:bg-white/10 transition-colors cursor-pointer"
                title="Previous tip"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleNext}
                className="p-1 text-white/40 hover:text-white rounded hover:bg-white/10 transition-colors cursor-pointer"
                title="Next tip"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tip Display Area */}
      {!isExpanded ? (
        <div className="p-2.5 bg-black/40 border border-white/10 rounded-xl space-y-1.5 animate-fade-in">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs text-white flex items-center gap-1.5">
              <span>{currentTip.title}</span>
            </h4>
            <span
              className={`px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded font-mono ${
                currentTip.severity === 'warning'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : currentTip.severity === 'recommended'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-white/10 text-white/70 border border-white/10'
              }`}
            >
              {currentTip.badge}
            </span>
          </div>
          <p className="text-[11px] text-white/70 leading-relaxed font-light">
            {currentTip.advice}
          </p>
        </div>
      ) : (
        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {tips.map((tip, idx) => (
            <div
              key={tip.id}
              onClick={() => setCurrentTipIndex(idx)}
              className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                idx === currentTipIndex
                  ? 'bg-emerald-500/10 border-emerald-500/40 ring-1 ring-emerald-500/20'
                  : 'bg-black/30 border-white/10 hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-white text-[11px]">{tip.title}</span>
                <span className="text-[9px] font-mono text-white/50">{tip.badge}</span>
              </div>
              <p className="text-[10px] text-white/70 font-light leading-snug">{tip.advice}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
