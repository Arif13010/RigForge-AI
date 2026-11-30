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
  Globe,
  BookOpen,
  Zap,
  Menu,
  Flame,
  ShieldCheck,
  LayoutList,
  LayoutGrid,
  Home,
  ChevronDown,
  IndianRupee,
  DollarSign,
} from 'lucide-react';
import { ExplanationTone } from '../types';
import { CurrencyCode, formatPrice } from '../utils/currency';

export type WorkspaceView = 'home' | 'builder' | 'catalog';

interface HeaderProps {
  activeView: WorkspaceView;
  onChangeView: (view: WorkspaceView) => void;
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
  isCompatible?: boolean;
  priceAlertsCount?: number;
  triggeredAlertsCount?: number;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  tone?: ExplanationTone;
  onToggleTone?: () => void;
  currency: CurrencyCode;
  onToggleCurrency: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onChangeView,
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
  itemCount,
  isCompatible = true,
  priceAlertsCount = 0,
  triggeredAlertsCount = 0,
  theme = 'dark',
  onToggleTheme,
  tone = 'beginner',
  onToggleTone,
  currency,
  onToggleCurrency,
}) => {
  const [toolsOpen, setToolsOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const toolsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(event.target as Node)) {
        setToolsOpen(false);
      }
    };
    if (toolsOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [toolsOpen]);

  const navTabs: { id: WorkspaceView; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'home', label: 'Overview', icon: Home },
    { id: 'builder', label: `System Builder (${itemCount}/8)`, icon: LayoutList },
    { id: 'catalog', label: 'Browse Parts', icon: LayoutGrid },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#07080d]/95 light:bg-white/95 backdrop-blur-md border-b border-white/10 light:border-slate-200 text-white light:text-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onChangeView('home')}
          className="flex items-center gap-2.5 cursor-pointer shrink-0 group text-left"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-sky-500 flex items-center justify-center text-black font-extrabold text-sm shadow-lg shadow-emerald-500/20">
            RF
          </div>
          <div className="hidden sm:block">
            <div className="text-sm font-extrabold tracking-tight leading-none flex items-center gap-1.5">
              <span>RigForge</span>
              <span className="text-emerald-400">AI</span>
            </div>
            <div className="text-[10px] font-mono text-white/45 light:text-slate-500 mt-0.5">
              Smart PC Studio
            </div>
          </div>
        </button>

        {/* Primary Workspace Navigation */}
        <nav className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] light:bg-slate-100 border border-white/10 light:border-slate-200">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeView(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-500 text-black shadow-sm font-bold'
                    : 'text-white/70 light:text-slate-600 hover:text-white light:hover:text-slate-900 hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.id === 'builder' && itemCount > 0 && (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isCompatible ? (active ? 'bg-black' : 'bg-emerald-400') : 'bg-rose-500'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Live Build Price Pill */}
          <button
            type="button"
            onClick={() => onChangeView('builder')}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 light:bg-slate-100 border border-white/10 light:border-slate-200 text-xs font-mono hover:border-emerald-500/40 cursor-pointer"
            title="View System Builder"
          >
            <span className="text-white/50 light:text-slate-500">Total</span>
            <strong className="text-emerald-400 light:text-emerald-700 font-bold">
              {formatPrice(totalPrice, currency)}
            </strong>
          </button>

          {/* Currency Switcher (India INR / Global USD) */}
          <button
            type="button"
            onClick={onToggleCurrency}
            className="px-2.5 py-1.5 rounded-xl bg-white/5 light:bg-slate-100 hover:bg-white/10 light:hover:bg-slate-200 border border-white/10 light:border-slate-200 text-xs font-mono font-bold flex items-center gap-1 cursor-pointer"
            title="Switch Currency (India ₹ INR / Global $ USD)"
          >
            {currency === 'INR' ? (
              <>
                <IndianRupee className="w-3.5 h-3.5 text-amber-400 light:text-amber-600" />
                <span>INR</span>
              </>
            ) : (
              <>
                <DollarSign className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-600" />
                <span>USD</span>
              </>
            )}
          </button>

          {/* Direct Theme Toggle (Dark / Light) */}
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              className="p-1.5 rounded-xl bg-white/5 light:bg-slate-100 hover:bg-white/10 light:hover:bg-slate-200 border border-white/10 light:border-slate-200 cursor-pointer transition-colors"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`}
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600" />
              )}
            </button>
          )}

          {/* AI Build CTA */}
          <button
            type="button"
            onClick={onOpenAiRecommend}
            className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-500/20 cursor-pointer transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">AI Build</span>
          </button>

          {/* Tools Dropdown */}
          <div className="relative" ref={toolsRef}>
            <button
              type="button"
              onClick={() => setToolsOpen(!toolsOpen)}
              className="px-2.5 py-1.5 rounded-xl bg-white/5 light:bg-slate-100 hover:bg-white/10 border border-white/10 light:border-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <span className="hidden lg:inline">Tools</span>
              {triggeredAlertsCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              )}
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {toolsOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-[#0c0d14] light:bg-white border border-white/15 light:border-slate-200 shadow-2xl py-2 text-xs z-50">
                <button
                  type="button"
                  onClick={() => {
                    setToolsOpen(false);
                    onOpenSavedBuilds();
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-white/8 light:hover:bg-slate-100 flex items-center gap-2.5 cursor-pointer"
                >
                  <Bookmark className="w-4 h-4 text-emerald-400" />
                  <span>Saved Builds</span>
                </button>

                {onOpenCommunityGallery && (
                  <button
                    type="button"
                    onClick={() => {
                      setToolsOpen(false);
                      onOpenCommunityGallery();
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-white/8 light:hover:bg-slate-100 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Globe className="w-4 h-4 text-sky-400" />
                    <span>Community Gallery</span>
                  </button>
                )}

                {onOpenPriceAlerts && (
                  <button
                    type="button"
                    onClick={() => {
                      setToolsOpen(false);
                      onOpenPriceAlerts();
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-white/8 light:hover:bg-slate-100 flex items-center justify-between cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Bell className="w-4 h-4 text-amber-400" />
                      <span>Price Alerts</span>
                    </span>
                    {priceAlertsCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[10px]">
                        {priceAlertsCount}
                      </span>
                    )}
                  </button>
                )}

                {onOpenStressTest && (
                  <button
                    type="button"
                    onClick={() => {
                      setToolsOpen(false);
                      onOpenStressTest();
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-white/8 light:hover:bg-slate-100 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Flame className="w-4 h-4 text-orange-400" />
                    <span>Thermal &amp; PSU Stress Test</span>
                  </button>
                )}

                {onOpenPrePurchaseCheckpoint && (
                  <button
                    type="button"
                    onClick={() => {
                      setToolsOpen(false);
                      onOpenPrePurchaseCheckpoint();
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-white/8 light:hover:bg-slate-100 flex items-center gap-2.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Pre-Purchase Audit</span>
                  </button>
                )}

                <div className="my-1.5 border-t border-white/10 light:border-slate-200" />

                {onToggleTone && (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleTone();
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-white/8 light:hover:bg-slate-100 flex items-center justify-between cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      {tone === 'beginner' ? (
                        <BookOpen className="w-4 h-4 text-sky-400" />
                      ) : (
                        <Zap className="w-4 h-4 text-purple-400" />
                      )}
                      <span>AI Mode</span>
                    </span>
                    <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-white/10">
                      {tone}
                    </span>
                  </button>
                )}

                {onToggleTheme && (
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="w-full px-4 py-2.5 text-left hover:bg-white/8 light:hover:bg-slate-100 flex items-center justify-between cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      {theme === 'dark' ? (
                        <Moon className="w-4 h-4 text-indigo-400" />
                      ) : (
                        <Sun className="w-4 h-4 text-amber-400" />
                      )}
                      <span>Theme</span>
                    </span>
                    <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-white/10">
                      {theme}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setToolsOpen(false);
                    onOpenAdminPanel();
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-white/8 light:hover:bg-slate-100 flex items-center gap-2.5 cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-white/60" />
                  <span>Manage Catalog</span>
                </button>

                {onOpenFaq && (
                  <button
                    type="button"
                    onClick={() => {
                      setToolsOpen(false);
                      onOpenFaq();
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-white/8 light:hover:bg-slate-100 flex items-center gap-2.5 cursor-pointer"
                  >
                    <HelpCircle className="w-4 h-4 text-white/60" />
                    <span>PC Building FAQ</span>
                  </button>
                )}

                {itemCount > 0 && (
                  <>
                    <div className="my-1.5 border-t border-white/10 light:border-slate-200" />
                    <button
                      type="button"
                      onClick={() => {
                        setToolsOpen(false);
                        onResetBuild();
                      }}
                      className="w-full px-4 py-2.5 text-left hover:bg-rose-500/15 text-rose-400 flex items-center gap-2.5 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Reset Current Build</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Mobile Nav Toggle */}
          <button
            type="button"
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="md:hidden p-2 rounded-xl bg-white/5 border border-white/10 cursor-pointer"
            aria-label="Toggle Menu"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Navigation Strip */}
      {mobileNavOpen && (
        <div className="md:hidden px-4 pb-3 flex flex-wrap gap-2 border-t border-white/10 pt-2.5">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onChangeView(tab.id);
                  setMobileNavOpen(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-emerald-500 text-black font-bold'
                    : 'bg-white/5 text-white/75 border border-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
