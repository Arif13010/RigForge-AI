import React, { useEffect, useState } from 'react';
import { X, ExternalLink, ShieldAlert, CheckCircle2, ShoppingBag, RefreshCw } from 'lucide-react';
import { LivePriceData } from '../types';
import { CurrencyCode, formatPrice } from '../utils/currency';

interface LivePriceModalProps {
  productId: string | null;
  currency?: CurrencyCode;
  onClose: () => void;
}

export const LivePriceModal: React.FC<LivePriceModalProps> = ({
  productId,
  currency = 'INR',
  onClose,
}) => {
  const [data, setData] = useState<LivePriceData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) return;
    setLoading(true);
    setError(null);

    const region = currency === 'INR' ? 'IN' : 'US';
    fetch(`/api/products/live-price/${productId}?region=${region}`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load price data');
        return res.json();
      })
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [productId, currency]);

  if (!productId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#0a0a0a] text-white w-full max-w-lg rounded-2xl shadow-2xl border border-white/10 overflow-hidden">
        {/* Modal Header */}
        <div className="p-5 bg-black/60 border-b border-white/10 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-sm uppercase tracking-wider">Live Retailer Price Comparison</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-white/40 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {loading ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-medium text-white/50">Checking current retailer prices & stock...</p>
            </div>
          ) : error ? (
            <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-400">
              {error}
            </div>
          ) : data ? (
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-white text-sm mb-1">{data.productName}</h4>
                <p className="text-xs text-white/50">
                  Best price found: <strong className="text-emerald-400 font-bold font-mono text-base">{formatPrice(data.bestPrice, currency)}</strong>
                </p>
              </div>

              {/* Retailers List */}
              <div className="space-y-2.5">
                {data.retailers.map((ret, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-white/[0.03] border border-white/10 rounded-xl flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="font-bold text-xs text-white flex items-center gap-2">
                        <span>{ret.name}</span>
                        {ret.inStock ? (
                          <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-medium">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            In Stock
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[10px] text-amber-400 font-medium">
                            <ShieldAlert className="w-3 h-3 text-amber-400" />
                            Out of Stock
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-white/40 mt-0.5">{ret.shipping}</div>
                    </div>

                    <div className="text-right">
                      <div className="font-bold font-mono text-white text-sm">{formatPrice(ret.price, currency)}</div>
                      <a
                        href={ret.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 mt-1"
                      >
                        <span>View Deal</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pricing Reference Callout */}
              <div className="p-3 bg-white/5 border border-white/10 rounded-xl text-[11px] text-white/60 flex items-start gap-2 mt-4">
                <RefreshCw className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Estimated Market Baseline{data.catalogLastUpdated ? ` (Updated ${new Date(data.catalogLastUpdated).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })})` : ''}:</strong>{' '}
                  Retailer prices shown are estimated ranges based on our curated {currency === 'INR' ? 'India (₹)' : 'US ($)'} catalog baseline. Click <em>View Deal</em> to confirm current live stock and checkout pricing at each store.
                </span>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
