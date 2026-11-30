import React from 'react';
import {
  Sparkles,
  Wrench,
  ShieldCheck,
  HelpCircle,
  Zap,
  ArrowRight,
  Play,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';

interface LandingPageProps {
  hasActiveBuild: boolean;
  activeBuildSummary?: {
    itemCount: number;
    totalPrice: number;
    targetBudget?: number;
    primaryUseCases?: string[];
  };
  onContinueBuild: () => void;
  onStartSelfPick: () => void;
  onStartAiRecommend: () => void;
  onClearBuild?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  hasActiveBuild,
  activeBuildSummary,
  onContinueBuild,
  onStartSelfPick,
  onStartAiRecommend,
  onClearBuild,
}) => {
  const handleSelfPickClick = () => {
    if (hasActiveBuild && activeBuildSummary) {
      if (
        confirm(
          `You have an active build with ${activeBuildSummary.itemCount} parts ($${activeBuildSummary.totalPrice.toLocaleString()}).\n\nClick OK to start a fresh build, or Cancel to resume your existing build.`
        )
      ) {
        onClearBuild?.();
        onStartSelfPick();
      } else {
        onContinueBuild();
      }
    } else {
      onStartSelfPick();
    }
  };

  const handleAiRecommendClick = () => {
    if (hasActiveBuild && activeBuildSummary) {
      if (
        confirm(
          `You have an active build with ${activeBuildSummary.itemCount} parts ($${activeBuildSummary.totalPrice.toLocaleString()}).\n\nGenerating an AI build will replace your current build. Do you want to continue?`
        )
      ) {
        onStartAiRecommend();
      }
    } else {
      onStartAiRecommend();
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
      {/* Active Build Resume Banner */}
      {hasActiveBuild && activeBuildSummary && (
        <div className="mb-10 p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-emerald-950/40 via-black to-emerald-900/20 border border-emerald-500/40 shadow-2xl shadow-emerald-500/10 animate-fade-in relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>Active In-Progress Build</span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
                <span>Your configuration is ready to continue</span>
              </h2>

              <div className="flex flex-wrap items-center gap-3 text-xs text-white/70 font-mono pt-1">
                <span className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-lg border border-white/10">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <strong className="text-white">{activeBuildSummary.itemCount}</strong> / 11 Parts Selected
                </span>

                <span className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-lg border border-white/10">
                  <span className="text-white/40">Total:</span>
                  <strong className="text-emerald-400 text-sm">${activeBuildSummary.totalPrice.toLocaleString()}</strong>
                  {activeBuildSummary.targetBudget && (
                    <span className="text-white/40">/ ${activeBuildSummary.targetBudget.toLocaleString()}</span>
                  )}
                </span>

                {activeBuildSummary.primaryUseCases && activeBuildSummary.primaryUseCases.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {activeBuildSummary.primaryUseCases.map((uc, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 text-[10px] bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded font-sans capitalize"
                      >
                        {uc.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto shrink-0">
              <button
                type="button"
                onClick={onContinueBuild}
                className="flex-1 md:flex-initial px-6 py-3.5 rounded-xl font-bold uppercase tracking-wider text-xs text-black bg-emerald-500 hover:bg-emerald-400 shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-black" />
                <span>Continue Your Build</span>
              </button>

              {onClearBuild && (
                <button
                  type="button"
                  onClick={onClearBuild}
                  className="px-4 py-3.5 rounded-xl font-medium text-xs text-white/60 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  title="Discard current build and start fresh"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-white/40" />
                  <span className="hidden sm:inline">Start Fresh</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto mb-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-6">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          <span className="uppercase tracking-wider">Beginner-Friendly Custom PC Engine</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-light tracking-tight text-white mb-4">
          Build Your Dream <span className="serif-italic text-emerald-400">PC</span> With Zero Confusion
        </h1>
        <p className="text-base sm:text-lg text-white/60 leading-relaxed font-light">
          Select components with confidence. Our deterministic rules engine validates physical & electrical compatibility in real time, while AI explains technical terms in plain English.
        </p>
      </div>

      {/* Two Main Paths Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
        {/* Path 1: AI Recommend */}
        <div
          onClick={handleAiRecommendClick}
          className="group relative glass p-8 rounded-2xl border border-emerald-500/30 hover:border-emerald-500/70 shadow-2xl hover:shadow-emerald-500/10 cursor-pointer transition-all duration-300 flex flex-col justify-between"
        >
          <div className="absolute top-4 right-4 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-widest">
            Fastest & Easiest
          </div>
          <div>
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-6 group-hover:scale-110 transition-transform">
              <Sparkles className="w-6 h-6 text-emerald-400" />
            </div>
            <h2 className="text-2xl font-semibold text-white mb-2 group-hover:text-emerald-300 transition-colors">
              AI Build Generator
            </h2>
            <p className="text-xs sm:text-sm text-white/60 mb-6 leading-relaxed">
              Tell us your target budget and primary use case (1440p Gaming, Video Editing, Coding, or Streaming). Our AI generates a 100% compatible 1-click build with component reasoning.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400 group-hover:text-emerald-300 transition-colors pt-4 border-t border-white/10">
            <span>Get AI Recommendation</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* Path 2: Pick Your Own */}
        <div
          onClick={handleSelfPickClick}
          className="group relative glass p-8 rounded-2xl border border-white/10 hover:border-white/30 cursor-pointer transition-all duration-300 flex flex-col justify-between"
        >
          <div>
            <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform">
              <Wrench className="w-6 h-6 text-white/80" />
            </div>
            <h2 className="text-2xl font-semibold text-white mb-2 group-hover:text-emerald-400 transition-colors">
              Pick Your Own Parts
            </h2>
            <p className="text-xs sm:text-sm text-white/60 mb-6 leading-relaxed">
              Browse our live catalog of CPUs, Motherboards, GPUs, RAM, and PSUs. Watch compatibility, total wattage, and budget recalculate as you customize every part.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/80 group-hover:text-emerald-400 transition-colors pt-4 border-t border-white/10">
            <span>Start Custom Build</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </div>

      {/* Feature Guarantee Callouts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-white/10">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs uppercase font-bold text-white tracking-wider">Deterministic Checks</h3>
            <p className="text-xs text-white/50 mt-1 leading-relaxed">
              Socket types, RAM generations, physical clearance, and PSU wattage math verified strictly in code.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-white/5 text-white/80 border border-white/10 shrink-0">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs uppercase font-bold text-white tracking-wider">Beginner Definitions</h3>
            <p className="text-xs text-white/50 mt-1 leading-relaxed">
              Every technical term (TDP, VRAM, NVMe, Socket) includes simple 1-sentence hover tooltips.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs uppercase font-bold text-white tracking-wider">Assembly & Export</h3>
            <p className="text-xs text-white/50 mt-1 leading-relaxed">
              Step-by-step assembly guides, live price comparisons, and shareable build links.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
