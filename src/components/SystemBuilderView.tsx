import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Plus,
  Trash2,
  ArrowLeftRight,
  Zap,
  Sparkles,
  Link2,
  FileCode2,
  Check,
  Wand2,
  ShoppingBag,
  Flame,
  Bookmark,
  Download,
  Globe,
  RotateCcw,
  Cpu,
  CircuitBoard,
  MemoryStick,
  Tv,
  HardDrive,
  Box,
  Fan,
  ClipboardCheck,
  Gauge,
} from 'lucide-react';
import { BuildSelection, CategoryType, CompatibilityReport, ExplanationTone } from '../types';
import { CurrencyCode, formatPrice } from '../utils/currency';
import { calculateEstimatedPerformance } from '../utils/performanceEstimator';
import { buildMarkdownTable } from '../utils/autoCompleteBuild';
import { BudgetD3Chart } from './BudgetD3Chart';
import { FutureProofWidget } from './FutureProofWidget';

interface SystemBuilderViewProps {
  selections: BuildSelection;
  compatibilityReport: CompatibilityReport;
  currency: CurrencyCode;
  targetBudget?: number;
  tone: ExplanationTone;
  onChooseCategory: (category: CategoryType) => void;
  onRemovePart: (category: CategoryType) => void;
  onAutoComplete: () => void;
  onResetBuild: () => void;
  onOpenAiRecommend: () => void;
  onOpenAiExplanation: () => void;
  onOpenCompatibilityReport: () => void;
  onOpenStressTest: () => void;
  onOpenPrePurchaseCheckpoint: () => void;
  onOpenSaveBuild: () => void;
  onOpenExportBuild: () => void;
  onOpenPublishModal: () => void;
  onOpenLivePrice: (productId: string) => void;
}

const SLOTS: {
  id: CategoryType;
  label: string;
  cta: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'cpu', label: 'CPU', cta: 'Choose a CPU', icon: Cpu },
  { id: 'cooler', label: 'CPU Cooler', cta: 'Choose a CPU Cooler', icon: Fan },
  { id: 'motherboard', label: 'Motherboard', cta: 'Choose a Motherboard', icon: CircuitBoard },
  { id: 'ram', label: 'Memory (RAM)', cta: 'Choose Memory', icon: MemoryStick },
  { id: 'storage', label: 'Storage', cta: 'Choose Storage', icon: HardDrive },
  { id: 'gpu', label: 'Video Card (GPU)', cta: 'Choose a Video Card', icon: Tv },
  { id: 'case', label: 'Case', cta: 'Choose a Case', icon: Box },
  { id: 'psu', label: 'Power Supply', cta: 'Choose a Power Supply', icon: Zap },
];

export const SystemBuilderView: React.FC<SystemBuilderViewProps> = ({
  selections,
  compatibilityReport,
  currency,
  targetBudget,
  tone,
  onChooseCategory,
  onRemovePart,
  onAutoComplete,
  onResetBuild,
  onOpenAiRecommend,
  onOpenAiExplanation,
  onOpenCompatibilityReport,
  onOpenStressTest,
  onOpenPrePurchaseCheckpoint,
  onOpenSaveBuild,
  onOpenExportBuild,
  onOpenPublishModal,
  onOpenLivePrice,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);

  const { isCompatible, hasWarnings, issues, metrics } = compatibilityReport;
  const filledCount = SLOTS.filter((s) => !!selections[s.id]).length;
  const perf = calculateEstimatedPerformance(selections);

  const psuProduct = selections.psu?.category === 'psu' ? selections.psu : undefined;
  const psuCapacity = psuProduct?.wattage || metrics.recommendedPsuWattage;
  const wattagePct = Math.min(
    100,
    Math.round((metrics.estimatedSystemWattage / Math.max(psuCapacity, 1)) * 100)
  );

  const handleCopyShareLink = async () => {
    const partIds = SLOTS.map((s) => selections[s.id]?.id)
      .filter(Boolean)
      .join(',');
    const url = `${window.location.origin}/?build=${encodeURIComponent(partIds)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      prompt('Copy your shareable RigForge AI build URL:', url);
    }
  };

  const handleCopyMarkdown = async () => {
    const md = buildMarkdownTable(selections, metrics.totalPrice, currency);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMarkdown(true);
      setTimeout(() => setCopiedMarkdown(false), 2200);
    } catch {
      prompt('Copy Markdown table:', md);
    }
  };

  const bannerClasses = !isCompatible
    ? 'bg-rose-500/12 border-rose-500/40 text-rose-200 light:bg-rose-50 light:border-rose-300 light:text-rose-950'
    : hasWarnings
    ? 'bg-amber-500/12 border-amber-500/40 text-amber-200 light:bg-amber-50 light:border-amber-300 light:text-amber-950'
    : 'bg-emerald-500/12 border-emerald-500/35 text-emerald-200 light:bg-emerald-50 light:border-emerald-300 light:text-emerald-950';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Compatibility, Wattage & Total Cost Telemetry Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          onClick={onOpenCompatibilityReport}
          className={`lg:col-span-6 p-4 rounded-2xl border flex items-center justify-between gap-4 cursor-pointer transition-all hover:brightness-105 light:shadow-sm ${bannerClasses}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            {!isCompatible ? (
              <ShieldX className="w-6 h-6 text-rose-400 light:text-rose-600 shrink-0" />
            ) : hasWarnings ? (
              <ShieldAlert className="w-6 h-6 text-amber-400 light:text-amber-600 shrink-0" />
            ) : (
              <ShieldCheck className="w-6 h-6 text-emerald-400 light:text-emerald-600 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-xs font-bold uppercase tracking-wider">
                {!isCompatible
                  ? `${issues.filter((i) => i.severity === 'blocker').length} Compatibility Conflict(s)`
                  : hasWarnings
                  ? `${issues.length} Compatibility Advisory`
                  : filledCount === 0
                  ? 'Ready to Configure'
                  : `Compatibility: All ${filledCount} Selected Parts Verified`}
              </div>
              <p className="text-xs opacity-85 light:opacity-90 truncate mt-0.5">
                {issues[0]?.title ||
                  'Socket, DDR generation, GPU clearance, cooler height & PSU checks passed.'}
              </p>
            </div>
          </div>
          <span
            className={`text-[11px] font-mono font-bold uppercase px-2.5 py-1 rounded-lg shrink-0 ${
              !isCompatible
                ? 'bg-black/30 text-white light:bg-rose-600 light:text-white'
                : hasWarnings
                ? 'bg-black/30 text-white light:bg-amber-600 light:text-white'
                : 'bg-black/30 text-white light:bg-emerald-600 light:text-white'
            }`}
          >
            Report
          </span>
        </div>

        {/* Estimated Wattage */}
        <div
          onClick={onOpenStressTest}
          className="lg:col-span-3 p-4 rounded-2xl border border-white/10 light:border-slate-200 bg-[#0d0e14] light:bg-white flex flex-col justify-between gap-2 cursor-pointer hover:border-amber-500/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="text-white/55 light:text-slate-500 font-medium flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Estimated Wattage
            </span>
            <span className="font-mono font-bold text-amber-300 light:text-amber-600">
              {metrics.estimatedSystemWattage}W
              {psuProduct ? ` / ${psuProduct.wattage}W` : ''}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-white/10 light:bg-slate-200 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                wattagePct > 85 ? 'bg-rose-500' : wattagePct > 70 ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
              style={{ width: `${wattagePct}%` }}
            />
          </div>
          <span className="text-[10px] font-mono text-white/45 light:text-slate-500">
            Rec PSU: {metrics.recommendedPsuWattage}W+ · Click for Stress Test
          </span>
        </div>

        {/* Build Total */}
        <div className="lg:col-span-3 p-4 rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/12 to-transparent flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-white/70 light:text-slate-600">
              Estimated Total ({filledCount}/8)
            </span>
            {targetBudget && (
              <span
                className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full ${
                  metrics.totalPrice <= targetBudget
                    ? 'bg-emerald-500/20 text-emerald-300 light:bg-emerald-100 light:text-emerald-800'
                    : 'bg-rose-500/20 text-rose-300 light:bg-rose-100 light:text-rose-800'
                }`}
              >
                Budget: {formatPrice(targetBudget, currency)}
              </span>
            )}
          </div>
          <div className="text-2xl font-extrabold font-mono text-white light:text-slate-900 tracking-tight">
            {formatPrice(metrics.totalPrice, currency)}
          </div>
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl studio-surface">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenAiRecommend}
            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Build Generator</span>
          </button>

          {filledCount < 8 && (
            <button
              type="button"
              onClick={onAutoComplete}
              className="px-3.5 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-300 light:text-sky-700 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Auto-Fill Empty Slots</span>
            </button>
          )}

          {filledCount > 0 && (
            <button
              type="button"
              onClick={onOpenAiExplanation}
              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 light:bg-slate-100 light:hover:bg-slate-200 border border-white/10 light:border-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-400 light:text-purple-600" />
              <span>AI Explain Build</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyShareLink}
            disabled={filledCount === 0}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 light:bg-slate-100 light:hover:bg-slate-200 disabled:opacity-40 border border-white/10 light:border-slate-200 text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-600" /> : <Link2 className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Copied URL!' : 'Permalink'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            disabled={filledCount === 0}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 light:bg-slate-100 light:hover:bg-slate-200 disabled:opacity-40 border border-white/10 light:border-slate-200 text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {copiedMarkdown ? (
              <Check className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-600" />
            ) : (
              <FileCode2 className="w-3.5 h-3.5" />
            )}
            <span>{copiedMarkdown ? 'Copied Table!' : 'Reddit MD'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSaveBuild}
            disabled={filledCount === 0}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 light:bg-slate-100 light:hover:bg-slate-200 disabled:opacity-40 border border-white/10 light:border-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Bookmark className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-600" />
            <span>Save</span>
          </button>

          <button
            type="button"
            onClick={onOpenExportBuild}
            disabled={filledCount === 0}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 light:bg-slate-100 light:hover:bg-slate-200 disabled:opacity-40 border border-white/10 light:border-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-sky-400 light:text-sky-600" />
            <span>PDF / Export</span>
          </button>

          <button
            type="button"
            onClick={onOpenPublishModal}
            disabled={filledCount === 0}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 light:bg-slate-100 light:hover:bg-slate-200 disabled:opacity-40 border border-white/10 light:border-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-purple-400 light:text-purple-600" />
            <span>Publish</span>
          </button>

          {filledCount > 0 && (
            <button
              type="button"
              onClick={onResetBuild}
              className="px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 light:bg-rose-50 light:hover:bg-rose-100 border border-rose-500/25 light:border-rose-300 text-rose-300 light:text-rose-700 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Clear Build"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main System Builder Part List Table (PCPartPicker-style, modernized) */}
      <div className="rounded-2xl studio-surface overflow-hidden">
        <div className="hidden md:grid grid-cols-12 gap-4 px-5 py-3 bg-white/[0.03] light:bg-slate-100 border-b border-white/10 light:border-slate-200 text-[11px] font-mono uppercase tracking-wider text-white/50 light:text-slate-600">
          <div className="col-span-2">Component</div>
          <div className="col-span-5">Selection</div>
          <div className="col-span-2">Status &amp; Retailer</div>
          <div className="col-span-1 text-right">Price</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>

        <div className="divide-y divide-white/8 light:divide-slate-200">
          {SLOTS.map((slot) => {
            const Icon = slot.icon;
            const part = selections[slot.id];

            return (
              <div
                key={slot.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 px-4 sm:px-5 py-3.5 items-center hover:bg-white/[0.02] light:hover:bg-slate-50 transition-colors"
              >
                {/* Slot Category */}
                <div className="md:col-span-2 flex items-center gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
                      part
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
                        : 'bg-white/5 border-white/10 text-white/45 light:text-slate-500'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <button
                    type="button"
                    onClick={() => onChooseCategory(slot.id)}
                    className="text-xs font-bold uppercase tracking-wider text-white/85 light:text-slate-800 hover:text-emerald-400 cursor-pointer text-left"
                  >
                    {slot.label}
                  </button>
                </div>

                {/* Selected Part or Choose Button */}
                {part ? (
                  <>
                    <div className="md:col-span-5 flex items-center gap-3 min-w-0">
                      <img
                        src={part.imageUrl}
                        alt={part.name}
                        className="w-16 h-10 rounded-lg object-contain bg-white p-0.5 border border-white/15 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white light:text-slate-900 truncate">
                          {part.name}
                        </div>
                        <div className="text-[11px] font-mono text-white/50 light:text-slate-500 truncate">
                          {part.brand}
                          {'socket' in part ? ` · ${part.socket}` : ''}
                          {'ramType' in part ? ` · ${part.ramType}` : ''}
                          {'vramGb' in part ? ` · ${part.vramGb}GB VRAM` : ''}
                          {'capacityGb' in part ? ` · ${part.capacityGb >= 1000 ? `${part.capacityGb / 1000}TB` : `${part.capacityGb}GB`}` : ''}
                          {'wattage' in part ? ` · ${part.wattage}W ${part.efficiencyRating}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-2 flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 light:text-emerald-700 border border-emerald-500/30">
                        {part.stockStatus}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenLivePrice(part.id)}
                        className="text-[11px] font-mono text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <ShoppingBag className="w-3 h-3" />
                        <span>Stores</span>
                      </button>
                    </div>

                    <div className="md:col-span-1 md:text-right font-mono font-bold text-sm text-white light:text-slate-900">
                      {formatPrice(part.price, currency)}
                    </div>

                    <div className="md:col-span-2 flex items-center md:justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onChooseCategory(slot.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/12 border border-white/10 text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <ArrowLeftRight className="w-3 h-3" />
                        <span>Swap</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemovePart(slot.id)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 cursor-pointer"
                        title={`Remove ${part.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="md:col-span-10 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => onChooseCategory(slot.id)}
                      className="px-4 py-2 rounded-xl bg-emerald-500/12 hover:bg-emerald-500/22 border border-emerald-500/35 text-emerald-300 light:text-emerald-700 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{slot.cta}</span>
                    </button>
                    <span className="hidden sm:inline text-xs text-white/35 light:text-slate-400 font-mono">
                      Compatibility filter auto-enabled
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Telemetry & Analytics Grid (What PCPartPicker Lacks) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Gaming & Creator Performance Estimator */}
        <div className="lg:col-span-4 p-5 rounded-2xl studio-surface space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 text-white light:text-slate-900">
              <Gauge className="w-4 h-4 text-emerald-400" />
              <span>Estimated Performance</span>
            </h3>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${perf.tierBadgeColor}`}>
              {perf.tierLabel}
            </span>
          </div>

          <p className="text-xs text-white/60 light:text-slate-600 leading-relaxed">{perf.summaryText}</p>

          <div className="grid grid-cols-3 gap-2.5">
            {[
              { label: '1080p', data: perf.resolutionRatings.res1080p },
              { label: '1440p', data: perf.resolutionRatings.res1440p },
              { label: '4K', data: perf.resolutionRatings.res4k },
            ].map((item) => (
              <div
                key={item.label}
                className="p-3 rounded-xl bg-white/[0.03] light:bg-slate-50 border border-white/10 light:border-slate-200 text-center"
              >
                <div className="text-[10px] font-mono text-white/45 light:text-slate-500 uppercase">
                  {item.label}
                </div>
                <div className="text-sm font-bold font-mono text-emerald-400 mt-1">{item.data.fps}</div>
                <div className="text-[10px] text-white/55 light:text-slate-500 mt-0.5">
                  {item.data.quality}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={onOpenStressTest}
              disabled={filledCount === 0}
              className="px-3 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 light:bg-amber-50 light:hover:bg-amber-100 disabled:opacity-40 border border-amber-500/25 light:border-amber-300 text-amber-300 light:text-amber-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Thermal &amp; PSU Stress Test</span>
            </button>
            <button
              type="button"
              onClick={onOpenPrePurchaseCheckpoint}
              disabled={filledCount === 0}
              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 light:bg-slate-100 light:hover:bg-slate-200 disabled:opacity-40 border border-white/10 light:border-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <ClipboardCheck className="w-3.5 h-3.5 text-sky-400 light:text-sky-600" />
              <span>Pre-Purchase Audit</span>
            </button>
          </div>
        </div>

        {/* D3 Budget Breakdown */}
        <div className="lg:col-span-4 p-5 rounded-2xl studio-surface">
          <BudgetD3Chart selections={selections} totalPrice={metrics.totalPrice} />
        </div>

        {/* Future-Proof Longevity */}
        <div className="lg:col-span-4">
          <FutureProofWidget
            selections={selections}
            tone={tone}
            estimatedSystemWattage={metrics.estimatedSystemWattage}
          />
        </div>
      </div>
    </div>
  );
};
