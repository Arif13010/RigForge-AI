import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { GLOSSARY, GlossaryItem } from '../utils/glossary';

interface GlossaryTooltipProps {
  termKey: string;
  label?: string;
}

export const GlossaryTooltip: React.FC<GlossaryTooltipProps> = ({ termKey, label }) => {
  const [isOpen, setIsOpen] = useState(false);
  const info: GlossaryItem | undefined = GLOSSARY[termKey.toLowerCase()];

  if (!info) return <span>{label || termKey}</span>;

  return (
    <span className="relative inline-flex items-center gap-1 group cursor-pointer text-slate-700 font-medium">
      <span>{label || info.term}</span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(!isOpen);
        }}
        onMouseEnter={() => setIsOpen(true)}
        onMouseLeave={() => setIsOpen(false)}
        className="text-slate-400 hover:text-indigo-600 transition-colors focus:outline-none"
        aria-label={`Definition for ${info.term}`}
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 bg-slate-900 text-slate-100 text-xs rounded-lg shadow-xl z-50 pointer-events-none transition-all duration-200">
          <div className="font-semibold text-indigo-300 mb-1">{info.term}</div>
          <div className="text-slate-200 mb-1">{info.shortDef}</div>
          <div className="text-slate-400 text-[11px] leading-relaxed border-t border-slate-800 pt-1 mt-1">
            {info.longDef}
          </div>
          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-900" />
        </div>
      )}
    </span>
  );
};
