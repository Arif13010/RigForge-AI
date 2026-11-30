import React, { useState } from 'react';
import {
  X,
  Sparkles,
  DollarSign,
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
    desc: 'High-FPS smooth 1080p gaming for competitive esports and modern AAA games',
  },
  {
    id: 'gaming_1440p_4k',
    label: 'Gaming (1440p/4K, high-end)',
    icon: Gamepad2,
    desc: 'Ultra-settings 1440p and 4K gaming with ray tracing and high refresh rates',
  },
  {
    id: 'video_editing',
    label: 'Video Editing',
    icon: Video,
    desc: 'For Premiere Pro, DaVinci Resolve, and smooth 4K/8K timeline rendering',
  },
  {
    id: 'streaming',
    label: 'Streaming / Content Creation',
    icon: Radio,
    desc: 'Live streaming while gaming with dedicated hardware video encoding',
  },
  {
    id: 'rendering_3d',
    label: '3D Rendering / CAD / Engineering',
    icon: Box,
    desc: 'For Blender, AutoCAD, SolidWorks, or similar heavy design software',
  },
  {
    id: 'music_production',
    label: 'Music Production',
    icon: Headphones,
    desc: 'High-track count DAWs, low-latency audio processing, and software synths',
  },
  {
    id: 'graphic_design',
    label: 'Graphic Design / Digital Art',
    icon: Palette,
    desc: 'Photoshop, Illustrator, color-critical editing, and digital illustration',
  },
  {
    id: 'programming',
    label: 'Programming / Software Development',
    icon: Code2,
    desc: 'Fast code compilation, Docker containerization, and multi-thread IDEs',
  },
  {
    id: 'data_science',
    label: 'Data Science / Machine Learning',
    icon: Cpu,
    desc: 'TensorFlow, PyTorch model training, CUDA GPU acceleration, and VRAM',
  },
  {
    id: 'virtualization',
    label: 'Virtualization / Home Server / NAS',
    icon: Server,
    desc: 'Proxmox, multiple virtual machines, Docker containers, and ZFS home server',
  },
  {
    id: 'general_use',
    label: 'General Use / Web Browsing / Office',
    icon: Monitor,
    desc: 'Fast everyday multitasking, web browsing, document editing, and media',
  },
  {
    id: 'student',
    label: 'Student / School Work',
    icon: GraduationCap,
    desc: 'Reliable budget-friendly workspace for research, papers, and classes',
  },
  {
    id: 'htpc',
    label: 'Home Theater / Media Center (HTPC)',
    icon: Tv,
    desc: '4K HDR video playback, silent operation, and compact living-room size',
  },
  {
    id: 'emulation',
    label: 'Emulation / Retro Gaming',
    icon: Gamepad,
    desc: 'High single-core CPU speeds for RPCS3, PCSX2, Yuzu, and classic console emulation',
  },
  {
    id: 'compact_silent',
    label: 'Silent / Low-Power / Compact Build',
    icon: VolumeX,
    desc: 'Low noise acoustics, energy efficiency, and small form-factor (SFF) cases',
  },
];

interface AiRecommendModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyRecommendation: (
    selections: Record<string, string>,
    targetBudget: number,
    useCases: string[]
  ) => void;
}

export const AiRecommendModal: React.FC<AiRecommendModalProps> = ({
  isOpen,
  onClose,
  onApplyRecommendation,
}) => {
  const [budget, setBudget] = useState<number>(1500);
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
        setSelectionNotice('Please select at least 1 primary use case.');
        return;
      }
      setSelectedUseCases((prev) => prev.filter((item) => item !== id));
    } else {
      if (selectedUseCases.length >= 4) {
        setSelectionNotice('Maximum 4 use cases allowed to ensure a focused, coherent build recommendation.');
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#0a0a0a] text-white w-full max-w-3xl rounded-2xl shadow-2xl border border-white/10 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 bg-black/60 border-b border-white/10 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Sparkles className="w-5 h-5 fill-emerald-400" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight uppercase">AI Multi-UseCase Build Generator</h2>
              <p className="text-xs text-white/50">
                Select up to 4 use cases & target budget — our AI blends component requirements intelligently
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/40 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Budget Input */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-white/60 flex items-center gap-1">
                <DollarSign className="w-4 h-4 text-emerald-400" />
                <span>Target Budget ($USD)</span>
              </label>
              <span className="text-xl font-bold font-mono text-emerald-400">${budget.toLocaleString()}</span>
            </div>

            <input
              type="range"
              min={500}
              max={4500}
              step={50}
              value={budget}
              onChange={(e) => {
                setBudget(Number(e.target.value));
                setBudgetWarning(null);
              }}
              className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />

            <div className="flex justify-between items-center text-[11px] text-white/40 mt-1.5">
              <span>$500 (Budget)</span>
              <span>$1,500 (Sweetspot)</span>
              <span>$4,500 (Ultimate)</span>
            </div>

            {/* Quick Presets */}
            <div className="flex gap-2 mt-3">
              {[800, 1200, 1600, 2200, 3200].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setBudget(preset);
                    setBudgetWarning(null);
                  }}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    budget === preset
                      ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400 font-bold'
                      : 'border-white/10 text-white/60 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  ${preset}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Use Cases Multi-Select (15 Use Cases) */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-xs font-semibold uppercase tracking-wider text-white/70 flex items-center gap-2">
                <span>Primary Use Cases</span>
                <span className="text-[11px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  {selectedUseCases.length} / 4 Max
                </span>
              </label>
              <span className="text-[11px] text-white/40">Check multiple to blend component demands</span>
            </div>

            {selectionNotice && (
              <div className="mb-3 p-2.5 bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs rounded-xl flex items-center gap-2 animate-fade-in">
                <Info className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{selectionNotice}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {USE_CASE_OPTIONS.map((item) => {
                const Icon = item.icon;
                const isSelected = selectedUseCases.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={`${item.label}: ${item.desc}`}
                    onClick={() => toggleUseCase(item.id)}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 cursor-pointer relative group ${
                      isSelected
                        ? 'border-emerald-500/70 bg-emerald-500/10 shadow-md shadow-emerald-500/10 ring-1 ring-emerald-500/30'
                        : 'border-white/10 hover:border-white/30 bg-white/[0.02] hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div
                          className={`p-1.5 rounded-lg shrink-0 ${
                            isSelected ? 'bg-emerald-500 text-black' : 'bg-white/5 text-white/60'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <span
                          className={`text-xs font-bold leading-tight ${
                            isSelected ? 'text-emerald-400' : 'text-white'
                          }`}
                        >
                          {item.label}
                        </span>
                      </div>
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-emerald-500 border-emerald-400 text-black'
                            : 'border-white/30 bg-black/40'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    </div>
                    {/* One-line plain-English description */}
                    <p className="text-[11px] text-white/50 leading-snug line-clamp-2 font-light group-hover:text-white/70 transition-colors">
                      {item.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Brand Preference */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-white/60 mb-2">
              Brand Preference (Optional)
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'any', label: 'No Preference' },
                { id: 'amd', label: 'AMD Ryzen' },
                { id: 'intel', label: 'Intel Core' },
                { id: 'nvidia', label: 'NVIDIA GPU' },
              ].map((brand) => (
                <button
                  key={brand.id}
                  type="button"
                  onClick={() => setBrandPreference(brand.id as any)}
                  className={`py-2 px-2 text-xs font-medium rounded-lg border text-center transition-colors cursor-pointer ${
                    brandPreference === brand.id
                      ? 'bg-emerald-500 text-black font-bold border-emerald-500'
                      : 'border-white/10 text-white/60 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {brand.label}
                </button>
              ))}
            </div>
          </div>

          {/* Budget Feasibility Warning Panel */}
          {budgetWarning && (
            <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl space-y-3 animate-fade-in">
              <div className="flex items-start gap-2.5 text-amber-300">
                <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Budget Warning for Selected Use Cases
                  </h4>
                  <p className="text-xs text-amber-200/90 leading-relaxed font-light mt-1">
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
                  Increase Budget to ${budgetWarning.minRecommendedBudget.toLocaleString()} & Build
                </button>
                <button
                  type="button"
                  onClick={() => {
                    executeBuildGeneration(budget, true);
                  }}
                  className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
                >
                  Generate Budget Compromise Build
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg">
              {error}
            </div>
          )}

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-xl font-bold uppercase tracking-wider text-xs text-black bg-emerald-500 hover:bg-emerald-400 shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                  <span>Blending AI Requirements & Selecting Parts...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 fill-black" />
                  <span>Generate Recommended Build ({selectedUseCases.length} Selected)</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
