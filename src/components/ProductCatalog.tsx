import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  X,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ChevronDown,
  Check,
  ShieldCheck,
  LayoutGrid,
  Table2,
  Plus,
  ExternalLink,
} from 'lucide-react';
import { BuildSelection, CategoryType, PriceAlert, Product } from '../types';
import { ProductCard } from './ProductCard';
import { CompareModal } from './CompareModal';
import { validateBuildCompatibility } from '../utils/compatibilityEngine';
import { CurrencyCode, formatPrice } from '../utils/currency';

interface CustomSelectOption<T> {
  value: T;
  label: string;
}

interface CustomSelectProps<T> {
  value: T;
  options: CustomSelectOption<T>[];
  onChange: (val: T) => void;
  prefixLabel?: string;
  icon?: React.ReactNode;
  widthClass?: string;
}

function CustomSelect<T extends string | number>({
  value,
  options,
  onChange,
  prefixLabel,
  icon,
  widthClass = 'w-44',
}: CustomSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((o) => o.value === value) || options[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 bg-white/5 light:bg-slate-100 hover:bg-white/10 light:hover:bg-slate-200 border border-white/10 light:border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-white light:text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 transition-all cursor-pointer select-none"
      >
        {icon}
        {prefixLabel && <span className="text-white/40 light:text-slate-500 text-[11px]">{prefixLabel}</span>}
        <span className="font-mono">{selectedOption?.label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-white/50 light:text-slate-500 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-emerald-400' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          className={`absolute right-0 top-full mt-1.5 ${widthClass} bg-[#0b0b0e] light:bg-white border border-white/15 light:border-slate-200 rounded-xl shadow-2xl z-30 py-1 text-xs text-white light:text-slate-900 backdrop-blur-xl ring-1 ring-black/80 light:ring-slate-900/10 animate-fade-in overflow-hidden`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-500/15 text-emerald-400 light:text-emerald-700 font-bold border-l-2 border-emerald-400'
                    : 'text-white/80 light:text-slate-700 hover:bg-white/10 light:hover:bg-slate-100 hover:text-white light:hover:text-slate-900 font-medium'
                }`}
              >
                <span>{opt.label}</span>
                {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 ml-2" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface ProductCatalogProps {
  category: CategoryType;
  products: Product[];
  alerts?: PriceAlert[];
  selectedProduct?: Product;
  activeSelections?: BuildSelection;
  currency?: CurrencyCode;
  onSelectProduct: (product: Product) => void;
  onOpenLivePrice: (productId: string) => void;
  onOpenPriceAlert?: (product: Product) => void;
}

export const ProductCatalog: React.FC<ProductCatalogProps> = ({
  category,
  products,
  alerts = [],
  selectedProduct,
  activeSelections = {},
  currency = 'INR',
  onSelectProduct,
  onOpenLivePrice,
  onOpenPriceAlert,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [selectedSocket, setSelectedSocket] = useState('all');
  const [selectedRamType, setSelectedRamType] = useState('all');
  const [selectedFormFactor, setSelectedFormFactor] = useState('all');
  const catalogMaxPrice = useMemo(() => {
    const highest = products.reduce((max, p) => Math.max(max, Number(p.price) || 0), 0);
    return Math.max(2000, Math.ceil(highest / 100) * 100);
  }, [products]);

  const [maxPrice, setMaxPrice] = useState<number>(catalogMaxPrice);

  useEffect(() => {
    setMaxPrice(catalogMaxPrice);
  }, [category, catalogMaxPrice]);
  const [compatibleOnly, setCompatibleOnly] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [sortBy, setSortBy] = useState<
    'popular' | 'price-asc' | 'price-desc' | 'name-asc' | 'brand-asc'
  >('popular');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(12);

  // Compare feature state
  const [compareList, setCompareList] = useState<Product[]>([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  // Reset comparison list and stale category-specific filters when switching categories
  useEffect(() => {
    setCompareList([]);
    setIsCompareModalOpen(false);
    setSearchQuery('');
    setSelectedBrand('all');
    setSelectedSocket('all');
    setSelectedRamType('all');
    setSelectedFormFactor('all');
  }, [category]);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    category,
    searchQuery,
    selectedBrand,
    selectedSocket,
    selectedRamType,
    selectedFormFactor,
    maxPrice,
    sortBy,
    compatibleOnly,
  ]);

  const handleToggleCompare = (product: Product) => {
    setCompareList((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) {
        return prev.filter((p) => p.id !== product.id);
      }
      if (prev.length < 4) {
        return [...prev, product];
      }
      return [...prev.slice(1), product];
    });
  };

  // Extract unique filter options dynamically from current category products
  const brands = useMemo(() => {
    const set = new Set(products.map((p) => p.brand));
    return ['all', ...Array.from(set).sort()];
  }, [products]);

  const sockets = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if ('socket' in p && p.socket) set.add(p.socket);
    });
    return ['all', ...Array.from(set).sort()];
  }, [products]);

  const ramTypes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if ('ramType' in p && p.ramType) set.add(p.ramType);
    });
    return ['all', ...Array.from(set).sort()];
  }, [products]);

  const formFactors = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if ('formFactor' in p && p.formFactor) set.add(p.formFactor);
      if ('supportedFormFactors' in p && Array.isArray(p.supportedFormFactors)) {
        p.supportedFormFactors.forEach((f) => set.add(f));
      }
    });
    return ['all', ...Array.from(set).sort()];
  }, [products]);

  const hasOtherSelections = useMemo(() => {
    return Object.entries(activeSelections).some(([cat, val]) => cat !== category && !!val);
  }, [activeSelections, category]);

  const compatibilityStatusMap = useMemo(() => {
    const map = new Map<string, { compatible: boolean; reason?: string }>();
    if (!hasOtherSelections) {
      products.forEach((p) => map.set(p.id, { compatible: true }));
      return map;
    }
    products.forEach((p) => {
      const candidateBuild: BuildSelection = {
        ...activeSelections,
        [p.category]: p,
      };
      const report = validateBuildCompatibility(candidateBuild);
      // Only mark this part incompatible if IT participates in a blocker issue
      const blocker = report.issues.find(
        (i) => i.severity === 'blocker' && i.affectedCategories.includes(p.category)
      );
      map.set(p.id, { compatible: !blocker, reason: blocker?.title });
    });
    return map;
  }, [products, activeSelections, hasOtherSelections]);

  const hiddenByCompatCount = useMemo(() => {
    if (!compatibleOnly || !hasOtherSelections) return 0;
    return products.filter((p) => compatibilityStatusMap.get(p.id)?.compatible === false).length;
  }, [products, compatibilityStatusMap, compatibleOnly, hasOtherSelections]);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (compatibleOnly && hasOtherSelections && compatibilityStatusMap.get(p.id)?.compatible === false) {
          return false;
        }

        // Search
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          const matchName = p.name.toLowerCase().includes(q);
          const matchBrand = p.brand.toLowerCase().includes(q);
          const matchDesc = p.description.toLowerCase().includes(q);
          const matchSocket = 'socket' in p && p.socket.toLowerCase().includes(q);
          if (!matchName && !matchBrand && !matchDesc && !matchSocket) return false;
        }

        // Brand
        if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false;

        // Socket
        if (selectedSocket !== 'all' && 'socket' in p && p.socket !== selectedSocket) return false;

        // RAM Type
        if (selectedRamType !== 'all' && 'ramType' in p && p.ramType !== selectedRamType) return false;

        // Form Factor
        if (selectedFormFactor !== 'all') {
          if ('formFactor' in p && p.formFactor !== selectedFormFactor) return false;
          if ('supportedFormFactors' in p && !p.supportedFormFactors.includes(selectedFormFactor as any))
            return false;
        }

        // Max Price
        if (p.price > maxPrice) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
        if (sortBy === 'brand-asc') return a.brand.localeCompare(b.brand);
        return 0; // default / recommended order
      });
  }, [
    products,
    searchQuery,
    selectedBrand,
    selectedSocket,
    selectedRamType,
    selectedFormFactor,
    maxPrice,
    sortBy,
    compatibleOnly,
    hasOtherSelections,
    compatibilityStatusMap,
  ]);

  // Pagination calculation
  const totalItems = filteredProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginatedProducts = useMemo(() => {
    if (pageSize === 0) return filteredProducts; // Show all
    const startIndex = (validCurrentPage - 1) * pageSize;
    return filteredProducts.slice(startIndex, startIndex + pageSize);
  }, [filteredProducts, validCurrentPage, pageSize]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedBrand('all');
    setSelectedSocket('all');
    setSelectedRamType('all');
    setSelectedFormFactor('all');
    setMaxPrice(catalogMaxPrice);
    setCompatibleOnly(false);
    setSortBy('popular');
    setCurrentPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Search & Toolbar Header */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6 studio-surface p-4 rounded-2xl">
        {/* Search Bar */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40 light:text-slate-400" />
          <input
            type="text"
            placeholder={`Search ${category.toUpperCase()} catalog by name, brand, socket, spec...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white/5 light:bg-slate-100 border border-white/10 light:border-slate-200 rounded-xl text-xs font-medium text-white light:text-slate-900 placeholder-white/40 light:placeholder-slate-400 focus:outline-none focus:border-emerald-500/50 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filters, Sorting & Page Size Controls */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <button
            type="button"
            onClick={() => setCompatibleOnly(!compatibleOnly)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              compatibleOnly
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-white/5 border-white/10 text-white/60 hover:text-white'
            }`}
            title="Filter out parts incompatible with your current build"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Compat Filter</span>
          </button>

          <div className="flex items-center p-0.5 rounded-xl bg-white/5 border border-white/10">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                viewMode === 'grid' ? 'bg-emerald-500 text-black' : 'text-white/50 hover:text-white'
              }`}
              title="Card Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                viewMode === 'table' ? 'bg-emerald-500 text-black' : 'text-white/50 hover:text-white'
              }`}
              title="Dense Spec Table View"
            >
              <Table2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={() => setShowFiltersMobile(!showFiltersMobile)}
            className="flex items-center gap-1.5 px-3 py-2 bg-white/5 light:bg-slate-100 hover:bg-white/10 light:hover:bg-slate-200 text-white light:text-slate-900 rounded-xl text-xs font-semibold border border-white/10 light:border-slate-200 transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-600" />
            <span>Filters</span>
          </button>

          <CustomSelect
            value={sortBy}
            options={[
              { value: 'popular', label: 'Recommended' },
              { value: 'price-asc', label: 'Price: Low to High' },
              { value: 'price-desc', label: 'Price: High to Low' },
              { value: 'name-asc', label: 'Name: A to Z' },
              { value: 'brand-asc', label: 'Brand: A to Z' },
            ]}
            onChange={(val) => setSortBy(val as any)}
            icon={<ArrowUpDown className="w-3.5 h-3.5 text-white/40" />}
            widthClass="w-48"
          />

          <CustomSelect
            value={pageSize}
            options={[
              { value: 12, label: '12 / page' },
              { value: 24, label: '24 / page' },
              { value: 48, label: '48 / page' },
              { value: 0, label: 'Show All' },
            ]}
            onChange={(val) => {
              setPageSize(Number(val));
              setCurrentPage(1);
            }}
            prefixLabel="Show:"
            widthClass="w-36"
          />
        </div>
      </div>

      {/* Catalog Counter Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/50 light:text-slate-500 mb-4 px-1">
        <div className="flex flex-wrap items-center gap-2">
          <span>
            Showing{' '}
            <span className="text-emerald-400 light:text-emerald-600 font-bold font-mono">
              {totalItems === 0
                ? 0
                : (validCurrentPage - 1) * (pageSize || totalItems) + 1}
            </span>{' '}
            -{' '}
            <span className="text-emerald-400 light:text-emerald-600 font-bold font-mono">
              {pageSize === 0 ? totalItems : Math.min(validCurrentPage * pageSize, totalItems)}
            </span>{' '}
            of <span className="text-white light:text-slate-900 font-bold font-mono">{totalItems}</span> matching parts ({products.length} total in category)
          </span>
          {hiddenByCompatCount > 0 && (
            <button
              type="button"
              onClick={() => setCompatibleOnly(false)}
              className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono hover:bg-emerald-500/20 cursor-pointer"
            >
              {hiddenByCompatCount} incompatible hidden · Show all
            </button>
          )}
        </div>

        {totalPages > 1 && pageSize > 0 && (
          <div className="flex items-center gap-1 text-xs">
            <span>Page <strong className="text-white font-mono">{validCurrentPage}</strong> of <strong className="text-white font-mono">{totalPages}</strong></span>
          </div>
        )}
      </div>

      {/* Filter Bar (Collapsible / Responsive) */}
      {showFiltersMobile && (
        <div className="bg-[#0a0a0a] border border-white/10 rounded-2xl p-4 mb-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 text-xs animate-fade-in">
          {/* Brand Filter */}
          <div>
            <label className="block font-semibold text-white/60 mb-1">Brand</label>
            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg p-2 font-medium text-white focus:outline-none focus:border-emerald-500/50"
            >
              {brands.map((b) => (
                <option key={b} value={b} className="bg-[#0a0a0a] text-white">
                  {b === 'all' ? 'All Brands' : b}
                </option>
              ))}
            </select>
          </div>

          {/* Socket Filter */}
          {sockets.length > 1 && (
            <div>
              <label className="block font-semibold text-white/60 mb-1">Socket</label>
              <select
                value={selectedSocket}
                onChange={(e) => setSelectedSocket(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg p-2 font-medium text-white focus:outline-none focus:border-emerald-500/50"
              >
                {sockets.map((s) => (
                  <option key={s} value={s} className="bg-[#0a0a0a] text-white">
                    {s === 'all' ? 'All Sockets' : s}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* RAM Type Filter */}
          {ramTypes.length > 1 && (
            <div>
              <label className="block font-semibold text-white/60 mb-1">RAM Generation</label>
              <select
                value={selectedRamType}
                onChange={(e) => setSelectedRamType(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg p-2 font-medium text-white focus:outline-none focus:border-emerald-500/50"
              >
                {ramTypes.map((r) => (
                  <option key={r} value={r} className="bg-[#0a0a0a] text-white">
                    {r === 'all' ? 'All Memory Types' : r}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Form Factor Filter */}
          {formFactors.length > 1 && (
            <div>
              <label className="block font-semibold text-white/60 mb-1">Form Factor</label>
              <select
                value={selectedFormFactor}
                onChange={(e) => setSelectedFormFactor(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg p-2 font-medium text-white focus:outline-none focus:border-emerald-500/50"
              >
                {formFactors.map((f) => (
                  <option key={f} value={f} className="bg-[#0a0a0a] text-white">
                    {f === 'all' ? 'All Form Factors' : f}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Max Price Filter */}
          <div>
            <div className="flex justify-between font-semibold text-white/60 mb-1">
              <span>Max Price</span>
              <span className="text-emerald-400 font-mono">{formatPrice(maxPrice, currency)}</span>
            </div>
            <input
              type="range"
              min={30}
              max={catalogMaxPrice}
              step={10}
              value={Math.min(maxPrice, catalogMaxPrice)}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer"
            />
          </div>

          <div className="sm:col-span-2 md:col-span-5 flex justify-end pt-2 border-t border-white/10">
            <button
              onClick={resetFilters}
              className="text-xs text-emerald-400 font-semibold hover:underline cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        </div>
      )}

      {/* Always-visible Selected Component Card for Current Category */}
      {selectedProduct && (
        <div className="mb-5 p-3.5 rounded-sm bg-[#121215] light:bg-white border border-[#10B981]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={selectedProduct.imageUrl}
              alt={selectedProduct.name}
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/images/parts/case-1.webp';
              }}
              className="w-16 h-11 rounded-sm object-contain bg-white p-1 border border-[#F4F4F5]/14 shrink-0"
            />
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#10B981] font-semibold">
                Selected {category.toUpperCase()} in Your Build
              </div>
              <div className="text-sm font-semibold text-[#F4F4F5] light:text-[#09090B] truncate">
                {selectedProduct.name}
              </div>
              <div className="text-[11px] font-mono text-[#F4F4F5]/60 light:text-[#09090B]/60">
                {selectedProduct.brand} · {formatPrice(selectedProduct.price, currency)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenLivePrice(selectedProduct.id)}
              className="px-3 py-1.5 rounded-sm border border-[#10B981]/35 bg-[#10B981]/10 hover:bg-[#10B981]/20 text-[#10B981] font-mono text-[11px] font-semibold cursor-pointer flex items-center gap-1"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Prices &amp; History</span>
            </button>
            <button
              type="button"
              onClick={() => handleToggleCompare(selectedProduct)}
              className="px-3 py-1.5 rounded-sm border border-[#F4F4F5]/15 light:border-[#09090B]/15 hover:border-[#F4F4F5]/30 text-[#F4F4F5] light:text-[#09090B] font-mono text-[11px] cursor-pointer flex items-center gap-1"
            >
              <ArrowLeftRight className="w-3 h-3" />
              <span>Compare</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectProduct(selectedProduct)}
              className="px-3 py-1.5 rounded-sm border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 light:text-rose-700 font-mono text-[11px] cursor-pointer flex items-center gap-1"
            >
              <X className="w-3 h-3" />
              <span>Remove</span>
            </button>
          </div>
        </div>
      )}

      {/* Catalog Grid or Dense Spec Table */}
      {paginatedProducts.length > 0 ? (
        viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 pb-12 w-full min-w-0">
            {paginatedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                currency={currency}
                isSelected={selectedProduct?.id === product.id}
                isComparing={compareList.some((p) => p.id === product.id)}
                hasPriceAlert={alerts.some((a) => a.productId === product.id)}
                incompatibilityReason={compatibilityStatusMap.get(product.id)?.reason}
                onToggleCompare={handleToggleCompare}
                onOpenPriceAlert={onOpenPriceAlert}
                onSelectProduct={onSelectProduct}
                onOpenLivePrice={onOpenLivePrice}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl studio-surface overflow-x-auto mb-12">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/[0.04] light:bg-slate-100 border-b border-white/10 light:border-slate-200 text-[10px] font-mono uppercase tracking-wider text-white/50 light:text-slate-600">
                <tr>
                  <th className="py-3 px-4">Part</th>
                  <th className="py-3 px-3">Brand</th>
                  <th className="py-3 px-3">Key Specs</th>
                  <th className="py-3 px-3">Stock</th>
                  <th className="py-3 px-3 text-right">Price</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {paginatedProducts.map((product) => {
                  const isSelected = selectedProduct?.id === product.id;
                  const isComparing = compareList.some((p) => p.id === product.id);
                  const specBits = [
                    'socket' in product ? product.socket : null,
                    'cores' in product ? `${product.cores}C/${product.threads}T` : null,
                    'ramType' in product ? product.ramType : null,
                    'vramGb' in product ? `${product.vramGb}GB VRAM` : null,
                    'capacityGb' in product
                      ? product.capacityGb >= 1000
                        ? `${product.capacityGb / 1000}TB`
                        : `${product.capacityGb}GB`
                      : null,
                    'wattage' in product ? `${product.wattage}W ${product.efficiencyRating}` : null,
                    'formFactor' in product ? product.formFactor : null,
                  ]
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <tr
                      key={product.id}
                      className={`hover:bg-white/[0.03] transition-colors ${
                        isSelected ? 'bg-emerald-500/10' : ''
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-14 h-9 rounded-lg object-contain bg-white p-0.5 border border-white/15 shrink-0"
                          />
                          <span className="font-semibold text-white light:text-slate-900">{product.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-white/75 light:text-slate-700">{product.brand}</td>
                      <td className="py-3 px-3 font-mono text-white/60 light:text-slate-500">{specBits || '—'}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/15 text-emerald-300 light:text-emerald-700 border border-emerald-500/30">
                          {product.stockStatus}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-white light:text-slate-900">
                        {formatPrice(product.price, currency)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleCompare(product)}
                            className={`p-1.5 rounded-lg border text-xs cursor-pointer ${
                              isComparing
                                ? 'bg-emerald-500 text-black border-emerald-400'
                                : 'bg-white/5 border-white/10 text-white/70 hover:text-white'
                            }`}
                            title="Compare"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenLivePrice(product.id)}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-sky-400 cursor-pointer"
                            title="Stores"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectProduct(product)}
                            className={`px-3 py-1.5 rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-500 text-black'
                                : 'bg-white/10 hover:bg-emerald-500 hover:text-black text-white'
                            }`}
                          >
                            {isSelected ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                            <span>{isSelected ? 'Selected' : 'Add'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="text-center py-16 bg-[#080808] light:bg-white rounded-2xl border border-white/10 light:border-slate-200 p-8 space-y-3">
          <p className="text-white/75 light:text-slate-800 font-medium text-sm">
            {hiddenByCompatCount > 0
              ? `All ${hiddenByCompatCount} parts in this category are hidden by the compatibility filter.`
              : 'No products found matching your filter criteria.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {hiddenByCompatCount > 0 && (
              <button
                type="button"
                onClick={() => setCompatibleOnly(false)}
                className="px-4 py-2 bg-emerald-500 text-black font-bold text-xs rounded-xl hover:bg-emerald-400 transition-colors cursor-pointer"
              >
                Show All {products.length} Parts
              </button>
            )}
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 light:text-emerald-700 font-semibold text-xs rounded-xl hover:bg-emerald-500/20 transition-colors cursor-pointer"
            >
              Clear All Filters
            </button>
          </div>
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && pageSize > 0 && (
        <div className="flex items-center justify-between bg-[#080808] border border-white/10 rounded-2xl p-4 mb-20 text-xs text-white/80">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={validCurrentPage === 1}
              className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl disabled:opacity-30 disabled:hover:bg-white/5 cursor-pointer disabled:cursor-not-allowed"
              title="First Page"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={validCurrentPage === 1}
              className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl disabled:opacity-30 disabled:hover:bg-white/5 cursor-pointer disabled:cursor-not-allowed flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline font-semibold">Previous</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto max-w-[50vw]">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
              // Show pages around current
              if (
                pageNum === 1 ||
                pageNum === totalPages ||
                (pageNum >= validCurrentPage - 1 && pageNum <= validCurrentPage + 1)
              ) {
                return (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-8 h-8 rounded-xl font-bold font-mono flex items-center justify-center transition-colors cursor-pointer ${
                      pageNum === validCurrentPage
                        ? 'bg-emerald-500 text-black shadow-md'
                        : 'bg-white/5 hover:bg-white/10 text-white border border-white/10'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              } else if (
                (pageNum === 2 && validCurrentPage > 3) ||
                (pageNum === totalPages - 1 && validCurrentPage < totalPages - 2)
              ) {
                return <span key={pageNum} className="text-white/30 px-1 font-mono">..</span>;
              }
              return null;
            })}
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={validCurrentPage === totalPages}
              className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl disabled:opacity-30 disabled:hover:bg-white/5 cursor-pointer disabled:cursor-not-allowed flex items-center gap-1"
            >
              <span className="hidden sm:inline font-semibold">Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={validCurrentPage === totalPages}
              className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl disabled:opacity-30 disabled:hover:bg-white/5 cursor-pointer disabled:cursor-not-allowed"
              title="Last Page"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Floating Sticky Compare Drawer/Bar */}
      {compareList.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#0b0d14]/95 light:bg-white/95 backdrop-blur-md border border-emerald-500/40 shadow-2xl rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 w-[94%] max-w-4xl animate-fade-in ring-1 ring-emerald-500/20">
          <div className="flex items-center gap-3 overflow-x-auto max-w-full">
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <ArrowLeftRight className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <div className="font-bold text-white light:text-slate-900 uppercase tracking-wider">
                  Compare ({compareList.length}/4)
                </div>
                <div className="text-[11px] text-white/50 light:text-slate-500 font-light">
                  {compareList.length === 1
                    ? 'Select 1–3 more parts to compare'
                    : `${compareList.length} parts ready to compare`}
                </div>
              </div>
            </div>

            {/* Selected Thumbnails */}
            <div className="flex items-center gap-2 pl-2 border-l border-white/10 light:border-slate-200">
              {compareList.map((item) => (
                <div
                  key={item.id}
                  className="relative group bg-black/60 light:bg-slate-100 border border-white/10 light:border-slate-200 rounded-lg p-1.5 flex items-center gap-2 shrink-0 pr-2.5"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 object-contain bg-white rounded p-0.5"
                  />
                  <span className="text-[11px] font-semibold text-white light:text-slate-800 max-w-[110px] truncate">
                    {item.name}
                  </span>
                  <button
                    onClick={() => handleToggleCompare(item)}
                    className="p-0.5 text-white/40 light:text-slate-500 hover:text-rose-400 rounded transition-colors cursor-pointer"
                    title="Remove item"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            {compareList.length >= 2 ? (
              <button
                onClick={() => setIsCompareModalOpen(true)}
                className="flex-1 sm:flex-initial px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Compare ({compareList.length})</span>
              </button>
            ) : (
              <button
                onClick={() => setIsCompareModalOpen(true)}
                className="flex-1 sm:flex-initial px-4 py-2 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 light:text-emerald-700 border border-emerald-500/35 font-bold text-xs uppercase tracking-wider rounded-xl cursor-pointer"
              >
                + Pick 2nd Part
              </button>
            )}

            <button
              onClick={() => setCompareList([])}
              className="px-3 py-2 text-white/45 light:text-slate-500 hover:text-white light:hover:text-slate-900 rounded-xl transition-colors cursor-pointer text-xs font-medium"
              title="Clear comparison list"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      <CompareModal
        isOpen={isCompareModalOpen}
        onClose={() => setIsCompareModalOpen(false)}
        products={compareList}
        categoryProducts={products}
        activeSelections={activeSelections}
        currency={currency}
        selectedProductInBuild={selectedProduct}
        onSelectProduct={onSelectProduct}
        onAddProductToCompare={(p) =>
          setCompareList((prev) => (prev.some((item) => item.id === p.id) || prev.length >= 4 ? prev : [...prev, p]))
        }
        onRemoveProductFromCompare={(id) =>
          setCompareList((prev) => prev.filter((item) => item.id !== id))
        }
        onOpenLivePrice={onOpenLivePrice}
      />
    </div>
  );
};
