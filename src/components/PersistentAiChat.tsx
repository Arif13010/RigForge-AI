import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  Zap,
  TrendingUp,
  Bot,
  User,
  ShieldCheck,
  ShieldAlert,
  Minimize2,
  Maximize2,
  HelpCircle,
  RotateCcw,
  Copy,
  Check,
  Wand2,
  Flame,
  Wrench,
} from 'lucide-react';
import {
  BuildSelection,
  CategoryType,
  ChatMessage,
  ChatSuggestedAction,
  CompatibilityReport,
  ExplanationTone,
  Product,
  UpgradePathReport,
} from '../types';
import { generateLocalUpgradePath } from '../utils/upgradePathHelper';
import { generateLocalAssistantReply } from '../utils/aiAssistantEngine';
import { computeBuildAdvisor } from '../utils/buildAdvisor';
import { CurrencyCode, formatCompactPrice, formatPrice } from '../utils/currency';

interface PersistentAiChatProps {
  buildSessionId?: number;
  selections: BuildSelection;
  catalog: Product[];
  compatibilityReport: CompatibilityReport;
  primaryUseCases?: string[];
  totalBudget?: number;
  tone?: ExplanationTone;
  currency?: CurrencyCode;
  onToggleTone?: () => void;
  onApplyProductFix?: (product: Product) => void;
  onAutoComplete?: () => void;
  onOpenCompatibilityReport?: () => void;
  onOpenStressTest?: () => void;
  onOpenAiRecommend?: () => void;
}

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const cleanedLine = line
      .replace(/^\[HARD FACT\]:?\s*/i, '')
      .replace(/^\[AI RECOMMENDATION\]:?\s*/i, '');
    const isHardFactLine = /^\[HARD FACT\]/i.test(line.trim());
    const isRecLine = /^\[AI RECOMMENDATION\]/i.test(line.trim());

    const parts = cleanedLine.split(/(\*\*[^*]+\*\*)/g).map((seg, segIdx) => {
      if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
        return (
          <strong key={segIdx} className="font-semibold text-white light:text-slate-900">
            {seg.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={segIdx}>{seg}</React.Fragment>;
    });

    return (
      <div
        key={lineIdx}
        className={`${lineIdx > 0 ? 'mt-1.5' : ''} ${
          line.trim().startsWith('•') ? 'pl-1.5' : ''
        }`}
      >
        {isHardFactLine && (
          <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 light:bg-sky-100 light:text-sky-800 font-mono text-[9px] font-bold uppercase align-middle">
            Fact
          </span>
        )}
        {isRecLine && (
          <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 light:bg-emerald-100 light:text-emerald-800 font-mono text-[9px] font-bold uppercase align-middle">
            Advice
          </span>
        )}
        <span>{parts}</span>
      </div>
    );
  });
}

export const PersistentAiChat: React.FC<PersistentAiChatProps> = ({
  buildSessionId = 0,
  selections,
  catalog,
  compatibilityReport,
  primaryUseCases = [],
  tone = 'beginner',
  currency = 'INR',
  onToggleTone,
  onApplyProductFix,
  onAutoComplete,
  onOpenCompatibilityReport,
  onOpenStressTest,
  onOpenAiRecommend,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'upgradePath'>('chat');

  const createWelcomeMessage = (): ChatMessage => ({
    id: `welcome-${Date.now()}`,
    sender: 'ai',
    text:
      'Hello! I am your **RigForge AI Hardware Assistant**. I see your live parts, compatibility rules, FPS estimates, and wattage in real time—ask anything or tap a quick check below.',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    confidenceTag: 'recommendation',
  });

  const [messages, setMessages] = useState<ChatMessage[]>([createWelcomeMessage()]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [appliedActionKeys, setAppliedActionKeys] = useState<Record<string, boolean>>({});

  // Upgrade Path State
  const [upgradeReport, setUpgradeReport] = useState<UpgradePathReport | null>(null);
  const [loadingUpgrade, setLoadingUpgrade] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastSessionIdRef = useRef<number>(buildSessionId);
  const lastSelectionsRef = useRef<Record<string, string>>(
    Object.fromEntries(
      (Object.entries(selections) as [CategoryType, Product | undefined][])
        .filter(([, p]) => !!p)
        .map(([cat, p]) => [cat, p!.id])
    )
  );

  const resetChatForBuild = (nextSelections: BuildSelection) => {
    const nextCount = Object.values(nextSelections).filter(Boolean).length;
    const nextTotal = Object.values(nextSelections).reduce((sum, p) => sum + (p?.price || 0), 0);
    setMessages([
      nextCount > 0
        ? {
            id: `welcome-${Date.now()}`,
            sender: 'ai',
            text: `New build loaded (**${nextCount}/8 parts**, **${formatPrice(nextTotal, currency)}**). Previous chat was cleared so I only analyze this configuration—ask anything or ask for **red flags**.`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            confidenceTag: 'recommendation',
          }
        : createWelcomeMessage(),
    ]);
    setAppliedActionKeys({});
    setUpgradeReport(null);
    setInputText('');
    setActiveTab('chat');
  };

  // Auto-reset chat whenever a new build is loaded or reset from App.tsx
  useEffect(() => {
    if (buildSessionId === lastSessionIdRef.current) return;
    lastSessionIdRef.current = buildSessionId;
    lastSelectionsRef.current = Object.fromEntries(
      (Object.entries(selections) as [CategoryType, Product | undefined][])
        .filter(([, p]) => !!p)
        .map(([cat, p]) => [cat, p!.id])
    );
    resetChatForBuild(selections);
  }, [buildSessionId]);

  // Also auto-reset if the build is cleared to 0 parts or >=3 parts change at once
  useEffect(() => {
    const currentMap: Record<string, string> = {};
    (Object.entries(selections) as [CategoryType, Product | undefined][]).forEach(([cat, p]) => {
      if (p) currentMap[cat] = p.id;
    });
    const prevMap = lastSelectionsRef.current;
    const prevKeys = Object.keys(prevMap);
    const currKeys = Object.keys(currentMap);
    const allCats = new Set([...prevKeys, ...currKeys]);
    let changedCount = 0;
    allCats.forEach((cat) => {
      if (prevMap[cat] !== currentMap[cat]) changedCount++;
    });

    const clearedToEmpty = prevKeys.length > 0 && currKeys.length === 0;
    const majorBuildSwitch = prevKeys.length > 0 && changedCount >= 3;

    lastSelectionsRef.current = currentMap;

    if (clearedToEmpty || majorBuildSwitch) {
      resetChatForBuild(selections);
    }
  }, [selections]);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isMinimized, activeTab]);

  const selectedCount = Object.values(selections).filter(Boolean).length;
  const missingCount = 8 - selectedCount;
  const catalogMap = useMemo(() => new Map(catalog.map((p) => [p.id, p])), [catalog]);
  const advisor = useMemo(
    () => computeBuildAdvisor(selections, catalog, primaryUseCases),
    [selections, catalog, primaryUseCases]
  );

  const quickPrompts = useMemo(() => {
    const prompts: { label: string; query: string; icon: React.ReactNode }[] = [];
    if (compatibilityReport.issues.length > 0) {
      prompts.push({
        label: `Fix ${compatibilityReport.issues.length} Issue(s)`,
        query: 'What compatibility conflicts do I have and how do I fix them?',
        icon: <Wrench className="w-3 h-3 text-rose-400" />,
      });
    }
    if (selectedCount === 0) {
      prompts.push({
        label: 'How do I start?',
        query: 'How should I start building my PC?',
        icon: <Sparkles className="w-3 h-3 text-emerald-400" />,
      });
    } else {
      prompts.push({
        label: 'Bottleneck Check',
        query: 'Is my CPU and GPU balanced or is there a bottleneck?',
        icon: <Zap className="w-3 h-3 text-emerald-400" />,
      });
      prompts.push({
        label: 'Game FPS',
        query: 'Can I play AAA games like Cyberpunk at 1440p high settings?',
        icon: <Sparkles className="w-3 h-3 text-sky-400" />,
      });
      prompts.push({
        label: 'PSU & Thermals',
        query: 'Is my PSU wattage and CPU cooling headroom sufficient?',
        icon: <Flame className="w-3 h-3 text-amber-400" />,
      });
      if (missingCount > 0) {
        prompts.push({
          label: `Missing (${missingCount})`,
          query: 'What parts am I still missing to complete this build?',
          icon: <HelpCircle className="w-3 h-3 text-purple-400" />,
        });
      } else {
        prompts.push({
          label: 'Why 32GB RAM?',
          query: 'Is my RAM setup optimal or should I upgrade?',
          icon: <HelpCircle className="w-3 h-3 text-purple-400" />,
        });
      }
    }
    return prompts;
  }, [compatibilityReport.issues.length, selectedCount, missingCount]);

  const fetchUpgradePath = async () => {
    setLoadingUpgrade(true);
    setActiveTab('upgradePath');

    const selectionsPayload: Record<string, string> = {};
    (Object.entries(selections) as [CategoryType, Product | undefined][]).forEach(([cat, p]) => {
      if (p) selectionsPayload[cat] = p.id;
    });

    try {
      const res = await fetch('/api/ai/upgrade-path', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selections: selectionsPayload,
          primaryUseCases,
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned status ${res.status}`);
      }

      const data = await res.json();
      if (data && data.primaryTarget && Array.isArray(data.steps)) {
        setUpgradeReport(data);
        return;
      }
      throw new Error('Invalid upgrade report structure');
    } catch (err) {
      console.warn('Falling back to local upgrade path calculation:', err);
      setUpgradeReport(generateLocalUpgradePath(selections, primaryUseCases || []));
    } finally {
      setLoadingUpgrade(false);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend || inputText;
    if (!query.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!textToSend) setInputText('');
    setLoading(true);
    setActiveTab('chat');

    const selectionsPayload: Record<string, string> = {};
    (Object.entries(selections) as [CategoryType, Product | undefined][]).forEach(([cat, p]) => {
      if (p) selectionsPayload[cat] = p.id;
    });

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages,
          question: query.trim(),
          selections: selectionsPayload,
          primaryUseCases,
          tone,
          currency,
        }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: data.text || 'I analyzed your build with current hardware standards.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        confidenceTag: data.confidenceTag || 'recommendation',
        relatedParts: data.relatedParts,
        suggestedActions: data.suggestedActions,
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      const local = generateLocalAssistantReply({
        question: query.trim(),
        selections,
        catalog,
        primaryUseCases,
        tone,
        currency,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-local-${Date.now()}`,
          sender: 'ai',
          text: local.text,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          confidenceTag: local.confidenceTag,
          relatedParts: local.relatedParts,
          suggestedActions: local.suggestedActions,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleActionClick = (msgId: string, idx: number, action: ChatSuggestedAction) => {
    const key = `${msgId}-${idx}`;
    if (action.type === 'apply_part') {
      const target = action.product || (action.productId ? catalogMap.get(action.productId) : undefined);
      if (target && onApplyProductFix) {
        onApplyProductFix(target);
        setAppliedActionKeys((prev) => ({ ...prev, [key]: true }));
      }
    } else if (action.type === 'auto_complete' && onAutoComplete) {
      onAutoComplete();
      setAppliedActionKeys((prev) => ({ ...prev, [key]: true }));
    } else if (action.type === 'open_compat' && onOpenCompatibilityReport) {
      onOpenCompatibilityReport();
    } else if (action.type === 'open_stress' && onOpenStressTest) {
      onOpenStressTest();
    } else if (action.type === 'open_ai_generator' && onOpenAiRecommend) {
      onOpenAiRecommend();
    }
  };

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className={`fixed bottom-4 right-4 sm:bottom-6 sm:right-6 ${
        isOpen ? 'z-50' : 'z-40'
      } flex flex-col items-end pointer-events-none`}
    >
      {/* Floating Toggle Button when closed */}
      {!isOpen && (
        <button
          id="btn-open-ai-chat"
          onClick={() => {
            setIsOpen(true);
            setIsMinimized(false);
          }}
          title="AI Hardware Assistant"
          aria-label="AI Hardware Assistant"
          className="pointer-events-auto group relative flex items-center h-12 sm:h-13 p-3 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold rounded-full shadow-2xl shadow-emerald-500/30 transition-all duration-300 transform hover:scale-105 active:scale-95 cursor-pointer border border-emerald-300/40 shrink-0"
        >
          <div className="relative flex items-center justify-center shrink-0">
            <Bot className="w-6 h-6 text-black shrink-0" />
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-black opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-950"></span>
            </span>
          </div>

          <div className="max-w-0 group-hover:max-w-xs overflow-hidden transition-all duration-300 ease-in-out flex items-center whitespace-nowrap opacity-0 group-hover:opacity-100 group-hover:ml-2.5">
            <span className="text-xs uppercase tracking-wider font-extrabold pr-1">
              AI Hardware Assistant
            </span>
            {selectedCount > 0 && (
              <span className="ml-1 px-2 py-0.5 bg-black/80 text-emerald-400 rounded-full text-[10px] font-mono">
                {selectedCount}/8 · {formatCompactPrice(compatibilityReport.metrics.totalPrice, currency)}
              </span>
            )}
          </div>

          {selectedCount > 0 && (
            <span className="group-hover:hidden absolute -top-1 -left-1 px-1.5 py-0.5 bg-black text-emerald-400 border border-emerald-400/50 rounded-full text-[9px] font-mono font-bold shadow-md">
              {selectedCount}
            </span>
          )}
        </button>
      )}

      {/* Floating Chat Box Container */}
      {isOpen && (
        <div
          className={`pointer-events-auto bg-[#0b0d14] light:bg-white border border-white/12 light:border-slate-200 text-white light:text-slate-900 rounded-2xl shadow-2xl overflow-hidden flex flex-col transition-all duration-300 ${
            isMinimized
              ? 'w-80 h-14'
              : isExpanded
              ? 'w-[94vw] sm:w-[540px] h-[680px] max-h-[86vh]'
              : 'w-[92vw] sm:w-[430px] h-[600px] max-h-[84vh]'
          }`}
        >
          {/* Header */}
          <div className="px-4 py-3 bg-[#111420] light:bg-slate-50 border-b border-white/10 light:border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 light:bg-emerald-100 border border-emerald-500/35 light:border-emerald-300 flex items-center justify-center text-emerald-400 light:text-emerald-700 shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="text-xs font-bold uppercase tracking-wider truncate">
                    RigForge AI Assistant
                  </h3>
                  {onToggleTone && (
                    <button
                      type="button"
                      onClick={onToggleTone}
                      className="px-1.5 py-0.5 bg-emerald-500/15 light:bg-emerald-100 hover:bg-emerald-500/25 border border-emerald-500/35 light:border-emerald-300 text-[9px] text-emerald-300 light:text-emerald-800 font-mono font-bold uppercase rounded cursor-pointer"
                      title="Switch between Beginner and Enthusiast explanation tone"
                    >
                      {tone === 'beginner' ? 'Beginner' : 'Enthusiast'}
                    </button>
                  )}
                </div>
                <p className="text-[10px] font-mono text-white/55 light:text-slate-500 truncate mt-0.5">
                  {selectedCount > 0
                    ? `${selectedCount}/8 parts · ${formatCompactPrice(compatibilityReport.metrics.totalPrice, currency)} · ${compatibilityReport.metrics.estimatedSystemWattage}W`
                    : 'No parts selected yet'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setMessages([createWelcomeMessage()]);
                  setAppliedActionKeys({});
                  setUpgradeReport(null);
                  setInputText('');
                }}
                className="p-1.5 text-white/45 light:text-slate-500 hover:text-white light:hover:text-slate-900 rounded-lg transition-colors cursor-pointer"
                title="Reset Conversation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsExpanded((v) => !v);
                  setIsMinimized(false);
                }}
                className="hidden sm:inline-flex p-1.5 text-white/45 light:text-slate-500 hover:text-white light:hover:text-slate-900 rounded-lg transition-colors cursor-pointer"
                title={isExpanded ? 'Compact Width' : 'Expand Width'}
              >
                {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1.5 text-white/45 light:text-slate-500 hover:text-white light:hover:text-slate-900 rounded-lg transition-colors cursor-pointer"
                title={isMinimized ? 'Restore' : 'Minimize'}
              >
                <span className="block w-3 h-0.5 bg-current my-1.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-white/45 light:text-slate-500 hover:text-white light:hover:text-slate-900 rounded-lg transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Live Build Pulse Strip + Tab Bar */}
              <div className="border-b border-white/10 light:border-slate-200 bg-white/[0.02] light:bg-slate-50/70">
                {selectedCount > 0 && (
                  <div className="px-3.5 py-1.5 border-b border-white/5 light:border-slate-200 flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="flex items-center gap-1.5">
                      {compatibilityReport.isCompatible ? (
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-600" />
                      ) : (
                        <ShieldAlert className="w-3.5 h-3.5 text-rose-400 light:text-rose-600" />
                      )}
                      <span
                        className={
                          compatibilityReport.isCompatible
                            ? 'text-emerald-300 light:text-emerald-700 font-semibold'
                            : 'text-rose-300 light:text-rose-700 font-semibold'
                        }
                      >
                        {compatibilityReport.isCompatible
                          ? compatibilityReport.hasWarnings
                            ? `${compatibilityReport.issues.length} Advisory`
                            : 'Compatible'
                          : `${compatibilityReport.issues.filter((i) => i.severity === 'blocker').length} Conflict(s)`}
                      </span>
                    </span>
                    <span className="text-white/55 light:text-slate-600">
                      {advisor.bottleneckStatus !== 'Incomplete'
                        ? `Synergy: ${advisor.balanceScore}/100`
                        : `${8 - selectedCount} slots left`}
                    </span>
                  </div>
                )}

                <div className="flex px-3 pt-2 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setActiveTab('chat')}
                    className={`pb-2 px-3 flex items-center gap-1.5 border-b-2 uppercase tracking-wider transition-colors cursor-pointer ${
                      activeTab === 'chat'
                        ? 'border-emerald-500 text-emerald-400 light:text-emerald-700 font-bold'
                        : 'border-transparent text-white/45 light:text-slate-500 hover:text-white light:hover:text-slate-900'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Ask Q&amp;A</span>
                  </button>

                  <button
                    type="button"
                    onClick={fetchUpgradePath}
                    className={`pb-2 px-3 flex items-center gap-1.5 border-b-2 uppercase tracking-wider transition-colors cursor-pointer ${
                      activeTab === 'upgradePath'
                        ? 'border-emerald-500 text-emerald-400 light:text-emerald-700 font-bold'
                        : 'border-transparent text-white/45 light:text-slate-500 hover:text-white light:hover:text-slate-900'
                    }`}
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Upgrade Path</span>
                  </button>
                </div>
              </div>

              {/* Body Content */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                {activeTab === 'chat' && (
                  <>
                    {/* Dynamic Build-Aware Quick Chips */}
                    <div className="flex flex-wrap gap-1.5 pb-2 border-b border-white/8 light:border-slate-200">
                      {quickPrompts.map((qp) => (
                        <button
                          key={qp.label}
                          type="button"
                          onClick={() => handleSendMessage(qp.query)}
                          className="px-2.5 py-1 bg-white/5 light:bg-slate-100 hover:bg-emerald-500/12 light:hover:bg-emerald-50 border border-white/10 light:border-slate-200 hover:border-emerald-500/35 text-[10px] font-medium text-white/85 light:text-slate-700 hover:text-emerald-300 light:hover:text-emerald-800 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                        >
                          {qp.icon}
                          <span>{qp.label}</span>
                        </button>
                      ))}
                    </div>

                    {/* Messages */}
                    {messages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex gap-2.5 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        {m.sender === 'ai' && (
                          <div className="w-6 h-6 rounded-md bg-emerald-500/15 light:bg-emerald-100 border border-emerald-500/30 light:border-emerald-300 flex items-center justify-center text-emerald-400 light:text-emerald-700 shrink-0 mt-0.5">
                            <Bot className="w-3.5 h-3.5" />
                          </div>
                        )}

                        <div
                          className={`group/msg max-w-[86%] rounded-xl p-3 text-xs leading-relaxed ${
                            m.sender === 'user'
                              ? 'bg-emerald-500 text-black font-medium'
                              : 'bg-white/[0.04] light:bg-slate-50 border border-white/10 light:border-slate-200 text-white/90 light:text-slate-800'
                          }`}
                        >
                          {m.sender === 'ai' && (
                            <div className="mb-1.5 flex items-center justify-between gap-2">
                              {m.confidenceTag === 'fact' ? (
                                <span className="px-1.5 py-0.5 bg-sky-500/20 light:bg-sky-100 border border-sky-500/40 light:border-sky-300 text-sky-300 light:text-sky-800 text-[9px] font-mono rounded font-bold uppercase tracking-wider flex items-center gap-1">
                                  <ShieldCheck className="w-3 h-3 text-sky-400 light:text-sky-600" />
                                  HARD FACT
                                </span>
                              ) : m.confidenceTag === 'analysis' ? (
                                <span className="px-1.5 py-0.5 bg-purple-500/20 light:bg-purple-100 border border-purple-500/40 light:border-purple-300 text-purple-300 light:text-purple-800 text-[9px] font-mono rounded font-bold uppercase tracking-wider flex items-center gap-1">
                                  <Zap className="w-3 h-3 text-purple-400 light:text-purple-600" />
                                  BUILD ANALYSIS
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 bg-emerald-500/20 light:bg-emerald-100 border border-emerald-500/40 light:border-emerald-300 text-emerald-300 light:text-emerald-800 text-[9px] font-mono rounded font-bold uppercase tracking-wider flex items-center gap-1">
                                  <Sparkles className="w-3 h-3 text-emerald-400 light:text-emerald-600" />
                                  AI RECOMMENDATION
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => handleCopyMessage(m.id, m.text)}
                                className="opacity-0 group-hover/msg:opacity-100 text-white/40 light:text-slate-400 hover:text-white light:hover:text-slate-700 transition-opacity cursor-pointer"
                                title="Copy answer"
                              >
                                {copiedId === m.id ? (
                                  <Check className="w-3 h-3 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          )}

                          <div className="font-normal">
                            {m.sender === 'ai' ? renderFormattedText(m.text) : m.text}
                          </div>

                          {/* Actionable Inline Part / Tool Chips */}
                          {m.sender === 'ai' && m.suggestedActions && m.suggestedActions.length > 0 && (
                            <div className="mt-2.5 pt-2 border-t border-white/10 light:border-slate-200 flex flex-wrap gap-1.5">
                              {m.suggestedActions.map((act, idx) => {
                                const actionKey = `${m.id}-${idx}`;
                                const isDone = !!appliedActionKeys[actionKey];
                                return (
                                  <button
                                    key={actionKey}
                                    type="button"
                                    onClick={() => handleActionClick(m.id, idx, act)}
                                    disabled={isDone}
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                                      isDone
                                        ? 'bg-emerald-500/25 text-emerald-300 light:text-emerald-800 border border-emerald-500/40'
                                        : act.type === 'apply_part' || act.type === 'auto_complete'
                                        ? 'bg-emerald-500 hover:bg-emerald-400 text-black'
                                        : 'bg-white/10 light:bg-slate-200 hover:bg-white/15 light:hover:bg-slate-300 text-white light:text-slate-800'
                                    }`}
                                  >
                                    {isDone ? (
                                      <Check className="w-3 h-3" />
                                    ) : act.type === 'auto_complete' ? (
                                      <Wand2 className="w-3 h-3" />
                                    ) : act.type === 'apply_part' ? (
                                      <Wrench className="w-3 h-3" />
                                    ) : (
                                      <Sparkles className="w-3 h-3" />
                                    )}
                                    <span>{isDone ? 'Applied!' : act.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          <div
                            className={`text-[9px] mt-1 font-mono text-right ${
                              m.sender === 'user' ? 'text-black/65' : 'text-white/35 light:text-slate-400'
                            }`}
                          >
                            {m.timestamp}
                          </div>
                        </div>

                        {m.sender === 'user' && (
                          <div className="w-6 h-6 rounded-md bg-emerald-500 border border-emerald-400 flex items-center justify-center text-black shrink-0 mt-0.5 font-bold text-[10px]">
                            <User className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </div>
                    ))}

                    {loading && (
                      <div className="flex items-center gap-2 text-xs text-white/55 light:text-slate-500 p-2">
                        <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                        <span>Analyzing your live build telemetry...</span>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </>
                )}

                {/* UPGRADE PATH TAB */}
                {activeTab === 'upgradePath' && (
                  <div className="space-y-3.5 animate-fade-in">
                    {loadingUpgrade ? (
                      <div className="py-16 text-center space-y-3">
                        <div className="w-7 h-7 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
                        <p className="text-xs font-semibold text-white/55 light:text-slate-500">
                          Calculating ROI &amp; performance-gain upgrade trajectory...
                        </p>
                      </div>
                    ) : upgradeReport ? (
                      <div className="space-y-3">
                        <div className="p-3 bg-emerald-500/10 light:bg-emerald-50 border border-emerald-500/30 light:border-emerald-200 rounded-xl">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <div className="flex items-center gap-2 font-bold text-emerald-400 light:text-emerald-700 text-xs uppercase tracking-wider">
                              <TrendingUp className="w-4 h-4" />
                              <span>Primary Upgrade Objective</span>
                            </div>
                            <button
                              type="button"
                              onClick={fetchUpgradePath}
                              className="text-[10px] font-mono text-emerald-300 light:text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Refresh</span>
                            </button>
                          </div>
                          <p className="text-xs font-semibold text-white light:text-slate-900">
                            {upgradeReport.primaryTarget}
                          </p>
                          <p className="text-[11px] text-white/75 light:text-slate-600 mt-1">
                            {upgradeReport.overview}
                          </p>
                        </div>

                        <div className="space-y-2.5">
                          <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/45 light:text-slate-500">
                            6–18 Month Upgrade Roadmap
                          </h4>
                          {upgradeReport.steps.map((step, idx) => (
                            <div
                              key={idx}
                              className="p-3 bg-white/[0.03] light:bg-slate-50 border border-white/10 light:border-slate-200 rounded-xl space-y-1.5"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <span className="px-2 py-0.5 bg-emerald-500/20 light:bg-emerald-100 text-emerald-400 light:text-emerald-800 border border-emerald-500/30 light:border-emerald-300 font-mono font-bold text-[10px] rounded">
                                  {step.timeline}
                                </span>
                                <span className="text-[11px] font-bold text-emerald-300 light:text-emerald-700 font-mono">
                                  +{formatPrice(step.estimatedCost, currency)} (~+{step.performanceGainPercent}% Gain)
                                </span>
                              </div>

                              <div className="text-xs font-bold text-white light:text-slate-900 flex items-center justify-between gap-2">
                                <span>{step.suggestedUpgrade}</span>
                                <span className="text-[9px] uppercase px-1.5 py-0.5 bg-white/10 light:bg-slate-200 text-white/80 light:text-slate-700 rounded font-mono shrink-0">
                                  ROI: {step.valueRating}
                                </span>
                              </div>

                              <p className="text-[11px] text-white/70 light:text-slate-600 leading-relaxed">
                                {step.rationale}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="p-6 text-center text-xs text-white/55 light:text-slate-500">
                        Click &ldquo;Upgrade Path&rdquo; to generate a tailored 6–18 month hardware strategy.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Chat Input Footer */}
              {activeTab === 'chat' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="p-3 bg-[#111420] light:bg-slate-50 border-t border-white/10 light:border-slate-200 flex gap-2 shrink-0"
                >
                  <input
                    type="text"
                    placeholder="Ask about bottlenecks, FPS, cooling, upgrades..."
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    className="flex-1 px-3.5 py-2 bg-white/5 light:bg-white border border-white/10 light:border-slate-300 rounded-xl text-xs font-medium text-white light:text-slate-900 placeholder-white/35 light:placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={loading || !inputText.trim()}
                    className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-wider rounded-xl flex items-center gap-1 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
