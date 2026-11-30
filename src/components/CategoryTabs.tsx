import React, { useRef, useState, useEffect } from 'react';
import {
  Cpu,
  CircuitBoard,
  MemoryStick,
  Tv,
  HardDrive,
  Zap,
  Box,
  Fan,
  CheckCircle2,
  Circle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { BuildSelection, CategoryType } from '../types';

interface CategoryTabsProps {
  activeCategory: CategoryType;
  onSelectCategory: (category: CategoryType) => void;
  selections: BuildSelection;
}

const CATEGORIES: { id: CategoryType; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'cpu', label: 'CPU', icon: Cpu },
  { id: 'motherboard', label: 'Motherboard', icon: CircuitBoard },
  { id: 'ram', label: 'RAM', icon: MemoryStick },
  { id: 'gpu', label: 'GPU', icon: Tv },
  { id: 'storage', label: 'Storage', icon: HardDrive },
  { id: 'psu', label: 'Power Supply', icon: Zap },
  { id: 'case', label: 'Case', icon: Box },
  { id: 'cooler', label: 'CPU Cooler', icon: Fan },
];

export const CategoryTabs: React.FC<CategoryTabsProps> = ({
  activeCategory,
  onSelectCategory,
  selections,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeTabRef = useRef<HTMLButtonElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 5);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 5);
  };

  useEffect(() => {
    checkScroll();
    // Re-check after brief delay to allow layout calculation
    const timer = setTimeout(checkScroll, 100);
    window.addEventListener('resize', checkScroll);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', checkScroll);
    };
  }, [selections]);

  // Center active tab when activeCategory changes
  useEffect(() => {
    if (activeTabRef.current) {
      activeTabRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center',
      });
    }
    checkScroll();
  }, [activeCategory]);

  const handleScroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const scrollAmount = 220;
    scrollRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  return (
    <div className="bg-[#08090e]/90 light:bg-white/90 backdrop-blur-md border-b border-white/10 light:border-slate-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 relative group">
        {/* Left Scroll Gradient Fade & Circular Arrow Button */}
        {canScrollLeft && (
          <div className="absolute left-0 sm:left-2 top-0 bottom-0 z-20 flex items-center pr-6 pl-1 bg-gradient-to-r from-[#080808] via-[#080808]/90 to-transparent pointer-events-none">
            <button
              onClick={() => handleScroll('left')}
              className="p-1.5 rounded-full bg-slate-900/95 border border-emerald-500/40 text-emerald-400 hover:text-emerald-300 hover:border-emerald-400 hover:bg-black shadow-md shadow-black/80 transition-all pointer-events-auto cursor-pointer flex items-center justify-center shrink-0"
              title="Scroll left"
              aria-label="Scroll category tabs left"
            >
              <ChevronLeft className="w-4 h-4 text-emerald-400" />
            </button>
          </div>
        )}

        {/* Right Scroll Gradient Fade & Circular Arrow Button */}
        {canScrollRight && (
          <div className="absolute right-0 sm:right-2 top-0 bottom-0 z-20 flex items-center pl-6 pr-1 bg-gradient-to-l from-[#080808] via-[#080808]/90 to-transparent pointer-events-none">
            <button
              onClick={() => handleScroll('right')}
              className="p-1.5 rounded-full bg-slate-900/95 border border-emerald-500/40 text-emerald-400 hover:text-emerald-300 hover:border-emerald-400 hover:bg-black shadow-md shadow-black/80 transition-all pointer-events-auto cursor-pointer flex items-center justify-center shrink-0"
              title="Scroll right"
              aria-label="Scroll category tabs right"
            >
              <ChevronRight className="w-4 h-4 text-emerald-400" />
            </button>
          </div>
        )}

        {/* Scrollable Container without visible scrollbar */}
        <div
          ref={scrollRef}
          onScroll={checkScroll}
          className="flex items-center gap-1.5 overflow-x-auto py-2.5 scroll-smooth no-scrollbar"
        >
          {CATEGORIES.map((cat, idx) => {
            const Icon = cat.icon;
            const isCompleted = !!selections[cat.id];
            const isActive = activeCategory === cat.id;

            return (
              <button
                key={cat.id}
                ref={isActive ? activeTabRef : null}
                onClick={() => onSelectCategory(cat.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all border shrink-0 cursor-pointer ${
                  isActive && isCompleted
                    ? 'bg-emerald-500/15 border-emerald-400 text-white light:text-emerald-900 font-bold ring-1 ring-emerald-500/50 shadow-md shadow-emerald-500/10'
                    : isActive && !isCompleted
                    ? 'bg-white/10 light:bg-emerald-50 border-emerald-400 text-emerald-300 light:text-emerald-700 font-semibold ring-1 ring-emerald-400/30'
                    : !isActive && isCompleted
                    ? 'bg-emerald-950/30 light:bg-emerald-50 border-emerald-500/30 text-emerald-200 light:text-emerald-800 hover:bg-emerald-900/40'
                    : 'bg-transparent border-white/10 light:border-slate-200 text-white/45 light:text-slate-500 hover:bg-white/5 light:hover:bg-slate-100 hover:text-white/80 light:hover:text-slate-900'
                }`}
              >
                <span
                  className={`text-[10px] font-mono ${
                    isActive
                      ? 'opacity-70 text-emerald-300'
                      : isCompleted
                      ? 'opacity-70 text-emerald-400'
                      : 'opacity-40 text-white'
                  }`}
                >
                  0{idx + 1}
                </span>
                <Icon
                  className={`w-3.5 h-3.5 ${
                    isActive
                      ? 'text-emerald-400'
                      : isCompleted
                      ? 'text-emerald-400'
                      : 'text-white/40'
                  }`}
                />
                <span>{cat.label}</span>

                {isCompleted ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <Circle
                    className={`w-3 h-3 shrink-0 ${
                      isActive ? 'text-emerald-400/50' : 'text-white/20'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
