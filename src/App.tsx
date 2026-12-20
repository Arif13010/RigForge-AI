import React, { useEffect, useState, useMemo } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import {
  BuildSelection,
  CategoryType,
  CompatibilityReport,
  ExplanationTone,
  PriceAlert,
  PricingMeta,
  Product,
} from './types';
import { validateBuildCompatibility } from './utils/compatibilityEngine';
import { autoCompleteRemainingBuild } from './utils/autoCompleteBuild';
import { CurrencyCode, formatPrice, setLiveUsdToInrRate } from './utils/currency';
import { INITIAL_PRODUCTS } from './data/seedCatalog';
import { StarterBuildGuide } from './data/starterBuilds';
import { Header, WorkspaceView } from './components/Header';
import { LandingPage } from './components/LandingPage';
import { SystemBuilderView } from './components/SystemBuilderView';
import { CategoryTabs } from './components/CategoryTabs';
import { ProductCatalog } from './components/ProductCatalog';
import { LiveBuildSummary } from './components/LiveBuildSummary';
import { AiRecommendModal } from './components/AiRecommendModal';
import { LivePriceModal } from './components/LivePriceModal';
import { CompatibilityReportModal } from './components/CompatibilityReportModal';
import { AiExplanationPanel } from './components/AiExplanationPanel';
import { AdminPanelModal } from './components/AdminPanelModal';
import { SavedBuildsModal } from './components/SavedBuildsModal';
import { ExportBuildModal } from './components/ExportBuildModal';
import { PriceAlertModal } from './components/PriceAlertModal';
import { PriceDropToast } from './components/PriceDropToast';
import { PersistentAiChat } from './components/PersistentAiChat';
import { CommunityGalleryModal } from './components/CommunityGalleryModal';
import { PublishBuildModal } from './components/PublishBuildModal';
import { FaqModal } from './components/FaqModal';
import { StressTestModal } from './components/StressTestModal';
import { PrePurchaseCheckpointModal } from './components/PrePurchaseCheckpointModal';
import { Footer } from './components/Footer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BuildCompareModal, BuildSnapshot } from './components/BuildCompareModal';

const CORE_CATEGORIES: CategoryType[] = [
  'cpu',
  'motherboard',
  'ram',
  'gpu',
  'storage',
  'psu',
  'case',
  'cooler',
];

export default function App() {
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  // Core Workspace State
  const [activeView, setActiveView] = useState<WorkspaceView>('home');
  const [activeCategory, setActiveCategory] = useState<CategoryType>('cpu');
  const [selections, setSelections] = useState<BuildSelection>({});
  const [targetBudget, setTargetBudget] = useState<number | undefined>(undefined);
  const [primaryUseCases, setPrimaryUseCases] = useState<string[]>([]);
  const [isStateLoadedFromStorage, setIsStateLoadedFromStorage] = useState(false);

  // Currency (India INR / Global USD) & Theme
  const [chatSessionId, setChatSessionId] = useState(0);
  const [currency, setCurrency] = useState<CurrencyCode>(() => {
    try {
      return (localStorage.getItem('rigforge_currency') as CurrencyCode) || 'INR';
    } catch {
      return 'INR';
    }
  });

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return (localStorage.getItem('rigforge_theme') as 'dark' | 'light') || 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('rigforge_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const handleToggleCurrency = () => {
    setCurrency((prev) => {
      const next: CurrencyCode = prev === 'INR' ? 'USD' : 'INR';
      try {
        localStorage.setItem('rigforge_currency', next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Tone Preference State ("Beginner" vs "Enthusiast")
  const [tone, setTone] = useState<ExplanationTone>(() => {
    try {
      return (localStorage.getItem('pc_builder_explanation_tone') as ExplanationTone) || 'beginner';
    } catch {
      return 'beginner';
    }
  });

  const handleToggleTone = () => {
    setTone((prev) => {
      const next = prev === 'beginner' ? 'enthusiast' : 'beginner';
      try {
        localStorage.setItem('pc_builder_explanation_tone', next);
      } catch (e) {
        console.error(e);
      }
      return next;
    });
  };

  // Modals
  const [isAiRecommendOpen, setIsAiRecommendOpen] = useState(false);
  const [isSavedBuildsOpen, setIsSavedBuildsOpen] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [livePriceProductId, setLivePriceProductId] = useState<string | null>(null);
  const [isCompatibilityReportOpen, setIsCompatibilityReportOpen] = useState(false);
  const [isAiExplanationOpen, setIsAiExplanationOpen] = useState(false);
  const [isExportBuildOpen, setIsExportBuildOpen] = useState(false);
  const [isFaqOpen, setIsFaqOpen] = useState(false);
  const [isStressTestOpen, setIsStressTestOpen] = useState(false);
  const [isPrePurchaseCheckpointOpen, setIsPrePurchaseCheckpointOpen] = useState(false);
  const [isCommunityGalleryOpen, setIsCommunityGalleryOpen] = useState(false);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [isBuildCompareOpen, setIsBuildCompareOpen] = useState(false);
  const [pinnedSnapshotRaw, setPinnedSnapshotRaw] = useState<{
    label: string;
    savedAt: string;
    partIds: Partial<Record<CategoryType, string>>;
  } | null>(() => {
    try {
      const saved = localStorage.getItem('rigforge_pinned_build_a');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Price Alerts & Live Pricing Sync State
  const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>([]);
  const [pricingMeta, setPricingMeta] = useState<PricingMeta | null>(null);
  const [fxVersion, setFxVersion] = useState(0);
  const [activeToastAlerts, setActiveToastAlerts] = useState<PriceAlert[]>([]);
  const [isPriceAlertModalOpen, setIsPriceAlertModalOpen] = useState(false);
  const [alertTargetProduct, setAlertTargetProduct] = useState<Product | null>(null);

  const fetchPricingStatus = async () => {
    try {
      const res = await fetch('/api/pricing/status');
      if (!res.ok) return;
      const meta: PricingMeta = await res.json();
      if (meta && typeof meta.usdToInrRate === 'number') {
        setLiveUsdToInrRate(meta.usdToInrRate);
        setPricingMeta(meta);
        setFxVersion((v) => v + 1);
      }
    } catch (err) {
      console.error('Failed to load live pricing status:', err);
    }
  };

  const handleRefreshPricing = async () => {
    try {
      const res = await fetch('/api/pricing/refresh', { method: 'POST' });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.pricingMeta) {
        setLiveUsdToInrRate(data.pricingMeta.usdToInrRate);
        setPricingMeta(data.pricingMeta);
        setFxVersion((v) => v + 1);
      }
      if (Array.isArray(data?.catalog) && data.catalog.length > 0) {
        setCatalog(data.catalog);
      }
    } catch (err) {
      console.error('Failed to refresh pricing:', err);
    }
  };

  const fetchCatalog = () => {
    fetch('/api/products')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setCatalog(data);
        } else {
          setCatalog(INITIAL_PRODUCTS);
        }
        setLoadingCatalog(false);
      })
      .catch((err) => {
        console.error('Failed to load catalog from API, falling back to bundled seed catalog:', err);
        setCatalog(INITIAL_PRODUCTS);
        setLoadingCatalog(false);
      });
  };

  const fetchPriceAlerts = () => {
    fetch('/api/price-alerts')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setPriceAlerts(data);
      })
      .catch((err) => console.error('Failed to load price alerts:', err));
  };

  useEffect(() => {
    fetchCatalog();
    fetchPriceAlerts();
    fetchPricingStatus();
  }, []);

  // Restore build from ?build= permalink OR sessionStorage on mount
  useEffect(() => {
    if (loadingCatalog || catalog.length === 0) return;

    const catalogMap = new Map<string, Product>(catalog.map((p) => [p.id, p]));
    try {
      const params = new URLSearchParams(window.location.search);
      const buildParam = params.get('build');
      if (buildParam) {
        const ids = buildParam.split(',').map((s) => s.trim()).filter(Boolean);
        const sharedSelections: BuildSelection = {};
        ids.forEach((id) => {
          const prod = catalogMap.get(id);
          if (prod) sharedSelections[prod.category] = prod;
        });
        if (Object.keys(sharedSelections).length > 0) {
          setSelections(sharedSelections);
          setActiveView('builder');
          setIsStateLoadedFromStorage(true);
          return;
        }
      }

      const savedRaw = sessionStorage.getItem('pc_builder_current_build');
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw);
        if (parsed.selectionsPayload && typeof parsed.selectionsPayload === 'object') {
          const restoredSelections: BuildSelection = {};
          Object.entries(parsed.selectionsPayload).forEach(([cat, id]) => {
            const prod = catalogMap.get(id as string);
            if (prod) restoredSelections[cat as CategoryType] = prod;
          });
          setSelections(restoredSelections);
        }
        if (parsed.targetBudget !== undefined) setTargetBudget(parsed.targetBudget);
        if (Array.isArray(parsed.primaryUseCases)) setPrimaryUseCases(parsed.primaryUseCases);
        if (
          parsed.activeView === 'home' ||
          parsed.activeView === 'builder' ||
          parsed.activeView === 'catalog'
        ) {
          setActiveView(parsed.activeView);
        } else if (parsed.showLandingPage === false) {
          setActiveView('builder');
        }
      }
    } catch (err) {
      console.error('Failed to restore build state:', err);
    } finally {
      setIsStateLoadedFromStorage(true);
    }
  }, [loadingCatalog, catalog]);

  // Persist build state
  useEffect(() => {
    if (!isStateLoadedFromStorage) return;

    try {
      const selectionsPayload: Record<string, string> = {};
      (Object.entries(selections) as [CategoryType, Product | undefined][]).forEach(([cat, p]) => {
        if (p) selectionsPayload[cat] = p.id;
      });

      sessionStorage.setItem(
        'pc_builder_current_build',
        JSON.stringify({
          selectionsPayload,
          targetBudget,
          primaryUseCases,
          activeView,
        })
      );
    } catch (err) {
      console.error('Failed to persist build state:', err);
    }
  }, [selections, targetBudget, primaryUseCases, activeView, isStateLoadedFromStorage]);

  const handleSetPriceAlert = async (productId: string, targetPrice: number) => {
    try {
      const res = await fetch('/api/price-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, targetPrice }),
      });
      const data = await res.json();
      if (data.alerts) setPriceAlerts(data.alerts);
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemovePriceAlert = async (productId: string) => {
    try {
      const res = await fetch(`/api/price-alerts/${productId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.alerts) setPriceAlerts(data.alerts);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSimulatePriceDrop = async (productId?: string) => {
    try {
      const res = await fetch('/api/price-alerts/simulate-drop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      });
      const data = await res.json();
      if (data.catalog) setCatalog(data.catalog);
      if (data.alerts) setPriceAlerts(data.alerts);
      if (data.newlyTriggeredAlerts && data.newlyTriggeredAlerts.length > 0) {
        setActiveToastAlerts((prev) => {
          const newMap = new Map(prev.map((a) => [a.id, a]));
          data.newlyTriggeredAlerts.forEach((a: PriceAlert) => newMap.set(a.id, a));
          return Array.from(newMap.values());
        });
      } else if (data.alerts) {
        const triggered = data.alerts.filter((a: PriceAlert) => a.triggered);
        if (triggered.length > 0) setActiveToastAlerts(triggered);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenPriceAlertForProduct = (product: Product) => {
    setAlertTargetProduct(product);
    setIsPriceAlertModalOpen(true);
  };

  const activeSelections: BuildSelection = useMemo(() => {
    const catalogMap = new Map<string, Product>(catalog.map((p) => [p.id, p]));
    const cleaned: BuildSelection = {};
    CORE_CATEGORIES.forEach((cat) => {
      const selected = selections[cat];
      if (selected) {
        cleaned[cat] = catalogMap.get(selected.id) || selected;
      }
    });
    return cleaned;
  }, [selections, catalog]);

  const compatibilityReport: CompatibilityReport = useMemo(() => {
    return validateBuildCompatibility(activeSelections, catalog);
  }, [activeSelections, catalog]);

  const pinnedSnapshot: BuildSnapshot | null = useMemo(() => {
    if (!pinnedSnapshotRaw) return null;
    const catalogMap = new Map<string, Product>(catalog.map((p) => [p.id, p]));
    const resolved: BuildSelection = {};
    (Object.entries(pinnedSnapshotRaw.partIds) as [CategoryType, string | undefined][]).forEach(([cat, id]) => {
      if (!id) return;
      const found = catalogMap.get(id);
      if (found) resolved[cat] = found;
    });
    if (Object.keys(resolved).length === 0) return null;
    return {
      label: pinnedSnapshotRaw.label,
      savedAt: pinnedSnapshotRaw.savedAt,
      selections: resolved,
    };
  }, [pinnedSnapshotRaw, catalog]);

  const handlePinBuildA = () => {
    const partIds: Partial<Record<CategoryType, string>> = {};
    (Object.entries(activeSelections) as [CategoryType, Product | undefined][]).forEach(([cat, p]) => {
      if (p) partIds[cat] = p.id;
    });
    if (Object.keys(partIds).length === 0) return;
    const next = {
      label: 'Build A',
      savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      partIds,
    };
    setPinnedSnapshotRaw(next);
    try {
      localStorage.setItem('rigforge_pinned_build_a', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleApplyProductFix = (product: Product) => {
    setSelections((prev) => ({
      ...prev,
      [product.category]: product,
    }));
  };

  const handleSelectProduct = (product: Product) => {
    setSelections((prev) => {
      const current = prev[product.category];
      if (current?.id === product.id) {
        const copy = { ...prev };
        delete copy[product.category];
        return copy;
      }
      return {
        ...prev,
        [product.category]: product,
      };
    });
  };

  const handleRemovePart = (category: CategoryType) => {
    setSelections((prev) => {
      const copy = { ...prev };
      delete copy[category];
      return copy;
    });
  };

  const handleAutoComplete = () => {
    setSelections((prev) => autoCompleteRemainingBuild(prev, catalog));
  };

  const handleResetBuild = (skipConfirm = false) => {
    if (!skipConfirm && Object.keys(selections).length > 0) {
      if (!confirm('This will clear your current build. Continue?')) return;
    }
    setSelections({});
    setTargetBudget(undefined);
    setPrimaryUseCases([]);
    setChatSessionId((id) => id + 1);
    try {
      sessionStorage.removeItem('pc_builder_current_build');
    } catch (e) {
      console.error(e);
    }
  };

  const handleApplyAiRecommendation = (
    recommendedSelections: Record<string, string>,
    budget: number,
    chosenUseCases: string[]
  ) => {
    const newSelections: BuildSelection = {};
    const catalogMap = new Map<string, Product>(catalog.map((p) => [p.id, p]));

    Object.entries(recommendedSelections).forEach(([cat, id]) => {
      const product = catalogMap.get(id);
      if (product) newSelections[cat as CategoryType] = product;
    });

    setSelections(newSelections);
    setTargetBudget(budget);
    setPrimaryUseCases(chosenUseCases);
    setChatSessionId((id) => id + 1);
    setActiveView('builder');
  };

  const handleLoadStarterGuide = (guide: StarterBuildGuide) => {
    const newSelections: BuildSelection = {};
    const catalogMap = new Map<string, Product>(catalog.map((p) => [p.id, p]));
    let sum = 0;
    Object.entries(guide.selections).forEach(([cat, id]) => {
      const product = catalogMap.get(id);
      if (product) {
        newSelections[cat as CategoryType] = product;
        sum += product.price;
      }
    });
    setSelections(newSelections);
    setTargetBudget(sum);
    setPrimaryUseCases(guide.useCases);
    setChatSessionId((id) => id + 1);
    setActiveView('builder');
  };

  const handleSaveCurrentBuild = async () => {
    if (Object.keys(selections).length === 0) {
      alert('Please select at least one component before saving.');
      return;
    }

    const title = prompt(
      'Enter a name for this build configuration:',
      `RigForge Build (${formatPrice(compatibilityReport.metrics.totalPrice, currency)})`
    );
    if (!title) return;

    const selectionsPayload: Record<string, string> = {};
    (Object.entries(selections) as [CategoryType, Product | undefined][]).forEach(([cat, p]) => {
      if (p) selectionsPayload[cat] = p.id;
    });

    try {
      const res = await fetch('/api/builds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          selections: selectionsPayload,
          targetBudget,
          primaryUseCases,
          totalCost: compatibilityReport.metrics.totalPrice,
          compatibilityStatus: compatibilityReport.isCompatible ? 'ok' : 'error',
        }),
      });
      if (res.ok) alert('Build saved successfully!');
    } catch (e) {
      console.error(e);
    }
  };

  const handleLoadSavedBuild = (
    savedSelections: Record<string, string>,
    savedBudget?: number,
    savedUseCases?: string[] | string
  ) => {
    const newSelections: BuildSelection = {};
    const catalogMap = new Map<string, Product>(catalog.map((p) => [p.id, p]));
    Object.entries(savedSelections).forEach(([cat, id]) => {
      const product = catalogMap.get(id);
      if (product) newSelections[cat as CategoryType] = product;
    });

    setSelections(newSelections);
    setTargetBudget(savedBudget);
    setPrimaryUseCases(
      Array.isArray(savedUseCases) ? savedUseCases : savedUseCases ? [savedUseCases] : []
    );
    setChatSessionId((id) => id + 1);
    setActiveView('builder');
  };

  const currentCategoryProducts = useMemo(
    () => catalog.filter((p) => p.category === activeCategory),
    [catalog, activeCategory]
  );

  const triggeredAlertsCount = useMemo(
    () => priceAlerts.filter((a) => a.triggered).length,
    [priceAlerts]
  );

  return (
    <div data-fx-version={fxVersion} className="relative min-h-screen bg-[#09090B] light:bg-[#FAFAFA] flex flex-col text-[#F4F4F5] light:text-[#09090B] font-sans antialiased selection:bg-[#10B981] selection:text-[#09090B] overflow-x-hidden transition-colors duration-200">
      {/* Subtle Architectural Noise Overlay (opacity: 0.035) */}
      <div className="fixed inset-0 pointer-events-none z-0 rf-grain" aria-hidden="true" />

      <div className="relative z-10 min-h-screen flex flex-col">
      <PriceDropToast
        alerts={activeToastAlerts}
        catalog={catalog}
        currency={currency}
        onDismiss={(alertId) => setActiveToastAlerts((prev) => prev.filter((a) => a.id !== alertId))}
        onSelectProduct={(product) => {
          handleSelectProduct(product);
          setActiveCategory(product.category);
          setActiveView('builder');
        }}
      />

      <Header
        activeView={activeView}
        onChangeView={setActiveView}
        onOpenAiRecommend={() => setIsAiRecommendOpen(true)}
        onOpenSavedBuilds={() => setIsSavedBuildsOpen(true)}
        onOpenCommunityGallery={() => setIsCommunityGalleryOpen(true)}
        onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
        onOpenPriceAlerts={() => {
          setAlertTargetProduct(null);
          setIsPriceAlertModalOpen(true);
        }}
        onOpenFaq={() => setIsFaqOpen(true)}
        onOpenStressTest={() => setIsStressTestOpen(true)}
        onOpenPrePurchaseCheckpoint={() => setIsPrePurchaseCheckpointOpen(true)}
        onResetBuild={() => handleResetBuild(false)}
        totalPrice={compatibilityReport.metrics.totalPrice}
        targetBudget={targetBudget}
        itemCount={Object.keys(activeSelections).length}
        isCompatible={compatibilityReport.isCompatible}
        priceAlertsCount={priceAlerts.length}
        triggeredAlertsCount={triggeredAlertsCount}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        tone={tone}
        onToggleTone={handleToggleTone}
        currency={currency}
        onToggleCurrency={handleToggleCurrency}
      />

      {activeView === 'home' && (
        <main className="flex-1">
          <LandingPage
            hasActiveBuild={Object.keys(activeSelections).length > 0}
            activeBuildSummary={{
              itemCount: Object.keys(activeSelections).length,
              totalPrice: compatibilityReport.metrics.totalPrice,
              targetBudget,
              primaryUseCases,
            }}
            catalog={catalog}
            currency={currency}
            onContinueBuild={() => setActiveView('builder')}
            onOpenSystemBuilder={() => setActiveView('builder')}
            onStartSelfPick={() => setActiveView('catalog')}
            onStartAiRecommend={() => setIsAiRecommendOpen(true)}
            onLoadStarterGuide={handleLoadStarterGuide}
            onClearBuild={() => handleResetBuild(true)}
          />
        </main>
      )}

      {activeView === 'builder' && (
        <main className="flex-1">
          <ErrorBoundary fallbackMessage="Unable to render System Builder">
            <SystemBuilderView
              selections={activeSelections}
              catalog={catalog}
              compatibilityReport={compatibilityReport}
              currency={currency}
              targetBudget={targetBudget}
              primaryUseCases={primaryUseCases}
              tone={tone}
              hasPinnedSnapshot={!!pinnedSnapshot}
              onChooseCategory={(cat) => {
                setActiveCategory(cat);
                setActiveView('catalog');
              }}
              onRemovePart={handleRemovePart}
              onApplyProductFix={handleApplyProductFix}
              onAutoComplete={handleAutoComplete}
              onResetBuild={() => handleResetBuild(false)}
              onPinBuildA={handlePinBuildA}
              onOpenBuildCompare={() => setIsBuildCompareOpen(true)}
              onOpenAiRecommend={() => setIsAiRecommendOpen(true)}
              onOpenAiExplanation={() => setIsAiExplanationOpen(true)}
              onOpenCompatibilityReport={() => setIsCompatibilityReportOpen(true)}
              onOpenStressTest={() => setIsStressTestOpen(true)}
              onOpenPrePurchaseCheckpoint={() => setIsPrePurchaseCheckpointOpen(true)}
              onOpenSaveBuild={handleSaveCurrentBuild}
              onOpenExportBuild={() => setIsExportBuildOpen(true)}
              onOpenPublishModal={() => setIsPublishModalOpen(true)}
              onOpenLivePrice={(productId) => setLivePriceProductId(productId)}
            />
          </ErrorBoundary>
        </main>
      )}

      {activeView === 'catalog' && (
        <div className="flex-1 flex flex-col lg:flex-row min-w-0">
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Quick Return to System Builder Bar */}
            <div className="bg-[#08090e] light:bg-slate-100 border-b border-white/10 light:border-slate-200 px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setActiveView('builder')}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 light:text-emerald-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to System Builder ({Object.keys(activeSelections).length}/8)</span>
              </button>

              {activeSelections[activeCategory] && (
                <div className="text-xs font-mono text-white/75 light:text-slate-700 flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    Selected: <strong>{activeSelections[activeCategory]?.name}</strong>
                  </span>
                </div>
              )}
            </div>

            <CategoryTabs
              activeCategory={activeCategory}
              onSelectCategory={setActiveCategory}
              selections={activeSelections}
            />

            {loadingCatalog ? (
              <div className="py-20 text-center space-y-3">
                <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-semibold text-white/50">Loading {INITIAL_PRODUCTS.length}-part catalog...</p>
              </div>
            ) : (
              <ErrorBoundary fallbackMessage="Unable to render product catalog">
                <ProductCatalog
                  category={activeCategory}
                  products={currentCategoryProducts}
                  alerts={priceAlerts}
                  selectedProduct={activeSelections[activeCategory]}
                  activeSelections={activeSelections}
                  currency={currency}
                  onSelectProduct={handleSelectProduct}
                  onOpenLivePrice={(productId) => setLivePriceProductId(productId)}
                  onOpenPriceAlert={handleOpenPriceAlertForProduct}
                />
              </ErrorBoundary>
            )}
          </div>

          <ErrorBoundary fallbackMessage="Unable to render build summary diagram">
            <LiveBuildSummary
              selections={activeSelections}
              compatibilityReport={compatibilityReport}
              targetBudget={targetBudget}
              tone={tone}
              currency={currency}
              onRemovePart={handleRemovePart}
              onSelectCategory={(cat) => {
                setActiveCategory(cat);
                setActiveView('catalog');
              }}
              onOpenCompatibilityReport={() => setIsCompatibilityReportOpen(true)}
              onOpenAiExplanation={() => setIsAiExplanationOpen(true)}
              onOpenSaveBuild={handleSaveCurrentBuild}
              onOpenExportBuild={() => setIsExportBuildOpen(true)}
              onOpenPublishModal={() => setIsPublishModalOpen(true)}
              onOpenStressTest={() => setIsStressTestOpen(true)}
              onOpenPrePurchaseCheckpoint={() => setIsPrePurchaseCheckpointOpen(true)}
            />
          </ErrorBoundary>
        </div>
      )}

      <Footer
        pricingMeta={pricingMeta}
        onOpenFaq={() => setIsFaqOpen(true)}
        onOpenExportBuild={() => setIsExportBuildOpen(true)}
        onResetBuild={() => handleResetBuild(false)}
      />

      {/* Modals */}
      <FaqModal isOpen={isFaqOpen} onClose={() => setIsFaqOpen(false)} />

      <PriceAlertModal
        isOpen={isPriceAlertModalOpen}
        onClose={() => {
          setIsPriceAlertModalOpen(false);
          setAlertTargetProduct(null);
        }}
        product={alertTargetProduct}
        alerts={priceAlerts}
        currency={currency}
        onSetAlert={handleSetPriceAlert}
        onRemoveAlert={handleRemovePriceAlert}
        onSimulateDrop={handleSimulatePriceDrop}
      />

      <AiRecommendModal
        isOpen={isAiRecommendOpen}
        onClose={() => setIsAiRecommendOpen(false)}
        currency={currency}
        onApplyRecommendation={handleApplyAiRecommendation}
      />

      <LivePriceModal
        productId={livePriceProductId}
        currency={currency}
        onClose={() => setLivePriceProductId(null)}
        onTrackPriceDrop={(productId) => {
          const found = catalog.find((p) => p.id === productId) || null;
          setAlertTargetProduct(found);
          setIsPriceAlertModalOpen(true);
        }}
      />

      <CompatibilityReportModal
        isOpen={isCompatibilityReportOpen}
        onClose={() => setIsCompatibilityReportOpen(false)}
        report={compatibilityReport}
        onSelectCategory={(cat) => {
          setActiveCategory(cat);
          setActiveView('catalog');
        }}
      />

      <AiExplanationPanel
        isOpen={isAiExplanationOpen}
        onClose={() => setIsAiExplanationOpen(false)}
        selections={activeSelections}
        compatibilityReport={compatibilityReport}
        tone={tone}
        currency={currency}
      />

      <AdminPanelModal
        isOpen={isAdminPanelOpen}
        onClose={() => setIsAdminPanelOpen(false)}
        products={catalog}
        currency={currency}
        pricingMeta={pricingMeta}
        onRefreshCatalog={fetchCatalog}
        onRefreshPricing={handleRefreshPricing}
      />

      <SavedBuildsModal
        isOpen={isSavedBuildsOpen}
        onClose={() => setIsSavedBuildsOpen(false)}
        onLoadBuild={handleLoadSavedBuild}
      />

      <ExportBuildModal
        isOpen={isExportBuildOpen}
        onClose={() => setIsExportBuildOpen(false)}
        selections={activeSelections}
        compatibilityReport={compatibilityReport}
        currency={currency}
        targetBudget={targetBudget}
        onOpenStressTest={() => setIsStressTestOpen(true)}
        onOpenPrePurchaseCheckpoint={() => setIsPrePurchaseCheckpointOpen(true)}
      />

      <BuildCompareModal
        isOpen={isBuildCompareOpen}
        onClose={() => setIsBuildCompareOpen(false)}
        snapshotA={pinnedSnapshot}
        currentBuild={activeSelections}
        currency={currency}
        onRestoreSnapshotA={() => {
          if (pinnedSnapshot) setSelections(pinnedSnapshot.selections);
        }}
        onUpdateSnapshotToCurrent={handlePinBuildA}
      />

      <PrePurchaseCheckpointModal
        isOpen={isPrePurchaseCheckpointOpen}
        onClose={() => setIsPrePurchaseCheckpointOpen(false)}
        selections={activeSelections}
        compatibilityReport={compatibilityReport}
        onProceedToExport={() => setIsExportBuildOpen(true)}
        onSelectCategory={(cat) => {
          setActiveCategory(cat);
          setActiveView('catalog');
        }}
      />

      <StressTestModal
        isOpen={isStressTestOpen}
        onClose={() => setIsStressTestOpen(false)}
        selections={activeSelections}
        onOpenExportBuild={() => setIsExportBuildOpen(true)}
      />

      <CommunityGalleryModal
        isOpen={isCommunityGalleryOpen}
        onClose={() => setIsCommunityGalleryOpen(false)}
        catalogMap={new Map(catalog.map((p) => [p.id, p]))}
        currency={currency}
        onLoadBuildIntoConfigurator={(s, budget) =>
          handleLoadSavedBuild(
            Object.fromEntries(
              Object.entries(s).map(([cat, item]) => [cat, typeof item === 'string' ? item : item.id])
            ),
            budget
          )
        }
        onOpenPublishModal={() => {
          setIsCommunityGalleryOpen(false);
          setIsPublishModalOpen(true);
        }}
      />

      <PublishBuildModal
        isOpen={isPublishModalOpen}
        onClose={() => setIsPublishModalOpen(false)}
        selections={activeSelections}
        catalogMap={new Map(catalog.map((p) => [p.id, p]))}
        totalPrice={compatibilityReport.metrics.totalPrice}
        targetBudget={targetBudget}
        tone={tone}
        onSuccessPublished={() => {
          setIsCommunityGalleryOpen(true);
        }}
      />

      <PersistentAiChat
        buildSessionId={chatSessionId}
        selections={activeSelections}
        catalog={catalog}
        compatibilityReport={compatibilityReport}
        primaryUseCases={primaryUseCases}
        totalBudget={targetBudget}
        tone={tone}
        currency={currency}
        onToggleTone={handleToggleTone}
        onApplyProductFix={handleApplyProductFix}
        onAutoComplete={handleAutoComplete}
        onOpenCompatibilityReport={() => setIsCompatibilityReportOpen(true)}
        onOpenStressTest={() => setIsStressTestOpen(true)}
        onOpenAiRecommend={() => setIsAiRecommendOpen(true)}
      />
      </div>
    </div>
  );
}
