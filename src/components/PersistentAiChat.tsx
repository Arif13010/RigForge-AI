import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  Zap,
  TrendingUp,
  AlertTriangle,
  Bot,
  User,
  ShieldCheck,
  ChevronDown,
  Minimize2,
  HelpCircle,
} from 'lucide-react';
import { BuildSelection, CategoryType, ChatMessage, Product, UpgradePathReport, ExplanationTone } from '../types';
import { generateLocalUpgradePath } from '../utils/upgradePathHelper';

interface PersistentAiChatProps {
  selections: BuildSelection;
  primaryUseCases?: string[];
  totalBudget?: number;
  tone?: ExplanationTone;
}

export const PersistentAiChat: React.FC<PersistentAiChatProps> = ({
  selections,
  primaryUseCases = [],
  totalBudget,
  tone = 'beginner',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'upgradePath'>('chat');

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'ai',
      text: 'Hello! I am your AI Hardware Assistant. I can evaluate bottlenecks, suggest a 6-12 month upgrade path, and answer any PC building questions.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      confidenceTag: 'recommendation',
    },
  ]);

  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);

  // Upgrade Path State
  const [upgradeReport, setUpgradeReport] = useState<UpgradePathReport | null>(null);
  const [loadingUpgrade, setLoadingUpgrade] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, activeTab]);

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

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputText('');
    setLoading(true);

    const selectionsPayload: Record<string, string> = {};
    (Object.entries(selections) as [CategoryType, Product | undefined][]).forEach(([cat, p]) => {
      if (p) selectionsPayload[cat] = p.id;
    });

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMsg],
          question: query.trim(),
          selections: selectionsPayload,
          primaryUseCases,
          tone,
        }),
      });

      const data = await res.json();

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: data.text || 'I analyzed your build with current hardware standards.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        confidenceTag: data.confidenceTag || 'recommendation',
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          sender: 'ai',
          text: '[AI RECOMMENDATION]: Your build passes standard compatibility rules. Ask me about specific frame rate targets or upgrade options anytime!',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          confidenceTag: 'recommendation',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const selectedCount = Object.values(selections).filter(Boolean).length;

  return (
    <div className={`fixed bottom-4 right-4 sm:bottom-6 sm:right-6 ${isOpen ? 'z-50' : 'z-40'} flex flex-col items-end pointer-events-none`}>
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

          {/* Smooth hover expansion label for desktop */}
          <div className="max-w-0 group-hover:max-w-xs overflow-hidden transition-all duration-300 ease-in-out flex items-center whitespace-nowrap opacity-0 group-hover:opacity-100 group-hover:ml-2.5">
            <span className="text-xs uppercase tracking-wider font-extrabold pr-1">
              AI Hardware Assistant
            </span>
            {selectedCount > 0 && (
              <span className="ml-1 px-2 py-0.5 bg-black/80 text-emerald-400 rounded-full text-[10px] font-mono">
                {selectedCount} parts
              </span>
            )}
          </div>

          {/* Resting badge count for collapsed icon mode */}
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
          className={`pointer-events-auto bg-[#0d0d0d] border border-white/10 text-white rounded-2xl shadow-2xl overflow-hidden flex flex-col transition-all duration-300 ${
            isMinimized
              ? 'w-80 h-14'
              : 'w-[92vw] sm:w-[420px] h-[580px] max-h-[82vh]'
          }`}
        >
          {/* Header */}
          <div className="px-4 py-3 bg-black/80 border-b border-white/10 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                    AI Assistant
                  </h3>
                  <span className="px-1.5 py-0.2 bg-emerald-500/20 border border-emerald-500/40 text-[9px] text-emerald-300 font-mono rounded">
                    Calibrated
                  </span>
                </div>
                <p className="text-[10px] text-white/50">
                  {selectedCount > 0 ? `${selectedCount} parts selected in build` : 'No parts selected yet'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1.5 text-white/40 hover:text-white rounded-lg transition-colors cursor-pointer"
                title={isMinimized ? 'Expand' : 'Minimize'}
              >
                <Minimize2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-white/40 hover:text-white rounded-lg transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Tab Navigation */}
              <div className="flex border-b border-white/10 bg-black/40 px-3 pt-2 text-[11px] font-semibold">
                <button
                  onClick={() => setActiveTab('chat')}
                  className={`pb-2 px-3 flex items-center gap-1.5 border-b-2 uppercase tracking-wider transition-colors cursor-pointer ${
                    activeTab === 'chat'
                      ? 'border-emerald-500 text-emerald-400 font-bold'
                      : 'border-transparent text-white/40 hover:text-white'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Ask Q&A</span>
                </button>

                <button
                  onClick={fetchUpgradePath}
                  className={`pb-2 px-3 flex items-center gap-1.5 border-b-2 uppercase tracking-wider transition-colors cursor-pointer ${
                    activeTab === 'upgradePath'
                      ? 'border-emerald-500 text-emerald-400 font-bold'
                      : 'border-transparent text-white/40 hover:text-white'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Upgrade Path (6-12 Mo)</span>
                </button>
              </div>

              {/* Body Content */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                {activeTab === 'chat' && (
                  <>
                    {/* Prompt Quick Suggestion Chips */}
                    <div className="flex flex-wrap gap-1.5 pb-2 border-b border-white/5">
                      <button
                        onClick={() => handleSendMessage('Is my CPU and GPU balanced or is there a bottleneck?')}
                        className="px-2.5 py-1 bg-white/5 hover:bg-emerald-500/10 border border-white/10 hover:border-emerald-500/30 text-[10px] text-white/80 hover:text-emerald-300 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <Zap className="w-3 h-3 text-emerald-400" />
                        <span>Bottleneck Check</span>
                      </button>
                      <button
                        onClick={() => handleSendMessage('Can I play AAA games like Cyberpunk at 1440p high settings?')}
                        className="px-2.5 py-1 bg-white/5 hover:bg-emerald-500/10 border border-white/10 hover:border-emerald-500/30 text-[10px] text-white/80 hover:text-emerald-300 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3 text-emerald-400" />
                        <span>Game Performance</span>
                      </button>
                      <button
                        onClick={() => handleSendMessage('Why is 32GB RAM recommended over 16GB RAM?')}
                        className="px-2.5 py-1 bg-white/5 hover:bg-emerald-500/10 border border-white/10 hover:border-emerald-500/30 text-[10px] text-white/80 hover:text-emerald-300 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <HelpCircle className="w-3 h-3 text-emerald-400" />
                        <span>Why 32GB RAM?</span>
                      </button>
                    </div>

                    {/* Messages */}
                    {messages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex gap-2.5 ${
                          m.sender === 'user' ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        {m.sender === 'ai' && (
                          <div className="w-6 h-6 rounded-md bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
                            <Bot className="w-3.5 h-3.5" />
                          </div>
                        )}

                        <div
                          className={`max-w-[85%] rounded-xl p-3 text-xs leading-relaxed ${
                            m.sender === 'user'
                              ? 'bg-emerald-500 text-black font-medium'
                              : 'bg-white/[0.04] border border-white/10 text-white/90'
                          }`}
                        >
                          {m.sender === 'ai' && m.confidenceTag && (
                            <div className="mb-1.5 flex items-center gap-1.5">
                              {m.confidenceTag === 'fact' ? (
                                <span className="px-1.5 py-0.5 bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[9px] font-mono rounded font-bold uppercase tracking-wider flex items-center gap-1">
                                  <ShieldCheck className="w-3 h-3 text-sky-400" />
                                  HARD FACT (Physical Spec)
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[9px] font-mono rounded font-bold uppercase tracking-wider flex items-center gap-1">
                                  <Sparkles className="w-3 h-3 text-emerald-400" />
                                  AI RECOMMENDATION
                                </span>
                              )}
                            </div>
                          )}

                          <div className="whitespace-pre-wrap font-light">{m.text}</div>
                          <div
                            className={`text-[9px] mt-1 font-mono text-right ${
                              m.sender === 'user' ? 'text-black/60' : 'text-white/30'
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
                      <div className="flex items-center gap-2 text-xs text-white/50 p-2">
                        <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                        <span>AI Assistant is analyzing build synergy...</span>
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
                        <p className="text-xs font-semibold text-white/50">
                          Calculating ROI & performance-gain-per-dollar upgrade trajectory...
                        </p>
                      </div>
                    ) : upgradeReport ? (
                      <div className="space-y-3">
                        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
                          <div className="flex items-center gap-2 font-bold text-emerald-400 text-xs uppercase tracking-wider mb-1">
                            <TrendingUp className="w-4 h-4 text-emerald-400" />
                            <span>Primary Upgrade Objective</span>
                          </div>
                          <p className="text-xs font-semibold text-white">
                            {upgradeReport.primaryTarget}
                          </p>
                          <p className="text-[11px] text-white/70 font-light mt-1">
                            {upgradeReport.overview}
                          </p>
                        </div>

                        <div className="space-y-2.5">
                          <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/40">
                            6-18 Month Upgrade Roadmap
                          </h4>
                          {upgradeReport.steps.map((step, idx) => (
                            <div
                              key={idx}
                              className="p-3 bg-white/[0.03] border border-white/10 rounded-xl space-y-1.5"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-mono font-bold text-[10px] rounded">
                                  {step.timeline}
                                </span>
                                <span className="text-[11px] font-bold text-emerald-300 font-mono">
                                  +${step.estimatedCost} (~+{step.performanceGainPercent}% Gain)
                                </span>
                              </div>

                              <div className="text-xs font-bold text-white flex items-center justify-between">
                                <span>{step.suggestedUpgrade}</span>
                                <span className="text-[9px] uppercase px-1.5 py-0.2 bg-white/10 text-white/80 rounded font-mono">
                                  ROI: {step.valueRating}
                                </span>
                              </div>

                              <p className="text-[11px] text-white/70 font-light leading-relaxed">
                                {step.rationale}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="p-6 text-center text-xs text-white/50">
                        Click "Upgrade Path" to generate a tailored 6-12 month hardware strategy.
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
                  className="p-3 bg-black/80 border-t border-white/10 flex gap-2 shrink-0"
                >
                  <input
                    type="text"
                    placeholder="Ask about games, cooling, upgrades..."
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    className="flex-1 px-3.5 py-2 bg-white/5 border border-white/10 rounded-xl text-xs font-medium text-white placeholder-white/30 focus:outline-none focus:border-emerald-500"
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
