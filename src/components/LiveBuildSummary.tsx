import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Sparkles,
  Zap,
  DollarSign,
  ChevronDown,
  ChevronUp,
  X,
  Bookmark,
  Share2,
  ListFilter,
  CircuitBoard,
  Gauge,
  Check,
  Plus,
  AlertTriangle,
  Cpu,
  Tv,
  MemoryStick,
  HardDrive,
  Box,
  Fan,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  SlidersHorizontal,
  Flame,
} from 'lucide-react';
import { BuildSelection, CategoryType, CompatibilityReport, Product, CpuProduct, MotherboardProduct, PsuProduct, RamProduct, CaseProduct, GpuProduct, CoolerProduct, ExplanationTone } from '../types';
import { QuickTips } from './QuickTips';
import { BudgetD3Chart } from './BudgetD3Chart';
import { calculateEstimatedPerformance } from '../utils/performanceEstimator';
import { FutureProofWidget } from './FutureProofWidget';
import { CurrencyCode, formatPrice } from '../utils/currency';

interface LiveBuildSummaryProps {
  selections: BuildSelection;
  compatibilityReport: CompatibilityReport;
  targetBudget?: number;
  tone?: ExplanationTone;
  currency?: CurrencyCode;
  onRemovePart: (category: CategoryType) => void;
  onSelectCategory: (category: CategoryType) => void;
  onOpenCompatibilityReport: () => void;
  onOpenAiExplanation: () => void;
  onOpenSaveBuild: () => void;
  onOpenExportBuild: () => void;
  onOpenPublishModal?: () => void;
  onOpenStressTest?: () => void;
  onOpenPrePurchaseCheckpoint?: () => void;
}

const CORE_SLOTS: { id: CategoryType; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'cpu', label: 'CPU', icon: Cpu },
  { id: 'motherboard', label: 'Motherboard', icon: CircuitBoard },
  { id: 'ram', label: 'RAM', icon: MemoryStick },
  { id: 'gpu', label: 'GPU', icon: Tv },
  { id: 'storage', label: 'Storage', icon: HardDrive },
  { id: 'psu', label: 'Power Supply', icon: Zap },
  { id: 'case', label: 'Case', icon: Box },
  { id: 'cooler', label: 'CPU Cooler', icon: Fan },
];

const ALL_SLOTS_DEFINITIONS: Record<CategoryType, { id: CategoryType; label: string; icon: React.FC<{ className?: string }> }> = {
  cpu: { id: 'cpu', label: 'CPU', icon: Cpu },
  motherboard: { id: 'motherboard', label: 'Motherboard', icon: CircuitBoard },
  ram: { id: 'ram', label: 'RAM', icon: MemoryStick },
  gpu: { id: 'gpu', label: 'GPU', icon: Tv },
  storage: { id: 'storage', label: 'Storage', icon: HardDrive },
  psu: { id: 'psu', label: 'Power Supply', icon: Zap },
  case: { id: 'case', label: 'Case', icon: Box },
  cooler: { id: 'cooler', label: 'CPU Cooler', icon: Fan },
};

const DEFAULT_SLOT_ORDER: CategoryType[] = [
  'cpu',
  'motherboard',
  'ram',
  'gpu',
  'storage',
  'psu',
  'case',
  'cooler',
];

const ALL_CATEGORY_NAMES: Record<CategoryType, string> = {
  cpu: 'CPU',
  motherboard: 'Motherboard',
  ram: 'RAM',
  gpu: 'GPU',
  storage: 'Storage',
  psu: 'Power Supply',
  case: 'Case',
  cooler: 'CPU Cooler',
};

export const LiveBuildSummary: React.FC<LiveBuildSummaryProps> = ({
  selections,
  compatibilityReport,
  targetBudget,
  tone = 'beginner',
  currency = 'INR',
  onRemovePart,
  onSelectCategory,
  onOpenCompatibilityReport,
  onOpenAiExplanation,
  onOpenSaveBuild,
  onOpenExportBuild,
  onOpenPublishModal,
  onOpenStressTest,
  onOpenPrePurchaseCheckpoint,
}) => {
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);
  const [showPriceBreakdown, setShowPriceBreakdown] = useState(false);

  // Debug logging to dev console for manual verification
  useEffect(() => {
    const breakdown = CORE_SLOTS.map((slot) => {
      const p = selections[slot.id];
      return {
        category: slot.id,
        label: slot.label,
        name: p?.name || 'Not selected',
        price: p?.price || 0,
      };
    });
    const calculatedSum = breakdown.reduce((acc, curr) => acc + curr.price, 0);
    console.log('[Build Price Debug Breakdown]:', {
      selectedCorePartsCount: CORE_SLOTS.filter((s) => !!selections[s.id]).length,
      parts: breakdown,
      calculatedSum,
      displayedTotalPrice: compatibilityReport.metrics.totalPrice,
      isExactMatch: calculatedSum === compatibilityReport.metrics.totalPrice,
    });
  }, [selections, compatibilityReport.metrics.totalPrice]);

  const [slotOrder, setSlotOrder] = useState<CategoryType[]>(() => {
    try {
      const saved = localStorage.getItem('pc_builder_slot_order');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const unique = Array.from(new Set([...parsed, ...DEFAULT_SLOT_ORDER]));
          return unique as CategoryType[];
        }
      }
    } catch (e) {
      // ignore localStorage errors
    }
    return DEFAULT_SLOT_ORDER;
  });

  const updateSlotOrder = (newOrder: CategoryType[]) => {
    setSlotOrder(newOrder);
    try {
      localStorage.setItem('pc_builder_slot_order', JSON.stringify(newOrder));
    } catch (e) {
      // ignore
    }
  };

  const selectedEntries = (Object.entries(selections) as [CategoryType, Product][]).filter(
    ([_, p]) => !!p
  );
  const selectedCount = selectedEntries.length;

  // Calculate filled core slots (out of 8 essential hardware slots)
  const filledCoreSlots = CORE_SLOTS.filter((slot) => !!selections[slot.id]).length;
  const completionPercentage = Math.round((filledCoreSlots / 8) * 100);

  const { isCompatible, hasWarnings, issues, metrics } = compatibilityReport;

  // Active slots to render (8 core hardware slots)
  const activeSlotsToRender = slotOrder.filter(
    (id) => CORE_SLOTS.some((cs) => cs.id === id)
  );

  const moveSlot = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= activeSlotsToRender.length) return;

    const newActive = [...activeSlotsToRender];
    const temp = newActive[index];
    newActive[index] = newActive[targetIndex];
    newActive[targetIndex] = temp;

    const remaining = slotOrder.filter((id) => !newActive.includes(id));
    updateSlotOrder([...newActive, ...remaining]);
  };

  const handleResetOrder = () => {
    updateSlotOrder(DEFAULT_SLOT_ORDER);
  };

  const handleSortFilledFirst = () => {
    const filled = activeSlotsToRender.filter((id) => !!selections[id]);
    const empty = activeSlotsToRender.filter((id) => !selections[id]);
    const newActive = [...filled, ...empty];
    const remaining = slotOrder.filter((id) => !newActive.includes(id));
    updateSlotOrder([...newActive, ...remaining]);
  };

  const handleSortByPrice = (direction: 'desc' | 'asc') => {
    const sorted = [...activeSlotsToRender].sort((a, b) => {
      const priceA = selections[a]?.price || 0;
      const priceB = selections[b]?.price || 0;
      return direction === 'desc' ? priceB - priceA : priceA - priceB;
    });
    const remaining = slotOrder.filter((id) => !sorted.includes(id));
    updateSlotOrder([...sorted, ...remaining]);
  };

  // Build Health Score (0 - 100)
  let healthScore = 0;
  if (filledCoreSlots > 0) {
    if (!isCompatible) {
      healthScore = Math.min(45, Math.round((filledCoreSlots / 8) * 50));
    } else if (hasWarnings) {
      healthScore = Math.min(85, Math.round((filledCoreSlots / 8) * 85));
    } else {
      healthScore = Math.round((filledCoreSlots / 8) * 100);
    }
  }

  // Budget progress percentage
  const budgetPct = targetBudget
    ? Math.min(Math.round((metrics.totalPrice / targetBudget) * 100), 100)
    : 0;
  const isOverBudget = targetBudget ? metrics.totalPrice > targetBudget : false;

  return (
    <div className="bg-[#0b0b0f] light:bg-white border-t lg:border-t-0 lg:border-l border-white/10 light:border-slate-200 lg:w-84 xl:w-96 shrink-0 flex flex-col justify-between overflow-hidden shadow-2xl transition-colors">
      {/* Mobile Drawer Toggle Header */}
      <div
        onClick={() => setIsMobileExpanded(!isMobileExpanded)}
        className="lg:hidden p-4 bg-black text-white flex items-center justify-between cursor-pointer border-b border-white/10"
      >
        <div className="flex items-center gap-3">
          {isCompatible ? (
            hasWarnings ? (
              <ShieldAlert className="w-5 h-5 text-amber-400" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            )
          ) : (
            <ShieldX className="w-5 h-5 text-rose-400" />
          )}

          <div>
            <div className={`font-bold text-xs ${isOverBudget ? 'text-rose-400' : 'text-white'}`}>
              {filledCoreSlots}/8 Core Slots ({formatPrice(metrics.totalPrice, currency)})
            </div>
            <div className="text-[11px] text-white/50 flex items-center gap-1.5 flex-wrap">
              <span>{completionPercentage}% Complete • Health: {healthScore}%</span>
              {isOverBudget && targetBudget && (
                <span className="text-rose-400 font-bold font-mono text-[10px] shrink-0 whitespace-nowrap px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/30">
                  OVER BUDGET (+{formatPrice(metrics.totalPrice - targetBudget, currency)})
                </span>
              )}
            </div>
          </div>
        </div>

        <button className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-mono font-semibold flex items-center gap-1 shrink-0">
          <span>{isMobileExpanded ? 'Hide Parts' : `View Parts (${filledCoreSlots}/8)`}</span>
          {isMobileExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </button>
      </div>

      {/* Main Panel Content */}
      <div
        className={`${
          isMobileExpanded ? 'block' : 'hidden lg:block'
        } p-4 sm:p-5 overflow-y-auto space-y-5 flex-1`}
      >
        {/* BUILD HEALTH METER & VALIDATION HUD */}
        <div className="p-4 rounded-2xl bg-gradient-to-b from-white/[0.05] to-black/40 light:from-slate-100 light:to-slate-50 border border-white/10 light:border-slate-200 space-y-3.5 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-white light:text-slate-900 font-display">
                  Build Health Meter
                </h2>
                <span className="text-[10px] text-white/40 light:text-slate-500 font-mono">
                  Hardware Validation Engine
                </span>
              </div>
            </div>

            <button
              onClick={onOpenCompatibilityReport}
              className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 hover:underline cursor-pointer"
            >
              Full Audit &rarr;
            </button>
          </div>

          {/* Health Gauge Meter Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/60 light:text-slate-600 font-medium">Validation Score</span>
              <span
                className={`font-mono font-bold text-sm ${
                  healthScore === 100
                    ? 'text-emerald-400'
                    : healthScore >= 70
                    ? 'text-amber-400'
                    : 'text-rose-400'
                }`}
              >
                {healthScore}%
              </span>
            </div>

            <div className="w-full h-2.5 bg-black/50 light:bg-slate-200 rounded-full overflow-hidden p-0.5 border border-white/10 light:border-slate-300">
              <div
                className={`h-full rounded-full transition-all duration-500 ease-out ${
                  healthScore === 100
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                    : healthScore >= 70
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                    : 'bg-gradient-to-r from-rose-500 to-red-400'
                }`}
                style={{ width: `${Math.max(5, healthScore)}%` }}
              />
            </div>
          </div>

          {/* Health Status Message Badge */}
          <div
            onClick={onOpenCompatibilityReport}
            className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all flex items-start gap-2.5 ${
              isCompatible
                ? hasWarnings
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/20'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/20'
            }`}
          >
            {isCompatible ? (
              hasWarnings ? (
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              )
            ) : (
              <ShieldX className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            )}

            <div className="flex-1 min-w-0">
              <div className="font-bold text-[11px] truncate">
                {isCompatible
                  ? hasWarnings
                    ? 'Compatible with Notices'
                    : filledCoreSlots === 8
                    ? '100% Electrically & Physically Valid'
                    : `${filledCoreSlots}/8 Essential Parts Validated`
                  : `${issues.filter((i) => i.severity === 'blocker').length} Blocker Issue(s)`}
              </div>
              <p className="text-[10px] text-white/70 light:text-slate-600 mt-0.5 font-light leading-snug">
                {isCompatible
                  ? hasWarnings
                    ? 'Review minor TDP or clearance recommendations.'
                    : 'All selected pins, sockets, TDP ratings match.'
                  : 'Requires attention before purchasing.'}
              </p>
            </div>
          </div>

          {/* Validation Check Matrix (4 Quick Gauges) */}
          {(() => {
            const cpu = selections.cpu && 'socket' in selections.cpu ? (selections.cpu as CpuProduct) : null;
            const motherboard = selections.motherboard && 'socket' in selections.motherboard ? (selections.motherboard as MotherboardProduct) : null;
            const psu = selections.psu && 'wattage' in selections.psu ? (selections.psu as PsuProduct) : null;
            const ram = selections.ram && 'ramType' in selections.ram ? (selections.ram as RamProduct) : null;
            const pcCase = selections.case && 'maxGpuLengthMm' in selections.case ? (selections.case as CaseProduct) : null;
            const gpu = selections.gpu && 'lengthMm' in selections.gpu ? (selections.gpu as GpuProduct) : null;

            return (
              <div className="grid grid-cols-2 gap-2 text-[10px]">
                {/* Socket Check */}
                <div className="p-2 rounded-xl bg-black/40 light:bg-slate-100 border border-white/5 light:border-slate-200">
                  <div className="text-white/40 light:text-slate-500 uppercase font-mono font-semibold">
                    Socket Match
                  </div>
                  <div className="font-bold text-white light:text-slate-800 mt-0.5 flex items-center gap-1">
                    {cpu && motherboard ? (
                      cpu.socket === motherboard.socket ? (
                        <span className="text-emerald-400 flex items-center gap-1">
                          <Check className="w-3 h-3 stroke-[3]" /> {cpu.socket} Match
                        </span>
                      ) : (
                        <span className="text-rose-400 flex items-center gap-1">
                          <X className="w-3 h-3 stroke-[3]" /> Socket Mismatch
                        </span>
                      )
                    ) : (
                      <span className="text-white/40 light:text-slate-400 italic">Select CPU & MB</span>
                    )}
                  </div>
                </div>

                {/* Power Draw Check */}
                <div className="p-2 rounded-xl bg-black/40 light:bg-slate-100 border border-white/5 light:border-slate-200">
                  <div className="text-white/40 light:text-slate-500 uppercase font-mono font-semibold">
                    Power Headroom
                  </div>
                  <div className="font-bold text-white light:text-slate-800 mt-0.5 font-mono">
                    {psu ? (
                      psu.wattage >= metrics.recommendedPsuWattage ? (
                        <span className="text-emerald-400">
                          +{psu.wattage - metrics.estimatedSystemWattage}W Headroom
                        </span>
                      ) : (
                        <span className="text-rose-400">Low Wattage ({psu.wattage}W)</span>
                      )
                    ) : (
                      <span className="text-white/80 light:text-slate-700 font-mono">
                        ~{metrics.estimatedSystemWattage}W Draw
                      </span>
                    )}
                  </div>
                </div>

                {/* RAM Check */}
                <div className="p-2 rounded-xl bg-black/40 light:bg-slate-100 border border-white/5 light:border-slate-200">
                  <div className="text-white/40 light:text-slate-500 uppercase font-mono font-semibold">
                    Memory Gen
                  </div>
                  <div className="font-bold text-white light:text-slate-800 mt-0.5">
                    {ram ? (
                      <span className="text-emerald-400">{ram.ramType} Kit</span>
                    ) : (
                      <span className="text-white/40 light:text-slate-400 italic">DDR4/DDR5</span>
                    )}
                  </div>
                </div>

                {/* Form Clearance Check */}
                <div className="p-2 rounded-xl bg-black/40 light:bg-slate-100 border border-white/5 light:border-slate-200">
                  <div className="text-white/40 light:text-slate-500 uppercase font-mono font-semibold">
                    Case Clearance
                  </div>
                  <div className="font-bold text-white light:text-slate-800 mt-0.5">
                    {pcCase && gpu ? (
                      gpu.lengthMm <= pcCase.maxGpuLengthMm ? (
                        <span className="text-emerald-400">GPU Fits ({gpu.lengthMm}mm)</span>
                      ) : (
                        <span className="text-rose-400">GPU Too Long</span>
                      )
                    ) : (
                      <span className="text-white/40 light:text-slate-400 italic font-mono">
                        Clearance Check
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Cost & Budget Summary Bar + Price Breakdown Toggle */}
        <div
          className={`p-3.5 rounded-2xl border transition-colors ${
            isOverBudget
              ? 'bg-rose-950/20 light:bg-rose-50 border-rose-500/50 text-rose-300'
              : 'bg-white/[0.03] light:bg-slate-100 border-white/10 light:border-slate-200'
          }`}
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-mono tracking-wider text-white/40 light:text-slate-500">
                  Total Investment
                </span>
                <button
                  type="button"
                  onClick={() => setShowPriceBreakdown(!showPriceBreakdown)}
                  className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
                >
                  <span>{showPriceBreakdown ? 'Hide Breakdown' : 'Price Breakdown'}</span>
                  {showPriceBreakdown ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
              </div>
              <div
                className={`text-xl font-bold font-mono ${
                  isOverBudget ? 'text-rose-400 font-extrabold' : 'text-emerald-400'
                }`}
              >
                {formatPrice(metrics.totalPrice, currency)}
              </div>
              {isOverBudget && targetBudget && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-500/50 text-rose-300 text-[11px] font-mono font-bold shrink-0 whitespace-nowrap">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span className="whitespace-nowrap">OVER BUDGET BY {formatPrice(metrics.totalPrice - targetBudget, currency)}</span>
                </div>
              )}
            </div>

            {targetBudget && (
              <div className="text-left sm:text-right">
                <div className="text-[10px] text-white/40 light:text-slate-500 uppercase font-mono">
                  Target: {formatPrice(targetBudget, currency)}
                </div>
                <div
                  className={`text-xs font-semibold mt-0.5 ${
                    isOverBudget ? 'text-rose-300 font-bold' : 'text-white/80 light:text-slate-700'
                  }`}
                >
                  {budgetPct}% Allocated
                </div>
              </div>
            )}
          </div>

          {/* Collapsible Debug Price Breakdown Row */}
          {showPriceBreakdown && (
            <div className="mt-3 pt-3 border-t border-white/10 light:border-slate-200 text-xs font-mono space-y-1.5 animate-fadeIn">
              <div className="text-[11px] font-bold text-white/70 light:text-slate-700 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>Core Parts Live Sum Breakdown</span>
                <span className="text-emerald-400">8 Core Slots</span>
              </div>
              <div className="space-y-1 divide-y divide-white/5 light:divide-slate-200">
                {CORE_SLOTS.map((slot) => {
                  const item = selections[slot.id];
                  return (
                    <div key={slot.id} className="pt-1 flex items-center justify-between text-[11px]">
                      <span className="text-white/60 light:text-slate-600 truncate max-w-[180px]">
                        <strong className="text-white/90 light:text-slate-900 uppercase mr-1.5">{slot.label}:</strong>
                        {item ? item.name : <span className="italic text-white/30 light:text-slate-400">Not selected</span>}
                      </span>
                      <span className={`font-semibold shrink-0 ml-2 ${item ? 'text-emerald-400' : 'text-white/30 light:text-slate-400'}`}>
                        {item ? formatPrice(item.price || 0, currency) : formatPrice(0, currency)}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="pt-2.5 border-t border-white/10 light:border-slate-300 flex items-center justify-between font-bold text-xs">
                <span className="text-white light:text-slate-900 uppercase">Exact Live Total Sum:</span>
                <span className="text-emerald-400 text-sm font-mono">{formatPrice(metrics.totalPrice, currency)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Performance Tier Indicator */}
        {(() => {
          const perf = calculateEstimatedPerformance(selections);
          return (
            <div className="p-3.5 bg-white/[0.02] light:bg-slate-100/70 border border-white/10 light:border-slate-200 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-xs uppercase tracking-wider text-white light:text-slate-900 font-display">
                  <Gauge className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Configured Tier</span>
                </div>
                <span
                  className={`px-2 py-0.5 border text-[10px] font-mono font-bold rounded-md ${perf.tierBadgeColor}`}
                >
                  {perf.tierLabel}
                </span>
              </div>
              <p className="text-[11px] text-white/70 light:text-slate-600 font-light leading-relaxed">
                {perf.summaryText}
              </p>
            </div>
          );
        })()}

        {/* Future-Proof Lifespan Meter & Bottleneck Predictor */}
        <FutureProofWidget
          selections={selections}
          tone={tone}
          estimatedSystemWattage={metrics.estimatedSystemWattage}
          onOpenPublishModal={onOpenPublishModal}
        />

        {/* STEP TRACKER LIST */}
        <div className="space-y-2.5">
          {/* Quick Sort & Rearrange Controls Bar */}
          <div className="p-2 rounded-xl bg-white/[0.02] light:bg-slate-100 border border-white/5 light:border-slate-200 flex items-center justify-between gap-2 text-[10px]">
            <div className="flex items-center gap-1.5 font-mono text-white/50 light:text-slate-500 font-bold uppercase">
              <SlidersHorizontal className="w-3 h-3 text-emerald-400" />
              <span>Part Order</span>
            </div>
            <div className="flex items-center gap-1 flex-wrap justify-end">
              <button
                type="button"
                onClick={handleSortFilledFirst}
                className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 light:bg-white light:hover:bg-slate-200 text-white/80 light:text-slate-700 font-mono font-semibold transition-colors cursor-pointer"
                title="Move selected parts to top"
              >
                Filled First
              </button>
              <button
                type="button"
                onClick={() => handleSortByPrice('desc')}
                className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 light:bg-white light:hover:bg-slate-200 text-white/80 light:text-slate-700 font-mono font-semibold transition-colors cursor-pointer"
                title="Sort parts by highest price"
              >
                Price ↓
              </button>
              <button
                type="button"
                onClick={handleResetOrder}
                className="p-1 rounded bg-white/5 hover:bg-white/10 light:bg-white light:hover:bg-slate-200 text-white/60 light:text-slate-600 transition-colors cursor-pointer"
                title="Reset default sequence"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Render Rearrangeable Slots */}
          {activeSlotsToRender.map((catId, idx) => {
            const slot = ALL_SLOTS_DEFINITIONS[catId] || { id: catId, label: ALL_CATEGORY_NAMES[catId] || catId, icon: Box };
            const item = selections[catId];
            const Icon = slot.icon;
            const isFirst = idx === 0;
            const isLast = idx === activeSlotsToRender.length - 1;

            return (
              <div
                key={catId}
                className={`p-2.5 sm:p-3 rounded-xl border text-xs transition-all flex items-center justify-between gap-2 ${
                  item
                    ? 'bg-white/[0.04] light:bg-slate-50 border-emerald-500/30 light:border-emerald-500/40 shadow-sm'
                    : 'bg-white/[0.01] light:bg-slate-100/50 border-dashed border-white/10 light:border-slate-300 hover:border-emerald-500/40'
                }`}
              >
                {/* Move Up/Down Controls & Position Badge */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={() => moveSlot(idx, 'up')}
                      disabled={isFirst}
                      className={`p-0.5 rounded transition-colors ${
                        isFirst
                          ? 'text-white/10 light:text-slate-300 cursor-not-allowed'
                          : 'text-white/40 light:text-slate-500 hover:text-emerald-400 hover:bg-white/10 light:hover:bg-slate-200 cursor-pointer'
                      }`}
                      title="Move part up"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSlot(idx, 'down')}
                      disabled={isLast}
                      className={`p-0.5 rounded transition-colors ${
                        isLast
                          ? 'text-white/10 light:text-slate-300 cursor-not-allowed'
                          : 'text-white/40 light:text-slate-500 hover:text-emerald-400 hover:bg-white/10 light:hover:bg-slate-200 cursor-pointer'
                      }`}
                      title="Move part down"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>

                  <div
                    className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 text-[10px] font-bold font-mono ${
                      item
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                        : 'bg-white/5 light:bg-slate-200 text-white/40 light:text-slate-500 border border-white/10'
                    }`}
                  >
                    {idx + 1}
                  </div>
                </div>

                {/* Part Name & Category Info */}
                <div
                  className="flex-1 min-w-0 cursor-pointer"
                  onClick={() => onSelectCategory(catId)}
                >
                  <div className="flex items-center gap-1.5 text-[10px] uppercase font-bold text-white/40 light:text-slate-500 font-mono">
                    <Icon className="w-3 h-3 text-emerald-400" />
                    <span>{slot.label}</span>
                  </div>
                  {item ? (
                    <div className="font-semibold text-white light:text-slate-900 truncate mt-0.5">
                      {item.name}
                    </div>
                  ) : (
                    <div className="text-white/30 light:text-slate-400 italic mt-0.5 font-light">
                      Slot empty — click to choose
                    </div>
                  )}
                </div>

                {/* Price & Actions */}
                {item ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-bold text-emerald-400 text-xs">
                      {formatPrice(item.price, currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemovePart(catId)}
                      className="p-1 text-white/30 hover:text-rose-400 rounded transition-colors cursor-pointer"
                      title="Remove component from build"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectCategory(catId)}
                    className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Dynamic Build-Specific Quick Tips */}
        <QuickTips selections={selections} metrics={metrics} />
      </div>

      {/* Footer Action Buttons */}
      <div className="p-4 bg-black/60 light:bg-slate-100 border-t border-white/10 light:border-slate-200 space-y-2.5">
        {onOpenStressTest && (
          <button
            onClick={onOpenStressTest}
            className="w-full py-2.5 px-3 bg-gradient-to-r from-orange-500/20 via-amber-500/20 to-orange-500/20 hover:from-orange-500/30 hover:to-amber-500/30 text-orange-300 border border-orange-500/40 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-orange-500/10"
          >
            <Flame className="w-4 h-4 text-orange-400 animate-pulse" />
            <span>Stress Test Preview (Pre-Purchase Load)</span>
          </button>
        )}

        {onOpenPrePurchaseCheckpoint && (
          <button
            onClick={onOpenPrePurchaseCheckpoint}
            className="w-full py-3 px-3 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500 hover:from-emerald-400 hover:to-teal-400 text-black font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer font-display"
          >
            <ShieldCheck className="w-4 h-4 text-black" />
            <span>Pre-Purchase Checkpoint & Finalize</span>
          </button>
        )}

        <button
          onClick={onOpenAiExplanation}
          className="w-full py-3 px-3 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer font-display"
        >
          <Sparkles className="w-4 h-4 fill-black" />
          <span>AI Explanation & Assembly Guide</span>
        </button>

        <div className="flex gap-2">
          <button
            onClick={onOpenSaveBuild}
            className="flex-1 py-2.5 px-3 bg-white/5 hover:bg-white/10 light:bg-white light:hover:bg-slate-200 text-white light:text-slate-800 border border-white/10 light:border-slate-300 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Bookmark className="w-3.5 h-3.5 text-emerald-400" />
            <span>Save Specs</span>
          </button>

          <button
            onClick={onOpenExportBuild}
            className="flex-1 py-2.5 px-3 bg-white/5 hover:bg-white/10 light:bg-white light:hover:bg-slate-200 text-white light:text-slate-800 border border-white/10 light:border-slate-300 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Share / Export</span>
          </button>
        </div>
      </div>
    </div>
  );
};

