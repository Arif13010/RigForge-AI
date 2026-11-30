import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Bookmark,
  Settings,
  Bell,
  HelpCircle,
  Sun,
  Moon,
  Gauge,
  RotateCcw,
  AlertTriangle,
  Globe,
  BookOpen,
  Zap,
  X,
  Menu,
  Flame,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { ExplanationTone } from '../types';

interface HeaderProps {
  onGoHome: () => void;
  onOpenAiRecommend: () => void;
  onOpenSavedBuilds: () => void;
  onOpenCommunityGallery?: () => void;
  onOpenAdminPanel: () => void;
  onOpenPriceAlerts?: () => void;
  onOpenFaq?: () => void;
  onOpenStressTest?: () => void;
  onOpenPrePurchaseCheckpoint?: () => void;
  onResetBuild: () => void;
  totalPrice: number;
  targetBudget?: number;
  itemCount: number;
  priceAlertsCount?: number;
  triggeredAlertsCount?: number;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  tone?: ExplanationTone;
  onToggleTone?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onGoHome,
  onOpenAiRecommend,
  onOpenSavedBuilds,
  onOpenCommunityGallery,
  onOpenAdminPanel,
  onOpenPriceAlerts,
  onOpenFaq,
  onOpenStressTest,
  onOpenPrePurchaseCheckpoint,
  onResetBuild,
  totalPrice,
  targetBudget,
  itemCount,
  priceAlertsCount = 0,
  triggeredAlertsCount = 0,
  theme = 'dark',
  onToggleTheme,
  tone = 'beginner',
  onToggleTone,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  // Horizontal scroll container ref & scroll detection
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkForScroll = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setCanScrollLeft(scrollLeft > 2);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 2);
    }
  };

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft = 0;
    }
    checkForScroll();
    const timer = setTimeout(checkForScroll, 100);
    window.addEventListener('resize', checkForScroll);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', checkForScroll);
    };
  }, [itemCount]);

  // Handle horizontal scrolling via vertical mouse wheel
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY !== 0 && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleWheel);
    };
  }, []);

  // Handle smooth scroll on arrow button click
  const handleScroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const scrollAmount = Math.max(280, scrollContainerRef.current.clientWidth * 0.65);
      scrollContainerRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  // 8 core component slots
  const completionPct = Math.min(Math.round((itemCount / 8) * 100), 100);
  const isOverBudget = !!(targetBudget && totalPrice > targetBudget);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };
    if (isMobileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMobileMenuOpen]);

  return (
    <header className="sticky top-0 z-40 bg-black/95 dark:bg-black/95 light:bg-white/95 backdrop-blur-md border-b border-white/10 light:border-slate-200 text-white light:text-slate-900 transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5">
        {/* ========================================================= */}
        {/* 1. DESKTOP & TABLET LAYOUT (≥768px / md:flex)             */}
        {/* Single Horizontally Scrollable Row for ALL Header Items   */}
        {/* ========================================================= */}
        <div className="hidden md:flex items-center min-h-[44px] w-full relative">
          {/* Scroll Area Wrapper with Edge Fade Indicators and Navigation Arrows */}
          <div className="relative w-full flex items-center overflow-hidden">
            {/* Left Scroll Edge Fade & Arrow Button */}
            {canScrollLeft && (
              <>
                <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-black via-black/85 to-transparent light:from-white light:via-white/85 light:to-transparent z-10 transition-opacity" />
                <button
                  onClick={() => handleScroll('left')}
                  className="absolute left-1 z-20 p-1.5 rounded-full bg-slate-900/95 hover:bg-black text-emerald-400 border border-emerald-500/40 hover:border-emerald-400 shadow-md shadow-black/80 transition-all cursor-pointer flex items-center justify-center shrink-0"
                  title="Scroll left"
                  aria-label="Scroll header left"
                >
                  <ChevronLeft className="w-4 h-4 text-emerald-400" />
                </button>
              </>
            )}

            {/* Scrollable Container with all Header Elements */}
            <div
              ref={scrollContainerRef}
              onScroll={checkForScroll}
              className="flex items-center gap-3 overflow-x-auto no-scrollbar py-1.5 px-1 w-full scroll-smooth"
            >
              {/* Brand Logo */}
              <div
                className="flex items-center gap-2.5 cursor-pointer group shrink-0"
                onClick={onGoHome}
                title="RigForge AI Pro Studio"
              >
                <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center font-extrabold text-black text-xs tracking-wider shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform shrink-0">
                  AI
                </div>
                <div className="shrink-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm lg:text-base tracking-tight uppercase font-display whitespace-nowrap">
                      RigForge AI
                    </span>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded shrink-0">
                      Pro
                    </span>
                  </div>
                  <p className="hidden lg:block text-[10px] text-white/40 light:text-slate-500 leading-none mt-0.5 whitespace-nowrap">
                    Hardware Design System & Validation Studio
                  </p>
                </div>
              </div>

              {/* Build Progress Indicator */}
              <div className="flex items-center gap-2 lg:gap-3 px-3 lg:px-4 py-1.5 rounded-full bg-white/[0.04] light:bg-slate-100 border border-white/10 light:border-slate-200 text-xs shrink-0 whitespace-nowrap">
                <div className="flex items-center gap-1.5 lg:gap-2 font-medium shrink-0">
                  <Gauge className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    Build Progress:{' '}
                    <strong className="text-emerald-400 font-mono font-bold">
                      {itemCount}/8 Parts ({completionPct}%)
                    </strong>
                  </span>
                </div>

                <div className="w-16 lg:w-20 h-2 bg-white/10 light:bg-slate-200 rounded-full overflow-hidden shrink-0">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500 ease-out shadow-[0_0_8px_rgba(16,185,129,0.5)]"
                    style={{ width: `${completionPct}%` }}
                  />
                </div>

                <div className="h-3 w-px bg-white/10 light:bg-slate-300 shrink-0" />

                <div className="flex items-center gap-1.5 font-mono font-bold shrink-0">
                  <span className={isOverBudget ? 'text-rose-400 font-extrabold' : 'text-emerald-400'}>
                    ${totalPrice.toLocaleString()}
                  </span>
                  {targetBudget && (
                    <span className="text-white/40 light:text-slate-400 font-normal text-[11px] shrink-0">
                      / ${targetBudget.toLocaleString()}
                    </span>
                  )}
                  {isOverBudget && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/40 text-[9px] lg:text-[10px] font-mono uppercase tracking-wider font-bold flex items-center gap-1 shrink-0">
                      <AlertTriangle className="w-3 h-3 text-rose-400 shrink-0" />
                      <span>OVER</span>
                    </span>
                  )}
                </div>
              </div>

              {/* AI Recommend */}
              <button
                onClick={onOpenAiRecommend}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black shadow-lg shadow-emerald-500/20 transition-all cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 fill-black shrink-0" />
                <span>AI Recommend</span>
              </button>

              {/* Stress Test Preview */}
              {onOpenStressTest && (
                <button
                  onClick={onOpenStressTest}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-orange-500/15 hover:bg-orange-500/25 text-orange-300 border border-orange-500/40 transition-all cursor-pointer shrink-0 whitespace-nowrap shadow-sm shadow-orange-500/10"
                  title="Sustained Thermal & Power Stress Test Preview"
                >
                  <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0 animate-pulse" />
                  <span>Stress Test</span>
                </button>
              )}

              {/* Pre-Purchase Confirmation Checkpoint */}
              {onOpenPrePurchaseCheckpoint && (
                <button
                  onClick={onOpenPrePurchaseCheckpoint}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 transition-all cursor-pointer shrink-0 whitespace-nowrap shadow-sm shadow-emerald-500/10"
                  title="Pre-Purchase Build Confirmation Checkpoint"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Purchase Checkpoint</span>
                </button>
              )}

              {/* Saved Builds */}
              <button
                onClick={onOpenSavedBuilds}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white/5 hover:bg-white/10 light:bg-slate-100 light:hover:bg-slate-200 text-white light:text-slate-800 border border-white/10 light:border-slate-300 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                title="Saved Builds"
              >
                <Bookmark className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Saved Builds</span>
              </button>

              {/* Price Alerts */}
              {onOpenPriceAlerts && (
                <button
                  onClick={onOpenPriceAlerts}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                    triggeredAlertsCount > 0
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold shadow-md shadow-emerald-500/10'
                      : 'bg-white/5 hover:bg-white/10 light:bg-slate-100 light:hover:bg-slate-200 text-white/80 light:text-slate-800 border-white/10 light:border-slate-300'
                  }`}
                  title="Price Drop Notifications & Alerts"
                >
                  <Bell
                    className={`w-3.5 h-3.5 shrink-0 ${
                      triggeredAlertsCount > 0
                        ? 'fill-emerald-400 text-emerald-400 animate-pulse'
                        : 'text-emerald-400'
                    }`}
                  />
                  <span>Alerts</span>
                  {priceAlertsCount > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                        triggeredAlertsCount > 0
                          ? 'bg-emerald-500 text-black'
                          : 'bg-white/20 light:bg-slate-300 text-white light:text-slate-800'
                      }`}
                    >
                      {priceAlertsCount}
                    </span>
                  )}
                </button>
              )}

              {/* Beginner / Enthusiast Mode Toggle */}
              {onToggleTone && (
                <button
                  onClick={onToggleTone}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                    tone === 'beginner'
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/25'
                      : 'bg-purple-500/15 border-purple-500/50 text-purple-300 hover:bg-purple-500/25'
                  }`}
                  title={`Current AI Explanation Mode: ${
                    tone === 'beginner' ? 'Beginner Mode' : 'Enthusiast Mode'
                  }`}
                >
                  {tone === 'beginner' ? (
                    <BookOpen className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <Zap className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  )}
                  <span className="font-mono text-[11px] uppercase tracking-wider">
                    {tone === 'beginner' ? 'Beginner' : 'Enthusiast'}
                  </span>
                </button>
              )}

              {/* Community Gallery */}
              {onOpenCommunityGallery && (
                <button
                  onClick={onOpenCommunityGallery}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white/5 hover:bg-white/10 light:bg-slate-100 light:hover:bg-slate-200 text-white light:text-slate-800 border border-white/10 light:border-slate-300 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  title="Community Build Gallery"
                >
                  <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Gallery</span>
                </button>
              )}

              {/* FAQ / Guide */}
              {onOpenFaq && (
                <button
                  onClick={onOpenFaq}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white/5 hover:bg-white/10 light:bg-slate-100 light:hover:bg-slate-200 text-white light:text-slate-800 border border-white/10 light:border-slate-300 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  title="Beginner Guide & FAQ"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>FAQ & Guide</span>
                </button>
              )}

              {/* Admin Parts Catalog */}
              <button
                onClick={onOpenAdminPanel}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white/5 hover:bg-white/10 light:bg-slate-100 light:hover:bg-slate-200 text-white/80 light:text-slate-800 border border-white/10 light:border-slate-300 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                title="Admin Parts Catalog"
              >
                <Settings className="w-3.5 h-3.5 text-white/50 light:text-slate-400 shrink-0" />
                <span>Admin</span>
              </button>

              {/* Theme Toggle */}
              {onToggleTheme && (
                <button
                  onClick={onToggleTheme}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white/5 hover:bg-white/10 light:bg-slate-100 light:hover:bg-slate-200 text-white/80 light:text-slate-800 border border-white/10 light:border-slate-300 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  title="Toggle Theme"
                >
                  {theme === 'dark' ? (
                    <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  ) : (
                    <Moon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  )}
                  <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
                </button>
              )}

              {/* Start Fresh Build */}
              <button
                onClick={onResetBuild}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                title="Start Fresh Build"
              >
                <RotateCcw className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>Reset</span>
              </button>
            </div>

            {/* Right Scroll Edge Fade & Arrow Button */}
            {canScrollRight && (
              <>
                <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-black via-black/85 to-transparent light:from-white light:via-white/85 light:to-transparent z-10 transition-opacity" />
                <button
                  onClick={() => handleScroll('right')}
                  className="absolute right-1 z-20 p-1.5 rounded-full bg-slate-900/95 hover:bg-black text-emerald-400 border border-emerald-500/40 hover:border-emerald-400 shadow-md shadow-black/80 transition-all cursor-pointer flex items-center justify-center shrink-0"
                  title="Scroll right"
                  aria-label="Scroll header right"
                >
                  <ChevronRight className="w-4 h-4 text-emerald-400" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* ========================================================= */}
        {/* 3. MOBILE LAYOUT (<768px / md:hidden)                     */}
        {/* Top compact bar + Hamburger drawer panel for all actions  */}
        {/* ========================================================= */}
        <div className="md:hidden flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 min-h-[40px]">
            {/* Mobile Logo */}
            <div
              className="flex items-center gap-2 cursor-pointer shrink-0"
              onClick={onGoHome}
            >
              <div className="w-7 h-7 bg-emerald-500 rounded-lg flex items-center justify-center font-extrabold text-black text-[11px] tracking-wider shadow-md shrink-0">
                AI
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span className="font-bold text-xs uppercase font-display">
                  RigForge AI
                </span>
                <span className="text-[9px] font-mono font-bold uppercase px-1 py-0.2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded">
                  PRO
                </span>
              </div>
            </div>

            {/* Mobile Header Right: Compact Progress Pill + Hamburger */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 font-mono text-xs shrink-0">
                <Gauge className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="text-emerald-400 font-bold">{itemCount}/8</span>
                <span className={`font-bold ${isOverBudget ? 'text-rose-400' : 'text-white/80'}`}>
                  ${totalPrice.toLocaleString()}
                </span>
              </div>

              {/* Hamburger Button */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className={`p-2 rounded-lg border transition-all cursor-pointer shrink-0 ${
                  isMobileMenuOpen
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                    : 'bg-white/5 hover:bg-white/10 light:bg-slate-100 text-white/90 light:text-slate-800 border-white/10 light:border-slate-300'
                }`}
                title="Toggle Menu"
                aria-label="Toggle Mobile Navigation Menu"
              >
                {isMobileMenuOpen ? (
                  <X className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Menu className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile Menu Panel (Slide Down when open) */}
          {isMobileMenuOpen && (
            <div
              ref={mobileMenuRef}
              className="mt-1 p-3 bg-[#0d0d12] light:bg-white border border-white/15 light:border-slate-300 rounded-2xl shadow-2xl space-y-3 animate-fade-in text-xs"
            >
              {/* Full Mobile Build Progress Card */}
              <div className="p-3 bg-white/5 light:bg-slate-100 rounded-xl border border-white/10 light:border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Gauge className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Build Completion:</span>
                  </span>
                  <span className="font-mono font-bold text-emerald-400">
                    {itemCount}/8 Parts ({completionPct}%)
                  </span>
                </div>

                <div className="w-full h-2 bg-white/10 light:bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                    style={{ width: `${completionPct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between font-mono text-xs pt-1 border-t border-white/10 light:border-slate-200">
                  <span className="text-white/60 light:text-slate-500">Total Price:</span>
                  <div className="flex items-center gap-1.5 font-bold">
                    <span className={isOverBudget ? 'text-rose-400' : 'text-emerald-400'}>
                      ${totalPrice.toLocaleString()}
                    </span>
                    {targetBudget && (
                      <span className="text-white/40 light:text-slate-400 text-[10px]">
                        / ${targetBudget.toLocaleString()}
                      </span>
                    )}
                    {isOverBudget && (
                      <span className="px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-400 text-[9px] uppercase font-bold">
                        OVER BUDGET
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Featured Primary Action: AI Recommend */}
              <button
                onClick={() => {
                  onOpenAiRecommend();
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold uppercase tracking-wider text-xs shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4 fill-black shrink-0" />
                <span>AI Recommend Build</span>
              </button>

              {/* Menu Options Grid / List */}
              <div className="space-y-1">
                {onOpenPrePurchaseCheckpoint && (
                  <button
                    onClick={() => {
                      onOpenPrePurchaseCheckpoint();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-emerald-500/10 text-emerald-300 transition-colors cursor-pointer font-medium"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Purchase Checkpoint</span>
                  </button>
                )}

                {onOpenStressTest && (
                  <button
                    onClick={() => {
                      onOpenStressTest();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-orange-500/10 text-orange-300 transition-colors cursor-pointer font-medium"
                  >
                    <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                    <span>Stress Test Preview</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    onOpenSavedBuilds();
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-white/10 light:hover:bg-slate-100 text-white light:text-slate-900 transition-colors cursor-pointer font-medium"
                >
                  <Bookmark className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Saved Builds</span>
                </button>

                {onOpenPriceAlerts && (
                  <button
                    onClick={() => {
                      onOpenPriceAlerts();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-left hover:bg-white/10 light:hover:bg-slate-100 text-white light:text-slate-900 transition-colors cursor-pointer font-medium"
                  >
                    <div className="flex items-center gap-2.5">
                      <Bell className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Price Drop Alerts</span>
                    </div>
                    {priceAlertsCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500 text-black">
                        {priceAlertsCount}
                      </span>
                    )}
                  </button>
                )}

                {onToggleTone && (
                  <button
                    onClick={() => {
                      onToggleTone();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-left hover:bg-white/10 light:hover:bg-slate-100 text-white light:text-slate-900 transition-colors cursor-pointer font-medium"
                  >
                    <div className="flex items-center gap-2.5">
                      {tone === 'beginner' ? (
                        <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Zap className="w-4 h-4 text-purple-400 shrink-0" />
                      )}
                      <span>
                        Tone Mode:{' '}
                        <strong className="text-emerald-400 capitalize">{tone}</strong>
                      </span>
                    </div>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 uppercase font-bold">
                      Toggle
                    </span>
                  </button>
                )}

                {onOpenCommunityGallery && (
                  <button
                    onClick={() => {
                      onOpenCommunityGallery();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-white/10 light:hover:bg-slate-100 text-white light:text-slate-900 transition-colors cursor-pointer font-medium"
                  >
                    <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Community Build Gallery</span>
                  </button>
                )}

                {onOpenFaq && (
                  <button
                    onClick={() => {
                      onOpenFaq();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-white/10 light:hover:bg-slate-100 text-white light:text-slate-900 transition-colors cursor-pointer font-medium"
                  >
                    <HelpCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Beginner Guide & FAQ</span>
                  </button>
                )}

                <div className="pt-1.5 border-t border-white/10 light:border-slate-200 space-y-1">
                  <button
                    onClick={() => {
                      onOpenAdminPanel();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-white/10 light:hover:bg-slate-100 text-white/80 light:text-slate-800 transition-colors cursor-pointer font-medium"
                  >
                    <Settings className="w-4 h-4 text-white/50 light:text-slate-400 shrink-0" />
                    <span>Admin Parts Catalog</span>
                  </button>

                  {onToggleTheme && (
                    <button
                      onClick={() => {
                        onToggleTheme();
                        setIsMobileMenuOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-left hover:bg-white/10 light:hover:bg-slate-100 text-white/80 light:text-slate-800 transition-colors cursor-pointer font-medium"
                    >
                      <div className="flex items-center gap-2.5">
                        {theme === 'dark' ? (
                          <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                        ) : (
                          <Moon className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        <span>{theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}</span>
                      </div>
                      <span className="text-[10px] font-mono text-white/40 uppercase">
                        {theme}
                      </span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      onResetBuild();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-rose-500/20 text-rose-300 transition-colors cursor-pointer font-medium"
                  >
                    <RotateCcw className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>Start Fresh Build</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
