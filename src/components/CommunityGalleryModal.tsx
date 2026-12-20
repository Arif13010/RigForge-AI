import React, { useState, useEffect } from 'react';
import {
  X,
  Globe,
  Search,
  Filter,
  DollarSign,
  TrendingUp,
  Clock,
  ChevronRight,
  User,
  Sparkles,
  ArrowRight,
  Zap,
  BookOpen,
  CheckCircle,
} from 'lucide-react';
import { CommunityBuild, BuildSelection, Product } from '../types';
import { CurrencyCode, formatPrice } from '../utils/currency';

interface CommunityGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  catalogMap: Map<string, Product>;
  currency?: CurrencyCode;
  onLoadBuildIntoConfigurator: (selections: BuildSelection, targetBudget?: number) => void;
  onOpenPublishModal: () => void;
}

const USE_CASE_LABELS: Record<string, string> = {
  gaming_1080p: '1080p Gaming',
  gaming_1440p_4k: '1440p / 4K Gaming',
  streaming: 'Live Streaming',
  video_editing: 'Video Editing',
  rendering_3d: '3D Rendering',
  programming: 'Programming',
  data_science: 'AI & Data Science',
  student: 'Student / Office',
};

export const CommunityGalleryModal: React.FC<CommunityGalleryModalProps> = ({
  isOpen,
  onClose,
  catalogMap,
  currency = 'INR',
  onLoadBuildIntoConfigurator,
  onOpenPublishModal,
}) => {
  const getLiveTotal = (b: CommunityBuild) => {
    const entries = Object.values(b.selections || {});
    if (entries.length === 0) return b.totalPrice;
    const sum = entries.reduce((acc, item) => {
      const id = typeof item === 'string' ? item : item?.id;
      const prod = id ? catalogMap.get(id) : undefined;
      return acc + (prod ? prod.price : 0);
    }, 0);
    return sum > 0 ? sum : b.totalPrice;
  };
  const [builds, setBuilds] = useState<CommunityBuild[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [budgetFilter, setBudgetFilter] = useState<string>('all');
  const [useCaseFilter, setUseCaseFilter] = useState<string>('all');
  const [selectedBuild, setSelectedBuild] = useState<CommunityBuild | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;

    const fetchBuilds = async () => {
      setLoading(true);
      try {
        const response = await fetch('/api/community-builds');
        if (response.ok) {
          const data = await response.json();
          if (isMounted) {
            setBuilds(data);
          }
        }
      } catch (err) {
        console.error('Failed to load community builds:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchBuilds();

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Filter logic (browsable reference rather than popularity leaderboard)
  const filteredBuilds = builds.filter((b) => {
    // Search
    if (
      searchQuery.trim() &&
      !b.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !b.authorName.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }

    // Budget range
    if (budgetFilter === 'under_1000' && b.totalPrice >= 1000) return false;
    if (
      budgetFilter === '1000_2000' &&
      (b.totalPrice < 1000 || b.totalPrice > 2000)
    )
      return false;
    if (budgetFilter === 'over_2000' && b.totalPrice <= 2000) return false;

    // Use case
    if (useCaseFilter !== 'all' && !b.primaryUseCases?.includes(useCaseFilter)) {
      return false;
    }

    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-white/10 rounded-2xl max-w-5xl w-full h-[90vh] flex flex-col shadow-2xl relative overflow-hidden">
        {/* Modal Header */}
        <div className="p-5 border-b border-white/10 flex items-center justify-between bg-black/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span>Community Build Gallery</span>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {filteredBuilds.length} Builds
                </span>
              </h2>
              <p className="text-xs text-white/50">
                Browse real builds published by other users — filter by budget range and use case
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onOpenPublishModal}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 fill-black" />
              <span>Publish My Build</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-white/40 hover:text-white rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="p-4 border-b border-white/10 bg-white/[0.02] flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Search Input */}
          <div className="relative min-w-[200px] flex-1 sm:flex-none">
            <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title or builder..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500 placeholder:text-white/30"
            />
          </div>

          {/* Budget Range Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-white/40 text-[11px] font-mono">Budget:</span>
            {[
              { id: 'all', label: 'All Budgets' },
              { id: 'under_1000', label: 'Under $1,000' },
              { id: '1000_2000', label: '$1,000 - $2,000' },
              { id: 'over_2000', label: '$2,000+' },
            ].map((b) => (
              <button
                key={b.id}
                onClick={() => setBudgetFilter(b.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  budgetFilter === b.id
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                    : 'bg-white/5 border-white/10 text-white/60 hover:text-white'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          {/* Use Case Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-white/40 text-[11px] font-mono">Use Case:</span>
            <select
              value={useCaseFilter}
              onChange={(e) => setUseCaseFilter(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="all" className="bg-slate-900 text-white">All Primary Use Cases</option>
              <option value="gaming_1080p" className="bg-slate-900 text-white">1080p Gaming</option>
              <option value="gaming_1440p_4k" className="bg-slate-900 text-white">1440p / 4K Gaming</option>
              <option value="streaming" className="bg-slate-900 text-white">Live Streaming</option>
              <option value="video_editing" className="bg-slate-900 text-white">Video Editing</option>
              <option value="rendering_3d" className="bg-slate-900 text-white">3D Rendering</option>
              <option value="programming" className="bg-slate-900 text-white">Programming</option>
              <option value="student" className="bg-slate-900 text-white">Student / General</option>
            </select>
          </div>
        </div>

        {/* Gallery Content Layout (Grid + Detail Side Panel if selected) */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading ? (
            <div className="col-span-full py-16 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-white/50 font-mono">Loading community builds...</p>
            </div>
          ) : filteredBuilds.length === 0 ? (
            <div className="col-span-full py-16 text-center space-y-3">
              <Globe className="w-10 h-10 text-white/20 mx-auto" />
              <h3 className="text-sm font-bold text-white">No community builds found</h3>
              <p className="text-xs text-white/40 max-w-md mx-auto">
                No published builds match your selected budget range or use case filters. Try adjusting your filters or publish your own build!
              </p>
            </div>
          ) : (
            filteredBuilds.map((b) => (
              <div
                key={b.id}
                onClick={() => setSelectedBuild(b)}
                className={`p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                  selectedBuild?.id === b.id
                    ? 'border-emerald-500/70 shadow-lg shadow-emerald-500/10 bg-emerald-500/[0.04]'
                    : 'border-white/10 hover:border-white/20'
                }`}
              >
                <div>
                  {/* Top Bar: Title & Price */}
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <h3 className="font-bold text-sm text-white line-clamp-1 group-hover:text-emerald-300">
                      {b.title}
                    </h3>
                    <span className="font-mono font-bold text-emerald-400 text-sm shrink-0">
                      {formatPrice(getLiveTotal(b), currency)}
                    </span>
                  </div>

                  {/* Author & Date */}
                  <div className="flex items-center gap-2 text-[11px] text-white/50 mb-2">
                    <span className="flex items-center gap-1">
                      <User className="w-3 h-3 text-white/30" />
                      {b.authorName}
                    </span>
                    <span>•</span>
                    <span className="font-mono">
                      {new Date(b.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Use Case Tags */}
                  <div className="flex flex-wrap gap-1 mb-3">
                    {b.primaryUseCases?.slice(0, 3).map((uc) => (
                      <span
                        key={uc}
                        className="text-[10px] px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-white/70 font-medium"
                      >
                        {USE_CASE_LABELS[uc] || uc}
                      </span>
                    ))}
                  </div>

                  {/* Notes / Description preview */}
                  {b.notes && (
                    <p className="text-xs text-white/60 line-clamp-2 italic mb-2">
                      "{b.notes}"
                    </p>
                  )}
                </div>

                {/* Bottom Bar: Future Proof & Inspect Action */}
                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                  {b.futureProofScore ? (
                    <div className="flex items-center gap-1 text-[11px] font-mono font-bold text-emerald-400">
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>Future-Proof: {b.futureProofScore}/100 (~{b.estimatedYears || 4} yrs)</span>
                    </div>
                  ) : (
                    <span className="text-[11px] text-white/40 font-mono">Real Community Build</span>
                  )}

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onLoadBuildIntoConfigurator(b.selections, b.targetBudget || b.totalPrice);
                      onClose();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <span>Load Build</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Detail Inspector Drawer for Selected Build */}
        {selectedBuild && (
          <div className="p-4 bg-slate-950 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4 text-xs animate-slide-up">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-sm">{selectedBuild.title}</span>
                <span className="text-emerald-400 font-mono font-bold text-sm">
                  {formatPrice(getLiveTotal(selectedBuild), currency)}
                </span>
                <span className="text-[10px] text-white/40 font-mono">by {selectedBuild.authorName}</span>
              </div>
              <p className="text-white/60 text-xs">
                Parts count: {Object.keys(selectedBuild.selections || {}).length} selected components.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setSelectedBuild(null)}
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 text-xs"
              >
                Close Preview
              </button>
              <button
                onClick={() => {
                  onLoadBuildIntoConfigurator(selectedBuild.selections, selectedBuild.targetBudget || selectedBuild.totalPrice);
                  onClose();
                }}
                className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-500/20 cursor-pointer"
              >
                <span>Load Into My Configurator</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
