import React from 'react';
import { X, Check, Scale, ArrowLeftRight, TrendingDown, TrendingUp, Sparkles, Plus } from 'lucide-react';
import { Product, CpuProduct, MotherboardProduct, RamProduct, GpuProduct, StorageProduct, PsuProduct, CaseProduct, CoolerProduct } from '../types';

interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  productA: Product | null;
  productB: Product | null;
  selectedProductInBuild?: Product;
  onSelectProduct: (product: Product) => void;
}

export const CompareModal: React.FC<CompareModalProps> = ({
  isOpen,
  onClose,
  productA,
  productB,
  selectedProductInBuild,
  onSelectProduct,
}) => {
  if (!isOpen || !productA || !productB) return null;

  const isASelected = selectedProductInBuild?.id === productA.id;
  const isBSelected = selectedProductInBuild?.id === productB.id;

  const priceDiff = productA.price - productB.price;
  const priceDiffAbs = Math.abs(priceDiff);

  // Helper to render row with diff highlighting
  const renderRow = (
    label: string,
    valA: React.ReactNode,
    valB: React.ReactNode,
    highlight: 'a-better' | 'b-better' | 'different' | 'same' = 'same'
  ) => {
    const isDifferent = highlight !== 'same';
    return (
      <tr className={`border-b border-white/5 transition-colors text-xs ${isDifferent ? 'bg-white/[0.02]' : 'hover:bg-white/[0.01]'}`}>
        <td className="p-3 font-semibold text-white/60 w-1/3 uppercase tracking-wider text-[11px] font-mono">
          <div className="flex items-center gap-2">
            <span>{label}</span>
            {isDifferent && (
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-300 font-normal uppercase tracking-normal">
                Differs
              </span>
            )}
          </div>
        </td>
        <td
          className={`p-3 w-1/3 font-medium transition-all ${
            highlight === 'a-better'
              ? 'text-emerald-300 font-semibold bg-emerald-500/10 border-l-2 border-emerald-500'
              : highlight === 'different'
              ? 'text-white bg-white/[0.02]'
              : 'text-white/80'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span>{valA}</span>
            {highlight === 'a-better' && (
              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0 flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5 fill-emerald-400" />
                <span>Better</span>
              </span>
            )}
          </div>
        </td>
        <td
          className={`p-3 w-1/3 font-medium transition-all ${
            highlight === 'b-better'
              ? 'text-emerald-300 font-semibold bg-emerald-500/10 border-l-2 border-emerald-500'
              : highlight === 'different'
              ? 'text-white bg-white/[0.02]'
              : 'text-white/80'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span>{valB}</span>
            {highlight === 'b-better' && (
              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0 flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5 fill-emerald-400" />
                <span>Better</span>
              </span>
            )}
          </div>
        </td>
      </tr>
    );
  };

  // Specific spec rows depending on component category
  const renderCategorySpecs = () => {
    const cat = productA.category;

    if (cat === 'cpu') {
      const a = productA as CpuProduct;
      const b = productB as CpuProduct;
      return (
        <>
          {renderRow('Socket', a.socket, b.socket, a.socket !== b.socket ? 'different' : 'same')}
          {renderRow('Cores / Threads', `${a.cores} Cores / ${a.threads} Threads`, `${b.cores} Cores / ${b.threads} Threads`, a.cores > b.cores ? 'a-better' : b.cores > a.cores ? 'b-better' : 'same')}
          {renderRow('Base Clock', `${a.baseClockGhz} GHz`, `${b.baseClockGhz} GHz`, a.baseClockGhz > b.baseClockGhz ? 'a-better' : b.baseClockGhz > a.baseClockGhz ? 'b-better' : 'same')}
          {renderRow('Boost Clock', `${a.boostClockGhz} GHz`, `${b.boostClockGhz} GHz`, a.boostClockGhz > b.boostClockGhz ? 'a-better' : b.boostClockGhz > a.boostClockGhz ? 'b-better' : 'same')}
          {renderRow('TDP Rating', `${a.tdpWatts} W`, `${b.tdpWatts} W`, a.tdpWatts < b.tdpWatts ? 'a-better' : b.tdpWatts < a.tdpWatts ? 'b-better' : 'same')}
          {renderRow('iGPU Included', a.integratedGraphics ? 'Yes' : 'No (Requires GPU)', b.integratedGraphics ? 'Yes' : 'No (Requires GPU)')}
        </>
      );
    }

    if (cat === 'gpu') {
      const a = productA as GpuProduct;
      const b = productB as GpuProduct;
      return (
        <>
          {renderRow('VRAM Capacity', `${a.vramGb} GB`, `${b.vramGb} GB`, a.vramGb > b.vramGb ? 'a-better' : b.vramGb > a.vramGb ? 'b-better' : 'same')}
          {renderRow('Card Length', `${a.lengthMm} mm`, `${b.lengthMm} mm`, a.lengthMm < b.lengthMm ? 'a-better' : b.lengthMm < a.lengthMm ? 'b-better' : 'same')}
          {renderRow('Rec. PSU Wattage', `${a.recommendedPsuWattage} W`, `${b.recommendedPsuWattage} W`, a.recommendedPsuWattage < b.recommendedPsuWattage ? 'a-better' : b.recommendedPsuWattage < a.recommendedPsuWattage ? 'b-better' : 'same')}
          {renderRow('Power Connectors', a.powerConnectors, b.powerConnectors)}
          {renderRow('PCIe Version', `PCIe ${a.pcieVersion}`, `PCIe ${b.pcieVersion}`, a.pcieVersion !== b.pcieVersion ? 'different' : 'same')}
          {renderRow('TDP', `${a.tdpWatts} W`, `${b.tdpWatts} W`)}
        </>
      );
    }

    if (cat === 'motherboard') {
      const a = productA as MotherboardProduct;
      const b = productB as MotherboardProduct;
      return (
        <>
          {renderRow('Socket', a.socket, b.socket, a.socket !== b.socket ? 'different' : 'same')}
          {renderRow('Chipset', a.chipset, b.chipset, a.chipset !== b.chipset ? 'different' : 'same')}
          {renderRow('Form Factor', a.formFactor, b.formFactor, a.formFactor !== b.formFactor ? 'different' : 'same')}
          {renderRow('Memory Standard', a.ramType, b.ramType, a.ramType === 'DDR5' && b.ramType === 'DDR4' ? 'a-better' : b.ramType === 'DDR5' && a.ramType === 'DDR4' ? 'b-better' : 'same')}
          {renderRow('RAM Expansion', `${a.maxRamSlots} Slots (up to ${a.maxRamGb}GB)`, `${b.maxRamSlots} Slots (up to ${b.maxRamGb}GB)`, a.maxRamGb > b.maxRamGb ? 'a-better' : b.maxRamGb > a.maxRamGb ? 'b-better' : 'same')}
          {renderRow('M.2 NVMe Slots', `${a.m2Slots} Slots`, `${b.m2Slots} Slots`, a.m2Slots > b.m2Slots ? 'a-better' : b.m2Slots > a.m2Slots ? 'b-better' : 'same')}
          {renderRow('PCIe Generation', `PCIe ${a.pcieVersion}`, `PCIe ${b.pcieVersion}`)}
        </>
      );
    }

    if (cat === 'ram') {
      const a = productA as RamProduct;
      const b = productB as RamProduct;
      return (
        <>
          {renderRow('RAM Generation', a.ramType, b.ramType, a.ramType !== b.ramType ? 'different' : 'same')}
          {renderRow('Capacity', `${a.capacityGb} GB`, `${b.capacityGb} GB`, a.capacityGb > b.capacityGb ? 'a-better' : b.capacityGb > a.capacityGb ? 'b-better' : 'same')}
          {renderRow('Frequency', `${a.speedMhz} MHz`, `${b.speedMhz} MHz`, a.speedMhz > b.speedMhz ? 'a-better' : b.speedMhz > a.speedMhz ? 'b-better' : 'same')}
          {renderRow('Kit Configuration', `${a.moduleCount}x ${a.capacityGb / a.moduleCount}GB`, `${b.moduleCount}x ${b.capacityGb / b.moduleCount}GB`)}
        </>
      );
    }

    if (cat === 'storage') {
      const a = productA as StorageProduct;
      const b = productB as StorageProduct;
      return (
        <>
          {renderRow('Storage Technology', a.storageType, b.storageType, a.storageType === 'NVMe' && b.storageType === 'SATA' ? 'a-better' : b.storageType === 'NVMe' && a.storageType === 'SATA' ? 'b-better' : 'same')}
          {renderRow('Capacity', a.capacityGb >= 1000 ? `${a.capacityGb / 1000} TB` : `${a.capacityGb} GB`, b.capacityGb >= 1000 ? `${b.capacityGb / 1000} TB` : `${b.capacityGb} GB`, a.capacityGb > b.capacityGb ? 'a-better' : b.capacityGb > a.capacityGb ? 'b-better' : 'same')}
          {renderRow('Interface', a.interface, b.interface)}
          {renderRow('Seq. Read Speed', a.readSpeedMbps ? `${a.readSpeedMbps} MB/s` : 'N/A', b.readSpeedMbps ? `${b.readSpeedMbps} MB/s` : 'N/A', (a.readSpeedMbps || 0) > (b.readSpeedMbps || 0) ? 'a-better' : (b.readSpeedMbps || 0) > (a.readSpeedMbps || 0) ? 'b-better' : 'same')}
        </>
      );
    }

    if (cat === 'psu') {
      const a = productA as PsuProduct;
      const b = productB as PsuProduct;
      return (
        <>
          {renderRow('Power Output', `${a.wattage} W`, `${b.wattage} W`, a.wattage > b.wattage ? 'a-better' : b.wattage > a.wattage ? 'b-better' : 'same')}
          {renderRow('Efficiency Rating', a.efficiencyRating, b.efficiencyRating, a.efficiencyRating !== b.efficiencyRating ? 'different' : 'same')}
          {renderRow('Cables', a.modular ? 'Fully / Semi Modular' : 'Non-Modular', b.modular ? 'Fully / Semi Modular' : 'Non-Modular', a.modular && !b.modular ? 'a-better' : b.modular && !a.modular ? 'b-better' : 'same')}
        </>
      );
    }

    if (cat === 'case') {
      const a = productA as CaseProduct;
      const b = productB as CaseProduct;
      return (
        <>
          {renderRow('Form Factor Compatibility', a.supportedFormFactors.join(', '), b.supportedFormFactors.join(', '))}
          {renderRow('Max GPU Length', `${a.maxGpuLengthMm} mm`, `${b.maxGpuLengthMm} mm`, a.maxGpuLengthMm > b.maxGpuLengthMm ? 'a-better' : b.maxGpuLengthMm > a.maxGpuLengthMm ? 'b-better' : 'same')}
          {renderRow('Max CPU Cooler Height', `${a.maxCpuCoolerHeightMm} mm`, `${b.maxCpuCoolerHeightMm} mm`, a.maxCpuCoolerHeightMm > b.maxCpuCoolerHeightMm ? 'a-better' : b.maxCpuCoolerHeightMm > a.maxCpuCoolerHeightMm ? 'b-better' : 'same')}
          {renderRow('Pre-installed Fans', `${a.includedFans || 0} Fans`, `${b.includedFans || 0} Fans`, (a.includedFans || 0) > (b.includedFans || 0) ? 'a-better' : (b.includedFans || 0) > (a.includedFans || 0) ? 'b-better' : 'same')}
        </>
      );
    }

    if (cat === 'cooler') {
      const a = productA as CoolerProduct;
      const b = productB as CoolerProduct;
      return (
        <>
          {renderRow('Cooler Architecture', a.coolerType, b.coolerType)}
          {renderRow('Radiator / Height', `${a.heightOrRadiatorMm} mm`, `${b.heightOrRadiatorMm} mm`)}
          {renderRow('Max TDP Heat Dissipation', `${a.maxTdpWatts} W`, `${b.maxTdpWatts} W`, a.maxTdpWatts > b.maxTdpWatts ? 'a-better' : b.maxTdpWatts > a.maxTdpWatts ? 'b-better' : 'same')}
          {renderRow('Supported Sockets', a.supportedSockets.join(', '), b.supportedSockets.join(', '))}
        </>
      );
    }

    return null;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#0a0a0a] text-white w-full max-w-4xl rounded-2xl shadow-2xl border border-white/10 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 bg-black/60 border-b border-white/10 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold uppercase tracking-wider">
                Side-by-Side Comparison: {productA.category.toUpperCase()}
              </h2>
              <p className="text-xs text-white/50 font-light">
                Compare specs, pricing difference, and compatibility features
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/40 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* Comparison Cards Header */}
          <div className="grid grid-cols-2 gap-4">
            {/* Product A Card */}
            <div
              className={`p-4 rounded-xl border flex flex-col justify-between space-y-4 ${
                isASelected
                  ? 'bg-emerald-500/10 border-emerald-500/50 ring-1 ring-emerald-500/30'
                  : 'bg-white/[0.02] border-white/10'
              }`}
            >
              <div className="flex gap-4 items-start">
                <div className="w-20 h-20 bg-black/40 rounded-lg p-2 border border-white/10 shrink-0 flex items-center justify-center">
                  <img
                    src={productA.imageUrl}
                    alt={productA.name}
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div className="space-y-1">
                  <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-black/60 text-emerald-400 rounded border border-white/10">
                    {productA.brand}
                  </span>
                  <h3 className="font-bold text-sm text-white leading-snug line-clamp-2">
                    {productA.name}
                  </h3>
                  <div className="text-lg font-bold font-mono text-emerald-400">
                    ${productA.price}
                  </div>
                </div>
              </div>

              <button
                onClick={() => onSelectProduct(productA)}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  isASelected
                    ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20'
                    : 'border border-white/20 hover:border-emerald-500/50 hover:bg-white/10 text-white'
                }`}
              >
                {isASelected ? (
                  <>
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>In Your Build</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>Select For Build</span>
                  </>
                )}
              </button>
            </div>

            {/* Product B Card */}
            <div
              className={`p-4 rounded-xl border flex flex-col justify-between space-y-4 ${
                isBSelected
                  ? 'bg-emerald-500/10 border-emerald-500/50 ring-1 ring-emerald-500/30'
                  : 'bg-white/[0.02] border-white/10'
              }`}
            >
              <div className="flex gap-4 items-start">
                <div className="w-20 h-20 bg-black/40 rounded-lg p-2 border border-white/10 shrink-0 flex items-center justify-center">
                  <img
                    src={productB.imageUrl}
                    alt={productB.name}
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div className="space-y-1">
                  <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-black/60 text-emerald-400 rounded border border-white/10">
                    {productB.brand}
                  </span>
                  <h3 className="font-bold text-sm text-white leading-snug line-clamp-2">
                    {productB.name}
                  </h3>
                  <div className="text-lg font-bold font-mono text-emerald-400">
                    ${productB.price}
                  </div>
                </div>
              </div>

              <button
                onClick={() => onSelectProduct(productB)}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  isBSelected
                    ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20'
                    : 'border border-white/20 hover:border-emerald-500/50 hover:bg-white/10 text-white'
                }`}
              >
                {isBSelected ? (
                  <>
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>In Your Build</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>Select For Build</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Price Difference Summary Banner */}
          <div className="p-3.5 bg-white/[0.03] border border-white/10 rounded-xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400 fill-emerald-400 shrink-0" />
              <span className="text-white/80 font-light">
                {priceDiff === 0 ? (
                  <span>Both components have the exact same price (${productA.price}).</span>
                ) : priceDiff < 0 ? (
                  <span>
                    <strong className="text-emerald-400 font-semibold">{productA.name}</strong> is{' '}
                    <strong className="text-emerald-400 font-mono font-semibold">${priceDiffAbs} cheaper</strong> than {productB.name}.
                  </span>
                ) : (
                  <span>
                    <strong className="text-emerald-400 font-semibold">{productB.name}</strong> is{' '}
                    <strong className="text-emerald-400 font-mono font-semibold">${priceDiffAbs} cheaper</strong> than {productA.name}.
                  </span>
                )}
              </span>
            </div>
          </div>

          {/* Detailed Spec Comparison Table */}
          <div className="border border-white/10 rounded-xl overflow-x-auto bg-black/40 max-w-full">
            <table className="w-full text-left min-w-[500px]">
              <thead className="bg-white/5 border-b border-white/10 text-white/50 text-[10px] font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-3 w-1/3">Specification</th>
                  <th className="p-3 w-1/3 text-white">{productA.brand} Model</th>
                  <th className="p-3 w-1/3 text-white">{productB.brand} Model</th>
                </tr>
              </thead>
              <tbody>
                {renderRow('Price', `$${productA.price}`, `$${productB.price}`, productA.price < productB.price ? 'a-better' : productB.price < productA.price ? 'b-better' : 'same')}
                {renderRow('Brand', productA.brand, productB.brand, productA.brand !== productB.brand ? 'different' : 'same')}
                {renderCategorySpecs()}
                {renderRow('Description / Notes', productA.description, productB.description)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
