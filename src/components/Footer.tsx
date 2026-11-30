import React from 'react';
import { HelpCircle, FileSpreadsheet } from 'lucide-react';

interface FooterProps {
  onOpenFaq: () => void;
  onOpenExportBuild: () => void;
  onResetBuild: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenFaq,
  onOpenExportBuild,
  onResetBuild,
}) => {
  return (
    <footer className="mt-auto bg-[#05060b]/90 light:bg-white/90 backdrop-blur-md border-t border-white/10 light:border-slate-200 text-white/60 light:text-slate-600 text-xs pt-6 pb-16 sm:pb-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Bottom Navigation & Copyright */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] font-light">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-emerald-500 rounded flex items-center justify-center font-extrabold text-black text-[9px]">
              RF
            </div>
            <span className="font-semibold text-white light:text-slate-900">RigForge AI</span>
            <span className="text-white/30 light:text-slate-400">•</span>
            <span>Deterministic Physical & Electrical Rules Engine</span>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-4 text-white/70 light:text-slate-600 sm:pr-16">
            <button
              onClick={onOpenFaq}
              className="hover:text-emerald-400 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span>Beginner FAQ & Guide</span>
            </button>
            <button
              onClick={onOpenExportBuild}
              className="hover:text-emerald-400 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export PC Part List</span>
            </button>
            <button
              onClick={onResetBuild}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Reset Build
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
