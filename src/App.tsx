import React, { useEffect, useState, useMemo } from 'react';
import {
  BuildSelection,
  CategoryType,
  CompatibilityReport,
  ExplanationTone,
  PriceAlert,
  Product,
} from './types';
import { validateBuildCompatibility } from './utils/compatibilityEngine';
import { Header } from './components/Header';
import { LandingPage } from './components/LandingPage';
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
  const [showLandingPage, setShowLandingPage] = useState(true);
  const [activeCategory, setActiveCategory] = useState<CategoryType>('cpu');
  const [selections, setSelections] = useState<BuildSelection>({});
  const [targetBudget, setTargetBudget] = useState<number | undefined>(undefined);
  const [primaryUseCases, setPrimaryUseCases] = useState<string[]>([]);
  const [isStateLoadedFromStorage, setIsStateLoadedFromStorage] = useState(false);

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

  // Price Alerts State
  const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>([]);
  const [activeToastAlerts, setActiveToastAlerts] = useState<PriceAlert[]>([]);
  const [isPriceAlertModalOpen, setIsPriceAlertModalOpen] = useState(false);
  const [alertTargetProduct, setAlertTargetProduct] = useState<Product | null>(null);

  // Fetch Catalog
  const fetchCatalog = () => {
    fetch('/api/products')
      .then((res) => res.json())
      .then((data) => {
        setCatalog(data);
        setLoadingCatalog(false);
      })
      .catch((err) => {
        console.error('Failed to load catalog:', err);
        setLoadingCatalog(false);
      });
  };

  const fetchPriceAlerts = () => {
    fetch('/api/price-alerts')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setPriceAlerts(data);
        }
      })
      .catch((err) => console.error('Failed to load price alerts:', err));
  };

  useEffect(() => {
    fetchCatalog();
    fetchPriceAlerts();
  }, []);

  // Restore build state from sessionStorage on mount (once catalog is available)
  useEffect(() => {
    if (loadingCatalog || catalog.length === 0) return;

    try {
      const savedRaw = sessionStorage.getItem('pc_builder_current_build');
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw);
        if (parsed.selectionsPayload && typeof parsed.selectionsPayload === 'object') {
          const catalogMap = new Map<string, Product>(catalog.map((p) => [p.id, p]));
          const restoredSelections: BuildSelection = {};
          Object.entries(parsed.selectionsPayload).forEach(([cat, id]) => {
            const prod = catalogMap.get(id as string);
            if (prod) restoredSelections[cat as CategoryType] = prod;
          });
          setSelections(restoredSelections);
        }
        if (parsed.targetBudget !== undefined) setTargetBudget(parsed.targetBudget);
        if (Array.isArray(parsed.primaryUseCases)) setPrimaryUseCases(parsed.primaryUseCases);
        if (typeof parsed.showLandingPage === 'boolean') setShowLandingPage(parsed.showLandingPage);
      }
    } catch (err) {
      console.error('Failed to restore build state from sessionStorage:', err);
    } finally {
      setIsStateLoadedFromStorage(true);
    }
  }, [loadingCatalog, catalog]);

  // Persist build state to sessionStorage whenever state changes (after initial restoration)
  useEffect(() => {
    if (!isStateLoadedFromStorage) return;

    try {
      const selectionsPayload: Record<string, string> = {};
      (Object.entries(selections) as [CategoryType, Product | undefined][]).forEach(([cat, p]) => {
        if (p) selectionsPayload[cat] = p.id;
      });

      const stateToPersist = {
        selectionsPayload,
        targetBudget,
        primaryUseCases,
        showLandingPage,
      };

      sessionStorage.setItem('pc_builder_current_build', JSON.stringify(stateToPersist));
    } catch (err) {
      console.error('Failed to persist build state to sessionStorage:', err);
    }
  }, [selections, targetBudget, primaryUseCases, showLandingPage, isStateLoadedFromStorage]);

  const handleSetPriceAlert = async (productId: string, targetPrice: number) => {
    try {
      const res = await fetch('/api/price-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, targetPrice }),
      });
      const data = await res.json();
      if (data.alerts) {
        setPriceAlerts(data.alerts);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemovePriceAlert = async (productId: string) => {
    try {
      const res = await fetch(`/api/price-alerts/${productId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.alerts) {
        setPriceAlerts(data.alerts);
      }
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
      if (data.catalog) {
        setCatalog(data.catalog);
      }
      if (data.alerts) {
        setPriceAlerts(data.alerts);
      }
      if (data.newlyTriggeredAlerts && data.newlyTriggeredAlerts.length > 0) {
        setActiveToastAlerts((prev) => {
          const newMap = new Map(prev.map((a) => [a.id, a]));
          data.newlyTriggeredAlerts.forEach((a: PriceAlert) => newMap.set(a.id, a));
          return Array.from(newMap.values());
        });
      } else if (data.alerts) {
        const triggered = data.alerts.filter((a: PriceAlert) => a.triggered);
        if (triggered.length > 0) {
          setActiveToastAlerts(triggered);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenPriceAlertForProduct = (product: Product) => {
    setAlertTargetProduct(product);
    setIsPriceAlertModalOpen(true);
  };

  // Derived active selections: strictly 8 core categories, mapped to current live catalog objects
  const activeSelections: BuildSelection = useMemo(() => {
    const catalogMap = new Map<string, Product>(catalog.map((p) => [p.id, p]));
    const cleaned: BuildSelection = {};

    CORE_CATEGORIES.forEach((cat) => {
      const selected = selections[cat];
      if (selected) {
        const liveProduct = catalogMap.get(selected.id);
        cleaned[cat] = liveProduct || selected;
      }
    });

    return cleaned;
  }, [selections, catalog]);

  // Real-time Deterministic Compatibility Calculation
  const compatibilityReport: CompatibilityReport = useMemo(() => {
    return validateBuildCompatibility(activeSelections, catalog);
  }, [activeSelections, catalog]);

  // Handler for selecting / toggling a product
  const handleSelectProduct = (product: Product) => {
    setSelections((prev) => {
      const current = prev[product.category];
      if (current?.id === product.id) {
        // Toggle off
        const copy = { ...prev };
        delete copy[product.category];
        return copy;
      } else {
        // Add or replace
        return {
          ...prev,
          [product.category]: product,
        };
      }
    });
  };

  // Remove component from category
  const handleRemovePart = (category: CategoryType) => {
    setSelections((prev) => {
      const copy = { ...prev };
      delete copy[category];
      return copy;
    });
  };

  // Reset build
  const handleResetBuild = (skipConfirm = false) => {
    if (!skipConfirm && Object.keys(selections).length > 0) {
      if (!confirm('This will clear your current build. Continue?')) return;
    }
    setSelections({});
    setTargetBudget(undefined);
    setPrimaryUseCases([]);
    try {
      sessionStorage.removeItem('pc_builder_current_build');
    } catch (e) {
      console.error(e);
    }
    setShowLandingPage(true);
  };

  // Apply AI Recommendation
  const handleApplyAiRecommendation = (
    recommendedSelections: Record<string, string>,
    budget: number,
    chosenUseCases: string[]
  ) => {
    const newSelections: BuildSelection = {};
    const catalogMap = new Map<string, Product>(catalog.map((p) => [p.id, p]));

    Object.entries(recommendedSelections).forEach(([cat, id]) => {
      const product = catalogMap.get(id);
      if (product) {
        newSelections[cat as CategoryType] = product;
      }
    });

    setSelections(newSelections);
    setTargetBudget(budget);
    setPrimaryUseCases(chosenUseCases);
    setShowLandingPage(false);
  };

  // Save current build to backend
  const handleSaveCurrentBuild = async () => {
    const selectedList = Object.keys(selections);
    if (selectedList.length === 0) {
      alert('Please select at least one component before saving.');
      return;
    }

    const title = prompt('Enter a name for this build configuration:', `Custom Build $${compatibilityReport.metrics.totalPrice}`);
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

      if (res.ok) {
        alert('Build saved successfully!');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Load build from saved builds
  const handleLoadSavedBuild = (
    savedSelections: Record<string, string>,
    savedBudget?: number,
    savedUseCases?: string[] | string
  ) => {
    const newSelections: BuildSelection = {};
    const catalogMap = new Map<string, Product>(catalog.map((p) => [p.id, p]));

    Object.entries(savedSelections).forEach(([cat, id]) => {
      const product = catalogMap.get(id);
      if (product) {
        newSelections[cat as CategoryType] = product;
      }
    });

    setSelections(newSelections);
    setTargetBudget(savedBudget);
    const normalizedUseCases = Array.isArray(savedUseCases)
      ? savedUseCases
      : savedUseCases
      ? [savedUseCases]
      : [];
    setPrimaryUseCases(normalizedUseCases);
    setShowLandingPage(false);
  };

  const currentCategoryProducts = useMemo(() => {
    return catalog.filter((p) => p.category === activeCategory);
  }, [catalog, activeCategory]);

  const triggeredAlertsCount = useMemo(() => {
    return priceAlerts.filter((a) => a.triggered).length;
  }, [priceAlerts]);

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col text-[#E5E5E5] font-sans antialiased selection:bg-emerald-500 selection:text-black">
      {/* Toast Notification Banner for Price Drops */}
      <PriceDropToast
        alerts={activeToastAlerts}
        catalog={catalog}
        onDismiss={(alertId) => setActiveToastAlerts((prev) => prev.filter((a) => a.id !== alertId))}
        onSelectProduct={(product) => {
          handleSelectProduct(product);
          setActiveCategory(product.category);
          setShowLandingPage(false);
        }}
      />

      {/* Top Header Navbar */}
      <Header
        onGoHome={() => setShowLandingPage(true)}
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
        priceAlertsCount={priceAlerts.length}
        triggeredAlertsCount={triggeredAlertsCount}
        tone={tone}
        onToggleTone={handleToggleTone}
      />

      {/* Main Workspace Body */}
      {showLandingPage ? (
        <main className="flex-1">
          <LandingPage
            hasActiveBuild={Object.keys(activeSelections).length > 0}
            activeBuildSummary={{
              itemCount: Object.keys(activeSelections).length,
              totalPrice: compatibilityReport.metrics.totalPrice,
              targetBudget: targetBudget,
              primaryUseCases: primaryUseCases,
            }}
            onContinueBuild={() => setShowLandingPage(false)}
            onStartSelfPick={() => setShowLandingPage(false)}
            onStartAiRecommend={() => setIsAiRecommendOpen(true)}
            onClearBuild={() => handleResetBuild(true)}
          />
        </main>
      ) : (
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Main Left Workspace: Tabs + Product Catalog */}
          <div className="flex-1 flex flex-col overflow-y-auto">
            <CategoryTabs
              activeCategory={activeCategory}
              onSelectCategory={setActiveCategory}
              selections={activeSelections}
            />

            {loadingCatalog ? (
              <div className="py-20 text-center space-y-3">
                <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-semibold text-white/50">Loading component catalog...</p>
              </div>
            ) : (
              <ErrorBoundary fallbackMessage="Unable to render product catalog">
                <ProductCatalog
                  category={activeCategory}
                  products={currentCategoryProducts}
                  alerts={priceAlerts}
                  selectedProduct={activeSelections[activeCategory]}
                  onSelectProduct={handleSelectProduct}
                  onOpenLivePrice={(productId) => setLivePriceProductId(productId)}
                  onOpenPriceAlert={handleOpenPriceAlertForProduct}
                />
              </ErrorBoundary>
            )}
          </div>

          {/* Right Sidebar: Live Build Summary */}
          <ErrorBoundary fallbackMessage="Unable to render build summary diagram">
            <LiveBuildSummary
              selections={activeSelections}
              compatibilityReport={compatibilityReport}
              targetBudget={targetBudget}
              tone={tone}
              onRemovePart={handleRemovePart}
              onSelectCategory={(cat) => {
                setActiveCategory(cat);
                setShowLandingPage(false);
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

      {/* Footer */}
      <Footer
        onOpenFaq={() => setIsFaqOpen(true)}
        onOpenExportBuild={() => setIsExportBuildOpen(true)}
        onResetBuild={() => handleResetBuild(false)}
      />

      {/* ALL MODALS */}
      <FaqModal isOpen={isFaqOpen} onClose={() => setIsFaqOpen(false)} />

      <PriceAlertModal
        isOpen={isPriceAlertModalOpen}
        onClose={() => {
          setIsPriceAlertModalOpen(false);
          setAlertTargetProduct(null);
        }}
        product={alertTargetProduct}
        alerts={priceAlerts}
        onSetAlert={handleSetPriceAlert}
        onRemoveAlert={handleRemovePriceAlert}
        onSimulateDrop={handleSimulatePriceDrop}
      />
      <AiRecommendModal
        isOpen={isAiRecommendOpen}
        onClose={() => setIsAiRecommendOpen(false)}
        onApplyRecommendation={handleApplyAiRecommendation}
      />

      <LivePriceModal
        productId={livePriceProductId}
        onClose={() => setLivePriceProductId(null)}
      />

      <CompatibilityReportModal
        isOpen={isCompatibilityReportOpen}
        onClose={() => setIsCompatibilityReportOpen(false)}
        report={compatibilityReport}
        onSelectCategory={(cat) => {
          setActiveCategory(cat);
          setShowLandingPage(false);
        }}
      />

      <AiExplanationPanel
        isOpen={isAiExplanationOpen}
        onClose={() => setIsAiExplanationOpen(false)}
        selections={activeSelections}
        compatibilityReport={compatibilityReport}
        tone={tone}
      />

      <AdminPanelModal
        isOpen={isAdminPanelOpen}
        onClose={() => setIsAdminPanelOpen(false)}
        products={catalog}
        onRefreshCatalog={fetchCatalog}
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
        targetBudget={targetBudget}
        onOpenStressTest={() => setIsStressTestOpen(true)}
        onOpenPrePurchaseCheckpoint={() => setIsPrePurchaseCheckpointOpen(true)}
      />

      <PrePurchaseCheckpointModal
        isOpen={isPrePurchaseCheckpointOpen}
        onClose={() => setIsPrePurchaseCheckpointOpen(false)}
        selections={activeSelections}
        compatibilityReport={compatibilityReport}
        onProceedToExport={() => setIsExportBuildOpen(true)}
        onSelectCategory={(cat) => {
          setActiveCategory(cat);
          setShowLandingPage(false);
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
        onLoadBuildIntoConfigurator={(s, budget) => handleLoadSavedBuild(
          Object.fromEntries(
            Object.entries(s).map(([cat, item]) => [cat, typeof item === 'string' ? item : item.id])
          ),
          budget
        )}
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
        selections={activeSelections}
        primaryUseCases={primaryUseCases}
        totalBudget={targetBudget}
        tone={tone}
      />
    </div>
  );
}
