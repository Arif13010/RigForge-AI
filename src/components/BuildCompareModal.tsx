import React from 'react';
import {
  X,
  ArrowLeftRight,
  ShieldCheck,
  ShieldX,
  Zap,
  Clock,
  RotateCcw,
  Pin,
  Gauge,
} from 'lucide-react';
import { BuildSelection, CategoryType } from '../types';
import { CurrencyCode, convertPrice, formatPrice } from '../utils/currency';
import { validateBuildCompatibility } from '../utils/compatibilityEngine';
import { calculateFutureProofScore } from '../utils/futureProofEngine';
import { calculateEstimatedPerformance } from '../utils/performanceEstimator';

export interface BuildSnapshot {
  label: string;
  savedAt: string;
  selections: BuildSelection;
}

interface BuildCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  snapshotA: BuildSnapshot | null;
  currentBuild: BuildSelection;
  currency: CurrencyCode;
  onRestoreSnapshotA: () => void;
  onUpdateSnapshotToCurrent: () => void;
}

const COMPARE_SLOTS: { id: CategoryType; label: string }[] = [
  { id: 'cpu', label: 'CPU' },
  { id: 'cooler', label: 'CPU Cooler' },
  { id: 'motherboard', label: 'Motherboard' },
  { id: 'ram', label: 'Memory (RAM)' },
  { id: 'storage', label: 'Storage' },
  { id: 'gpu', label: 'Video Card (GPU)' },
  { id: 'case', label: 'Case' },
  { id: 'psu', label: 'Power Supply' },
];

function formatDelta(usdDelta: number, currency: CurrencyCode): string {
  if (usdDelta === 0) return 'Same';
  const converted = convertPrice(Math.abs(usdDelta), currency);
  const symbol = currency === 'INR' ? '₹' : '$';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return `${usdDelta > 0 ? '+' : '-'}${symbol}${converted.toLocaleString(locale)}`;
}

export const BuildCompareModal: React.FC<BuildCompareModalProps> = ({
  isOpen,
  onClose,
  snapshotA,
  currentBuild,
  currency,
  onRestoreSnapshotA,
  onUpdateSnapshotToCurrent,
}) => {
  if (!isOpen || !snapshotA) return null;

  const buildA = snapshotA.selections;
  const buildB = currentBuild;

  const compatA = validateBuildCompatibility(buildA);
  const compatB = validateBuildCompatibility(buildB);

  const fpA = calculateFutureProofScore(buildA, 'beginner', compatA.metrics.estimatedSystemWattage);
  const fpB = calculateFutureProofScore(buildB, 'beginner', compatB.metrics.estimatedSystemWattage);

  const perfA = calculateEstimatedPerformance(buildA);
  const perfB = calculateEstimatedPerformance(buildB);

  const priceDelta = compatB.metrics.totalPrice - compatA.metrics.totalPrice;
  const scoreDelta = fpB.score - fpA.score;
  const wattDelta = compatB.metrics.estimatedSystemWattage - compatA.metrics.estimatedSystemWattage;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Compare Builds A vs B"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
    >
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 bg-[#0b0d14] light:bg-white text-white light:text-slate-900 w-full max-w-5xl rounded-3xl shadow-2xl border border-white/12 light:border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-[#111420] light:bg-slate-50 border-b border-white/10 light:border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-400">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-tight">
                Side-by-Side Build Comparison (A vs B)
              </h2>
              <p className="text-xs text-white/55 light:text-slate-600">
                Compare your pinned snapshot against your active configurator build
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-white/50 hover:text-white light:text-slate-500 light:hover:text-slate-900 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {/* Top Metric Comparison Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-white/[0.03] light:bg-slate-50 border border-white/10 light:border-slate-200 space-y-1">
              <div className="text-[10px] font-mono uppercase tracking-wider text-white/50 light:text-slate-500">
                Total Price (B vs A)
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-lg font-extrabold font-mono text-emerald-400 light:text-emerald-700">
                  {formatPrice(compatB.metrics.totalPrice, currency)}
                </span>
                <span
                  className={`text-xs font-mono font-bold ${
                    priceDelta === 0
                      ? 'text-white/50'
                      : priceDelta > 0
                      ? 'text-rose-400 light:text-rose-600'
                      : 'text-emerald-400 light:text-emerald-600'
                  }`}
                >
                  {formatDelta(priceDelta, currency)}
                </span>
              </div>
              <div className="text-[11px] font-mono text-white/50 light:text-slate-500">
                A: {formatPrice(compatA.metrics.totalPrice, currency)}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.03] light:bg-slate-50 border border-white/10 light:border-slate-200 space-y-1">
              <div className="text-[10px] font-mono uppercase tracking-wider text-white/50 light:text-slate-500 flex items-center gap-1">
                <Clock className="w-3 h-3 text-emerald-400" />
                <span>Future-Proof Score</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-lg font-extrabold font-mono">
                  {fpB.score}/100
                </span>
                <span
                  className={`text-xs font-mono font-bold ${
                    scoreDelta === 0
                      ? 'text-white/50'
                      : scoreDelta > 0
                      ? 'text-emerald-400 light:text-emerald-600'
                      : 'text-rose-400 light:text-rose-600'
                  }`}
                >
                  {scoreDelta === 0 ? 'Tie' : `${scoreDelta > 0 ? '+' : ''}${scoreDelta} pts`}
                </span>
              </div>
              <div className="text-[11px] font-mono text-white/50 light:text-slate-500">
                A: {fpA.score}/100 (~{fpA.estimatedYears}y vs ~{fpB.estimatedYears}y)
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.03] light:bg-slate-50 border border-white/10 light:border-slate-200 space-y-1">
              <div className="text-[10px] font-mono uppercase tracking-wider text-white/50 light:text-slate-500 flex items-center gap-1">
                <Zap className="w-3 h-3 text-amber-400" />
                <span>Power Draw</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-lg font-extrabold font-mono">
                  {compatB.metrics.estimatedSystemWattage}W
                </span>
                <span className="text-xs font-mono text-white/60 light:text-slate-600">
                  {wattDelta === 0 ? 'Same' : `${wattDelta > 0 ? '+' : ''}${wattDelta}W`}
                </span>
              </div>
              <div className="text-[11px] font-mono text-white/50 light:text-slate-500">
                A: {compatA.metrics.estimatedSystemWattage}W
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.03] light:bg-slate-50 border border-white/10 light:border-slate-200 space-y-1">
              <div className="text-[10px] font-mono uppercase tracking-wider text-white/50 light:text-slate-500 flex items-center gap-1">
                <Gauge className="w-3 h-3 text-sky-400" />
                <span>1440p Target FPS</span>
              </div>
              <div className="text-sm font-bold font-mono text-sky-400 light:text-sky-700 pt-0.5">
                B: {perfB.resolutionRatings.res1440p.fps}
              </div>
              <div className="text-[11px] font-mono text-white/50 light:text-slate-500">
                A: {perfA.resolutionRatings.res1440p.fps}
              </div>
            </div>
          </div>

          {/* Slot-by-Slot Comparison Table */}
          <div className="rounded-2xl border border-white/10 light:border-slate-200 overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/[0.04] light:bg-slate-100 border-b border-white/10 light:border-slate-200 text-[10px] font-mono uppercase tracking-wider text-white/55 light:text-slate-600">
                <tr>
                  <th className="py-3 px-4 w-28">Slot</th>
                  <th className="py-3 px-4">
                    <div className="flex items-center gap-1.5">
                      <span>Build A (Pinned)</span>
                      {compatA.isCompatible ? (
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <ShieldX className="w-3.5 h-3.5 text-rose-400" />
                      )}
                    </div>
                  </th>
                  <th className="py-3 px-4">
                    <div className="flex items-center gap-1.5">
                      <span>Build B (Current)</span>
                      {compatB.isCompatible ? (
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <ShieldX className="w-3.5 h-3.5 text-rose-400" />
                      )}
                    </div>
                  </th>
                  <th className="py-3 px-4 text-right w-28">Delta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 light:divide-slate-200">
                {COMPARE_SLOTS.map((slot) => {
                  const partA = buildA[slot.id];
                  const partB = buildB[slot.id];
                  const changed = partA?.id !== partB?.id;
                  const delta = (partB?.price || 0) - (partA?.price || 0);

                  return (
                    <tr
                      key={slot.id}
                      className={
                        changed
                          ? 'bg-sky-500/[0.06] light:bg-sky-50/70'
                          : 'hover:bg-white/[0.02] light:hover:bg-slate-50'
                      }
                    >
                      <td className="py-3 px-4 font-mono font-bold uppercase text-[11px] text-white/70 light:text-slate-700">
                        {slot.label}
                      </td>
                      <td className="py-3 px-4">
                        {partA ? (
                          <div>
                            <div className="font-semibold text-white light:text-slate-900">{partA.name}</div>
                            <div className="text-[11px] font-mono text-white/50 light:text-slate-500">
                              {formatPrice(partA.price, currency)}
                            </div>
                          </div>
                        ) : (
                          <span className="text-white/35 light:text-slate-400 italic">Empty</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {partB ? (
                          <div>
                            <div className="font-semibold text-white light:text-slate-900 flex items-center gap-1.5">
                              <span>{partB.name}</span>
                              {changed && (
                                <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase rounded bg-sky-500/20 text-sky-300 light:text-sky-700 border border-sky-400/30">
                                  Changed
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-white/50 light:text-slate-500">
                              {formatPrice(partB.price, currency)}
                            </div>
                          </div>
                        ) : (
                          <span className="text-white/35 light:text-slate-400 italic">Empty</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold">
                        {!changed ? (
                          <span className="text-white/35 light:text-slate-400">—</span>
                        ) : (
                          <span
                            className={
                              delta > 0
                                ? 'text-rose-400 light:text-rose-600'
                                : delta < 0
                                ? 'text-emerald-400 light:text-emerald-600'
                                : 'text-white/60'
                            }
                          >
                            {formatDelta(delta, currency)}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#111420] light:bg-slate-50 border-t border-white/10 light:border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] font-mono text-white/50 light:text-slate-500">
            Pinned: {snapshotA.savedAt}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onRestoreSnapshotA();
                onClose();
              }}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 light:bg-slate-200 light:hover:bg-slate-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore Build A</span>
            </button>
            <button
              type="button"
              onClick={onUpdateSnapshotToCurrent}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-black font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Pin className="w-3.5 h-3.5" />
              <span>Overwrite A with Current B</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
