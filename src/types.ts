export type CategoryType =
  | 'cpu'
  | 'motherboard'
  | 'ram'
  | 'gpu'
  | 'storage'
  | 'psu'
  | 'case'
  | 'cooler';

export interface BaseProduct {
  id: string;
  sku?: string;
  name: string;
  brand: string;
  price: number;
  imageUrl: string;
  description: string;
  lastUpdated: string;
  estimated?: boolean;
  stockStatus?: 'In Stock' | 'Low Stock' | 'Backorder';
}

export interface CpuProduct extends BaseProduct {
  category: 'cpu';
  socket: string;
  cores: number;
  threads: number;
  baseClockGhz: number;
  boostClockGhz: number;
  tdpWatts: number;
  integratedGraphics: boolean;
}

export interface MotherboardProduct extends BaseProduct {
  category: 'motherboard';
  socket: string;
  chipset: string;
  formFactor: 'ATX' | 'mATX' | 'ITX';
  ramType: 'DDR4' | 'DDR5';
  maxRamSlots: number;
  maxRamGb: number;
  pcieVersion: '4.0' | '5.0';
  m2Slots: number;
}

export interface RamProduct extends BaseProduct {
  category: 'ram';
  ramType: 'DDR4' | 'DDR5';
  capacityGb: number;
  speedMhz: number;
  moduleCount: number;
}

export interface GpuProduct extends BaseProduct {
  category: 'gpu';
  vramGb: number;
  lengthMm: number;
  powerConnectors: string;
  recommendedPsuWattage: number;
  pcieVersion: '4.0' | '5.0';
  tdpWatts: number;
}

export interface StorageProduct extends BaseProduct {
  category: 'storage';
  storageType: 'NVMe' | 'SATA';
  capacityGb: number;
  interface: string;
  readSpeedMbps?: number;
}

export interface PsuProduct extends BaseProduct {
  category: 'psu';
  wattage: number;
  efficiencyRating: '80+ Bronze' | '80+ Gold' | '80+ Platinum' | '80+ Titanium';
  modular: boolean;
}

export interface CaseProduct extends BaseProduct {
  category: 'case';
  supportedFormFactors: ('ATX' | 'mATX' | 'ITX')[];
  maxGpuLengthMm: number;
  maxCpuCoolerHeightMm: number;
  includedFans?: number;
}

export interface CoolerProduct extends BaseProduct {
  category: 'cooler';
  coolerType: 'Air' | 'AIO Liquid 240mm' | 'AIO Liquid 360mm';
  heightOrRadiatorMm: number;
  supportedSockets: string[];
  maxTdpWatts: number;
}

export type Product =
  | CpuProduct
  | MotherboardProduct
  | RamProduct
  | GpuProduct
  | StorageProduct
  | PsuProduct
  | CaseProduct
  | CoolerProduct;

export type BuildSelection = {
  [K in CategoryType]?: Product;
};

export interface CompatibilityIssue {
  id: string;
  category: CategoryType | 'general';
  severity: 'blocker' | 'warning';
  title: string;
  description: string;
  affectedCategories: CategoryType[];
  suggestion?: string;
}

export interface CompatibilityReport {
  isCompatible: boolean;
  hasWarnings: boolean;
  issues: CompatibilityIssue[];
  metrics: {
    totalTdpWatts: number;
    estimatedSystemWattage: number;
    recommendedPsuWattage: number;
    totalPrice: number;
  };
}

export type UseCaseId =
  | 'gaming_1080p'
  | 'gaming_1440p_4k'
  | 'video_editing'
  | 'streaming'
  | 'rendering_3d'
  | 'music_production'
  | 'graphic_design'
  | 'programming'
  | 'data_science'
  | 'virtualization'
  | 'general_use'
  | 'student'
  | 'htpc'
  | 'emulation'
  | 'compact_silent';

export interface AiBuildPreferences {
  budget: number;
  primaryUseCases: string[];
  useCase?: string;
  brandPreference?: 'amd' | 'intel' | 'nvidia' | 'any';
  formFactorPreference?: 'ATX' | 'mATX' | 'ITX' | 'any';
}

export interface SavedBuild {
  id: string;
  title: string;
  createdAt: string;
  targetBudget?: number;
  primaryUseCases?: string[];
  useCase?: string;
  selections: Partial<Record<CategoryType, string>>; // category -> productId
  totalCost: number;
  compatibilityStatus: 'ok' | 'warning' | 'error';
}

export interface PriceAlert {
  id: string;
  productId: string;
  productName: string;
  category: CategoryType;
  initialPrice: number;
  targetPrice: number;
  currentPrice: number;
  triggered: boolean;
  createdAt: string;
  triggeredAt?: string;
}

export interface PriceHistoryPoint {
  date: string;
  price: number;
  source: 'logged' | 'baseline';
}

export interface BuyhatkeStats {
  allTimeLow: number;
  allTimeHigh: number;
  average90d: number;
  deltaFromAvgPct: number;
  buyScore: number;
  verdict: 'BUY_NOW' | 'FAIR_PRICE' | 'WAIT';
  verdictSummary: string;
}

export interface MarketplaceOffer {
  id: string;
  store: 'Amazon' | 'Flipkart' | 'Newegg';
  title: string;
  detail: string;
  badge: string;
}

export interface LivePriceData {
  productId: string;
  productName: string;
  bestPrice: number;
  trustedSourcesOnly?: boolean;
  retailers: {
    name: string;
    price: number;
    inStock: boolean;
    url: string;
    shipping: string;
    trustBadge?: string;
    isBestDeal?: boolean;
    savingsVsMax?: number;
  }[];
  priceHistory?: PriceHistoryPoint[];
  stats?: BuyhatkeStats;
  offers?: MarketplaceOffer[];
  lastChecked: string;
  catalogLastUpdated?: string;
  isEstimated?: boolean;
}

export interface PricingMeta {
  usdToInrRate: number;
  fxSource: string;
  fxUpdatedAt: string;
  catalogUpdatedAt: string;
  catalogCount: number;
  priceSyncSource: string;
  priceSyncEnabled: boolean;
  lastAutoRunAt?: string;
  lastUpdatedSkuCount?: number;
  lastRejectedSkuCount?: number;
}

export interface ProactiveSoftSuggestion {
  id: string;
  type: 'bottleneck' | 'ram_channel' | 'ram_capacity' | 'vram' | 'storage' | 'psu_buffer';
  title: string;
  description: string;
  impact: 'low' | 'medium' | 'high';
  recommendation: string;
  affectedCategories: CategoryType[];
}

export interface UpgradePathStep {
  timeline: string;
  category: CategoryType;
  currentPart: string;
  suggestedUpgrade: string;
  estimatedCost: number;
  performanceGainPercent: number;
  valueRating: 'High' | 'Very High' | 'Moderate';
  rationale: string;
}

export interface UpgradePathReport {
  primaryTarget: string;
  overview: string;
  steps: UpgradePathStep[];
}

export type ExplanationTone = 'beginner' | 'enthusiast';

export interface FutureProofResult {
  score: number; // 0 to 100
  estimatedYears: number; // e.g. 1.0 to 5.5
  limitingComponent: CategoryType;
  limitingComponentName: string;
  limitingComponentReason: string;
  suggestedUpgrade: string;
  explanation: string; // 1 sentence explanation
}

export interface CommunityBuild {
  id: string;
  title: string;
  authorName: string;
  createdAt: string;
  targetBudget?: number;
  totalPrice: number;
  primaryUseCases: string[];
  selections: BuildSelection;
  tone?: ExplanationTone;
  futureProofScore?: number;
  estimatedYears?: number;
  notes?: string;
}

export interface ChatSuggestedAction {
  type: 'apply_part' | 'auto_complete' | 'open_compat' | 'open_stress' | 'open_ai_generator';
  label: string;
  productId?: string;
  product?: Product;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  confidenceTag?: 'fact' | 'recommendation' | 'analysis';
  relatedParts?: string[];
  suggestedActions?: ChatSuggestedAction[];
}

