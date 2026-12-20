import React, { useEffect, useState } from 'react';
import { Bell, BellOff, X, Check, Sparkles, TrendingDown, AlertCircle, RefreshCw, Zap } from 'lucide-react';
import { PriceAlert, Product } from '../types';
import { CurrencyCode, convertPrice, formatPrice } from '../utils/currency';

interface PriceAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  product?: Product | null;
  alerts: PriceAlert[];
  currency?: CurrencyCode;
  onSetAlert: (productId: string, targetPrice: number) => Promise<void>;
  onRemoveAlert: (productId: string) => Promise<void>;
  onSimulateDrop: (productId?: string) => Promise<void>;
}

export const PriceAlertModal: React.FC<PriceAlertModalProps> = ({
  isOpen,
  onClose,
  product,
  alerts,
  currency = 'INR',
  onSetAlert,
  onRemoveAlert,
  onSimulateDrop,
}) => {
  const existingAlert = product ? alerts.find((a) => a.productId === product.id) : null;
  const [targetPrice, setTargetPrice] = useState<number>(
    existingAlert
      ? existingAlert.targetPrice
      : product
      ? Math.round(product.price * 0.9) // Default 10% below current price
      : 100
  );
  const [loading, setLoading] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !product) return;
    const match = alerts.find((a) => a.productId === product.id);
    setTargetPrice(match ? match.targetPrice : Math.round(product.price * 0.9));
  }, [isOpen, product, alerts]);

  if (!isOpen) return null;

  const handleSave = async () => {
    if (!product) return;
    setLoading(true);
    try {
      await onSetAlert(product.id, Number(targetPrice));
      setSuccessMsg(`Price alert saved! We will notify you when ${product.name} drops below ${formatPrice(Number(targetPrice), currency)}.`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (productId: string) => {
    setLoading(true);
    try {
      await onRemoveAlert(productId);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSimulate = async (pId?: string) => {
    setSimulating(true);
    try {
      await onSimulateDrop(pId);
      setSuccessMsg('Simulated backend price drop! Checks triggered.');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#0a0a0a] text-white w-full max-w-xl rounded-2xl shadow-2xl border border-white/10 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Modal Header */}
        <div className="p-5 bg-black/60 border-b border-white/10 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base uppercase tracking-wider">
                Price Drop Notifications
              </h2>
              <p className="text-xs text-white/50 font-light">
                Set threshold alerts & receive instant price drop notifications
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-white/40 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          {successMsg && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 flex items-center gap-2 animate-fade-in">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Config form if a specific product was clicked */}
          {product && (
            <div className="p-4 bg-white/[0.03] border border-white/10 rounded-xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex gap-3 items-center">
                  <div className="w-12 h-12 bg-black/40 border border-white/10 rounded-lg p-1.5 shrink-0 flex items-center justify-center">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 font-mono">
                      {product.brand}
                    </span>
                    <h3 className="font-bold text-sm text-white line-clamp-1">{product.name}</h3>
                    <div className="text-white/60">
                      Current Price:{' '}
                      <strong className="text-white font-mono font-bold">{formatPrice(product.price, currency)}</strong>
                    </div>
                  </div>
                </div>

                {existingAlert && (
                  <button
                    onClick={() => handleRemove(product.id)}
                    disabled={loading}
                    className="px-2.5 py-1 text-[11px] font-medium text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 rounded-lg border border-red-500/20 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <BellOff className="w-3.5 h-3.5" />
                    <span>Remove Alert</span>
                  </button>
                )}
              </div>

              {/* Threshold Setter */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <label className="block font-semibold text-white/80 uppercase tracking-wider text-[11px]">
                  Target Price Alert Threshold (USD base{currency === 'INR' ? ` · ≈ ${formatPrice(targetPrice, 'INR')}` : ''}):
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40 font-mono font-bold text-sm">
                      $
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={product.price}
                      value={targetPrice}
                      onChange={(e) => setTargetPrice(Number(e.target.value))}
                      className="w-full bg-black/60 border border-white/20 rounded-xl pl-7 pr-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-emerald-500 transition-colors"
                    />
                  </div>
                  <button
                    onClick={handleSave}
                    disabled={loading}
                    className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    <span>{existingAlert ? 'Update Alert' : 'Set Alert'}</span>
                  </button>
                </div>

                {/* Quick Presets */}
                <div className="flex items-center flex-wrap gap-2 pt-1">
                  <span className="text-white/40 text-[10px]">Quick presets:</span>
                  {[5, 10, 15, 20].map((pct) => {
                    const presetVal = Math.round(product.price * (1 - pct / 100));
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setTargetPrice(presetVal)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors cursor-pointer ${
                          targetPrice === presetVal
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 font-bold'
                            : 'bg-white/5 hover:bg-white/10 text-white/60 border-white/10'
                        }`}
                      >
                        -{pct}% ({currency === 'INR' ? `₹${convertPrice(presetVal, 'INR').toLocaleString('en-IN')}` : `$${presetVal}`})
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Active Tracked Products List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white uppercase tracking-wider text-xs flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-400" />
                <span>Your Configured Price Alerts ({alerts.length})</span>
              </h3>

              <button
                onClick={() => handleSimulate()}
                disabled={simulating}
                className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                title="Simulates a price drop on the backend to test browser/in-app alert triggers"
              >
                <Zap className={`w-3.5 h-3.5 fill-amber-400 ${simulating ? 'animate-bounce' : ''}`} />
                <span>Simulate Price Drop</span>
              </button>
            </div>

            {alerts.length === 0 ? (
              <div className="p-6 text-center border border-dashed border-white/10 rounded-xl space-y-2 bg-white/[0.01]">
                <AlertCircle className="w-8 h-8 text-white/20 mx-auto" />
                <p className="text-white/50 text-xs">No price alerts set yet.</p>
                <p className="text-white/30 text-[11px]">
                  Click the "Notify me" bell on any component in the catalog to get alerted when its price drops!
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {alerts.map((alert) => {
                  const isTriggered = alert.triggered || alert.currentPrice <= alert.targetPrice;
                  return (
                    <div
                      key={alert.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                        isTriggered
                          ? 'bg-emerald-500/10 border-emerald-500/40 ring-1 ring-emerald-500/20'
                          : 'bg-white/[0.02] border-white/10'
                      }`}
                    >
                      <div className="space-y-0.5 flex-1 truncate">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-xs truncate">
                            {alert.productName}
                          </span>
                          {isTriggered ? (
                            <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-emerald-500 text-black rounded font-mono">
                              Drop Triggered!
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-white/10 text-white/60 rounded font-mono">
                              Active Tracking
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-white/60 font-mono text-[11px]">
                          <span>
                            Target: <strong className="text-emerald-400">{formatPrice(alert.targetPrice, currency)}</strong>
                          </span>
                          <span>
                            Current: <strong className="text-white">{formatPrice(alert.currentPrice, currency)}</strong>
                          </span>
                          {alert.initialPrice > alert.currentPrice && (
                            <span className="text-emerald-400 font-bold flex items-center gap-0.5">
                              <TrendingDown className="w-3 h-3" />
                              -{formatPrice(alert.initialPrice - alert.currentPrice, currency)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleSimulate(alert.productId)}
                          disabled={simulating}
                          className="px-2 py-1 text-[10px] bg-white/5 hover:bg-white/10 text-white/80 border border-white/10 rounded-lg transition-colors cursor-pointer"
                          title="Simulate price drop for this product"
                        >
                          Drop Price
                        </button>
                        <button
                          onClick={() => handleRemove(alert.productId)}
                          className="p-1.5 text-white/30 hover:text-red-400 rounded-lg transition-colors cursor-pointer"
                          title="Delete alert"
                        >
                          <BellOff className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
