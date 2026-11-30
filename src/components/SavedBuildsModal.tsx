import React, { useEffect, useState } from 'react';
import { X, Bookmark, ExternalLink, Calendar, DollarSign, CheckCircle2, ShieldAlert } from 'lucide-react';
import { SavedBuild } from '../types';

interface SavedBuildsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadBuild: (
    selections: Record<string, string>,
    targetBudget?: number,
    primaryUseCases?: string[] | string
  ) => void;
}

export const SavedBuildsModal: React.FC<SavedBuildsModalProps> = ({
  isOpen,
  onClose,
  onLoadBuild,
}) => {
  const [builds, setBuilds] = useState<SavedBuild[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);

    fetch('/api/builds')
      .then((res) => res.json())
      .then((data) => {
        setBuilds(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load builds:', err);
        setLoading(false);
      });
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#0a0a0a] text-white w-full max-w-xl rounded-2xl shadow-2xl border border-white/10 overflow-hidden flex flex-col max-h-[80vh]">
        {/* Header */}
        <div className="p-5 bg-black/60 border-b border-white/10 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bookmark className="w-5 h-5 text-emerald-400" />
            <h2 className="font-bold text-base uppercase tracking-wider">Saved Build Configurations</h2>
          </div>
          <button onClick={onClose} className="p-1 text-white/40 hover:text-white rounded-lg transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-3">
          {loading ? (
            <div className="py-12 text-center text-xs text-white/50">Loading saved builds...</div>
          ) : builds.length === 0 ? (
            <div className="py-12 text-center text-white/40 text-xs font-light">
              No saved builds found yet. Save a custom configuration using the sidebar!
            </div>
          ) : (
            builds.map((b) => (
              <div
                key={b.id}
                className="p-4 bg-white/[0.03] border border-white/10 rounded-xl hover:border-emerald-500/40 transition-colors flex items-center justify-between gap-4"
              >
                <div>
                  <div className="font-bold text-white text-sm flex items-center gap-2 flex-wrap">
                    <span>{b.title}</span>
                    {b.compatibilityStatus === 'ok' ? (
                      <span className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider font-mono">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Compatible
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[10px] text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider font-mono">
                        <ShieldAlert className="w-3 h-3 text-amber-300" /> Issues
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-white/50 mt-1 flex items-center gap-3 font-light">
                    <span className="flex items-center gap-1 text-emerald-400 font-mono font-bold">
                      <DollarSign className="w-3 h-3 text-emerald-400" /> ${b.totalCost}
                    </span>
                    <span className="flex items-center gap-1 text-white/40">
                      <Calendar className="w-3 h-3 text-white/30" />{' '}
                      {new Date(b.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Use Case Tags */}
                  {(b.primaryUseCases?.length || b.useCase) && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {(b.primaryUseCases || (b.useCase ? [b.useCase] : [])).map((uc, i) => (
                        <span
                          key={i}
                          className="text-[10px] text-white/70 bg-white/5 border border-white/10 px-2 py-0.5 rounded-md font-mono capitalize"
                        >
                          {uc.replace(/_/g, ' ')}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => {
                    onLoadBuild(
                      b.selections as any,
                      b.targetBudget,
                      b.primaryUseCases || b.useCase
                    );
                    onClose();
                  }}
                  className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-wider rounded-lg shadow-xs flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                >
                  <span>Load Build</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
