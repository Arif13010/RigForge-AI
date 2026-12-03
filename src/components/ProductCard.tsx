import React, { useState } from 'react';
import { Check, Plus, ExternalLink, ArrowLeftRight, Bell, Sparkles, ChevronDown } from 'lucide-react';
import { Product } from '../types';
import { GlossaryTooltip } from './GlossaryTooltip';
import { getSpecReasoning } from '../utils/specReasoning';
import { CurrencyCode, formatPrice } from '../utils/currency';

interface ProductCardProps {
  product: Product;
  isSelected: boolean;
  isComparing?: boolean;
  hasPriceAlert?: boolean;
  incompatibilityReason?: string;
  currency?: CurrencyCode;
  onToggleCompare?: (product: Product) => void;
  onOpenPriceAlert?: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  onOpenLivePrice: (productId: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isSelected,
  isComparing,
  hasPriceAlert,
  incompatibilityReason,
  currency = 'INR',
  onToggleCompare,
  onOpenPriceAlert,
  onSelectProduct,
  onOpenLivePrice,
}) => {
  const [showFullSpecs, setShowFullSpecs] = useState(false);
  const [showSpecReasoning, setShowSpecReasoning] = useState(false);

  const specReasoning = getSpecReasoning(product);

  // Define structured specs per category: primary (top 2-3) & secondary (full)
  const getSpecs = () => {
    switch (product.category) {
      case 'cpu':
        return {
          primary: [
            { label: 'Socket', value: product.socket, tooltipKey: 'socket' },
            { label: 'Cores/Threads', value: `${product.cores}c/${product.threads}t` },
            { label: 'Boost', value: `${product.boostClockGhz}GHz` },
          ],
          secondary: [
            { label: 'TDP', value: `${product.tdpWatts}W`, tooltipKey: 'tdp' },
            { label: 'Base', value: `${product.baseClockGhz}GHz` },
            { label: 'iGPU', value: product.integratedGraphics ? 'Yes' : 'No' },
          ],
        };

      case 'motherboard':
        return {
          primary: [
            { label: 'Socket', value: product.socket, tooltipKey: 'socket' },
            { label: 'Form', value: product.formFactor, tooltipKey: 'formfactor' },
            { label: 'RAM', value: product.ramType, tooltipKey: 'ddr4ddr5' },
          ],
          secondary: [
            { label: 'M.2 Slots', value: `${product.m2Slots}` },
            { label: 'Max RAM', value: `${product.maxRamGb}GB` },
            { label: 'Chipset', value: product.chipset },
          ],
        };

      case 'ram':
        return {
          primary: [
            { label: 'Capacity', value: `${product.capacityGb}GB` },
            { label: 'Type', value: product.ramType, tooltipKey: 'ddr4ddr5' },
            { label: 'Speed', value: `${product.speedMhz}MHz` },
          ],
          secondary: [{ label: 'Sticks', value: `${product.moduleCount}x` }],
        };

      case 'gpu':
        return {
          primary: [
            { label: 'VRAM', value: `${product.vramGb}GB`, tooltipKey: 'vram' },
            { label: 'Length', value: `${product.lengthMm}mm` },
            { label: 'Power', value: `${product.tdpWatts}W` },
          ],
          secondary: [
            { label: 'Rec PSU', value: `${product.recommendedPsuWattage}W` },
            { label: 'PCIe', value: `PCIe ${product.pcieVersion}` },
          ],
        };

      case 'storage':
        return {
          primary: [
            { label: 'Type', value: product.storageType, tooltipKey: 'nvme' },
            {
              label: 'Capacity',
              value:
                product.capacityGb >= 1000
                  ? `${product.capacityGb / 1000}TB`
                  : `${product.capacityGb}GB`,
            },
          ],
          secondary: [
            {
              label: 'Speed',
              value: product.readSpeedMbps
                ? `${product.readSpeedMbps} MB/s`
                : product.interface,
            },
          ],
        };

      case 'psu':
        return {
          primary: [
            { label: 'Wattage', value: `${product.wattage}W` },
            {
              label: 'Efficiency',
              value: product.efficiencyRating,
              tooltipKey: 'efficiencyrating',
            },
            {
              label: 'Modular',
              value: product.modular ? 'Fully' : 'Non',
              tooltipKey: 'modularpsu',
            },
          ],
          secondary: [],
        };

      case 'case':
        return {
          primary: [
            { label: 'Max GPU', value: `${product.maxGpuLengthMm}mm` },
            { label: 'Max Cooler', value: `${product.maxCpuCoolerHeightMm}mm` },
          ],
          secondary: [
            {
              label: 'Forms',
              value: Array.isArray(product.supportedFormFactors)
                ? product.supportedFormFactors.join(', ')
                : '',
            },
            { label: 'Fans', value: `${product.includedFans || 0} incl.` },
          ],
        };

      case 'cooler':
        return {
          primary: [
            { label: 'Type', value: product.coolerType, tooltipKey: 'aio' },
            { label: 'Size/Rad', value: `${product.heightOrRadiatorMm}mm` },
          ],
          secondary: [
            { label: 'Max TDP', value: `${product.maxTdpWatts}W` },
            {
              label: 'Sockets',
              value: Array.isArray(product.supportedSockets)
                ? product.supportedSockets.join(', ')
                : '',
            },
          ],
        };

      default:
        return {
          primary: [],
          secondary: [],
        };
    }
  };

  const specData = getSpecs();
  const hasSecondary = specData.secondary.length > 0;
  const displayedSpecs = showFullSpecs
    ? [...specData.primary, ...specData.secondary]
    : specData.primary;

  return (
    <div
      className={`group relative card-interactive rounded-2xl border flex flex-col justify-between overflow-hidden w-full min-w-0 ${
        isSelected
          ? 'border-emerald-500 bg-emerald-500/10 light:bg-emerald-500/10 shadow-[0_0_25px_rgba(16,185,129,0.2)] ring-2 ring-emerald-500'
          : isComparing
          ? 'border-emerald-500/60 bg-white/[0.03] light:bg-slate-100 ring-1 ring-emerald-500/30'
          : 'bg-[#111116] light:bg-white border-white/10 light:border-slate-200 hover:border-emerald-500/50 hover:shadow-xl'
      }`}
    >
      {/* Top Brand & Compare Bar */}
      <div className="px-3.5 py-2.5 bg-black/60 light:bg-slate-50 border-b border-white/10 light:border-slate-200 flex items-center justify-between gap-2 min-w-0">
        <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-white/10 light:bg-slate-900 text-white rounded border border-white/10 light:border-slate-700 truncate max-w-[56%] font-mono">
          {product.brand}
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          {onToggleCompare && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleCompare(product);
              }}
              className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md border transition-all cursor-pointer flex items-center gap-1 ${
                isComparing
                  ? 'bg-emerald-500 text-black border-emerald-400 font-extrabold shadow-xs'
                  : 'bg-black/70 light:bg-slate-800 hover:bg-black text-white/80 border-white/20'
              }`}
              title="Compare with another component"
            >
              <ArrowLeftRight className="w-3 h-3 shrink-0" />
              <span className="hidden sm:inline">{isComparing ? 'Comparing' : 'Compare'}</span>
            </button>
          )}

          {isSelected && (
            <div
              className="bg-emerald-500 text-black p-1 rounded-full shadow-lg ring-2 ring-emerald-400 shrink-0"
              title="Selected in current build"
            >
              <Check className="w-3 h-3 stroke-[3]" />
            </div>
          )}
        </div>
      </div>

      {/* Product Studio Photo */}
      <div className="relative aspect-[16/10] bg-white light:bg-white overflow-hidden border-b border-white/10 light:border-slate-200 flex items-center justify-center p-3 min-w-0">
        <img
          src={product.imageUrl}
          alt={product.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
          onError={(e) => {
            (e.target as HTMLImageElement).src = '/images/parts/case-1.webp';
          }}
        />
      </div>

      {/* Body Info */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4 min-w-0">
        <div className="min-w-0">
          <h3 className="font-semibold text-white light:text-slate-900 text-sm leading-snug line-clamp-2 mb-1 group-hover:text-emerald-400 transition-colors break-words min-w-0 font-display">
            {product.name}
          </h3>
          <p className="text-xs text-white/50 light:text-slate-500 line-clamp-2 leading-relaxed font-light break-words min-w-0">
            {product.description}
          </p>

          {/* Key Specs Tags/Badges */}
          <div className="mt-3.5 pt-3 border-t border-white/10 light:border-slate-200 min-w-0">
            <div className="flex flex-wrap gap-1.5 min-w-0">
              {displayedSpecs.map((spec, i) => (
                <div key={i} className="spec-tag min-w-0">
                  <span className="text-white/40 light:text-slate-500 text-[9px] uppercase tracking-wider font-mono mr-1">
                    {spec.label}:
                  </span>
                  <span className="text-white light:text-slate-900 font-bold">
                    {spec.tooltipKey ? (
                      <GlossaryTooltip termKey={spec.tooltipKey} label={spec.value} />
                    ) : (
                      spec.value
                    )}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between mt-3 pt-2 border-t border-white/5 light:border-slate-100">
              {hasSecondary && (
                <button
                  type="button"
                  onClick={() => setShowFullSpecs(!showFullSpecs)}
                  className="text-[11px] text-white/50 light:text-slate-500 hover:text-white light:hover:text-slate-900 font-medium flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <span>{showFullSpecs ? 'Hide extra specs' : '+ More specs'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowSpecReasoning(!showSpecReasoning)}
                className="text-[11px] text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 cursor-pointer transition-colors ml-auto"
              >
                <Sparkles className="w-3 h-3 text-emerald-400" />
                <span>Why choose this?</span>
                <ChevronDown
                  className={`w-3 h-3 transition-transform duration-200 ${
                    showSpecReasoning ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            {showSpecReasoning && (
              <div className="mt-2.5 p-3 bg-emerald-500/10 light:bg-emerald-50 border border-emerald-500/30 light:border-emerald-200 rounded-xl text-xs space-y-1.5 animate-fade-in">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 light:text-emerald-700 font-mono flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-emerald-400" />
                  <span>{specReasoning.headline}</span>
                </div>
                <ul className="space-y-1 pl-1 text-[11px] text-white/80 light:text-slate-700 font-light leading-relaxed">
                  {specReasoning.reasons.map((reason, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-emerald-400 font-bold">•</span>
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {incompatibilityReason && (
              <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-rose-500/12 border border-rose-500/35 text-[10px] font-semibold text-rose-300 light:text-rose-700 leading-snug">
                Conflict: {incompatibilityReason}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions & Price */}
        <div className="pt-3 border-t border-white/10 light:border-slate-200 flex flex-wrap items-center justify-between gap-2.5 min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-base sm:text-lg font-bold text-white light:text-slate-900 font-mono leading-tight">
                {formatPrice(product.price, currency)}
              </span>
              {product.estimated && (
                <span className="px-1.5 py-0.5 text-[9px] font-medium bg-amber-500/15 text-amber-300 light:text-amber-700 border border-amber-500/35 rounded">
                  Est.
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-[11px] min-w-0">
              <button
                type="button"
                onClick={() => onOpenLivePrice(product.id)}
                className="text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>Stores</span>
                <ExternalLink className="w-3 h-3" />
              </button>

              {onOpenPriceAlert && (
                <>
                  <span className="text-white/20 light:text-slate-300 text-[10px]">•</span>
                  <button
                    type="button"
                    onClick={() => onOpenPriceAlert(product)}
                    className={`font-medium flex items-center gap-1 cursor-pointer transition-colors shrink-0 ${
                      hasPriceAlert
                        ? 'text-amber-400 font-bold'
                        : 'text-white/50 light:text-slate-500 hover:text-white light:hover:text-slate-900'
                    }`}
                    title={hasPriceAlert ? 'Price alert active' : 'Set price drop alert'}
                  >
                    <Bell
                      className={`w-3 h-3 ${hasPriceAlert ? 'fill-amber-400 text-amber-400' : ''}`}
                    />
                    <span>{hasPriceAlert ? 'Alert Set' : 'Notify'}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0 max-w-full ${
              isSelected
                ? 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-lg shadow-emerald-500/25 scale-[1.02]'
                : 'bg-white/5 hover:bg-white/10 light:bg-slate-100 light:hover:bg-slate-200 border border-white/20 light:border-slate-300 text-white light:text-slate-900'
            }`}
          >
            {isSelected ? (
              <>
                <Check className="w-3.5 h-3.5 stroke-[3] shrink-0" />
                <span>Selected</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>Select Part</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

