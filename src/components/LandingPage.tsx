import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Play,
  RotateCcw,
  CheckCircle2,
  LayoutList,
  Wrench,
  Sparkles,
} from 'lucide-react';
import { Product } from '../types';
import { STARTER_BUILD_GUIDES, StarterBuildGuide } from '../data/starterBuilds';
import { CurrencyCode, formatPrice } from '../utils/currency';

interface LandingPageProps {
  hasActiveBuild: boolean;
  activeBuildSummary?: {
    itemCount: number;
    totalPrice: number;
    targetBudget?: number;
    primaryUseCases?: string[];
  };
  catalog: Product[];
  currency: CurrencyCode;
  onContinueBuild: () => void;
  onOpenSystemBuilder: () => void;
  onStartSelfPick: () => void;
  onStartAiRecommend: () => void;
  onLoadStarterGuide: (guide: StarterBuildGuide) => void;
  onClearBuild?: () => void;
}

interface ValidationStage {
  code: string;
  label: string;
  title: string;
  description: string;
  metricLabel: string;
  metricValue: string;
  checks: string[];
  layerName: string;
}

const VALIDATION_STAGES: ValidationStage[] = [
  {
    code: '01',
    label: 'PHYSICAL CLEARANCE',
    title: 'Fits the chassis to the millimeter.',
    description:
      'Checks motherboard form factor, maximum GPU length against front radiator space, and air-cooler tower height before you order.',
    metricLabel: 'Clearance Margin',
    metricValue: '+28 mm',
    checks: ['ATX / mATX / Mini-ITX envelope', 'GPU length vs. front fans', 'Tower cooler & AIO radiator fit'],
    layerName: 'Chassis Envelope & Mounting Rails',
  },
  {
    code: '02',
    label: 'SILICON & MEMORY',
    title: 'Matched sockets and balanced lanes.',
    description:
      'Enforces CPU socket, chipset support, DDR4 vs. DDR5 generation, and M.2 NVMe lane allocation without workstation overspend.',
    metricLabel: 'Balance Score',
    metricValue: '98 / 100',
    checks: ['AM5 / AM4 / LGA1700 lock', 'DDR4 vs. DDR5 voltage & timing', 'PCIe & NVMe M.2 lane check'],
    layerName: 'Motherboard + CPU + Dual-Channel RAM',
  },
  {
    code: '03',
    label: 'POWER & TRANSIENTS',
    title: 'Headroom verified for peak load.',
    description:
      'Models combined CPU/GPU draw plus short-duration GPU transient spikes so your power supply stays inside safe efficiency bounds.',
    metricLabel: 'PSU Headroom',
    metricValue: '+34%',
    checks: ['ATX 3.0 / 12VHPWR connector check', '2.0x transient spike simulation', 'Continuous wattage reserve'],
    layerName: 'GPU + 80+ Power Supply Allocation',
  },
  {
    code: '04',
    label: 'BENCHMARKS & RETAIL',
    title: 'Estimated FPS and live store links.',
    description:
      'Calculates 1080p, 1440p, and 4K frame-rate tiers alongside Buyhatke-style price history, buy/wait verdicts, and direct links strictly for Amazon, Flipkart, and Newegg.',
    metricLabel: '1440p Estimate',
    metricValue: '142 FPS',
    checks: ['1080p / 1440p / 4K FPS tiers', '4-way side-by-side spec table', 'Reddit Markdown & PDF export'],
    layerName: 'Benchmark Telemetry & Dual-Market Links',
  },
];

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

export const LandingPage: React.FC<LandingPageProps> = ({
  hasActiveBuild,
  activeBuildSummary,
  catalog,
  currency,
  onContinueBuild,
  onOpenSystemBuilder,
  onStartSelfPick,
  onStartAiRecommend,
  onLoadStarterGuide,
  onClearBuild,
}) => {
  const catalogMap = new Map(catalog.map((p) => [p.id, p]));
  const [activeStage, setActiveStage] = useState(0);

  const computeGuidePrice = (guide: StarterBuildGuide) =>
    Object.values(guide.selections).reduce((sum, id) => sum + (catalogMap.get(id)?.price || 0), 0);

  const currentStage = VALIDATION_STAGES[activeStage] || VALIDATION_STAGES[0];
  const skuCount = catalog.length || 105;
  const featuredGuides = STARTER_BUILD_GUIDES.slice(0, 2);
  const secondaryGuides = STARTER_BUILD_GUIDES.slice(2);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-20 sm:space-y-24">
      {/* Active Build Resume Strip */}
      {hasActiveBuild && activeBuildSummary && (
        <div className="p-5 border border-[#10B981]/40 bg-[#121215] light:bg-white rounded-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#10B981]">
              Active Build · {activeBuildSummary.itemCount}/8 Slots Filled
            </div>
            <div className="text-base font-semibold text-[#F4F4F5] light:text-[#09090B]">
              Resume configuration ({formatPrice(activeBuildSummary.totalPrice, currency)})
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onContinueBuild}
              className="px-4 py-2 rounded-sm font-mono font-semibold uppercase tracking-[0.06em] text-xs text-[#09090B] bg-[#10B981] hover:bg-[#059669] flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-[#09090B]" />
              <span>Open System Builder</span>
            </button>
            {onClearBuild && (
              <button
                type="button"
                onClick={onClearBuild}
                className="px-3.5 py-2 rounded-sm font-mono text-xs text-[#F4F4F5]/72 light:text-[#09090B]/72 hover:text-[#F4F4F5] light:hover:text-[#09090B] border border-[#F4F4F5]/14 light:border-[#09090B]/14 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* =================================================================
          SECTION 01: ASYMMETRIC HERO (8 / 4 SPLIT)
          ================================================================= */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end pb-12 border-b border-[#F4F4F5]/12 light:border-[#09090B]/12">
        <div className="lg:col-span-8 space-y-6">
          <div className="font-mono text-xs uppercase tracking-[0.12em] text-[#F4F4F5]/55 light:text-[#09090B]/55">
            RigForge AI · Deterministic Hardware Rules Engine
          </div>

          <h1 className="font-display text-4xl sm:text-6xl lg:text-[4.5rem] font-semibold tracking-[-0.035em] leading-[1.0] text-[#F4F4F5] light:text-[#09090B]">
            Build PCs{' '}
            <span className="serif-italic font-normal text-[#10B981]">
              verified in code,
            </span>{' '}
            <span className="block">not guesswork.</span>
          </h1>

          <p className="text-sm sm:text-base text-[#F4F4F5]/72 light:text-[#09090B]/72 leading-relaxed max-w-2xl">
            Checks CPU sockets, DDR4/DDR5 compatibility, millimeter GPU and cooler clearances,
            transient PSU load, and live pricing across {skuCount} components in ₹ INR and $ USD.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenSystemBuilder}
              className="px-5 py-3 rounded-sm bg-[#10B981] hover:bg-[#059669] text-[#09090B] font-mono font-semibold text-xs uppercase tracking-[0.08em] flex items-center gap-2 cursor-pointer transition-colors"
            >
              <LayoutList className="w-4 h-4" />
              <span>Open System Builder</span>
            </button>

            <button
              type="button"
              onClick={onStartAiRecommend}
              className="px-5 py-3 rounded-sm border border-[#F4F4F5]/20 light:border-[#09090B]/20 bg-[#121215] light:bg-white hover:border-[#F4F4F5]/40 light:hover:border-[#09090B]/40 text-[#F4F4F5] light:text-[#09090B] font-mono font-medium text-xs uppercase tracking-[0.08em] flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#10B981]" />
              <span>AI Budget Optimizer</span>
            </button>

            <button
              type="button"
              onClick={onStartSelfPick}
              className="px-4 py-3 rounded-sm border border-[#F4F4F5]/12 light:border-[#09090B]/12 text-[#F4F4F5]/72 light:text-[#09090B]/72 hover:text-[#F4F4F5] light:hover:text-[#09090B] font-mono text-xs uppercase tracking-[0.08em] flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Browse {skuCount} Parts</span>
            </button>
          </div>
        </div>

        {/* Right 4-col Technical Specification Ledger */}
        <div className="lg:col-span-4 border border-[#F4F4F5]/14 light:border-[#09090B]/14 bg-[#121215] light:bg-white rounded-sm">
          <div className="px-4 py-2.5 border-b border-[#F4F4F5]/12 light:border-[#09090B]/12 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.1em]">
            <span className="text-[#F4F4F5]/55 light:text-[#09090B]/55">SYSTEM LEDGER</span>
            <span className="text-[#10B981] font-semibold">V2.6</span>
          </div>
          <div className="divide-y divide-[#F4F4F5]/10 light:divide-[#09090B]/10 text-xs">
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <span className="font-mono text-[#F4F4F5]/55 light:text-[#09090B]/55">CATALOG</span>
              <span className="font-mono font-semibold text-[#F4F4F5] light:text-[#09090B]">{skuCount} Hardware SKUs</span>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <span className="font-mono text-[#F4F4F5]/55 light:text-[#09090B]/55">VALIDATION</span>
              <span className="font-mono font-semibold text-[#F4F4F5] light:text-[#09090B]">8 Deterministic Slots</span>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <span className="font-mono text-[#F4F4F5]/55 light:text-[#09090B]/55">COMPARATOR</span>
              <span className="font-mono font-semibold text-[#F4F4F5] light:text-[#09090B]">4-Way Spec Matrix</span>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <span className="font-mono text-[#F4F4F5]/55 light:text-[#09090B]/55">MARKETS</span>
              <span className="font-mono font-semibold text-[#F4F4F5] light:text-[#09090B]">India ₹ · Global $</span>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          SECTION 02: ASYMMETRIC VALIDATION PIPELINE (5 / 7 SPLIT)
          ================================================================= */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#F4F4F5]/12 light:border-[#09090B]/12">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#10B981] font-semibold">
              02 / Validation Sequence
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#F4F4F5] light:text-[#09090B] mt-1">
              Four checks before you buy
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            {VALIDATION_STAGES.map((stage, idx) => (
              <button
                key={stage.code}
                type="button"
                onClick={() => setActiveStage(idx)}
                className={`px-3 py-1.5 rounded-sm font-mono text-xs font-semibold transition-colors cursor-pointer border ${
                  activeStage === idx
                    ? 'bg-[#10B981] text-[#09090B] border-[#10B981]'
                    : 'bg-[#121215] light:bg-white border-[#F4F4F5]/14 light:border-[#09090B]/14 text-[#F4F4F5]/65 light:text-[#09090B]/65 hover:text-[#F4F4F5] light:hover:text-[#09090B]'
                }`}
              >
                {stage.code}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 5-col Active Stage Readout */}
          <div className="lg:col-span-5 p-6 border border-[#F4F4F5]/14 light:border-[#09090B]/14 bg-[#121215] light:bg-white rounded-sm space-y-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStage.code}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.1em]">
                  <span className="text-[#10B981] font-semibold">
                    {currentStage.code} · {currentStage.label}
                  </span>
                  <span className="text-[#F4F4F5]/60 light:text-[#09090B]/60">
                    {currentStage.metricLabel}:{' '}
                    <strong className="text-[#F4F4F5] light:text-[#09090B]">{currentStage.metricValue}</strong>
                  </span>
                </div>

                <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#F4F4F5] light:text-[#09090B]">
                  {currentStage.title}
                </h3>

                <p className="text-sm text-[#F4F4F5]/72 light:text-[#09090B]/72 leading-relaxed">
                  {currentStage.description}
                </p>

                <ul className="divide-y divide-[#F4F4F5]/10 light:divide-[#09090B]/10 border-t border-[#F4F4F5]/10 light:border-[#09090B]/10 pt-1">
                  {currentStage.checks.map((chk) => (
                    <li
                      key={chk}
                      className="py-2.5 flex items-center gap-2.5 text-xs font-mono text-[#F4F4F5]/80 light:text-[#09090B]/80"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#10B981]" />
                      <span>{chk}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right 7-col Hairline-Divided Stage Index */}
          <div className="lg:col-span-7 border-y border-[#F4F4F5]/14 light:border-[#09090B]/14 divide-y divide-[#F4F4F5]/12 light:divide-[#09090B]/12">
            {VALIDATION_STAGES.map((layer, idx) => {
              const isCurrent = idx === activeStage;
              return (
                <button
                  key={layer.code}
                  type="button"
                  onClick={() => setActiveStage(idx)}
                  className={`w-full text-left py-5 px-4 transition-colors cursor-pointer flex items-center justify-between gap-4 ${
                    isCurrent
                      ? 'bg-[#18181B] light:bg-[#F4F4F5]'
                      : 'hover:bg-[#121215] light:hover:bg-white'
                  }`}
                >
                  <div className="flex items-baseline gap-4 min-w-0">
                    <span
                      className={`font-mono text-xs font-semibold shrink-0 ${
                        isCurrent ? 'text-[#10B981]' : 'text-[#F4F4F5]/50 light:text-[#09090B]/50'
                      }`}
                    >
                      {layer.code}
                    </span>
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#F4F4F5]/54 light:text-[#09090B]/54">
                        {layer.label}
                      </div>
                      <div className="text-base font-semibold text-[#F4F4F5] light:text-[#09090B] truncate mt-0.5">
                        {layer.layerName}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono font-semibold text-[#F4F4F5] light:text-[#09090B]">
                      {layer.metricValue}
                    </div>
                    <div className="text-[10px] font-mono uppercase text-[#10B981]">
                      {isCurrent ? 'Selected' : 'Inspect'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* =================================================================
          SECTION 03: ASYMMETRIC CURATED CONFIGURATIONS (7/5 + LEDGER ROWS)
          ================================================================= */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#F4F4F5]/12 light:border-[#09090B]/12">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#10B981] font-semibold">
              03 / Verified Templates
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#F4F4F5] light:text-[#09090B] mt-1">
              Starter configurations ready to edit
            </h2>
          </div>
          <span className="text-xs font-mono text-[#F4F4F5]/55 light:text-[#09090B]/55">
            Load any 8-part build directly into System Builder
          </span>
        </div>

        {/* Varied-width 7 / 5 Lead Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {featuredGuides.map((guide, index) => {
            const totalUsd = computeGuidePrice(guide);
            const cpu = catalogMap.get(guide.selections.cpu);
            const gpu = catalogMap.get(guide.selections.gpu);
            const colSpan = index === 0 ? 'lg:col-span-7' : 'lg:col-span-5';

            return (
              <div
                key={guide.id}
                className={`${colSpan} p-6 border border-[#F4F4F5]/14 light:border-[#09090B]/14 bg-[#121215] light:bg-white rounded-sm flex flex-col justify-between gap-6`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.08em]">
                    <span className="text-[#10B981] font-semibold">{guide.badge}</span>
                    <span className="text-[#F4F4F5]/55 light:text-[#09090B]/55">{guide.targetResolution}</span>
                  </div>

                  <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#F4F4F5] light:text-[#09090B]">
                    {guide.title}
                  </h3>
                  <p className="text-sm text-[#F4F4F5]/70 light:text-[#09090B]/70 leading-relaxed">
                    {guide.tagline}
                  </p>

                  <div className={`${index === 0 ? 'grid grid-cols-1 sm:grid-cols-2 gap-2' : 'space-y-1.5'} pt-3 border-t border-[#F4F4F5]/10 light:border-[#09090B]/10 font-mono text-xs text-[#F4F4F5]/75 light:text-[#09090B]/75`}>
                    <div className="truncate">CPU · {cpu?.name || guide.selections.cpu}</div>
                    <div className="truncate">GPU · {gpu?.name || guide.selections.gpu}</div>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#F4F4F5]/10 light:border-[#09090B]/10 flex items-center justify-between gap-4">
                  <span className="text-xl font-mono font-semibold text-[#F4F4F5] light:text-[#09090B]">
                    {formatPrice(totalUsd, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onLoadStarterGuide(guide)}
                    className="px-4 py-2 rounded-sm bg-[#10B981] hover:bg-[#059669] text-[#09090B] font-mono font-semibold text-xs uppercase tracking-[0.06em] flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Load Build</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Remaining Templates as Hairline-Divided Index Rows */}
        <div className="border-y border-[#F4F4F5]/14 light:border-[#09090B]/14 divide-y divide-[#F4F4F5]/12 light:divide-[#09090B]/12">
          {secondaryGuides.map((guide, index) => {
            const totalUsd = computeGuidePrice(guide);
            const cpu = catalogMap.get(guide.selections.cpu);
            const gpu = catalogMap.get(guide.selections.gpu);

            return (
              <div
                key={guide.id}
                className="py-5 px-2 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
              >
                <div className="md:col-span-5 space-y-1">
                  <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[#F4F4F5]/55 light:text-[#09090B]/55">
                    <span className="text-[#10B981] font-semibold">0{index + 3}</span>
                    <span>·</span>
                    <span>{guide.badge}</span>
                    <span>·</span>
                    <span>{guide.targetResolution}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-[#F4F4F5] light:text-[#09090B]">
                    {guide.title}
                  </h3>
                  <p className="text-xs text-[#F4F4F5]/68 light:text-[#09090B]/68">
                    {guide.tagline}
                  </p>
                </div>

                <div className="md:col-span-4 font-mono text-xs text-[#F4F4F5]/72 light:text-[#09090B]/72 space-y-1">
                  <div className="truncate">CPU · {cpu?.name || guide.selections.cpu}</div>
                  <div className="truncate">GPU · {gpu?.name || guide.selections.gpu}</div>
                </div>

                <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-4">
                  <span className="text-base font-mono font-semibold text-[#F4F4F5] light:text-[#09090B]">
                    {formatPrice(totalUsd, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onLoadStarterGuide(guide)}
                    className="px-3.5 py-2 rounded-sm border border-[#F4F4F5]/20 light:border-[#09090B]/20 hover:border-[#10B981] text-[#F4F4F5] light:text-[#09090B] font-mono text-xs font-semibold uppercase tracking-[0.06em] flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Load</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Exposed Hairline Engineering Spec Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#F4F4F5]/14 light:border-[#09090B]/14">
          {[
            {
              code: 'RULE 01',
              title: 'Compatibility Filter',
              desc: 'Hides incompatible sockets, DDR4/DDR5 kits, oversized GPUs, tall coolers, and under-wattage PSUs.',
            },
            {
              code: 'RULE 02',
              title: 'Anti-Waste Optimizer',
              desc: 'Prevents overspending on workstation CPUs for gaming builds and respects strict budget ceilings.',
            },
            {
              code: 'RULE 03',
              title: 'FPS & PSU Stress Test',
              desc: 'Estimates 1080p/1440p/4K frame rates, D3 cost share, and transient GPU power spikes.',
            },
            {
              code: 'RULE 04',
              title: 'Trusted Stores & Price History',
              desc: 'Compares Amazon, Flipkart, and Newegg only, with Buyhatke-style price graphs, buy/wait scores, and bank offer signals.',
            },
          ].map((item) => (
            <div
              key={item.code}
              className="p-5 border-r border-b border-[#F4F4F5]/14 light:border-[#09090B]/14 bg-[#121215] light:bg-white space-y-2"
            >
              <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#10B981] font-semibold">
                {item.code}
              </div>
              <h3 className="text-sm font-semibold text-[#F4F4F5] light:text-[#09090B]">{item.title}</h3>
              <p className="text-xs text-[#F4F4F5]/68 light:text-[#09090B]/68 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* =================================================================
          SECTION 04: CLOSING ACTION BAND (ASYMMETRIC 8 / 4)
          ================================================================= */}
      <section className="p-6 sm:p-10 border border-[#F4F4F5]/14 light:border-[#09090B]/14 bg-[#121215] light:bg-white rounded-sm grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-2">
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#10B981] font-semibold">
            04 / Ready to Configure
          </div>
          <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#F4F4F5] light:text-[#09090B]">
            Start from a blank 8-slot matrix or optimize by budget.
          </h2>
          <p className="text-sm text-[#F4F4F5]/70 light:text-[#09090B]/70">
            Compare up to four parts side by side, export Reddit Markdown, or print a full PDF specification sheet.
          </p>
        </div>

        <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
          <button
            type="button"
            onClick={onOpenSystemBuilder}
            className="px-5 py-3 rounded-sm bg-[#10B981] hover:bg-[#059669] text-[#09090B] font-mono font-semibold text-xs uppercase tracking-[0.08em] cursor-pointer transition-colors"
          >
            Open System Builder
          </button>
          <button
            type="button"
            onClick={onStartAiRecommend}
            className="px-4 py-3 rounded-sm border border-[#F4F4F5]/20 light:border-[#09090B]/20 hover:border-[#F4F4F5]/40 light:hover:border-[#09090B]/40 text-[#F4F4F5] light:text-[#09090B] font-mono text-xs uppercase tracking-[0.08em] cursor-pointer transition-colors"
          >
            Run Optimizer
          </button>
        </div>
      </section>
    </div>
  );
};
