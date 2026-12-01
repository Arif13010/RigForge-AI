import React, { useState, useEffect } from 'react';
import {
  Clock,
  TrendingUp,
  AlertCircle,
  Sparkles,
  ChevronRight,
  RefreshCw,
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
      ? 'text-emerald-300 border-emerald-500/40 bg-emerald-500/15 light:text-emerald-800 light:border-emerald-300 light:bg-emerald-50'
      : fpData.score >= 65
      ? 'text-amber-300 border-amber-500/40 bg-amber-500/15 light:text-amber-800 light:border-amber-300 light:bg-amber-50'
      : 'text-rose-300 border-rose-500/40 bg-rose-500/15 light:text-rose-800 light:border-rose-300 light:bg-rose-50';

  const scoreBarColor =
    fpData.score >= 85 ? 'bg-emerald-500' : fpData.score >= 65 ? 'bg-amber-500' : 'bg-rose-500';

  return (
    <div className="h-full bg-slate-900/90 light:bg-white rounded-2xl p-5 border border-white/10 light:border-slate-200 shadow-xl light:shadow-sm space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-emerald-500/10 light:bg-emerald-50 border border-emerald-500/30 light:border-emerald-200 text-emerald-400 light:text-emerald-600 shrink-0 mt-0.5">
            <Clock className="w-4 h-4" />
          </div>
          <div className="min-w-0 space-y-1">
            <h3 className="text-sm font-bold text-white light:text-slate-900 leading-snug">
              Future-Proof Score
            </h3>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-white/10 light:bg-slate-100 text-white/75 light:text-slate-700 border border-white/10 light:border-slate-200 uppercase tracking-wider whitespace-nowrap">
                {tone === 'beginner' ? 'Beginner Mode' : 'Enthusiast Mode'}
              </span>
            </div>
          </div>
        </div>

        {/* Score Pill */}
        <div
          className={`px-2.5 py-1 rounded-xl border font-mono font-bold text-sm shrink-0 whitespace-nowrap ${scoreColor}`}
        >
          {fpData.score}/100
        </div>
      </div>

      <p className="text-xs text-white/55 light:text-slate-500 -mt-1">
        Lifespan &amp; hardware bottleneck forecast
      </p>

      {/* Score Progress Bar Meter */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs font-mono">
          <span className="text-white/65 light:text-slate-600 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-600 shrink-0" />
            <span>Estimated Lifespan:</span>
          </span>
          <span className="font-bold text-emerald-400 light:text-emerald-700 whitespace-nowrap">
            ~{fpData.estimatedYears} Years
          </span>
        </div>
        <div className="w-full h-2.5 bg-white/10 light:bg-slate-200 rounded-full overflow-hidden p-0.5">
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${scoreBarColor}`}
            style={{ width: `${fpData.score}%` }}
          />
        </div>
        <p className="text-[11px] text-white/60 light:text-slate-600 italic leading-relaxed">
          Estimated to comfortably handle new games &amp; software demands for ~{fpData.estimatedYears} years.
        </p>
      </div>

      {/* Weakest Link ("Expires First") Box */}
      <div className="p-3.5 rounded-xl bg-white/[0.03] light:bg-slate-50 border border-white/10 light:border-slate-200 space-y-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-rose-400 light:text-rose-600 font-bold uppercase tracking-wider font-mono text-[10px]">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Expires First: {fpData.limitingComponent.toUpperCase()}</span>
            </div>
          </div>
          <div className="text-[11px] text-white/70 light:text-slate-700 font-mono font-medium truncate">
            {fpData.limitingComponentName}
          </div>
        </div>

        <p className="text-xs text-white/80 light:text-slate-700 leading-relaxed font-sans">
          {loadingAi ? (
            <span className="inline-flex items-center gap-1.5 text-white/45 light:text-slate-500 animate-pulse">
              <RefreshCw className="w-3 h-3 animate-spin" />
              Generating tone-specific analysis...
            </span>
          ) : (
            fpData.explanation
          )}
        </p>

        {/* Suggested Upgrade Action */}
        <div className="pt-2 border-t border-white/10 light:border-slate-200 flex items-start gap-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 light:text-amber-600 shrink-0 mt-0.5" />
          <div className="text-[11px] text-amber-300 light:text-amber-800 font-medium leading-relaxed">
            <strong className="font-bold uppercase tracking-wider font-mono text-[10px] mr-1">
              Recommended Upgrade:
            </strong>
            {fpData.suggestedUpgrade}
          </div>
        </div>
      </div>

      {/* Publish button */}
      {onOpenPublishModal && (
        <button
          type="button"
          onClick={onOpenPublishModal}
          className="w-full py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 light:bg-emerald-600 light:hover:bg-emerald-700 border border-emerald-500/40 light:border-emerald-600 text-emerald-300 light:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Publish This Build to Community Gallery</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
