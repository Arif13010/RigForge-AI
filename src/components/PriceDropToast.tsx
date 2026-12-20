import React from 'react';
import { Sparkles, TrendingDown, X, ArrowRight, Bell } from 'lucide-react';
import { PriceAlert, Product } from '../types';
import { CurrencyCode, formatPrice } from '../utils/currency';

interface PriceDropToastProps {
  alerts: PriceAlert[];
  catalog: Product[];
  currency?: CurrencyCode;
  onDismiss: (alertId: string) => void;
  onSelectProduct?: (product: Product) => void;
}

export const PriceDropToast: React.FC<PriceDropToastProps> = ({
  alerts,
  catalog,
  currency = 'INR',
  onDismiss,
  onSelectProduct,
}) => {
  if (alerts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-md w-full px-4 sm:px-0 animate-fade-in pointer-events-none">
      {alerts.map((alert) => {
        const product = catalog.find((p) => p.id === alert.productId);
        return (
          <div
            key={alert.id}
            className="pointer-events-auto bg-[#0d0d0d] border-2 border-emerald-500 shadow-2xl rounded-2xl p-4 text-white flex items-start gap-3 relative overflow-hidden ring-4 ring-emerald-500/20"
          >
            {/* Glow backdrop accent */}
            <div className="absolute -right-8 -top-8 w-28 h-28 bg-emerald-500/20 rounded-full blur-2xl pointer-events-none" />

            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-black flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/30">
              <TrendingDown className="w-5 h-5 stroke-[2.5]" />
            </div>

            <div className="flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded font-mono">
                  Price Drop Alert!
                </span>
                <span className="text-[10px] text-white/40 font-mono">Just Now</span>
              </div>

              <h4 className="font-bold text-sm text-white leading-snug line-clamp-1">
                {alert.productName}
              </h4>

              <div className="flex items-center gap-2 font-mono text-xs pt-0.5">
                <span className="text-white/40 line-through">{formatPrice(alert.initialPrice, currency)}</span>
                <ArrowRight className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-400 font-extrabold text-sm">{formatPrice(alert.currentPrice, currency)}</span>
                <span className="text-emerald-300/80 text-[11px] font-light">
                  (Below target {formatPrice(alert.targetPrice, currency)})
                </span>
              </div>

              {product && onSelectProduct && (
                <div className="pt-2">
                  <button
                    onClick={() => {
                      onSelectProduct(product);
                      onDismiss(alert.id);
                    }}
                    className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-wider rounded-lg transition-colors cursor-pointer flex items-center gap-1 shadow-sm"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Select for Build</span>
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={() => onDismiss(alert.id)}
              className="p-1 text-white/40 hover:text-white rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
