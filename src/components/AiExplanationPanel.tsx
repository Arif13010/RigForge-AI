import React, { useEffect, useState } from 'react';
import { X, Sparkles, CheckSquare, Square, MessageSquare, Send, BookOpen, Layers, HelpCircle } from 'lucide-react';
import { BuildSelection, CompatibilityReport, CategoryType, Product, ExplanationTone } from '../types';
import { CurrencyCode } from '../utils/currency';

interface AiExplanationPanelProps {
  isOpen: boolean;
  onClose: () => void;
  selections: BuildSelection;
  compatibilityReport: CompatibilityReport;
  tone?: ExplanationTone;
  currency?: CurrencyCode;
}

export const AiExplanationPanel: React.FC<AiExplanationPanelProps> = ({
  isOpen,
  onClose,
  selections,
  compatibilityReport,
  tone = 'beginner',
  currency = 'INR',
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
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setAiData(data || {});
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load AI explanation:', err);
        const parts = (Object.entries(selections) as [CategoryType, Product | undefined][])
          .filter(([, p]) => Boolean(p))
          .map(([cat, p]) => `${cat.toUpperCase()}: ${p!.name}`);
        setAiData({
          overview: parts.length
            ? `Configured ${parts.length}/8 components (${compatibilityReport.isCompatible ? 'compatible' : 'needs review'}) at an estimated ${compatibilityReport.metrics.estimatedSystemWattage}W draw.`
            : 'Select components in System Builder to generate a detailed synergy breakdown.',
          whyItWorks: parts.length
            ? parts.map((label) => `${label} is locked into your build matrix and checked against socket, memory, clearance, and PSU rules.`)
            : ['Pick a CPU, motherboard, RAM, or GPU to inspect real-time component synergy.'],
        });
        setLoading(false);
      });
  }, [isOpen, selections, compatibilityReport, tone]);

  if (!isOpen) return null;

  const handleSendQuestion = async (e?: React.FormEvent, presetQuestion?: string) => {
    if (e) e.preventDefault();
    const userQ = (presetQuestion ?? question).trim();
    if (!userQ) return;

    if (!presetQuestion) setQuestion('');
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
          tone,
          currency,
        }),
      });

      const data = await res.json();
      setQaHistory((prev) => [...prev, { q: userQ, a: data.answer }]);
    } catch {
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
      <div className="bg-[#0b0d14] light:bg-white text-white light:text-slate-900 w-full max-w-3xl rounded-2xl shadow-2xl border border-white/12 light:border-slate-200 overflow-hidden flex flex-col h-[85vh]">
        {/* Header */}
        <div className="p-6 bg-[#111420] light:bg-slate-50 border-b border-white/10 light:border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 light:bg-emerald-100 border border-emerald-500/35 light:border-emerald-300 flex items-center justify-center text-emerald-400 light:text-emerald-700">
              <Sparkles className="w-5 h-5 fill-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold tracking-tight uppercase">AI Build Companion</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-emerald-500/15 light:bg-emerald-100 text-emerald-300 light:text-emerald-800 border border-emerald-500/30">
                  {tone === 'beginner' ? 'Beginner Mode' : 'Enthusiast Mode'}
                </span>
              </div>
              <p className="text-xs text-white/55 light:text-slate-600">
                Component synergy breakdown, step-by-step assembly checklist, and live Q&amp;A
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/45 light:text-slate-500 hover:text-white light:hover:text-slate-900 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center overflow-x-auto whitespace-nowrap no-scrollbar border-b border-white/10 light:border-slate-200 bg-black/40 light:bg-slate-100 px-4 sm:px-6 pt-3 gap-2 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('explanation')}
            className={`pb-3 px-3 flex items-center gap-2 border-b-2 uppercase tracking-wider transition-colors cursor-pointer ${
              activeTab === 'explanation'
                ? 'border-emerald-500 text-emerald-400 light:text-emerald-700 font-bold'
                : 'border-transparent text-white/50 light:text-slate-600 hover:text-white light:hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Why It Works</span>
          </button>

          <button
            onClick={() => setActiveTab('assembly')}
            className={`pb-3 px-3 flex items-center gap-2 border-b-2 uppercase tracking-wider transition-colors cursor-pointer ${
              activeTab === 'assembly'
                ? 'border-emerald-500 text-emerald-400 light:text-emerald-700 font-bold'
                : 'border-transparent text-white/50 light:text-slate-600 hover:text-white light:hover:text-slate-900'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Assembly Order Guide</span>
          </button>

          <button
            onClick={() => setActiveTab('qa')}
            className={`pb-3 px-3 flex items-center gap-2 border-b-2 uppercase tracking-wider transition-colors cursor-pointer ${
              activeTab === 'qa'
                ? 'border-emerald-500 text-emerald-400 light:text-emerald-700 font-bold'
                : 'border-transparent text-white/50 light:text-slate-600 hover:text-white light:hover:text-slate-900'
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
              <p className="text-xs font-semibold text-white/50 light:text-slate-600">
                Gemini is analyzing component synergy &amp; generating custom assembly tips...
              </p>
            </div>
          ) : (
            <>
              {/* TAB 1: WHY IT WORKS */}
              {activeTab === 'explanation' && (
                <div className="space-y-6 animate-fade-in">
                  {/* Overview Card */}
                  {aiData.overview && (
                    <div className="p-4 bg-white/[0.03] light:bg-slate-50 border border-white/10 light:border-slate-200 rounded-xl text-white/85 light:text-slate-800 text-sm leading-relaxed">
                      <div className="font-bold text-emerald-400 light:text-emerald-700 mb-1.5 flex items-center gap-2 text-xs uppercase tracking-wider">
                        <Sparkles className="w-4 h-4 fill-emerald-400 text-emerald-400 light:fill-emerald-600 light:text-emerald-600" />
                        <span>Build Synergy Rating</span>
                      </div>
                      {aiData.overview}
                    </div>
                  )}

                  {/* Bulleted Points */}
                  {aiData.whyItWorks && aiData.whyItWorks.length > 0 && (
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-widest text-white/45 light:text-slate-500 mb-3">
                        How Your Chosen Parts Complement Each Other
                      </h3>
                      <div className="space-y-2.5">
                        {aiData.whyItWorks.map((point, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 bg-white/[0.03] light:bg-slate-50 border border-white/10 light:border-slate-200 rounded-xl text-xs text-white/85 light:text-slate-800 leading-relaxed flex items-start gap-3"
                          >
                            <span className="w-5 h-5 rounded-full bg-emerald-500/20 light:bg-emerald-100 text-emerald-400 light:text-emerald-700 border border-emerald-500/30 light:border-emerald-300 font-bold flex items-center justify-center shrink-0 text-[11px] mt-0.5 font-mono">
                              {idx + 1}
                            </span>
                            <span className="font-normal">{point}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Issues Explanation */}
                  {aiData.issueExplanations && aiData.issueExplanations.length > 0 && (
                    <div className="p-4 bg-amber-500/10 light:bg-amber-50 border border-amber-500/30 light:border-amber-200 rounded-xl">
                      <h3 className="font-bold text-amber-300 light:text-amber-800 text-xs uppercase tracking-wider mb-2">
                        Warnings &amp; Tips
                      </h3>
                      <ul className="list-disc list-inside text-xs text-amber-200/85 light:text-amber-900 space-y-1">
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
                  <div className="p-3.5 bg-white/[0.03] light:bg-slate-50 border border-white/10 light:border-slate-200 rounded-xl text-xs text-white/65 light:text-slate-700">
                    <strong className="text-emerald-400 light:text-emerald-700 font-semibold">Beginner Assembly Protocol:</strong> Follow these steps in order to avoid having to disassemble parts later. Check off steps as you complete them!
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
                              ? 'bg-emerald-500/10 light:bg-emerald-50 border-emerald-500/30 light:border-emerald-200 text-emerald-300 light:text-emerald-900 line-through opacity-75'
                              : 'bg-white/[0.03] light:bg-slate-50 border-white/10 light:border-slate-200 text-white/90 light:text-slate-800 hover:border-emerald-500/40'
                          }`}
                        >
                          <button className="mt-0.5 text-emerald-400 light:text-emerald-600 shrink-0 cursor-pointer">
                            {isDone ? (
                              <CheckSquare className="w-5 h-5 text-emerald-400 light:text-emerald-600" />
                            ) : (
                              <Square className="w-5 h-5 text-white/40 light:text-slate-400" />
                            )}
                          </button>
                          <div>
                            <span className="font-bold text-white light:text-slate-900 mr-1.5 font-mono">Step {idx + 1}:</span>
                            <span className="leading-relaxed">{step}</span>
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
                  <div className="space-y-3 max-h-[380px] overflow-y-auto p-1">
                    <div className="p-3.5 bg-white/[0.03] light:bg-slate-50 border border-white/10 light:border-slate-200 rounded-xl text-xs text-white/70 light:text-slate-600 space-y-2">
                      <div className="flex items-start gap-2">
                        <HelpCircle className="w-4 h-4 text-emerald-400 light:text-emerald-600 shrink-0 mt-0.5" />
                        <span>Ask anything about this build, or tap a quick prompt:</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pl-6">
                        {[
                          'Is my CPU and GPU balanced?',
                          'Is my PSU wattage safe?',
                          'Do I need extra thermal paste?',
                          'What should I upgrade first?',
                        ].map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => handleSendQuestion(undefined, q)}
                            className="px-2.5 py-1 rounded-lg bg-white/5 light:bg-white hover:bg-emerald-500/15 border border-white/10 light:border-slate-200 text-[11px] font-medium text-white/85 light:text-slate-700 cursor-pointer transition-colors"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>

                    {qaHistory.map((item, idx) => (
                      <div key={idx} className="space-y-2 text-xs">
                        <div className="bg-emerald-500/15 light:bg-emerald-50 border border-emerald-500/30 light:border-emerald-200 text-emerald-300 light:text-emerald-900 font-semibold p-3 rounded-xl ml-8">
                          {item.q}
                        </div>
                        <div className="bg-white/[0.03] light:bg-slate-50 border border-white/10 light:border-slate-200 text-white/90 light:text-slate-800 p-3.5 rounded-xl mr-8 leading-relaxed whitespace-pre-wrap">
                          {item.a}
                        </div>
                      </div>
                    ))}

                    {qaLoading && (
                      <div className="p-3 bg-white/5 light:bg-slate-100 rounded-xl text-xs text-white/55 light:text-slate-500 animate-pulse">
                        AI Assistant is analyzing your build...
                      </div>
                    )}
                  </div>

                  {/* Input Form */}
                  <form onSubmit={(e) => handleSendQuestion(e)} className="flex gap-2 pt-2 border-t border-white/10 light:border-slate-200">
                    <input
                      type="text"
                      placeholder="Ask a question about your build..."
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      className="flex-1 px-4 py-2.5 bg-white/5 light:bg-white border border-white/10 light:border-slate-300 rounded-xl text-xs font-medium text-white light:text-slate-900 placeholder-white/35 light:placeholder-slate-400 focus:outline-none focus:border-emerald-500"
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
