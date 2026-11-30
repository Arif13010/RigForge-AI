import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  AlertTriangle,
  Info,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  Sparkles,
  ExternalLink,
  Sliders,
  Check,
  HelpCircle,
  Flame,
  Layers,
} from 'lucide-react';
import { BuildSelection, CategoryType, CompatibilityReport } from '../types';
import { generatePrePurchaseCheckpoint, PointedQuestion } from '../utils/prePurchaseInferenceEngine';

interface PrePurchaseCheckpointModalProps {
  isOpen: boolean;
  onClose: () => void;
  selections: BuildSelection;
  compatibilityReport?: CompatibilityReport;
  onProceedToExport: () => void;
  onSelectCategory?: (category: CategoryType) => void;
}

export const PrePurchaseCheckpointModal: React.FC<PrePurchaseCheckpointModalProps> = ({
  isOpen,
  onClose,
  selections,
  compatibilityReport,
  onProceedToExport,
  onSelectCategory,
}) => {
  const [acknowledgedIds, setAcknowledgedIds] = useState<Record<string, boolean>>({});

  if (!isOpen) return null;

  const questions: PointedQuestion[] = generatePrePurchaseCheckpoint(selections, compatibilityReport);

  const toggleAcknowledge = (id: string) => {
    setAcknowledgedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const acknowledgedCount = Object.keys(acknowledgedIds).filter((id) => acknowledgedIds[id]).length;
  const isAllAcknowledged = questions.length > 0 && acknowledgedCount === questions.length;

  const handleAcknowledgeAllAndProceed = () => {
    const newAck: Record<string, boolean> = {};
    questions.forEach((q) => {
      newAck[q.id] = true;
    });
    setAcknowledgedIds(newAck);
    setTimeout(() => {
      onClose();
      onProceedToExport();
    }, 200);
  };

  const handleActionClick = (q: PointedQuestion) => {
    if (q.targetCategory && onSelectCategory) {
      onClose();
      onSelectCategory(q.targetCategory);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-3xl bg-[#090a0f] border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] mx-auto text-white">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-black/60 border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0 shadow-lg shadow-emerald-500/10">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold uppercase tracking-wider text-white font-display">
                  Pre-Purchase Confirmation Checkpoint
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Per-Build Inference
                </span>
              </div>
              <p className="text-xs text-white/60">
                AI inferred {questions.length} tailored build checkpoints specifically for your selected parts
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-white/40 hover:text-white rounded-xl hover:bg-white/5 transition-colors cursor-pointer shrink-0"
            aria-label="Close Pre-Purchase Checkpoint"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Tracker Banner */}
        <div className="px-4 sm:px-6 py-2.5 bg-white/[0.02] border-b border-white/10 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-semibold text-white/80">
              Verification Status:
            </span>
            <span className="font-mono font-bold text-emerald-400">
              {acknowledgedCount} of {questions.length} Confirmed
            </span>
          </div>

          <div className="flex items-center gap-1">
            {questions.map((q, idx) => (
              <div
                key={q.id}
                className={`w-2.5 h-2.5 rounded-full transition-all ${
                  acknowledgedIds[q.id]
                    ? 'bg-emerald-400 shadow-sm shadow-emerald-400'
                    : 'bg-white/20'
                }`}
                title={`Item ${idx + 1}: ${q.title}`}
              />
            ))}
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-950/30 via-slate-950 to-cyan-950/30 border border-emerald-500/20 text-xs text-white/80 leading-relaxed flex items-start gap-3">
            <HelpCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-white block mb-0.5">Why am I seeing this?</span>
              Before you finalize your order or buy parts, our AI engine scanned your exact component configuration for potential real-world build day gaps (such as missing fans, cooler clearance, or power headroom). Review the 3 items below to ensure smooth assembly day success.
            </div>
          </div>

          {/* Pointed Questions List */}
          <div className="space-y-4">
            {questions.map((q, index) => {
              const isAck = acknowledgedIds[q.id];

              return (
                <div
                  key={q.id}
                  className={`p-4 sm:p-5 rounded-2xl transition-all border ${
                    isAck
                      ? 'bg-emerald-950/20 border-emerald-500/40 shadow-lg shadow-emerald-950/20'
                      : q.severity === 'critical'
                      ? 'bg-rose-950/20 border-rose-500/40'
                      : q.severity === 'warning'
                      ? 'bg-amber-950/20 border-amber-500/40'
                      : 'bg-white/[0.02] border-white/10'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-white/10 font-mono text-xs font-bold flex items-center justify-center text-white/90">
                        #{index + 1}
                      </span>

                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                          q.severity === 'critical'
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                            : q.severity === 'warning'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                        }`}
                      >
                        {q.severity === 'critical' ? 'Critical Gap' : q.severity === 'warning' ? 'Important Consideration' : 'Build Tip'}
                      </span>

                      <span className="text-[11px] font-mono text-white/50 border-l border-white/10 pl-2">
                        {q.contextTag}
                      </span>
                    </div>

                    {isAck && (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold flex items-center gap-1.5 self-start">
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Confirmed & Understood</span>
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-white mb-1.5">
                    {q.title}
                  </h3>

                  {/* Pointed Question Callout */}
                  <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 text-xs sm:text-sm text-white font-medium leading-relaxed mb-3">
                    "{q.question}"
                  </div>

                  {/* Impact Explanation */}
                  <p className="text-xs text-white/60 mb-4 font-light leading-snug">
                    <strong className="text-white/80 font-semibold">Real-world impact:</strong> {q.impactExplanation}
                  </p>

                  {/* Interactive Option Buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/5">
                    <button
                      type="button"
                      onClick={() => toggleAcknowledge(q.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        isAck
                          ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20'
                          : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                      }`}
                    >
                      {isAck ? <CheckCircle2 className="w-4 h-4 text-black" /> : <Check className="w-4 h-4 text-emerald-400" />}
                      <span>{isAck ? 'Confirmed' : q.affirmativeLabel}</span>
                    </button>

                    {q.targetCategory && onSelectCategory && (
                      <button
                        type="button"
                        onClick={() => handleActionClick(q)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5"
                      >
                        <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{q.suggestedActionLabel || `Adjust ${q.targetCategory}`}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-black/60 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 bg-white/5 hover:bg-white/10 text-white/80 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            Back to Build Editor
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={handleAcknowledgeAllAndProceed}
              className={`w-full sm:w-auto px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg ${
                isAllAcknowledged
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-emerald-500/20'
                  : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 shadow-emerald-500/10'
              }`}
            >
              <span>{isAllAcknowledged ? 'Proceed to Purchase Sheet' : 'Acknowledge All & Proceed to Buy'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
