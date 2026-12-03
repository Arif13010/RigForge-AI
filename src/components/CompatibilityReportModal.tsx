import React from 'react';
import { X, ShieldCheck, ShieldAlert, ShieldX, Wrench, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { CategoryType, CompatibilityReport } from '../types';

interface CompatibilityReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: CompatibilityReport;
  onSelectCategory: (category: CategoryType) => void;
}

export const CompatibilityReportModal: React.FC<CompatibilityReportModalProps> = ({
  isOpen,
  onClose,
  report,
  onSelectCategory,
}) => {
  if (!isOpen) return null;

  const { isCompatible, hasWarnings, issues, metrics } = report;
  const blockers = issues.filter((i) => i.severity === 'blocker');
  const warnings = issues.filter((i) => i.severity === 'warning');

  // List of standard compatibility checks to display as passed if no issue exists
  const standardChecks: { name: string; issueIds: string[] }[] = [
    { name: 'CPU ↔ Motherboard Socket Alignment', issueIds: ['cpu-mobo-socket'] },
    { name: 'RAM Generation, Slots & Capacity', issueIds: ['ram-mobo-type', 'ram-mobo-slots', 'ram-mobo-capacity'] },
    { name: 'Motherboard ↔ Case Form Factor Support', issueIds: ['mobo-case-formfactor'] },
    { name: 'Graphics Card Physical Length Clearance', issueIds: ['gpu-case-clearance'] },
    { name: 'CPU Cooler Socket, Height & TDP Rating', issueIds: ['cooler-cpu-socket', 'cooler-case-height', 'cooler-tdp-insufficient'] },
    { name: 'Power Supply Peak Load Headroom', issueIds: ['psu-wattage-underpowered'] },
    { name: 'Motherboard M.2 NVMe Storage Slots', issueIds: ['storage-m2-slots'] },
    { name: 'Video Display Output & PCIe Link', issueIds: ['cpu-no-igpu-display'] },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#0a0a0a] text-white w-full max-w-2xl rounded-2xl shadow-2xl border border-white/10 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-6 bg-black/60 border-b border-white/10 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            {isCompatible ? (
              hasWarnings ? (
                <ShieldAlert className="w-6 h-6 text-amber-400" />
              ) : (
                <ShieldCheck className="w-6 h-6 text-emerald-400" />
              )
            ) : (
              <ShieldX className="w-6 h-6 text-rose-400" />
            )}
            <div>
              <h2 className="text-lg font-bold tracking-tight uppercase">Deterministic Compatibility Report</h2>
              <p className="text-xs text-white/50">
                Rule-based physical and electrical validation engine results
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

        {/* Report Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Summary Status Banner */}
          <div
            className={`p-4 rounded-xl border flex items-start gap-3 glass ${
              isCompatible
                ? hasWarnings
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
            }`}
          >
            <div className="mt-0.5">
              {isCompatible ? (
                hasWarnings ? (
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                )
              ) : (
                <ShieldX className="w-5 h-5 text-rose-400" />
              )}
            </div>
            <div>
              <h3 className="font-bold text-sm">
                {isCompatible
                  ? hasWarnings
                    ? 'Compatible with Non-Critical Warnings'
                    : '100% Compatible Build — Ready to Assemble!'
                  : `${blockers.length} Hard Blocker Incompatibility Detected`}
              </h3>
              <p className="text-xs text-white/70 mt-1 leading-relaxed font-light">
                {isCompatible
                  ? hasWarnings
                    ? 'Your parts will connect, but please review power headroom or clearance notes below.'
                    : 'All physical dimensions, socket mounting brackets, RAM protocols, and power supply wattage align perfectly.'
                  : 'The listed blocker issues must be resolved before ordering parts, as they physically or electronically cannot work together.'}
              </p>
            </div>
          </div>

          {/* Hard Blockers Section */}
          {blockers.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-widest text-rose-400 mb-3 flex items-center gap-1.5">
                <ShieldX className="w-4 h-4" />
                <span>Hard Blockers ({blockers.length})</span>
              </h4>

              <div className="space-y-3">
                {blockers.map((issue) => (
                  <div
                    key={issue.id}
                    className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-rose-300 text-sm">{issue.title}</span>
                      <span className="px-2 py-0.5 bg-rose-500/20 text-rose-300 font-bold text-[10px] uppercase rounded border border-rose-500/30">
                        Blocker
                      </span>
                    </div>

                    <p className="text-rose-200/80 leading-relaxed font-light">{issue.description}</p>

                    {issue.suggestion && (
                      <div className="pt-2 border-t border-rose-500/20 text-white/80 flex items-center justify-between">
                        <span className="font-medium">
                          <strong>Fix:</strong> {issue.suggestion}
                        </span>
                        {issue.affectedCategories?.[0] && (
                          <button
                            onClick={() => {
                              onSelectCategory(issue.affectedCategories[0]);
                              onClose();
                            }}
                            className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-[10px] uppercase tracking-wider rounded transition-colors shrink-0 cursor-pointer"
                          >
                            Swap Part &rarr;
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Warnings Section */}
          {warnings.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-widest text-amber-400 mb-3 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" />
                <span>Non-Critical Warnings ({warnings.length})</span>
              </h4>

              <div className="space-y-3">
                {warnings.map((issue) => (
                  <div
                    key={issue.id}
                    className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-amber-300 text-sm">{issue.title}</span>
                      <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 font-bold text-[10px] uppercase rounded border border-amber-500/30">
                        Warning
                      </span>
                    </div>

                    <p className="text-amber-200/80 leading-relaxed font-light">{issue.description}</p>

                    {issue.suggestion && (
                      <div className="pt-2 border-t border-amber-500/20 text-white/80">
                        <strong>Recommendation:</strong> {issue.suggestion}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Passed Rules Matrix */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-white/40 mb-3 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Verified Rule Checks</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {standardChecks.map((check) => {
                const matched = issues.find((i) => check.issueIds.includes(i.id));
                const isBlocker = matched?.severity === 'blocker';
                const isWarning = matched?.severity === 'warning';
                return (
                  <div
                    key={check.name}
                    className={`p-2.5 rounded-lg border flex items-center gap-2 ${
                      isBlocker
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                        : isWarning
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                        : 'bg-white/[0.03] border-white/10 text-white/80'
                    }`}
                  >
                    {isBlocker ? (
                      <X className="w-4 h-4 text-rose-400 shrink-0" />
                    ) : isWarning ? (
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                    <span className="font-medium text-[11px]">{check.name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
