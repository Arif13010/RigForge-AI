import React, { useMemo, useState } from 'react';
import {
  X,
  Check,
  ArrowLeftRight,
  Sparkles,
  Plus,
  Trophy,
  Tag,
  Search,
  ExternalLink,
  EyeOff,
  Eye,
} from 'lucide-react';
import { BuildSelection, Product } from '../types';
import { CurrencyCode, formatPrice } from '../utils/currency';
import { buildComparisonMatrix } from '../utils/partComparison';

interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  products?: Product[];
  productA?: Product | null;
  productB?: Product | null;
  categoryProducts?: Product[];
  activeSelections?: BuildSelection;
  currency?: CurrencyCode;
  selectedProductInBuild?: Product;
  onSelectProduct: (product: Product) => void;
  onAddProductToCompare?: (product: Product) => void;
  onRemoveProductFromCompare?: (productId: string) => void;
  onOpenLivePrice?: (productId: string) => void;
}

export const CompareModal: React.FC<CompareModalProps> = ({
  isOpen,
  onClose,
  products,
  productA,
  productB,
  categoryProducts = [],
  activeSelections = {},
  currency = 'INR',
  selectedProductInBuild,
  onSelectProduct,
  onAddProductToCompare,
  onRemoveProductFromCompare,
  onOpenLivePrice,
}) => {
  const [diffOnly, setDiffOnly] = useState(false);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [addSearch, setAddSearch] = useState('');

  const comparedList = useMemo(() => {
    if (products && products.length > 0) return products.slice(0, 4);
    return [productA, productB].filter((p): p is Product => !!p);
  }, [products, productA, productB]);

  const matrix = useMemo(
    () => buildComparisonMatrix(comparedList, activeSelections, currency),
    [comparedList, activeSelections, currency]
  );

  const availableToAdd = useMemo(() => {
    const usedIds = new Set(comparedList.map((p) => p.id));
    const q = addSearch.trim().toLowerCase();
    return categoryProducts
      .filter((p) => !usedIds.has(p.id))
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q));
  }, [categoryProducts, comparedList, addSearch]);

  if (!isOpen || comparedList.length < 1) return null;

  const totalRows = matrix.sections.reduce((sum, s) => sum + s.rows.length, 0);
  const diffRows = matrix.sections.reduce(
    (sum, s) => sum + s.rows.filter((r) => r.isDifferent).length,
    0
  );
  const canAddMore =
    comparedList.length < 4 && !!onAddProductToCompare && availableToAdd.length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Smartprix-Style Side-by-Side Part Comparison"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-fade-in"
    >
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative z-10 bg-[#0b0d14] light:bg-white text-white light:text-slate-900 w-full max-w-6xl rounded-3xl shadow-2xl border border-white/12 light:border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Modal Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#111420] light:bg-slate-50 border-b border-white/10 light:border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 light:bg-emerald-100 border border-emerald-500/35 light:border-emerald-300 flex items-center justify-center text-emerald-400 light:text-emerald-700 shrink-0">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold tracking-tight">
                  Compare {comparedList[0].category.toUpperCase()}s ({comparedList.length}/4)
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-sky-500/15 light:bg-sky-100 text-sky-300 light:text-sky-800 border border-sky-500/30">
                  Spec Score &amp; Diff Mode
                </span>
              </div>
              <p className="text-xs text-white/55 light:text-slate-600">
                Smart comparison with spec scores, winner highlights, live prices &amp; build compatibility
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Show Only Differences Toggle */}
            <button
              type="button"
              onClick={() => setDiffOnly((d) => !d)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                diffOnly
                  ? 'bg-emerald-500 text-black border-emerald-400 shadow-sm'
                  : 'bg-white/5 light:bg-white border-white/15 light:border-slate-300 text-white/80 light:text-slate-700 hover:bg-white/10'
              }`}
            >
              {diffOnly ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{diffOnly ? `Differences Only (${diffRows})` : `Show All (${totalRows})`}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-white/45 light:text-slate-500 hover:text-white light:hover:text-slate-900 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close comparison"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Comparison Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {/* Product Columns Header Grid */}
          <div
            className="grid gap-3 sm:gap-4"
            style={{
              gridTemplateColumns: `repeat(${comparedList.length + (canAddMore ? 1 : 0)}, minmax(200px, 1fr))`,
            }}
          >
            {comparedList.map((product, idx) => {
              const isSelected = selectedProductInBuild?.id === product.id;
              const score = matrix.specScores[idx] ?? 75;
              const isTopSpec = matrix.topScoreIndices.includes(idx) && comparedList.length > 1;
              const isBestValue = matrix.bestValueIndices.includes(idx) && comparedList.length > 1;

              const scoreBadgeColor =
                score >= 85
                  ? 'bg-emerald-500 text-black'
                  : score >= 72
                  ? 'bg-amber-400 text-black'
                  : 'bg-sky-400 text-black';

              return (
                <div
                  key={product.id}
                  className={`relative p-4 rounded-2xl border flex flex-col justify-between gap-3 transition-all ${
                    isSelected
                      ? 'bg-emerald-500/10 border-emerald-500/50 ring-1 ring-emerald-500/30'
                      : 'bg-white/[0.03] light:bg-slate-50 border-white/10 light:border-slate-200'
                  }`}
                >
                  {/* Top Badges Row: Spec Score + Winner + Remove */}
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-mono font-extrabold shadow-sm ${scoreBadgeColor}`}
                        title="Smartprix-style Spec Score based on category hardware benchmarks"
                      >
                        {score}/100
                      </span>
                      {isTopSpec && (
                        <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 light:bg-emerald-100 border border-emerald-500/35 text-emerald-300 light:text-emerald-800 text-[9px] font-bold uppercase flex items-center gap-0.5">
                          <Trophy className="w-2.5 h-2.5" />
                          <span>Top Spec</span>
                        </span>
                      )}
                      {isBestValue && (
                        <span className="px-1.5 py-0.5 rounded-md bg-amber-500/20 light:bg-amber-100 border border-amber-500/35 text-amber-300 light:text-amber-800 text-[9px] font-bold uppercase flex items-center gap-0.5">
                          <Tag className="w-2.5 h-2.5" />
                          <span>Best Value</span>
                        </span>
                      )}
                    </div>

                    {onRemoveProductFromCompare && comparedList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveProductFromCompare(product.id)}
                        className="p-1 text-white/40 light:text-slate-400 hover:text-rose-400 rounded-lg cursor-pointer"
                        title={`Remove ${product.name} from comparison`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Thumbnail & Name */}
                  <div className="flex flex-col items-center text-center gap-2.5 pt-1">
                    <div className="w-24 h-20 bg-white rounded-xl p-2 border border-white/15 light:border-slate-200 flex items-center justify-center shrink-0">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="space-y-1 min-w-0 w-full">
                      <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400 light:text-emerald-700">
                        {product.brand}
                      </div>
                      <h3 className="font-bold text-xs sm:text-sm text-white light:text-slate-900 leading-snug line-clamp-2 min-h-[2.4rem]">
                        {product.name}
                      </h3>
                      <div className="flex items-center justify-center gap-2">
                        <span className="text-base sm:text-lg font-extrabold font-mono text-emerald-400 light:text-emerald-700">
                          {formatPrice(product.price, currency)}
                        </span>
                        {onOpenLivePrice && (
                          <button
                            type="button"
                            onClick={() => onOpenLivePrice(product.id)}
                            className="text-[10px] font-mono text-sky-400 light:text-sky-600 hover:underline flex items-center gap-0.5 cursor-pointer"
                          >
                            <span>Stores</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Select CTA */}
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className={`w-full py-2 px-3 rounded-xl text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20'
                        : 'bg-white/5 light:bg-white border border-white/15 light:border-slate-300 hover:border-emerald-500/50 hover:bg-emerald-500/15 text-white light:text-slate-800'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>In Build</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Select Part</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}

            {/* Smartprix "+ Add Part to Compare" Slot */}
            {canAddMore && (
              <div className="p-4 rounded-2xl border border-dashed border-white/20 light:border-slate-300 bg-white/[0.02] light:bg-slate-50/60 flex flex-col justify-between gap-3">
                {!showAddPicker ? (
                  <button
                    type="button"
                    onClick={() => setShowAddPicker(true)}
                    className="flex-1 flex flex-col items-center justify-center gap-2 text-center py-6 text-white/60 light:text-slate-500 hover:text-emerald-400 transition-colors cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-full bg-white/5 light:bg-white border border-white/15 light:border-slate-300 flex items-center justify-center">
                      <Plus className="w-5 h-5" />
                    </div>
                    <div className="text-xs font-bold uppercase tracking-wider">Add Part to Compare</div>
                    <div className="text-[11px] opacity-75">Compare up to 4 {comparedList[0].category.toUpperCase()}s</div>
                  </button>
                ) : (
                  <div className="flex flex-col gap-2 h-full">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-mono font-bold uppercase text-emerald-400 light:text-emerald-700">
                        Pick {comparedList[0].category.toUpperCase()}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddPicker(false);
                          setAddSearch('');
                        }}
                        className="text-white/40 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-white/40" />
                      <input
                        type="text"
                        placeholder="Search model..."
                        value={addSearch}
                        onChange={(e) => setAddSearch(e.target.value)}
                        className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-white/5 light:bg-white border border-white/15 light:border-slate-300 text-xs focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="flex-1 max-h-40 overflow-y-auto space-y-1 pr-1">
                      {availableToAdd.slice(0, 12).map((cand) => (
                        <button
                          key={cand.id}
                          type="button"
                          onClick={() => {
                            onAddProductToCompare?.(cand);
                            setShowAddPicker(false);
                            setAddSearch('');
                          }}
                          className="w-full text-left p-2 rounded-lg bg-white/5 light:bg-white hover:bg-emerald-500/15 border border-white/10 light:border-slate-200 flex items-center justify-between gap-2 text-[11px] cursor-pointer"
                        >
                          <span className="truncate font-medium">{cand.name}</span>
                          <span className="font-mono font-bold text-emerald-400 light:text-emerald-700 shrink-0">
                            {formatPrice(cand.price, currency)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Smartprix "Why Pick Each Model" Summary Cards */}
          {comparedList.length >= 2 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/75 light:text-slate-700">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>Key Differences &amp; Advantages</span>
              </div>
              <div
                className="grid gap-3"
                style={{
                  gridTemplateColumns: `repeat(${comparedList.length}, minmax(200px, 1fr))`,
                }}
              >
                {comparedList.map((product, idx) => {
                  const info = matrix.advantagesByProduct[idx];
                  return (
                    <div
                      key={product.id}
                      className="p-3.5 rounded-2xl bg-emerald-500/[0.06] light:bg-emerald-50/70 border border-emerald-500/25 light:border-emerald-200 space-y-2"
                    >
                      <div className="text-xs font-bold text-emerald-300 light:text-emerald-900 truncate">
                        Why {product.name.split(' ').slice(0, 4).join(' ')}
                      </div>
                      <ul className="space-y-1">
                        {info.advantages.map((adv, aIdx) => (
                          <li
                            key={aIdx}
                            className="text-[11px] text-white/85 light:text-slate-700 flex items-start gap-1.5 leading-snug"
                          >
                            <Check className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-600 shrink-0 mt-0.5" />
                            <span>{adv}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Grouped Spec Comparison Tables */}
          <div className="space-y-5">
            {matrix.sections.map((section) => {
              const visibleRows = diffOnly
                ? section.rows.filter((r) => r.isDifferent)
                : section.rows;
              if (visibleRows.length === 0) return null;

              return (
                <div
                  key={section.title}
                  className="rounded-2xl border border-white/10 light:border-slate-200 overflow-x-auto bg-black/30 light:bg-white"
                >
                  <div className="px-4 py-2.5 bg-white/[0.04] light:bg-slate-100 border-b border-white/10 light:border-slate-200 text-xs font-bold uppercase tracking-wider text-emerald-400 light:text-emerald-800">
                    {section.title}
                  </div>
                  <table className="w-full text-left min-w-[560px]">
                    <thead className="border-b border-white/10 light:border-slate-200 text-[10px] font-mono uppercase tracking-wider text-white/45 light:text-slate-500">
                      <tr>
                        <th className="py-2.5 px-4 w-44">Specification</th>
                        {comparedList.map((p) => (
                          <th key={p.id} className="py-2.5 px-4 text-white/80 light:text-slate-800">
                            {p.name.split(' ').slice(0, 4).join(' ')}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/8 light:divide-slate-200 text-xs">
                      {visibleRows.map((row) => (
                        <tr
                          key={row.id}
                          className={
                            row.isDifferent
                              ? 'bg-white/[0.015] light:bg-slate-50/40'
                              : 'hover:bg-white/[0.02] light:hover:bg-slate-50'
                          }
                        >
                          <td className="py-3 px-4 font-mono font-semibold text-[11px] uppercase tracking-wider text-white/60 light:text-slate-600 align-top">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span>{row.label}</span>
                              {row.isDifferent && !diffOnly && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-500/12 light:bg-amber-100 text-amber-300 light:text-amber-800 text-[9px] font-normal">
                                  Diff
                                </span>
                              )}
                            </div>
                          </td>
                          {row.values.map((val, colIdx) => {
                            const isWinner = row.winningIndices.includes(colIdx);
                            return (
                              <td
                                key={colIdx}
                                className={`py-3 px-4 align-top ${
                                  isWinner
                                    ? 'bg-emerald-500/10 light:bg-emerald-50 text-emerald-300 light:text-emerald-900 font-bold border-l-2 border-emerald-500'
                                    : 'text-white/85 light:text-slate-800'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span className="leading-relaxed">{val}</span>
                                  {isWinner && (
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 light:bg-emerald-200/80 text-emerald-300 light:text-emerald-900 text-[9px] font-mono font-bold uppercase shrink-0 flex items-center gap-0.5">
                                      <Check className="w-2.5 h-2.5" />
                                      <span>Best</span>
                                    </span>
                                  )}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
