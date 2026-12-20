import React, { useState } from 'react';
import {
  X,
  Sparkles,
  DollarSign,
  IndianRupee,
  Gamepad2,
  Video,
  Radio,
  Box,
  Headphones,
  Palette,
  Code2,
  Cpu,
  Server,
  Monitor,
  GraduationCap,
  Tv,
  Gamepad,
  VolumeX,
  Check,
  AlertTriangle,
  Info,
} from 'lucide-react';

export const USE_CASE_OPTIONS = [
  {
    id: 'gaming_1080p',
    label: 'Gaming (1080p)',
    icon: Gamepad2,
    desc: 'High-FPS 1080p gaming for competitive esports & modern titles',
  },
  {
    id: 'gaming_1440p_4k',
    label: 'Gaming (1440p / 4K)',
    icon: Gamepad2,
    desc: 'Ultra-settings 1440p & 4K gaming with ray tracing & high refresh',
  },
  {
    id: 'video_editing',
    label: 'Video Editing',
    icon: Video,
    desc: 'Premiere Pro, DaVinci Resolve & smooth 4K/8K timeline renders',
  },
  {
    id: 'streaming',
    label: 'Streaming & Content',
    icon: Radio,
    desc: 'Live streaming while gaming with dedicated hardware encoding',
  },
  {
    id: 'rendering_3d',
    label: '3D Rendering & CAD',
    icon: Box,
    desc: 'Blender, AutoCAD, SolidWorks & heavy viewport engineering',
  },
  {
    id: 'music_production',
    label: 'Music Production',
    icon: Headphones,
    desc: 'High-track DAWs, low-latency audio & software synthesizers',
  },
  {
    id: 'graphic_design',
    label: 'Graphic Design & Art',
    icon: Palette,
    desc: 'Photoshop, Illustrator, color-accurate editing & illustration',
  },
  {
    id: 'programming',
    label: 'Software Development',
    icon: Code2,
    desc: 'Fast builds, Docker containers & multi-threaded IDE workflows',
  },
  {
    id: 'data_science',
    label: 'AI / Machine Learning',
    icon: Cpu,
    desc: 'PyTorch/TensorFlow training, CUDA acceleration & high VRAM',
  },
  {
    id: 'virtualization',
    label: 'Home Server / NAS',
    icon: Server,
    desc: 'Proxmox VMs, Docker homelab services & ZFS storage arrays',
  },
  {
    id: 'general_use',
    label: 'Office & Everyday',
    icon: Monitor,
    desc: 'Snappy multitasking, browser tabs, documents & media playback',
  },
  {
    id: 'student',
    label: 'Student / Study Rig',
    icon: GraduationCap,
    desc: 'Reliable, budget-smart system for research, coding & classes',
  },
  {
    id: 'htpc',
    label: 'Home Theater (HTPC)',
    icon: Tv,
    desc: '4K HDR media playback, whisper-quiet acoustics & compact footprint',
  },
  {
    id: 'emulation',
    label: 'Retro & Emulation',
    icon: Gamepad,
    desc: 'Strong single-core speed for RPCS3, PCSX2 & classic consoles',
  },
  {
    id: 'compact_silent',
    label: 'Silent / SFF Compact',
    icon: VolumeX,
    desc: 'Low noise acoustics, high efficiency & small form-factor cases',
  },
];

import { CurrencyCode, formatCompactPrice, formatPrice } from '../utils/currency';

interface AiRecommendModalProps {
  isOpen: boolean;
  onClose: () => void;
  currency?: CurrencyCode;
  onApplyRecommendation: (
    selections: Record<string, string>,
    targetBudget: number,
    useCases: string[]
  ) => void;
}

export const AiRecommendModal: React.FC<AiRecommendModalProps> = ({
  isOpen,
  onClose,
  currency = 'INR',
  onApplyRecommendation,
}) => {
  const [budget, setBudget] = useState<number>(1900);
  const [selectedUseCases, setSelectedUseCases] = useState<string[]>(['gaming_1440p_4k']);
  const [brandPreference, setBrandPreference] = useState<'amd' | 'intel' | 'nvidia' | 'any'>('any');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectionNotice, setSelectionNotice] = useState<string | null>(null);
  const [budgetWarning, setBudgetWarning] = useState<{
    isTooLow: boolean;
    minRecommendedBudget: number;
    message: string;
    selections?: Record<string, string>;
  } | null>(null);

  if (!isOpen) return null;

  const toggleUseCase = (id: string) => {
    setSelectionNotice(null);
    setBudgetWarning(null);

    if (selectedUseCases.includes(id)) {
      if (selectedUseCases.length === 1) {
        setSelectionNotice('Select at least 1 primary use case to generate a build.');
        return;
      }
      setSelectedUseCases((prev) => prev.filter((item) => item !== id));
    } else {
      if (selectedUseCases.length >= 4) {
        setSelectionNotice('Maximum 4 use cases allowed to keep the build balanced.');
        return;
      }
      setSelectedUseCases((prev) => [...prev, id]);
    }
  };

  const executeBuildGeneration = async (
    overrideBudget?: number,
    ignoreWarning: boolean = false
  ) => {
    const targetBudgetToUse = overrideBudget || budget;
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/recommend-build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          budget: targetBudgetToUse,
          primaryUseCases: selectedUseCases,
          brandPreference,
          ignoreBudgetWarning: ignoreWarning,
          currency,
        }),
      });

      if (!res.ok) throw new Error('Failed to generate build recommendation.');
      const data = await res.json();

      if (data.budgetWarning && data.budgetWarning.isTooLow && !ignoreWarning) {
        setBudgetWarning({ ...data.budgetWarning, selections: data.selections });
        setIsLoading(false);
        return;
      }

      onApplyRecommendation(data.selections, targetBudgetToUse, selectedUseCases);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Something went wrong generating the recommendation.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBudgetWarning(null);
    executeBuildGeneration();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-generator-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 light:bg-slate-900/45 backdrop-blur-md animate-fade-in"
    >
      <div className="fixed inset-0" onClick={onClose} />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 bg-[#0d1017] light:bg-white text-white light:text-slate-900 w-full max-w-4xl rounded-3xl shadow-2xl border border-white/12 light:border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Sticky Top Header */}
        <div className="px-6 py-4 bg-[#121621] light:bg-slate-50 border-b border-white/10 light:border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 light:bg-emerald-100 border border-emerald-500/35 light:border-emerald-300 flex items-center justify-center text-emerald-400 light:text-emerald-600 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="ai-generator-title"
                className="text-base sm:text-lg font-display font-bold tracking-tight"
              >
                AI Multi-Usecase Build Generator
              </h2>
              <p className="text-xs text-white/60 light:text-slate-600">
                Choose a target budget and up to 4 workloads — RigForge AI balances every component automatically.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Build Generator"
            className="p-2 rounded-xl text-white/50 light:text-slate-500 hover:text-white light:hover:text-slate-900 hover:bg-white/10 light:hover:bg-slate-200 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {/* Budget & Brand Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 sm:p-5 rounded-2xl bg-white/[0.03] light:bg-slate-50 border border-white/10 light:border-slate-200">
            {/* Budget Slider */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-white/70 light:text-slate-700 flex items-center gap-1.5">
                  {currency === 'INR' ? (
                    <IndianRupee className="w-4 h-4 text-emerald-400 light:text-emerald-600" />
                  ) : (
                    <DollarSign className="w-4 h-4 text-emerald-400 light:text-emerald-600" />
                  )}
                  <span>Target Budget ({currency})</span>
                </label>
                <span className="text-xl font-bold font-mono text-emerald-400 light:text-emerald-700">
                  {formatPrice(budget, currency)}
                </span>
              </div>

              <input
                type="range"
                min={800}
                max={5500}
                step={50}
                value={budget}
                onChange={(e) => {
                  setBudget(Number(e.target.value));
                  setBudgetWarning(null);
                }}
                className="w-full h-2 bg-white/15 light:bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />

              <div className="flex justify-between items-center text-[11px] font-mono text-white/45 light:text-slate-500">
                <span>{formatCompactPrice(800, currency)} Budget</span>
                <span>{formatCompactPrice(1900, currency)} Sweetspot</span>
                <span>{formatCompactPrice(5500, currency)} Ultimate</span>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {[950, 1400, 1900, 2700, 3800].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setBudget(preset);
                      setBudgetWarning(null);
                    }}
                    className={`flex-1 min-w-[60px] py-1.5 text-xs font-mono font-semibold rounded-lg border transition-all cursor-pointer ${
                      budget === preset
                        ? 'bg-emerald-500 text-black light:bg-emerald-600 light:text-white border-emerald-500 shadow-sm'
                        : 'border-white/12 light:border-slate-200 bg-white/[0.03] light:bg-white text-white/70 light:text-slate-700 hover:bg-white/10 light:hover:bg-slate-100'
                    }`}
                  >
                    {formatCompactPrice(preset, currency)}
                  </button>
                ))}
              </div>
            </div>

            {/* Brand Preference */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-3 lg:border-l lg:border-white/10 lg:light:border-slate-200 lg:pl-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-white/70 light:text-slate-700 mb-1">
                  Brand Preference
                </label>
                <p className="text-[11px] text-white/50 light:text-slate-500">
                  Optionally prioritize a CPU or GPU ecosystem.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'any', label: 'Best Value (Any)' },
                  { id: 'amd', label: 'AMD Ryzen' },
                  { id: 'intel', label: 'Intel Core' },
                  { id: 'nvidia', label: 'NVIDIA GPU' },
                ].map((brand) => {
                  const active = brandPreference === brand.id;
                  return (
                    <button
                      key={brand.id}
                      type="button"
                      onClick={() => setBrandPreference(brand.id as any)}
                      className={`py-2.5 px-3 text-xs font-semibold rounded-xl border text-center transition-all cursor-pointer ${
                        active
                          ? 'bg-emerald-500 text-black light:bg-emerald-600 light:text-white border-emerald-500 shadow-sm'
                          : 'border-white/12 light:border-slate-200 bg-white/[0.03] light:bg-white text-white/75 light:text-slate-700 hover:bg-white/10 light:hover:bg-slate-100'
                      }`}
                    >
                      {brand.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Primary Use Cases Multi-Select */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-white/80 light:text-slate-800">
                  Primary Use Cases
                </span>
                <span className="text-[11px] font-mono font-bold text-emerald-300 light:text-emerald-800 bg-emerald-500/15 light:bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-500/30 light:border-emerald-300">
                  {selectedUseCases.length} / 4 Selected
                </span>
              </div>
              <span className="text-[11px] text-white/50 light:text-slate-500">
                Select multiple workloads to blend CPU, GPU, RAM &amp; acoustic priorities
              </span>
            </div>

            {selectionNotice && (
              <div className="mb-3 p-3 bg-amber-500/12 light:bg-amber-50 border border-amber-500/35 light:border-amber-300 text-amber-200 light:text-amber-900 text-xs rounded-xl flex items-center gap-2 animate-fade-in">
                <Info className="w-4 h-4 text-amber-400 light:text-amber-600 shrink-0" />
                <span>{selectionNotice}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {USE_CASE_OPTIONS.map((item) => {
                const Icon = item.icon;
                const isSelected = selectedUseCases.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleUseCase(item.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 cursor-pointer group ${
                      isSelected
                        ? 'border-emerald-500/80 light:border-emerald-500 bg-emerald-500/12 light:bg-emerald-50 ring-1 ring-emerald-500/35 shadow-sm'
                        : 'border-white/10 light:border-slate-200 bg-white/[0.02] light:bg-white hover:border-white/25 light:hover:border-slate-300 hover:bg-white/[0.05] light:hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`p-1.5 rounded-lg shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-emerald-500 text-black light:bg-emerald-600 light:text-white'
                              : 'bg-white/10 light:bg-slate-100 text-white/70 light:text-slate-600'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <span
                          className={`text-xs font-bold leading-snug truncate ${
                            isSelected
                              ? 'text-emerald-300 light:text-emerald-900'
                              : 'text-white light:text-slate-900'
                          }`}
                        >
                          {item.label}
                        </span>
                      </div>
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-emerald-500 border-emerald-400 text-black light:bg-emerald-600 light:border-emerald-600 light:text-white'
                            : 'border-white/30 light:border-slate-300 bg-black/30 light:bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    </div>

                    <p
                      className={`text-[11px] leading-relaxed ${
                        isSelected
                          ? 'text-white/75 light:text-emerald-900/80'
                          : 'text-white/55 light:text-slate-600'
                      }`}
                    >
                      {item.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Budget Feasibility Warning Panel */}
          {budgetWarning && (
            <div className="p-4 bg-amber-500/12 light:bg-amber-50 border border-amber-500/35 light:border-amber-300 rounded-2xl space-y-3 animate-fade-in">
              <div className="flex items-start gap-2.5 text-amber-200 light:text-amber-900">
                <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400 light:text-amber-600 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider">
                    Budget Advisory for Selected Use Cases
                  </h4>
                  <p className="text-xs opacity-90 leading-relaxed mt-1">
                    {budgetWarning.message}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setBudget(budgetWarning.minRecommendedBudget);
                    executeBuildGeneration(budgetWarning.minRecommendedBudget, true);
                  }}
                  className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
                >
                  Increase Budget to {formatPrice(budgetWarning.minRecommendedBudget, currency)} &amp; Build
                </button>
                <button
                  type="button"
                  onClick={() => {
                    executeBuildGeneration(budget, true);
                  }}
                  className="px-3.5 py-2 bg-white/10 light:bg-white hover:bg-white/20 light:hover:bg-slate-100 border border-white/15 light:border-amber-300 text-white light:text-slate-900 font-semibold text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
                >
                  Generate Compromise Build
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 text-xs text-rose-300 light:text-rose-800 bg-rose-500/15 light:bg-rose-50 border border-rose-500/35 light:border-rose-300 rounded-xl">
              {error}
            </div>
          )}
        </div>

        {/* Sticky Bottom Footer */}
        <div className="px-6 py-4 bg-[#121621] light:bg-slate-50 border-t border-white/10 light:border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-white/60 light:text-slate-600 font-mono text-center sm:text-left">
            Target: <strong className="text-emerald-400 light:text-emerald-700">{formatPrice(budget, currency)}</strong> ·{' '}
            {selectedUseCases.length} workload{selectedUseCases.length > 1 ? 's' : ''}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full sm:w-auto py-3 px-6 rounded-xl font-bold uppercase tracking-wider text-xs text-black light:text-white bg-emerald-500 hover:bg-emerald-400 light:bg-emerald-600 light:hover:bg-emerald-700 shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                <span>Blending AI Requirements...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Recommended Build ({selectedUseCases.length})</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
