import React, { useEffect, useState } from 'react';
import { X, Sparkles, CheckSquare, Square, MessageSquare, Send, BookOpen, Layers, HelpCircle } from 'lucide-react';
import { BuildSelection, CompatibilityReport, CategoryType, Product, ExplanationTone } from '../types';

interface AiExplanationPanelProps {
  isOpen: boolean;
  onClose: () => void;
  selections: BuildSelection;
  compatibilityReport: CompatibilityReport;
  tone?: ExplanationTone;
}

export const AiExplanationPanel: React.FC<AiExplanationPanelProps> = ({
  isOpen,
  onClose,
  selections,
  compatibilityReport,
  tone = 'beginner',
}) => {
  const [activeTab, setActiveTab] = useState<'explanation' | 'assembly' | 'qa'>('explanation');
  const [loading, setLoading] = useState(false);
  const [aiData, setAiData] = useState<{
    overview?: string;
    whyItWorks?: string[];
    issueExplanations?: string[];
    assemblyGuide?: string[];
  }>({});

  // Interactive Assembly Progress State
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});

  // Free-text Q&A state
  const [question, setQuestion] = useState('');
  const [qaHistory, setQaHistory] = useState<{ q: string; a: string }[]>([]);
  const [qaLoading, setQaLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);

    const selectionsPayload: Record<string, string> = {};
    (Object.entries(selections) as [CategoryType, Product | undefined][]).forEach(([cat, p]) => {
      if (p) selectionsPayload[cat] = p.id;
    });

    fetch('/api/ai/explain-build', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selections: selectionsPayload,
        compatibilityReport,
        tone,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setAiData(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load AI explanation:', err);
        setLoading(false);
      });
  }, [isOpen, selections, compatibilityReport]);

  if (!isOpen) return null;

  const handleSendQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;

    const userQ = question.trim();
    setQuestion('');
    setQaLoading(true);

    const selectionsPayload: Record<string, string> = {};
    (Object.entries(selections) as [CategoryType, Product | undefined][]).forEach(([cat, p]) => {
      if (p) selectionsPayload[cat] = p.id;
    });

    try {
      const res = await fetch('/api/ai/ask-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: userQ,
          selections: selectionsPayload,
        }),
      });

      const data = await res.json();
      setQaHistory((prev) => [...prev, { q: userQ, a: data.answer }]);
    } catch (err) {
      setQaHistory((prev) => [
        ...prev,
        { q: userQ, a: 'Sorry, I had trouble processing that question right now.' },
      ]);
    } finally {
      setQaLoading(false);
    }
  };

  const toggleStep = (index: number) => {
    setCompletedSteps((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#0a0a0a] text-white w-full max-w-3xl rounded-2xl shadow-2xl border border-white/10 overflow-hidden flex flex-col h-[85vh]">
        {/* Header */}
        <div className="p-6 bg-black/60 border-b border-white/10 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Sparkles className="w-5 h-5 fill-emerald-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight uppercase">Beginner's AI Build Companion</h2>
              <p className="text-xs text-white/50">
                Plain-English explanations, assembly order guide, and interactive Q&A
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/40 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center overflow-x-auto whitespace-nowrap no-scrollbar border-b border-white/10 bg-black/40 px-4 sm:px-6 pt-3 gap-2 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('explanation')}
            className={`pb-3 px-3 flex items-center gap-2 border-b-2 uppercase tracking-wider transition-colors cursor-pointer ${
              activeTab === 'explanation'
                ? 'border-emerald-500 text-emerald-400 font-bold'
                : 'border-transparent text-white/50 hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Why It Works</span>
          </button>

          <button
            onClick={() => setActiveTab('assembly')}
            className={`pb-3 px-3 flex items-center gap-2 border-b-2 uppercase tracking-wider transition-colors cursor-pointer ${
              activeTab === 'assembly'
                ? 'border-emerald-500 text-emerald-400 font-bold'
                : 'border-transparent text-white/50 hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Assembly Order Guide</span>
          </button>

          <button
            onClick={() => setActiveTab('qa')}
            className={`pb-3 px-3 flex items-center gap-2 border-b-2 uppercase tracking-wider transition-colors cursor-pointer ${
              activeTab === 'qa'
                ? 'border-emerald-500 text-emerald-400 font-bold'
                : 'border-transparent text-white/50 hover:text-white'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Ask AI Assistant</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {loading ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-semibold text-white/50">
                Gemini is analyzing component synergy & generating custom assembly tips...
              </p>
            </div>
          ) : (
            <>
              {/* TAB 1: WHY IT WORKS */}
              {activeTab === 'explanation' && (
                <div className="space-y-6 animate-fade-in">
                  {/* Overview Card */}
                  {aiData.overview && (
                    <div className="p-4 bg-white/[0.03] border border-white/10 rounded-xl text-white/80 text-sm leading-relaxed font-light">
                      <div className="font-bold text-emerald-400 mb-1 flex items-center gap-2 text-xs uppercase tracking-wider">
                        <Sparkles className="w-4 h-4 fill-emerald-400 text-emerald-400" />
                        <span>Build Synergy Rating</span>
                      </div>
                      {aiData.overview}
                    </div>
                  )}

                  {/* Bulleted Points */}
                  {aiData.whyItWorks && aiData.whyItWorks.length > 0 && (
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-widest text-white/40 mb-3">
                        How Your Chosen Parts Complement Each Other
                      </h3>
                      <div className="space-y-2.5">
                        {aiData.whyItWorks.map((point, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 bg-white/[0.03] border border-white/10 rounded-xl text-xs text-white/80 leading-relaxed flex items-start gap-3"
                          >
                            <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold flex items-center justify-center shrink-0 text-[11px] mt-0.5 font-mono">
                              {idx + 1}
                            </span>
                            <span className="font-light">{point}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Issues Explanation */}
                  {aiData.issueExplanations && aiData.issueExplanations.length > 0 && (
                    <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl">
                      <h3 className="font-bold text-amber-300 text-xs uppercase tracking-wider mb-2">
                        Warnings & Tips
                      </h3>
                      <ul className="list-disc list-inside text-xs text-amber-200/80 space-y-1 font-light">
                        {aiData.issueExplanations.map((exp, idx) => (
                          <li key={idx}>{exp}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: ASSEMBLY ORDER GUIDE */}
              {activeTab === 'assembly' && (
                <div className="space-y-4 animate-fade-in">
                  <div className="p-3.5 bg-white/[0.03] border border-white/10 rounded-xl text-xs text-white/60 font-light">
                    <strong className="text-emerald-400 font-semibold">Beginner Assembly Protocol:</strong> Follow these steps in order to avoid having to disassemble parts later. Check off steps as you complete them!
                  </div>

                  <div className="space-y-3">
                    {(aiData.assemblyGuide || [
                      'Unbox motherboard on top of its cardboard box (your non-conductive workbench).',
                      'Open socket lever, align CPU golden corner triangle, drop CPU gently into socket, and lock lever.',
                      'Install RAM modules into DIMM slots (A2 & B2 for dual channel) until side tabs click securely.',
                      'Unscrew M.2 heatsink, insert NVMe SSD at 30-degree angle, press flat and tighten screw.',
                      'Mount CPU cooler bracket, apply pea-sized thermal paste (if not pre-applied), and tighten cooler.',
                      'Install power supply into case bottom and thread 24-pin motherboard & 8-pin CPU power cables.',
                      'Mount motherboard on case standoffs, install rear I/O shield, and secure all motherboard screws.',
                      'Slot graphics card into top PCIe x16 slot, click safety latch, and plug in GPU PCIe power cables.',
                    ]).map((step, idx) => {
                      const isDone = !!completedSteps[idx];
                      return (
                        <div
                          key={idx}
                          onClick={() => toggleStep(idx)}
                          className={`p-4 rounded-xl border text-xs cursor-pointer transition-all flex items-start gap-3.5 ${
                            isDone
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 line-through opacity-60'
                              : 'bg-white/[0.03] border-white/10 text-white/90 hover:border-emerald-500/40'
                          }`}
                        >
                          <button className="mt-0.5 text-emerald-400 shrink-0 cursor-pointer">
                            {isDone ? (
                              <CheckSquare className="w-5 h-5 text-emerald-400" />
                            ) : (
                              <Square className="w-5 h-5 text-white/40" />
                            )}
                          </button>
                          <div>
                            <span className="font-bold text-white mr-1.5 font-mono">Step {idx + 1}:</span>
                            <span className="leading-relaxed font-light">{step}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: ASK AI ASSISTANT */}
              {activeTab === 'qa' && (
                <div className="flex flex-col h-full justify-between space-y-4 animate-fade-in">
                  <div className="space-y-3 max-h-[350px] overflow-y-auto p-1">
                    <div className="p-3.5 bg-white/[0.03] border border-white/10 rounded-xl text-xs text-white/60 flex items-start gap-2 font-light">
                      <HelpCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>
                        Ask anything about this build! E.g. <em>"Why did you pick 32GB RAM instead of 16GB?"</em> or <em>"Do I need to buy extra thermal paste?"</em>
                      </span>
                    </div>

                    {qaHistory.map((item, idx) => (
                      <div key={idx} className="space-y-2 text-xs">
                        <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-semibold p-3 rounded-xl ml-8">
                          {item.q}
                        </div>
                        <div className="bg-white/[0.03] border border-white/10 text-white/90 p-3.5 rounded-xl mr-8 font-light leading-relaxed">
                          {item.a}
                        </div>
                      </div>
                    ))}

                    {qaLoading && (
                      <div className="p-3 bg-white/5 rounded-xl text-xs text-white/40 animate-pulse">
                        AI Assistant is thinking...
                      </div>
                    )}
                  </div>

                  {/* Input Form */}
                  <form onSubmit={handleSendQuestion} className="flex gap-2 pt-2 border-t border-white/10">
                    <input
                      type="text"
                      placeholder="Ask a question about your build..."
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      className="flex-1 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs font-medium text-white placeholder-white/30 focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      disabled={qaLoading || !question.trim()}
                      className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Ask</span>
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
