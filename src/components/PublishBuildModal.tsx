import React, { useState } from 'react';
import { X, Globe, Shield, CheckCircle, Sparkles, AlertCircle, TrendingUp } from 'lucide-react';
import { BuildSelection, CategoryType, ExplanationTone, Product } from '../types';
import { calculateFutureProofScore } from '../utils/futureProofEngine';

interface PublishBuildModalProps {
  isOpen: boolean;
  onClose: () => void;
  selections: BuildSelection;
  catalogMap: Map<string, Product>;
  totalPrice: number;
  targetBudget?: number;
  tone?: ExplanationTone;
  onSuccessPublished: () => void;
}

const USE_CASE_OPTIONS = [
  { id: 'gaming_1080p', label: 'Gaming (1080p High FPS)' },
  { id: 'gaming_1440p_4k', label: 'Gaming (1440p / 4K Ultra)' },
  { id: 'streaming', label: 'Live Streaming' },
  { id: 'video_editing', label: 'Video Editing / Motion' },
  { id: 'rendering_3d', label: '3D Rendering & CAD' },
  { id: 'programming', label: 'Programming & Web Dev' },
  { id: 'data_science', label: 'AI / Data Science' },
  { id: 'student', label: 'Student / General Office' },
];

export const PublishBuildModal: React.FC<PublishBuildModalProps> = ({
  isOpen,
  onClose,
  selections,
  catalogMap,
  totalPrice,
  targetBudget,
  tone = 'beginner',
  onSuccessPublished,
}) => {
  const [title, setTitle] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [selectedUseCases, setSelectedUseCases] = useState<string[]>(['gaming_1440p_4k']);
  const [notes, setNotes] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const fpResult = calculateFutureProofScore(selections, tone);

  const toggleUseCase = (id: string) => {
    if (selectedUseCases.includes(id)) {
      if (selectedUseCases.length > 1) {
        setSelectedUseCases(selectedUseCases.filter((u) => u !== id));
      }
    } else {
      setSelectedUseCases([...selectedUseCases, id]);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Please enter a descriptive title for your build.');
      return;
    }
    if (!confirmed) {
      setErrorMsg('Please check the confirmation box before publishing.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      const response = await fetch('/api/community-builds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          authorName: authorName.trim() || 'Anonymous Builder',
          targetBudget,
          totalPrice,
          primaryUseCases: selectedUseCases,
          selections,
          tone,
          futureProofScore: fpResult.score,
          estimatedYears: fpResult.estimatedYears,
          notes: notes.trim(),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to publish build');
      }

      onSuccessPublished();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred while publishing.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedPartsList = Object.entries(selections)
    .map(([cat, item]) => {
      if (!item) return null;
      const product = typeof item === 'string' ? catalogMap.get(item) : item;
      return product ? { category: cat, name: product.name, price: product.price } : null;
    })
    .filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-white/10 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Publish Build to Community Gallery</h2>
              <p className="text-xs text-white/50">Share your hardware choices as a reference for other builders</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-white/40 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handlePublish} className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-medium text-white/80 mb-1">
              Build Title / Name <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., $1200 Stealth Black 1440p Gaming Rig"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-emerald-500 placeholder:text-white/30"
              required
            />
          </div>

          {/* Author Display Name */}
          <div>
            <label className="block text-xs font-medium text-white/80 mb-1">
              Display Name <span className="text-white/40 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="e.g., Alex (or leave blank for Anonymous Builder)"
              className="w-full px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-emerald-500 placeholder:text-white/30"
            />
          </div>

          {/* Use Case Tags */}
          <div>
            <label className="block text-xs font-medium text-white/80 mb-1.5">
              Primary Use Cases <span className="text-white/40 font-normal">(Select all that apply)</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {USE_CASE_OPTIONS.map((opt) => {
                const active = selectedUseCases.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleUseCase(opt.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                        : 'bg-white/5 border-white/10 text-white/60 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-white/80 mb-1">
              Builder Notes / Remarks <span className="text-white/40 font-normal">(Optional)</span>
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Share performance benchmarks, noise levels, or cable management tips..."
              className="w-full px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500 placeholder:text-white/30 resize-none"
            />
          </div>

          {/* Build Snapshot Preview Box */}
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2 text-xs">
            <div className="flex items-center justify-between text-white/70 font-mono font-bold">
              <span>Parts Selected: {selectedPartsList.length} Items</span>
              <span className="text-emerald-400">${totalPrice.toLocaleString()}</span>
            </div>

            <div className="flex items-center justify-between text-[11px] text-white/60">
              <span className="flex items-center gap-1 text-emerald-300">
                <TrendingUp className="w-3 h-3" /> Future-Proof Score: {fpResult.score}/100 (~{fpResult.estimatedYears} yrs)
              </span>
              <span className="text-white/40">Limiting: {fpResult.limitingComponent.toUpperCase()}</span>
            </div>
          </div>

          {/* Privacy & Public Confirmation Notice */}
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/90 space-y-2">
            <div className="flex items-center gap-2 font-bold text-amber-300">
              <Shield className="w-4 h-4 shrink-0 text-amber-400" />
              <span>Public Privacy Notice</span>
            </div>
            <p className="text-[11px] leading-relaxed text-amber-200/80">
              Publishing will make this parts list, budget, and optional display name visible to all visitors in the Public Community Gallery. <strong>No personal email, address, or payment data is ever stored or published.</strong>
            </p>
            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="w-4 h-4 rounded border-white/20 bg-black/40 text-emerald-500 focus:ring-emerald-500 cursor-pointer"
              />
              <span className="text-xs font-semibold text-white">
                I understand and agree to publish this build publicly.
              </span>
            </label>
          </div>

          {/* Submit Action */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 text-xs font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !confirmed}
              className={`px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg transition-all cursor-pointer ${
                submitting || !confirmed
                  ? 'bg-white/10 text-white/30 cursor-not-allowed'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-emerald-500/20'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{submitting ? 'Publishing...' : 'Confirm & Publish'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
