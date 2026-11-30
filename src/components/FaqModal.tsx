import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  HelpCircle,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Flame,
  Zap,
  HardDrive,
  Maximize2,
  CheckCircle2,
  Sparkles,
  BookOpen,
  Bookmark,
  Settings,
  AlertTriangle,
  Globe,
  Monitor,
  DollarSign,
  ShoppingCart,
  PlusCircle,
  RefreshCw,
  Layers,
  Wrench,
  LucideIcon,
} from 'lucide-react';

interface FaqModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface FaqItem {
  id: string;
  question: string;
  category: 'Using the app' | 'PC building basics' | 'Buying/practical concerns' | 'Troubleshooting';
  icon: LucideIcon;
  answer: string;
}

const CATEGORIES = [
  { id: 'all', label: 'All Categories', icon: Layers },
  { id: 'Using the app', label: 'Using the App', icon: Sparkles },
  { id: 'PC building basics', label: 'PC Building Basics', icon: Cpu },
  { id: 'Buying/practical concerns', label: 'Buying & Practical', icon: ShoppingCart },
  { id: 'Troubleshooting', label: 'Troubleshooting', icon: Wrench },
] as const;

const FAQ_ITEMS: FaqItem[] = [
  // --- CATEGORY 1: Using the app ---
  {
    id: 'app_compat',
    category: 'Using the app',
    icon: CheckCircle2,
    question: 'How does the compatibility checker work?',
    answer:
      'Our automated rules engine evaluates physical dimensions (CPU cooler height, GPU length), electrical socket types (AM5, LGA1700), RAM generations (DDR4 vs DDR5), and power supply wattage in real-time. Whenever you add or swap a part, it validates physical clearances and power limits instantly, highlighting any conflicts before you buy.',
  },
  {
    id: 'app_future_proof',
    category: 'Using the app',
    icon: Sparkles,
    question: 'What does the Future-Proof Score mean?',
    answer:
      'The Future-Proof Score calculates how well your build will handle upcoming software demands and future component upgrades over the next 3–5 years. It considers motherboard upgrade paths (like AM5 or PCIe 5.0 support), power supply headroom, and overall memory bandwidth to give you a clear longevity rating.',
  },
  {
    id: 'app_modes',
    category: 'Using the app',
    icon: BookOpen,
    question: "What's the difference between Beginner Mode and Enthusiast Mode?",
    answer:
      'Beginner Mode explains hardware specs using simple real-world analogies (like comparing RAM to a desk surface or GPUs to artists) so anyone can understand component choices. Enthusiast Mode switches to precise technical specs, clock speeds, VRM phase counts, PCIe lane configurations, and latency timings for experienced builders.',
  },
  {
    id: 'app_save_export',
    category: 'Using the app',
    icon: Bookmark,
    question: 'How do I save or export my build?',
    answer:
      "You can save your current build configuration anytime by clicking the 'Saved Builds' button in the header and giving it a name. You can also export your build as a printable JSON, formatted text summary, or shareable link to send to friends or forums.",
  },
  {
    id: 'app_edit_saved',
    category: 'Using the app',
    icon: Settings,
    question: "Can I edit a build after I've saved it?",
    answer:
      "Yes! Opening any saved build from the 'Saved Builds' modal loads it directly into the active configurator studio. From there, you can swap components, update target budgets, check new compatibility warnings, and re-save or update your configuration at any time.",
  },
  {
    id: 'app_over_budget',
    category: 'Using the app',
    icon: AlertTriangle,
    question: 'What happens if my build goes over budget?',
    answer:
      "If your component total exceeds your set target budget, the header progress gauge turns red and displays an 'OVER BUDGET' alert banner. The studio highlights optional cost-saving recommendations without deleting any selected parts, helping you dial back costs where it hurts performance least.",
  },
  {
    id: 'app_ai_recommend',
    category: 'Using the app',
    icon: Sparkles,
    question: "How is the AI-recommended build chosen when I use 'AI Recommend'?",
    answer:
      'When you select a target budget and primary workload (Gaming, Workstation, or Balanced), our AI hardware assistant analyzes price-to-performance benchmarks to curate an optimal 8-part build. It ensures zero compatibility errors, balances CPU/GPU power ratios, and leaves power supply headroom.',
  },
  {
    id: 'app_community',
    category: 'Using the app',
    icon: Globe,
    question: 'Can I publish my build to the Community Gallery, and what info is made public?',
    answer:
      'Yes, you can publish your favorite builds to the Community Gallery so other users can view, like, or load your layout. Only your build name, component selections, total price, and optional description are visible—no personal account or contact data is ever shared.',
  },

  // --- CATEGORY 2: PC building basics (beginner education) ---
  {
    id: 'basic_cpu_vs_gpu',
    category: 'PC building basics',
    icon: Cpu,
    question: "What's the difference between a CPU and a GPU?",
    answer:
      'The CPU (Processor) acts as the central brain of your PC, executing instructions, game logic, and general operating system tasks. The GPU (Graphics Card) is specialized for rendering millions of pixels, 3D graphics, and complex visual effects simultaneously. Both work together in harmony for high-frame-rate gaming and media editing.',
  },
  {
    id: 'basic_integrated_graphics',
    category: 'PC building basics',
    icon: Monitor,
    question: 'Do I need a separate graphics card if my CPU has integrated graphics?',
    answer:
      'Integrated graphics (iGPU) inside processors like Intel UHD or AMD Radeon Graphics are fine for web browsing, office work, and 4K video playback. However, for modern 3D gaming, VR, or heavy video rendering, a dedicated graphics card (dGPU) from NVIDIA or AMD is essential to achieve smooth frame rates.',
  },
  {
    id: 'basic_ram_amount',
    category: 'PC building basics',
    icon: Zap,
    question: 'How much RAM do I actually need?',
    answer:
      '16GB is the baseline minimum for modern web browsing and light gaming. 32GB (2x16GB DDR5) is the sweet spot for modern AAA games, heavy multitasking with many browser tabs open, and content creation. 64GB+ is recommended primarily for 4K video editing, heavy 3D rendering, and running virtual machines.',
  },
  {
    id: 'basic_ssd_vs_hdd',
    category: 'PC building basics',
    icon: HardDrive,
    question: "What's the difference between an SSD and an HDD, and do I need both?",
    answer:
      'SSDs (Solid State Drives) use flash memory and load operating systems and games up to 10–20x faster than traditional HDDs (Hard Disk Drives). Traditional spinning HDDs offer cheap bulk storage for video archives, but NVMe M.2 SSDs are now affordable enough to serve as your primary drive for everything.',
  },
  {
    id: 'basic_psu_wattage',
    category: 'PC building basics',
    icon: Zap,
    question: 'Why does my PSU wattage matter?',
    answer:
      "The Power Supply Unit (PSU) delivers clean DC electricity to all your parts. Running a PSU too close to its maximum limit causes system crashes during peak GPU gaming power spikes. Choosing a PSU rated 20–30% higher than your build's total draw ensures quiet operation, cooler temperatures, and long-term reliability.",
  },
  {
    id: 'basic_socket_compat',
    category: 'PC building basics',
    icon: Cpu,
    question: "What does 'socket compatibility' mean for CPU and motherboard?",
    answer:
      'The CPU socket is the physical grid of pins on the motherboard where the processor sits (such as AMD AM5 or Intel LGA1700). A CPU must match its motherboard\'s socket type exactly to fit physically and communicate electrically. Our configurator automatically filters motherboards to match your chosen CPU.',
  },
  {
    id: 'basic_form_factors',
    category: 'PC building basics',
    icon: Maximize2,
    question: "What's the difference between ATX, mATX, and ITX case sizes?",
    answer:
      'ATX is standard full-size, offering max expansion slots and easy cable routing. Micro-ATX (mATX) is compact yet affordable with 4 RAM slots and 1-2 PCIe slots. Mini-ITX (ITX) is ultra-small for space-saving builds but requires careful cable management and compact component clearance checks.',
  },
  {
    id: 'basic_air_vs_liquid',
    category: 'PC building basics',
    icon: Flame,
    question: 'Do I need liquid cooling, or is air cooling enough?',
    answer:
      'Air cooling with dual-tower heatpipes is reliable, low-cost, and more than adequate for mainstream CPUs drawing under 150W. Liquid AIO coolers (240mm or 360mm) excel at keeping power-hungry flagship CPUs (like Intel Core i7/i9 or Ryzen 9) cool under sustained render workloads while delivering sleek aesthetic appeal.',
  },

  // --- CATEGORY 3: Buying/practical concerns ---
  {
    id: 'buy_prices_guarantee',
    category: 'Buying/practical concerns',
    icon: DollarSign,
    question: 'Are the prices in this app guaranteed accurate?',
    answer:
      'Prices in our catalog reflect estimated MSRP and average retail market prices. Because flash sales and retailer stock change dynamically, we recommend verifying final prices directly with retailers (like Amazon, Newegg, or Micro Center) before finalizing your purchase.',
  },
  {
    id: 'buy_where_to_buy',
    category: 'Buying/practical concerns',
    icon: ShoppingCart,
    question: "Where can I actually buy the parts once I've picked them?",
    answer:
      "Once your build is complete, use the 'Export & Purchase Options' modal to view direct buy links, price breakdown summaries, and printable merchant checklists for major online retailers and local computer supply stores.",
  },
  {
    id: 'buy_missing_part',
    category: 'Buying/practical concerns',
    icon: PlusCircle,
    question: "What if a part I want isn't in the catalog?",
    answer:
      'You can add custom parts or request catalog additions using the Admin Parts Catalog tool in the header menu. Alternatively, you can select the closest matching component spec in the studio to maintain accurate compatibility checks for power and dimensions.',
  },
  {
    id: 'buy_catalog_updates',
    category: 'Buying/practical concerns',
    icon: RefreshCw,
    question: 'How often is the product catalog updated?',
    answer:
      'Our catalog database is updated regularly as new GPU architectures, CPU generations, and memory modules launch from major hardware manufacturers. Admin users can also add or modify component specs live in the catalog anytime.',
  },

  // --- CATEGORY 4: Troubleshooting ---
  {
    id: 'trouble_compat_mismatch',
    category: 'Troubleshooting',
    icon: AlertTriangle,
    question: "Why does the compatibility checker say my parts don't match when I think they should?",
    answer:
      'Physical or electrical mismatches are often subtle—such as a tall RAM heatsink blocking a thick AIO radiator, or a motherboard requiring a BIOS update before recognizing a newer processor generation. Click the red warning badge in the studio to view precise millimeter measurements and socket details causing the alert.',
  },
  {
    id: 'trouble_bottleneck_help',
    category: 'Troubleshooting',
    icon: HelpCircle,
    question: "What should I do if I'm not sure which component is causing a bottleneck?",
    answer:
      "Use our interactive 'AI Hardware Assistant' chat floating in the bottom right! You can ask it to evaluate your active build, analyze CPU vs GPU pairing ratios for specific game titles, and get instant recommendations on which single part upgrade will yield the biggest performance boost.",
  },
];

export const FaqModal: React.FC<FaqModalProps> = ({ isOpen, onClose }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>('app_compat');

  // Horizontal scroll state & refs for category tabs
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4);
  };

  const handleScroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const scrollAmount = direction === 'left' ? -200 : 200;
    scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      // Check scroll state when modal opens or resizes
      const timer = setTimeout(() => {
        checkScroll();
      }, 50);
      window.addEventListener('resize', checkScroll);
      return () => {
        clearTimeout(timer);
        window.removeEventListener('resize', checkScroll);
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Filter items based on category and search query
  const filteredFaqs = FAQ_ITEMS.filter((item) => {
    const matchesCategory =
      selectedCategory === 'all' || item.category === selectedCategory;
    const query = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !query ||
      item.question.toLowerCase().includes(query) ||
      item.answer.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query);

    return matchesCategory && matchesSearch;
  });

  // Group filtered items by category in a deterministic order
  const categoryOrder: Array<FaqItem['category']> = [
    'Using the app',
    'PC building basics',
    'Buying/practical concerns',
    'Troubleshooting',
  ];

  const groupedFaqs = categoryOrder.map((catName) => {
    return {
      categoryName: catName,
      items: filteredFaqs.filter((item) => item.category === catName),
    };
  }).filter((group) => group.items.length > 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-3xl bg-[#0b0b0e] border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] mx-auto">
        {/* Header */}
        <div className="px-4 py-3.5 sm:px-6 sm:py-5 bg-black/60 border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-base font-bold uppercase tracking-wider text-white font-display truncate">
                Beginner Guide & FAQ Hub
              </h2>
              <p className="text-[11px] sm:text-xs text-white/50 truncate">
                22 clear, plain-English answers organized for PC builders
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-white/40 hover:text-white rounded-xl hover:bg-white/5 transition-colors cursor-pointer shrink-0"
            title="Close FAQ"
            aria-label="Close FAQ Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Filter Bar */}
        <div className="p-3 sm:p-4 bg-black/40 border-b border-white/10 shrink-0 space-y-2.5 sm:space-y-3 w-full min-w-0">
          {/* Keyword Search Input */}
          <div className="relative w-full min-w-0">
            <Search className="w-4 h-4 text-emerald-400 absolute left-3.5 top-2.5 sm:top-3 pointer-events-none" />
            <input
              type="text"
              placeholder="Search 22 topics (e.g., RAM, GPU, budget, compatibility)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-9 py-2 bg-white/5 border border-white/10 focus:border-emerald-500 rounded-xl text-xs text-white placeholder-white/40 focus:outline-none transition-colors truncate block min-w-0"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-2 text-white/40 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer transition-colors"
                title="Clear search"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Category Filter Pills Container with Responsive Scroll Indicators */}
          <div className="relative w-full min-w-0 group/catrow">
            {/* Left Scroll Gradient Fade & Circular Arrow Button */}
            {canScrollLeft && (
              <div className="absolute left-0 top-0 bottom-0 z-20 flex items-center pr-4 pl-0.5 bg-gradient-to-r from-[#0b0b0e] via-[#0b0b0e]/90 to-transparent pointer-events-none">
                <button
                  onClick={() => handleScroll('left')}
                  className="p-1.5 rounded-full bg-slate-900/95 border border-emerald-500/40 text-emerald-400 hover:text-emerald-300 hover:border-emerald-400 hover:bg-black shadow-md shadow-black/80 transition-all pointer-events-auto cursor-pointer flex items-center justify-center"
                  title="Scroll left"
                  aria-label="Scroll categories left"
                >
                  <ChevronLeft className="w-3.5 h-3.5 text-emerald-400" />
                </button>
              </div>
            )}

            {/* Right Scroll Gradient Fade & Circular Arrow Button */}
            {canScrollRight && (
              <div className="absolute right-0 top-0 bottom-0 z-20 flex items-center pl-4 pr-0.5 bg-gradient-to-l from-[#0b0b0e] via-[#0b0b0e]/95 to-transparent pointer-events-none">
                <button
                  onClick={() => handleScroll('right')}
                  className="p-1.5 rounded-full bg-slate-900/95 border border-emerald-500/40 text-emerald-400 hover:text-emerald-300 hover:border-emerald-400 hover:bg-black shadow-md shadow-black/80 transition-all pointer-events-auto cursor-pointer flex items-center justify-center"
                  title="Scroll right"
                  aria-label="Scroll categories right"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-emerald-400" />
                </button>
              </div>
            )}

            {/* Horizontally Scrollable Pills Row */}
            <div
              ref={scrollRef}
              onScroll={checkScroll}
              className="flex items-center gap-1.5 overflow-x-auto py-1.5 px-0.5 scroll-smooth snap-x snap-mandatory touch-pan-x min-w-0 w-full no-scrollbar"
            >
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isActive = selectedCategory === cat.id;

                return (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setSelectedCategory(cat.id);
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer border shrink-0 snap-start ${
                      isActive
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold shadow-md shadow-emerald-500/10 ring-1 ring-emerald-500/30'
                        : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="whitespace-nowrap">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* FAQ List Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {groupedFaqs.length === 0 ? (
            <div className="py-12 text-center text-xs text-white/50 space-y-2">
              <HelpCircle className="w-8 h-8 text-white/20 mx-auto" />
              <p className="text-white/70 font-medium">No matching questions found.</p>
              <p className="text-[11px] text-white/40">
                Try searching for keywords like "GPU", "power", "budget", or clear your filter.
              </p>
              <button
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCategory('all');
                }}
                className="mt-2 px-3 py-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-lg text-xs font-bold hover:bg-emerald-500/30 transition-colors"
              >
                Reset Search Filters
              </button>
            </div>
          ) : (
            groupedFaqs.map((group) => (
              <div key={group.categoryName} className="space-y-3">
                {/* Section Category Header */}
                <div className="flex items-center gap-2 pb-1 border-b border-white/10">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-md">
                    {group.categoryName}
                  </span>
                  <span className="text-[11px] font-mono text-white/40">
                    ({group.items.length} {group.items.length === 1 ? 'question' : 'questions'})
                  </span>
                </div>

                {/* FAQ Accordions for this category */}
                <div className="space-y-2">
                  {group.items.map((faq) => {
                    const isExpanded = expandedId === faq.id;
                    const Icon = faq.icon;

                    return (
                      <div
                        key={faq.id}
                        className={`border rounded-xl overflow-hidden transition-all ${
                          isExpanded
                            ? 'border-emerald-500/50 bg-emerald-950/10 shadow-lg shadow-emerald-500/5'
                            : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.05]'
                        }`}
                      >
                        <button
                          onClick={() => setExpandedId(isExpanded ? null : faq.id)}
                          className="w-full px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between text-left cursor-pointer gap-3"
                          aria-expanded={isExpanded}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-emerald-400 shrink-0">
                              <Icon className="w-3.5 h-3.5" />
                            </div>
                            <h3 className="text-xs sm:text-sm font-semibold text-white leading-snug">
                              {faq.question}
                            </h3>
                          </div>

                          <ChevronDown
                            className={`w-4 h-4 text-white/40 transition-transform duration-200 shrink-0 ${
                              isExpanded ? 'rotate-180 text-emerald-400' : ''
                            }`}
                          />
                        </button>

                        {isExpanded && (
                          <div className="px-4 pb-4 pt-2 sm:px-5 border-t border-white/5 text-xs text-white/85 font-light leading-relaxed bg-black/40">
                            {faq.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-black/60 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/50 shrink-0">
          <div className="flex items-center gap-1.5 text-emerald-400 font-mono text-[11px]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>22 Validated FAQ Topics • Real Hardware Rules Active</span>
          </div>
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl transition-colors cursor-pointer text-xs"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};
