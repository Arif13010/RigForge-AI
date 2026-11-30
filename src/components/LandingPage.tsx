import React from 'react';
import {
  Sparkles,
  Wrench,
  ShieldCheck,
  Zap,
  ArrowRight,
  Play,
  RotateCcw,
  CheckCircle2,
  Cpu,
  Gauge,
  IndianRupee,
  LayoutList,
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

  const computeGuidePrice = (guide: StarterBuildGuide) =>
    Object.values(guide.selections).reduce((sum, id) => sum + (catalogMap.get(id)?.price || 0), 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-14">
      {/* Active Build Resume Banner */}
      {hasActiveBuild && activeBuildSummary && (
        <div className="p-6 rounded-2xl bg-gradient-to-br from-emerald-950/50 via-[#0b0d14] to-sky-950/30 border border-emerald-500/40 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>Active Build In Progress</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              Resume your {activeBuildSummary.itemCount}/8 component configuration
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-white/75">
              <span className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-lg border border-white/10">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                {activeBuildSummary.itemCount} Parts
              </span>
              <span className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-lg border border-white/10">
                Total: <strong className="text-emerald-400">{formatPrice(activeBuildSummary.totalPrice, currency)}</strong>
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
                className="px-4 py-3 rounded-xl font-medium text-xs text-white/70 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Hero */}
      <div className="text-center max-w-3xl mx-auto space-y-5">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[11px] font-mono font-semibold uppercase tracking-widest">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Next-Gen PC Part Picker · India ₹ &amp; Global $</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white light:text-slate-900 leading-[1.08]">
          Build Smarter PCs Than{' '}
          <span className="serif-italic text-emerald-400">Spreadsheets</span>
        </h1>

        <p className="text-sm sm:text-base md:text-lg text-white/65 light:text-slate-600 leading-relaxed max-w-2xl mx-auto">
          Every compatibility rule, clearance check, PSU spike simulation, 1080p/1440p/4K FPS estimate,
          and Indian/Global retailer link—backed by AI that never wastes your budget.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onOpenSystemBuilder}
            className="px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer transition-all"
          >
            <LayoutList className="w-4 h-4" />
            <span>Open System Builder</span>
          </button>

          <button
            type="button"
            onClick={onStartAiRecommend}
            className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white light:text-slate-900 font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-all"
          >
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>AI Build Generator</span>
          </button>

          <button
            type="button"
            onClick={onStartSelfPick}
            className="px-5 py-3.5 rounded-xl border border-white/12 hover:bg-white/5 text-white/80 light:text-slate-700 font-semibold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-all"
          >
            <Wrench className="w-4 h-4" />
            <span>Browse {catalog.length || 53} Parts</span>
          </button>
        </div>
      </div>

      {/* Curated 1-Click Build Guides */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-emerald-400 font-bold">
              Curated Build Guides
            </span>
            <h2 className="text-2xl font-bold text-white light:text-slate-900 mt-1">
              1-Click Verified Templates
            </h2>
          </div>
          <span className="text-xs text-white/50 light:text-slate-500">
            Load any blueprint straight into System Builder and customize from there
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {STARTER_BUILD_GUIDES.map((guide) => {
            const totalUsd = computeGuidePrice(guide);
            const cpu = catalogMap.get(guide.selections.cpu);
            const gpu = catalogMap.get(guide.selections.gpu);

            return (
              <div
                key={guide.id}
                className="p-5 rounded-2xl border border-white/10 light:border-slate-200 bg-[#0d0e14] light:bg-white hover:border-emerald-500/45 transition-all flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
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
                      {guide.targetResolution}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-white light:text-slate-900">
                      {guide.title}
                    </h3>
                    <p className="text-xs text-white/55 light:text-slate-600 mt-1 leading-relaxed">
                      {guide.tagline}
                    </p>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-white/8 light:border-slate-200 text-[11px] font-mono text-white/75 light:text-slate-700">
                    <div className="truncate">CPU: {cpu?.name || guide.selections.cpu}</div>
                    <div className="truncate">GPU: {gpu?.name || guide.selections.gpu}</div>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 light:border-slate-200 flex items-center justify-between gap-2">
                  <span className="text-lg font-extrabold font-mono text-white light:text-slate-900">
                    {formatPrice(totalUsd, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onLoadStarterGuide(guide)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-black border border-emerald-500/35 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <span>Load</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Why RigForge AI Beats Traditional Pickers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-6 border-t border-white/10 light:border-slate-200">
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
            desc: 'Switch currencies anytime and check MDComputers, Vedant, PrimeABGB, Amazon.in, or Newegg.',
            color: 'text-amber-400',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="p-5 rounded-2xl bg-white/[0.02] light:bg-white border border-white/8 light:border-slate-200 space-y-2.5"
            >
              <Icon className={`w-5 h-5 ${item.color}`} />
              <h3 className="text-xs font-bold uppercase tracking-wider text-white light:text-slate-900">
                {item.title}
              </h3>
              <p className="text-xs text-white/55 light:text-slate-600 leading-relaxed">
                {item.desc}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
