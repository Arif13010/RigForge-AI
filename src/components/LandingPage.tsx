import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Wrench,
  ShieldCheck,
  ArrowRight,
  Play,
  RotateCcw,
  CheckCircle2,
  Cpu,
  Gauge,
  IndianRupee,
  LayoutList,
  Layers,
  Zap,
  Monitor,
  Box,
  ChevronDown,
} from 'lucide-react';
import { Product } from '../types';
import { STARTER_BUILD_GUIDES, StarterBuildGuide } from '../data/starterBuilds';
import { CurrencyCode, formatPrice } from '../utils/currency';
import { Background3DHardware } from './Background3DHardware';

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
  theme?: 'dark' | 'light';
  onContinueBuild: () => void;
  onOpenSystemBuilder: () => void;
  onStartSelfPick: () => void;
  onStartAiRecommend: () => void;
  onLoadStarterGuide: (guide: StarterBuildGuide) => void;
  onClearBuild?: () => void;
}

interface BuildStageSpec {
  code: string;
  label: string;
  headline: string;
  accentWord: string;
  description: string;
  metricLabel: string;
  metricValue: string;
  accentHex: string;
  checks: string[];
  layerName: string;
}

const ASSEMBLY_STAGES: BuildStageSpec[] = [
  {
    code: '01',
    label: 'CHASSIS & CLEARANCE',
    headline: 'Snaps in.',
    accentWord: 'Clears every millimeter.',
    description:
      'Physical fitment is verified before a single rupee or dollar leaves your wallet—GPU length, radiator clearance, motherboard form factor, and tower cooler height.',
    metricLabel: 'Clearance Margin',
    metricValue: '+28 mm',
    accentHex: '#10b981',
    checks: ['ATX / mATX / SFF Case Fit', 'GPU Length vs. Front Fans', 'Cooler Height Validation'],
    layerName: 'Anodized Airflow Chassis & Mounting Rails',
  },
  {
    code: '02',
    label: 'SILICON & MEMORY LANES',
    headline: 'Zero bottleneck.',
    accentWord: 'Balanced PCIe & DDR5.',
    description:
      'Sockets, chipsets, RAM generations, and NVMe M.2 lanes lock together deterministically—preventing workstation-CPU overspend on pure gaming rigs.',
    metricLabel: 'Balance Index',
    metricValue: '98 / 100',
    accentHex: '#38bdf8',
    checks: ['AM5 / LGA1700 Socket Lock', 'DDR4 vs. DDR5 Speed Match', 'PCIe 5.0 / NVMe Lane Budget'],
    layerName: 'VRM Motherboard + CPU + Dual-Channel RAM',
  },
  {
    code: '03',
    label: 'POWER & TRANSIENT SPIKES',
    headline: '80+ Titanium',
    accentWord: 'headroom under load.',
    description:
      'Simulates sudden millisecond GPU power spikes and thermal load so your PSU never trips mid-render or mid-match.',
    metricLabel: 'Transient Headroom',
    metricValue: '+34%',
    accentHex: '#f59e0b',
    checks: ['12VHPWR / ATX 3.0 Rail Check', '2.0x GPU Transient Spike Sim', 'VRM & Thermal Dissipation'],
    layerName: 'Triple-Fan Flagship GPU + 80+ PSU Matrix',
  },
  {
    code: '04',
    label: 'LIVE FPS & DUAL-MARKET RETAIL',
    headline: 'Designed by you.',
    accentWord: 'Priced for ₹ & $.',
    description:
      'Instant 1080p, 1440p, and 4K Ultra FPS estimates alongside live search links across MDComputers, Vedant, PrimeABGB, Amazon, and Newegg.',
    metricLabel: '1440p Ultra Est.',
    metricValue: '142 FPS',
    accentHex: '#a855f7',
    checks: ['1080p / 1440p / 4K FPS Tiers', '4-Way Smartprix Spec Compare', '1-Click Reddit & PDF Export'],
    layerName: 'Telemetry Verified · Ready to Ship',
  },
];

const MARQUEE_TOKENS = [
  'PCIe 5.0 ×16',
  'AM5 & LGA1700 VALIDATION',
  'DDR5-6400 CL30',
  'GPU MILLIMETER CLEARANCE',
  'PSU TRANSIENT SPIKE TEST',
  '4-WAY SPEC COMPARATOR',
  '1080P · 1440P · 4K FPS ENGINE',
  'INDIA ₹ & GLOBAL $ RETAILERS',
];

export const LandingPage: React.FC<LandingPageProps> = ({
  hasActiveBuild,
  activeBuildSummary,
  catalog,
  currency,
  theme = 'dark',
  onContinueBuild,
  onOpenSystemBuilder,
  onStartSelfPick,
  onStartAiRecommend,
  onLoadStarterGuide,
  onClearBuild,
}) => {
  const catalogMap = new Map(catalog.map((p) => [p.id, p]));
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeStage, setActiveStage] = useState(0);
  const [hoveredGuideId, setHoveredGuideId] = useState<string>(STARTER_BUILD_GUIDES[1]?.id || '');

  const stageSectionRef = useRef<HTMLElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const templatesRef = useRef<HTMLElement>(null);
  const finaleRef = useRef<HTMLElement>(null);

  const computeGuidePrice = (guide: StarterBuildGuide) =>
    Object.values(guide.selections).reduce((sum, id) => sum + (catalogMap.get(id)?.price || 0), 0);

  useEffect(() => {
    const onScroll = () => {
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      setScrollProgress(Math.min(Math.max(window.scrollY / maxScroll, 0), 1));

      const stageEl = stageSectionRef.current;
      if (stageEl) {
        const rect = stageEl.getBoundingClientRect();
        const total = Math.max(rect.height - window.innerHeight * 0.45, 1);
        const passed = Math.min(Math.max(-rect.top + window.innerHeight * 0.28, 0), total);
        const ratio = passed / total;
        const idx = Math.min(
          ASSEMBLY_STAGES.length - 1,
          Math.max(0, Math.floor(ratio * ASSEMBLY_STAGES.length))
        );
        setActiveStage(idx);
      }
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToRef = (ref: React.RefObject<HTMLElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const currentStage = ASSEMBLY_STAGES[activeStage] || ASSEMBLY_STAGES[0];
  const skuCount = catalog.length || 105;

  return (
    <div className="relative">
      {/* Top Scroll Telemetry Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed top-16 left-0 right-0 z-30 h-[2px] bg-white/5 light:bg-slate-900/10 pointer-events-none"
      >
        <div
          className="h-full bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400 transition-[width] duration-100"
          style={{ width: `${Math.round(scrollProgress * 100)}%` }}
        />
      </div>

      {/* Desktop Right-Edge Stage Telemetry Rail */}
      <nav
        aria-label="Overview sections"
        className="hidden xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 flex-col items-end gap-2.5"
      >
        {[
          { label: '01 HERO', ref: heroRef, active: scrollProgress < 0.22 },
          { label: '02 ASSEMBLY', ref: stageSectionRef, active: scrollProgress >= 0.22 && scrollProgress < 0.6 },
          { label: '03 TEMPLATES', ref: templatesRef, active: scrollProgress >= 0.6 && scrollProgress < 0.86 },
          { label: '04 FORGE', ref: finaleRef, active: scrollProgress >= 0.86 },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => scrollToRef(item.ref)}
            className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold tracking-widest transition-all cursor-pointer border backdrop-blur-md ${
              item.active
                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300 light:text-emerald-700 shadow-lg shadow-emerald-500/10'
                : 'bg-black/30 light:bg-white/75 border-white/10 light:border-slate-300 text-white/45 light:text-slate-500 hover:text-white light:hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-16 space-y-20 sm:space-y-28">
        {/* Active Build Resume Banner */}
        {hasActiveBuild && activeBuildSummary && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-emerald-950/60 via-[#0b0d14]/90 to-sky-950/40 light:from-emerald-50 light:via-white light:to-sky-50 border border-emerald-500/40 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 backdrop-blur-xl"
          >
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 light:text-emerald-700 text-[11px] font-bold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>Active Build In Progress</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white light:text-slate-900">
                Resume your {activeBuildSummary.itemCount}/8 component configuration
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-white/75 light:text-slate-700">
                <span className="flex items-center gap-1.5 bg-white/5 light:bg-slate-900/5 px-2.5 py-1 rounded-lg border border-white/10 light:border-slate-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  {activeBuildSummary.itemCount} Parts
                </span>
                <span className="flex items-center gap-1.5 bg-white/5 light:bg-slate-900/5 px-2.5 py-1 rounded-lg border border-white/10 light:border-slate-200">
                  Total: <strong className="text-emerald-400 light:text-emerald-700">{formatPrice(activeBuildSummary.totalPrice, currency)}</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onContinueBuild}
                className="px-5 py-3 rounded-xl font-bold uppercase tracking-wider text-xs text-black bg-emerald-500 hover:bg-emerald-400 flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-black" />
                <span>Open System Builder</span>
              </button>
              {onClearBuild && (
                <button
                  type="button"
                  onClick={onClearBuild}
                  className="px-4 py-3 rounded-xl font-medium text-xs text-white/70 light:text-slate-600 hover:text-white light:hover:text-slate-900 bg-white/5 light:bg-slate-900/5 hover:bg-white/10 border border-white/10 light:border-slate-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </motion.div>
        )}

        {/* =================================================================
            STAGE 01: PRECISION HERO
            ================================================================= */}
        <section ref={heroRef} className="pt-4 sm:pt-10 pb-4 text-center max-w-4xl mx-auto space-y-7">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full studio-surface text-emerald-400 light:text-emerald-700 text-[11px] font-mono font-bold uppercase tracking-[0.18em]"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>RigForge AI · 3D Precision Hardware Architecture</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.05 }}
            className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white light:text-slate-900 leading-[1.02]"
          >
            Build Smarter PCs.{' '}
            <span className="block mt-1">
              <span className="bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400 bg-clip-text text-transparent">
                Engineered,
              </span>{' '}
              <span className="serif-italic font-normal text-white/90 light:text-slate-800">
                not guessed.
              </span>
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.12 }}
            className="text-sm sm:text-base md:text-lg text-white/70 light:text-slate-600 leading-relaxed max-w-2xl mx-auto"
          >
            Scroll to inspect the 3D hardware studio. Every socket rule, millimeter clearance,
            PSU transient spike simulation, and India ₹ / Global $ retailer link—verified in real time.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.18 }}
            className="flex flex-wrap items-center justify-center gap-3 pt-1"
          >
            <button
              type="button"
              onClick={onOpenSystemBuilder}
              className="px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-xl shadow-emerald-500/25 cursor-pointer transition-all"
            >
              <LayoutList className="w-4 h-4" />
              <span>Open System Builder</span>
            </button>

            <button
              type="button"
              onClick={onStartAiRecommend}
              className="px-6 py-3.5 rounded-xl studio-surface hover:border-emerald-400/50 text-white light:text-slate-900 font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-all"
            >
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>AI Build Generator</span>
            </button>

            <button
              type="button"
              onClick={onStartSelfPick}
              className="px-5 py-3.5 rounded-xl border border-white/15 light:border-slate-300 bg-black/25 light:bg-white/60 hover:bg-white/10 text-white/85 light:text-slate-700 font-semibold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-all backdrop-blur-md"
            >
              <Wrench className="w-4 h-4" />
              <span>Browse {skuCount} Parts</span>
            </button>
          </motion.div>

          {/* Compact Telemetry Strip + Dedicated Framed 3D Showcase Viewport */}
          <div className="pt-4 flex flex-col items-center gap-6">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-[11px] font-mono text-white/65 light:text-slate-600">
              <span className="px-3 py-1 rounded-lg studio-surface">{skuCount} VERIFIED SKUS</span>
              <span className="px-3 py-1 rounded-lg studio-surface">8 CLEARANCE GATES</span>
              <span className="px-3 py-1 rounded-lg studio-surface">INDIA ₹ &amp; GLOBAL $</span>
            </div>

            <div className="w-full h-[300px] sm:h-[360px] rounded-3xl studio-surface relative overflow-hidden">
              <Background3DHardware
                theme={theme}
                scrollInteractive
                activeStage={activeStage}
                embedded
              />
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-white/55 light:text-slate-500 pointer-events-none">
                <span>Interactive 3D Silicon Stage · Move Cursor &amp; Scroll</span>
                <span className="text-emerald-400 light:text-emerald-700 font-bold">
                  Stage {currentStage.code} / 04
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => scrollToRef(stageSectionRef)}
              className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.2em] text-emerald-400/90 light:text-emerald-700 hover:text-emerald-300 cursor-pointer"
            >
              <span>Scroll 3D Inspection</span>
              <ChevronDown className="w-3.5 h-3.5 animate-bounce" />
            </button>
          </div>
        </section>

        {/* =================================================================
            INDUSTRIAL SPEC MARQUEE RIBBON
            ================================================================= */}
        <div className="overflow-hidden rounded-2xl studio-surface py-3.5 border-y border-emerald-500/25">
          <div className="rigforge-marquee-track items-center gap-8 text-xs font-mono font-bold tracking-[0.22em] text-white/80 light:text-slate-700 uppercase">
            {[...MARQUEE_TOKENS, ...MARQUEE_TOKENS].map((token, i) => (
              <span key={i} className="inline-flex items-center gap-8 shrink-0">
                <span>{token}</span>
                <span className="text-emerald-400">⧖</span>
              </span>
            ))}
          </div>
        </div>

        {/* =================================================================
            STAGE 02: SCROLL-CHOREOGRAPHED 4-STAGE RIG ASSEMBLY
            ================================================================= */}
        <section ref={stageSectionRef} className="scroll-mt-24 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-emerald-400 light:text-emerald-700 font-bold">
                02 · Interactive Architecture Walkthrough
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white light:text-slate-900 mt-1">
                From Bare Frame to Stress-Tested Rig
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {ASSEMBLY_STAGES.map((stage, idx) => (
                <button
                  key={stage.code}
                  type="button"
                  onClick={() => setActiveStage(idx)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-bold transition-all cursor-pointer border ${
                    activeStage === idx
                      ? 'bg-emerald-500 text-black border-emerald-400 shadow-lg shadow-emerald-500/20'
                      : 'studio-surface text-white/65 light:text-slate-600 hover:text-white light:hover:text-slate-900'
                  }`}
                >
                  {stage.code}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Sticky Left Narrative Panel (INITIALE-inspired headline swap) */}
            <div className="lg:col-span-5 p-6 sm:p-8 rounded-3xl studio-surface flex flex-col justify-between gap-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStage.code}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider border"
                      style={{
                        backgroundColor: `${currentStage.accentHex}1f`,
                        borderColor: `${currentStage.accentHex}55`,
                        color: currentStage.accentHex,
                      }}
                    >
                      {currentStage.code} / {currentStage.label}
                    </span>
                    <span className="text-xs font-mono font-bold text-white/75 light:text-slate-700">
                      {currentStage.metricLabel}:{' '}
                      <strong style={{ color: currentStage.accentHex }}>{currentStage.metricValue}</strong>
                    </span>
                  </div>

                  <h3 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white light:text-slate-900 leading-[1.08]">
                    {currentStage.headline}{' '}
                    <span className="block text-emerald-400 light:text-emerald-600 mt-0.5">
                      {currentStage.accentWord}
                    </span>
                  </h3>

                  <p className="text-sm text-white/70 light:text-slate-600 leading-relaxed">
                    {currentStage.description}
                  </p>

                  <ul className="space-y-2 pt-2">
                    {currentStage.checks.map((chk) => (
                      <li
                        key={chk}
                        className="flex items-center gap-2.5 text-xs font-mono text-white/85 light:text-slate-800"
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                        <span>{chk}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>

              <div className="pt-4 border-t border-white/10 light:border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] font-mono text-white/50 light:text-slate-500">
                  Stage {activeStage + 1} of {ASSEMBLY_STAGES.length}
                </span>
                <button
                  type="button"
                  onClick={onOpenSystemBuilder}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span>Build Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Right Interactive 4-Layer Blueprint Stack (VIGA-inspired progression) */}
            <div className="lg:col-span-7 p-6 sm:p-8 rounded-3xl studio-surface relative overflow-hidden flex flex-col justify-between gap-6">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-white/80 light:text-slate-800">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span>LIVE SILICON STACK · {currentStage.layerName.toUpperCase()}</span>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-mono font-bold text-emerald-300 light:text-emerald-700">
                  3D STAGE {currentStage.code}
                </span>
              </div>

              {/* 4 Layered Hardware Strata */}
              <div className="space-y-3">
                {ASSEMBLY_STAGES.map((layer, idx) => {
                  const unlocked = idx <= activeStage;
                  const isCurrent = idx === activeStage;
                  return (
                    <button
                      key={layer.code}
                      type="button"
                      onClick={() => setActiveStage(idx)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all duration-300 cursor-pointer flex items-center justify-between gap-4 ${
                        isCurrent
                          ? 'bg-white/10 light:bg-emerald-50/90 border-emerald-400/70 shadow-lg shadow-emerald-500/10 translate-x-1'
                          : unlocked
                          ? 'bg-white/[0.04] light:bg-slate-900/[0.03] border-white/15 light:border-slate-300 opacity-90'
                          : 'bg-black/20 light:bg-slate-900/[0.02] border-white/5 light:border-slate-200 opacity-45 hover:opacity-75'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center font-mono text-xs font-extrabold shrink-0 border"
                          style={{
                            backgroundColor: unlocked ? `${layer.accentHex}24` : 'transparent',
                            borderColor: unlocked ? `${layer.accentHex}70` : 'rgba(148,163,184,0.25)',
                            color: unlocked ? layer.accentHex : 'currentColor',
                          }}
                        >
                          {layer.code}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-mono font-bold tracking-wider uppercase text-white/55 light:text-slate-500">
                            {layer.label}
                          </div>
                          <div className="text-sm font-bold text-white light:text-slate-900 truncate">
                            {layer.layerName}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div
                          className="text-xs font-mono font-extrabold"
                          style={{ color: unlocked ? layer.accentHex : undefined }}
                        >
                          {layer.metricValue}
                        </div>
                        <div className="text-[10px] font-mono text-white/45 light:text-slate-500">
                          {unlocked ? 'VERIFIED' : 'QUEUED'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-white/10 light:border-slate-200 text-center">
                <div className="p-2.5 rounded-xl bg-white/[0.03] light:bg-slate-900/[0.04]">
                  <div className="text-[10px] font-mono text-white/50 light:text-slate-500">COMPATIBILITY</div>
                  <div className="text-sm font-extrabold font-mono text-emerald-400 light:text-emerald-700 mt-0.5">
                    100% LOCKED
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/[0.03] light:bg-slate-900/[0.04]">
                  <div className="text-[10px] font-mono text-white/50 light:text-slate-500">3D INSPECTOR</div>
                  <div className="text-sm font-extrabold font-mono text-sky-400 light:text-sky-700 mt-0.5">
                    SCROLL SYNCED
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/[0.03] light:bg-slate-900/[0.04]">
                  <div className="text-[10px] font-mono text-white/50 light:text-slate-500">WASTED BUDGET</div>
                  <div className="text-sm font-extrabold font-mono text-amber-400 light:text-amber-700 mt-0.5">
                    {formatPrice(0, currency)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            STAGE 03: VERIFIED 1-CLICK TEMPLATES (FAN-OUT SHOWCASE)
            ================================================================= */}
        <section ref={templatesRef} className="scroll-mt-24 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-emerald-400 light:text-emerald-700 font-bold">
                03 · Curated Build Templates
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white light:text-slate-900 mt-1">
                Pick a Blueprint. Make It Yours.
              </h2>
            </div>
            <span className="text-xs text-white/55 light:text-slate-600">
              Load any 8-part template directly into System Builder and swap freely
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {STARTER_BUILD_GUIDES.map((guide, index) => {
              const totalUsd = computeGuidePrice(guide);
              const cpu = catalogMap.get(guide.selections.cpu);
              const gpu = catalogMap.get(guide.selections.gpu);
              const isFocused = hoveredGuideId === guide.id;

              return (
                <div
                  key={guide.id}
                  onMouseEnter={() => setHoveredGuideId(guide.id)}
                  className={`p-5 rounded-2xl studio-surface card-interactive flex flex-col justify-between gap-5 relative overflow-hidden ${
                    isFocused ? 'ring-1 ring-emerald-400/50' : ''
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className="absolute -right-8 -top-8 w-24 h-24 rounded-full blur-2xl opacity-25 pointer-events-none"
                    style={{ backgroundColor: guide.accentColor }}
                  />

                  <div className="space-y-3 relative">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                        style={{
                          backgroundColor: `${guide.accentColor}22`,
                          color: guide.accentColor,
                        }}
                      >
                        {guide.badge}
                      </span>
                      <span className="text-[10px] font-mono text-white/55 light:text-slate-500">
                        0{index + 1} · {guide.targetResolution}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-white light:text-slate-900">
                        {guide.title}
                      </h3>
                      <p className="text-xs text-white/60 light:text-slate-600 mt-1 leading-relaxed">
                        {guide.tagline}
                      </p>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-white/10 light:border-slate-200 text-[11px] font-mono text-white/80 light:text-slate-700">
                      <div className="truncate">CPU: {cpu?.name || guide.selections.cpu}</div>
                      <div className="truncate">GPU: {gpu?.name || guide.selections.gpu}</div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 light:border-slate-200 flex items-center justify-between gap-2 relative">
                    <span className="text-lg font-extrabold font-mono text-white light:text-slate-900">
                      {formatPrice(totalUsd, currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onLoadStarterGuide(guide)}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 light:text-emerald-700 hover:text-black border border-emerald-500/35 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>Load</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 4-Pillar Engineering Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            {[
              {
                icon: ShieldCheck,
                title: 'Live Compatibility Filter',
                desc: 'Auto-filters incompatible sockets, DDR4/DDR5, GPU lengths, cooler heights & PSU wattage.',
                color: 'text-emerald-400',
              },
              {
                icon: Cpu,
                title: 'Anti-Waste AI Optimizer',
                desc: 'Prevents overspending on workstation CPUs for gaming builds and keeps totals inside budget.',
                color: 'text-sky-400',
              },
              {
                icon: Gauge,
                title: 'FPS, Wattage & Stress Test',
                desc: 'Instant 1080p/1440p/4K FPS tiers, D3 cost charts, and transient PSU spike validation.',
                color: 'text-purple-400',
              },
              {
                icon: IndianRupee,
                title: 'India ₹ & Global $ Stores',
                desc: 'Compare MDComputers, Vedant, PrimeABGB, Amazon.in & Newegg in one click.',
                color: 'text-amber-400',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="p-5 rounded-2xl studio-surface space-y-2.5">
                  <Icon className={`w-5 h-5 ${item.color}`} />
                  <h3 className="text-sm font-bold text-white light:text-slate-900">{item.title}</h3>
                  <p className="text-xs text-white/60 light:text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* =================================================================
            STAGE 04: KINETIC COUNTERS & BLUEPRINT FINALE
            ================================================================= */}
        <section ref={finaleRef} className="scroll-mt-24 space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { value: String(skuCount), label: 'Verified Hardware SKUs', color: 'text-emerald-400 light:text-emerald-700' },
              { value: '8', label: 'Deterministic Fitment Slots', color: 'text-sky-400 light:text-sky-700' },
              { value: '4-Way', label: 'Smartprix Spec Comparator', color: 'text-purple-400 light:text-purple-700' },
              { value: '₹ / $', label: 'Live Dual-Market Pricing', color: 'text-amber-400 light:text-amber-700' },
            ].map((stat) => (
              <div key={stat.label} className="p-6 rounded-2xl studio-surface text-center space-y-1">
                <div className={`text-3xl sm:text-4xl font-extrabold font-mono ${stat.color}`}>
                  {stat.value}
                </div>
                <div className="text-xs text-white/60 light:text-slate-600 font-medium">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          <div className="p-8 sm:p-12 rounded-3xl studio-surface border border-emerald-500/35 relative overflow-hidden">
            <div className="relative flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-emerald-400 light:text-emerald-700">
                  <Box className="w-3.5 h-3.5" />
                  <span>Ready for Production Hardware</span>
                </div>
                <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white light:text-slate-900 leading-[1.06]">
                  Got a custom rig to{' '}
                  <span className="text-emerald-400 light:text-emerald-600">forge?</span>
                </h2>
                <p className="text-sm sm:text-base text-white/70 light:text-slate-600 leading-relaxed">
                  Start from an empty 8-slot blueprint, run the AI budget optimizer, or compare up to 4 GPUs and CPUs side by side.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onOpenSystemBuilder}
                  className="px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-xl shadow-emerald-500/25 cursor-pointer transition-colors"
                >
                  <Zap className="w-4 h-4" />
                  <span>Launch System Builder</span>
                </button>
                <button
                  type="button"
                  onClick={onStartAiRecommend}
                  className="px-5 py-3.5 rounded-xl border border-white/20 light:border-slate-300 bg-white/5 light:bg-white/80 hover:bg-white/10 text-white light:text-slate-900 font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Monitor className="w-4 h-4 text-sky-400" />
                  <span>AI Rig Optimizer</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
