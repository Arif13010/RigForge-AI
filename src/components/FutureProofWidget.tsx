import React, { useState, useEffect } from 'react';
import {
  Clock,
  ShieldCheck,
  ShieldAlert,
  Zap,
  TrendingUp,
  AlertCircle,
  Sparkles,
  ChevronRight,
  RefreshCw,
  BookOpen,
} from 'lucide-react';
import { BuildSelection, ExplanationTone, FutureProofResult } from '../types';
import { calculateFutureProofScore } from '../utils/futureProofEngine';

interface FutureProofWidgetProps {
  selections: BuildSelection;
  tone: ExplanationTone;
  estimatedSystemWattage?: number;
  onOpenPublishModal?: () => void;
}

export const FutureProofWidget: React.FC<FutureProofWidgetProps> = ({
  selections,
  tone,
  estimatedSystemWattage = 350,
  onOpenPublishModal,
}) => {
  const [fpData, setFpData] = useState<FutureProofResult | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  // Calculate deterministic score immediately when selections change
  useEffect(() => {
    const localResult = calculateFutureProofScore(selections, tone, estimatedSystemWattage);
    setFpData(localResult);

    // Fetch single-sentence AI explanation tailored to tone
    let isMounted = true;
    const fetchAiExplanation = async () => {
      setLoadingAi(true);
      try {
        const response = await fetch('/api/ai/future-proof', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            selections,
            tone,
            estimatedSystemWattage,
          }),
        });
        if (response.ok) {
          const data: FutureProofResult = await response.json();
          if (isMounted) {
            setFpData(data);
          }
        }
      } catch (err) {
        console.error('Failed to fetch AI future proof explanation:', err);
      } finally {
        if (isMounted) setLoadingAi(false);
      }
    };

    fetchAiExplanation();

    return () => {
      isMounted = false;
    };
  }, [selections, tone, estimatedSystemWattage]);

  if (!fpData) return null;

  const scoreColor =
    fpData.score >= 85
      ? 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10'
      : fpData.score >= 65
      ? 'text-amber-400 border-amber-500/40 bg-amber-500/10'
      : 'text-rose-400 border-rose-500/40 bg-rose-500/10';

  const scoreBarColor =
    fpData.score >= 85 ? 'bg-emerald-500' : fpData.score >= 65 ? 'bg-amber-500' : 'bg-rose-500';

  return (
    <div className="bg-slate-900/90 light:bg-slate-50 rounded-2xl p-4 border border-white/10 light:border-slate-200 shadow-xl space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white light:text-slate-900 flex items-center gap-1.5">
              <span>Future-Proof Score</span>
              <span className="text-[10px] font-mono font-normal px-2 py-0.5 rounded-full bg-white/10 light:bg-slate-200 text-white/70 light:text-slate-700 uppercase tracking-wider">
                {tone === 'beginner' ? 'Beginner Mode' : 'Enthusiast Mode'}
              </span>
            </h3>
            <p className="text-[11px] text-white/50 light:text-slate-500">
              Lifespan & hardware bottleneck forecast
            </p>
          </div>
        </div>

        {/* Score Pill */}
        <div className={`px-3 py-1 rounded-xl border font-mono font-bold text-base ${scoreColor}`}>
          {fpData.score}/100
        </div>
      </div>

      {/* Score Progress Bar Meter */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-white/60 light:text-slate-600 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            Estimated Lifespan:
          </span>
          <span className="font-bold text-emerald-400">
            ~{fpData.estimatedYears} Years
          </span>
        </div>
        <div className="w-full h-2.5 bg-white/10 light:bg-slate-200 rounded-full overflow-hidden p-0.5">
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${scoreBarColor}`}
            style={{ width: `${fpData.score}%` }}
          />
        </div>
        <p className="text-[11px] text-white/60 light:text-slate-600 italic">
          Estimated to comfortably handle new games & software demands for ~{fpData.estimatedYears} years.
        </p>
      </div>

      {/* Weakest Link ("Expires First") Box */}
      <div className="p-3 rounded-xl bg-white/[0.03] light:bg-white border border-white/10 light:border-slate-200 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 text-rose-400 font-bold uppercase tracking-wider font-mono text-[10px]">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Expires First: {fpData.limitingComponent.toUpperCase()}</span>
          </div>
          <span className="text-[10px] text-white/40 light:text-slate-500 font-mono truncate max-w-[150px]">
            {fpData.limitingComponentName}
          </span>
        </div>

        <p className="text-xs text-white/80 light:text-slate-700 leading-relaxed font-sans">
          {loadingAi ? (
            <span className="inline-flex items-center gap-1.5 text-white/40 animate-pulse">
              <RefreshCw className="w-3 h-3 animate-spin" />
              Generating tone-specific analysis...
            </span>
          ) : (
            fpData.explanation
          )}
        </p>

        {/* Suggested Upgrade Action */}
        <div className="pt-2 border-t border-white/5 light:border-slate-100 flex items-start gap-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-[11px] text-amber-300 light:text-amber-800 font-medium">
            <strong className="font-bold uppercase tracking-wider font-mono text-[10px] mr-1">Recommended Upgrade:</strong>
            {fpData.suggestedUpgrade}
          </div>
        </div>
      </div>

      {/* Publish button */}
      {onOpenPublishModal && (
        <button
          type="button"
          onClick={onOpenPublishModal}
          className="w-full py-2 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
          <span>Publish This Build to Community Gallery</span>
          <ChevronRight className="w-3.5 h-3.5 text-emerald-400" />
        </button>
      )}
    </div>
  );
};
