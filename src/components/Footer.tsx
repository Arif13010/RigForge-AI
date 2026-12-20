import React from 'react';
import { HelpCircle, FileSpreadsheet } from 'lucide-react';
import { PricingMeta } from '../types';

interface FooterProps {
  pricingMeta?: PricingMeta | null;
  onOpenFaq: () => void;
  onOpenExportBuild: () => void;
  onResetBuild: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  pricingMeta,
  onOpenFaq,
  onOpenExportBuild,
  onResetBuild,
}) => {
  return (
    <footer className="mt-auto bg-[#09090B] light:bg-[#FAFAFA] border-t border-[#F4F4F5]/12 light:border-[#09090B]/12 text-[#F4F4F5]/56 light:text-[#09090B]/56 text-xs pt-6 pb-14 sm:pb-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] font-mono">
          <div className="flex items-center gap-2.5">
            <div className="w-5 h-5 border border-[#F4F4F5]/20 light:border-[#09090B]/20 bg-[#121215] light:bg-white rounded-sm flex items-center justify-center font-semibold text-[#F4F4F5] light:text-[#09090B] text-[9px]">
              RF
            </div>
            <span className="font-semibold text-[#F4F4F5] light:text-[#09090B]">RigForge AI</span>
            <span className="text-[#F4F4F5]/30 light:text-[#09090B]/30">/</span>
            <span>
              FX ₹{pricingMeta?.usdToInrRate?.toFixed(2) || '93.00'}/$ · Synced{' '}
              {pricingMeta?.catalogUpdatedAt
                ? new Date(pricingMeta.catalogUpdatedAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : 'Dec 20, 2026'}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-5 sm:pr-16">
            <button
              type="button"
              onClick={onOpenFaq}
              className="hover:text-[#F4F4F5] light:hover:text-[#09090B] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#10B981]" />
              <span>FAQ &amp; Guide</span>
            </button>
            <button
              type="button"
              onClick={onOpenExportBuild}
              className="hover:text-[#F4F4F5] light:hover:text-[#09090B] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#10B981]" />
              <span>Export Part List</span>
            </button>
            <button
              type="button"
              onClick={onResetBuild}
              className="hover:text-[#F4F4F5] light:hover:text-[#09090B] transition-colors cursor-pointer"
            >
              Reset Build
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
