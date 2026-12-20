import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Bell,
  Tag,
  Info,
  Minus,
} from 'lucide-react';
import { LivePriceData, PriceHistoryPoint } from '../types';
import { CurrencyCode, formatCompactPrice, formatPrice } from '../utils/currency';

interface LivePriceModalProps {
  productId: string | null;
  currency?: CurrencyCode;
  onClose: () => void;
  onTrackPriceDrop?: (productId: string) => void;
}

export const LivePriceModal: React.FC<LivePriceModalProps> = ({
  productId,
  currency = 'INR',
  onClose,
  onTrackPriceDrop,
}) => {
  const [data, setData] = useState<LivePriceData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<'90D' | '1Y'>('1Y');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!productId) return;
    setLoading(true);
    setError(null);
    setHoveredIdx(null);

    const region = currency === 'INR' ? 'IN' : 'US';
    fetch(`/api/products/live-price/${productId}?region=${region}`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load price intelligence');
        return res.json();
      })
      .then((json: LivePriceData) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [productId, currency]);

  const visibleHistory: PriceHistoryPoint[] = useMemo(() => {
    const hist = data?.priceHistory || [];
    if (hist.length === 0) return [];
    if (range === '90D') {
      return hist.slice(Math.max(0, hist.length - 4));
    }
    return hist;
  }, [data, range]);

  const chart = useMemo(() => {
    if (visibleHistory.length < 2) return null;
    const width = 560;
    const height = 136;
    const padX = 16;
    const padY = 18;
    const prices = visibleHistory.map((p) => p.price);
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);
    const span = Math.max(1, maxP - minP);

    const points = visibleHistory.map((pt, i) => {
      const x = padX + (i / (visibleHistory.length - 1)) * (width - padX * 2);
      const y = height - padY - ((pt.price - minP) / span) * (height - padY * 2);
      return { ...pt, x, y };
    });

    const linePath = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${points[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`;

    const avg = data?.stats?.average90d ?? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);
    const clampedAvg = Math.max(minP, Math.min(maxP, avg));
    const avgY = height - padY - ((clampedAvg - minP) / span) * (height - padY * 2);

    return { width, height, padX, padY, points, linePath, areaPath, avgY, minP, maxP };
  }, [visibleHistory, data]);

  if (!productId) return null;

  const stats = data?.stats;
  const verdictMeta =
    stats?.verdict === 'BUY_NOW'
      ? {
          label: 'BUY NOW',
          classes: 'text-[#10B981] border-[#10B981]/40 bg-[#10B981]/10',
          barColor: 'bg-[#10B981]',
          Icon: TrendingDown,
        }
      : stats?.verdict === 'WAIT'
      ? {
          label: 'WAIT FOR DROP',
          classes: 'text-rose-400 border-rose-500/40 bg-rose-500/10',
          barColor: 'bg-rose-400',
          Icon: TrendingUp,
        }
      : {
          label: 'FAIR PRICE',
          classes: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
          barColor: 'bg-amber-400',
          Icon: Minus,
        };

  const activePoint =
    chart && hoveredIdx !== null && chart.points[hoveredIdx]
      ? chart.points[hoveredIdx]
      : chart
      ? chart.points[chart.points.length - 1]
      : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-[#09090B] text-[#F4F4F5] w-full max-w-2xl rounded-sm border border-[#F4F4F5]/14 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-[#121215] border-b border-[#F4F4F5]/12 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShoppingBag className="w-4 h-4 text-[#10B981] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-mono font-semibold text-xs uppercase tracking-[0.08em] truncate">
                Trusted Store Comparison &amp; Price History
              </h3>
              <p className="text-[11px] font-mono text-[#F4F4F5]/55 flex items-center gap-1.5 mt-0.5">
                <ShieldCheck className="w-3 h-3 text-[#10B981]" />
                <span>Amazon · Flipkart · Newegg only</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#F4F4F5]/55 hover:text-[#F4F4F5] rounded-sm border border-transparent hover:border-[#F4F4F5]/14 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-6 h-6 border-2 border-[#10B981] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-mono text-[#F4F4F5]/55">
                Loading Amazon, Flipkart &amp; Newegg price history...
              </p>
            </div>
          ) : error ? (
            <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-sm text-xs text-rose-300 font-mono">
              {error}
            </div>
          ) : data ? (
            <>
              {/* Title + Best Price Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F4F4F5]/10">
                <div className="min-w-0">
                  <h4 className="font-semibold text-base text-[#F4F4F5] tracking-[-0.02em] truncate">
                    {data.productName}
                  </h4>
                  <p className="text-xs text-[#F4F4F5]/60 font-mono mt-0.5">
                    Lowest trusted estimate:{' '}
                    <strong className="text-[#10B981] text-sm">{formatPrice(data.bestPrice, currency)}</strong>
                  </p>
                </div>

                {onTrackPriceDrop && (
                  <button
                    type="button"
                    onClick={() => {
                      onTrackPriceDrop(data.productId);
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-sm border border-[#10B981]/40 bg-[#10B981]/10 hover:bg-[#10B981]/20 text-[#10B981] font-mono text-[11px] font-semibold uppercase tracking-[0.06em] flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>Track Price Drop</span>
                  </button>
                )}
              </div>

              {/* Buyhatke Verdict + ATL / Avg / High Stats */}
              {stats && (
                <div className="p-4 bg-[#121215] border border-[#F4F4F5]/12 rounded-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`px-2.5 py-1 rounded-sm border font-mono text-[11px] font-semibold uppercase tracking-[0.06em] flex items-center gap-1.5 ${verdictMeta.classes}`}
                      >
                        <verdictMeta.Icon className="w-3.5 h-3.5" />
                        <span>{verdictMeta.label}</span>
                      </span>
                      <span className="font-mono text-xs text-[#F4F4F5]/70">
                        Buy Score: <strong className="text-[#F4F4F5]">{stats.buyScore}/100</strong>
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-[#F4F4F5]/60">
                      {stats.deltaFromAvgPct > 0 ? `+${stats.deltaFromAvgPct}%` : `${stats.deltaFromAvgPct}%`} vs 90D avg
                    </span>
                  </div>

                  {/* Score Meter */}
                  <div className="w-full h-1.5 bg-[#F4F4F5]/10 rounded-sm overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${verdictMeta.barColor}`}
                      style={{ width: `${stats.buyScore}%` }}
                    />
                  </div>

                  <p className="text-xs text-[#F4F4F5]/70">{stats.verdictSummary}</p>

                  <div className="grid grid-cols-3 gap-px bg-[#F4F4F5]/10 border border-[#F4F4F5]/10 rounded-sm overflow-hidden text-xs font-mono">
                    <div className="bg-[#09090B] p-2.5">
                      <div className="text-[10px] text-[#F4F4F5]/50 uppercase">All-Time Low</div>
                      <div className="font-semibold text-[#10B981] mt-0.5">
                        {formatPrice(stats.allTimeLow, currency)}
                      </div>
                    </div>
                    <div className="bg-[#09090B] p-2.5">
                      <div className="text-[10px] text-[#F4F4F5]/50 uppercase">90D Average</div>
                      <div className="font-semibold text-[#F4F4F5] mt-0.5">
                        {formatPrice(stats.average90d, currency)}
                      </div>
                    </div>
                    <div className="bg-[#09090B] p-2.5">
                      <div className="text-[10px] text-[#F4F4F5]/50 uppercase">Peak High</div>
                      <div className="font-semibold text-rose-300 mt-0.5">
                        {formatPrice(stats.allTimeHigh, currency)}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Interactive Price History Chart */}
              {chart && (
                <div className="p-4 bg-[#121215] border border-[#F4F4F5]/12 rounded-sm space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#F4F4F5]/60">
                        Price History Trend
                      </div>
                      {activePoint && (
                        <div className="font-mono text-xs text-[#F4F4F5] mt-0.5">
                          <strong>{formatPrice(activePoint.price, currency)}</strong>
                          <span className="text-[#F4F4F5]/50 ml-2">
                            {activePoint.date} · {activePoint.source === 'logged' ? 'Logged snapshot' : 'Baseline trend'}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center border border-[#F4F4F5]/14 rounded-sm overflow-hidden font-mono text-[10px]">
                      {(['90D', '1Y'] as const).map((tf) => (
                        <button
                          key={tf}
                          type="button"
                          onClick={() => {
                            setRange(tf);
                            setHoveredIdx(null);
                          }}
                          className={`px-2.5 py-1 cursor-pointer transition-colors ${
                            range === tf
                              ? 'bg-[#10B981] text-[#09090B] font-semibold'
                              : 'text-[#F4F4F5]/60 hover:text-[#F4F4F5]'
                          }`}
                        >
                          {tf}
                        </button>
                      ))}
                    </div>
                  </div>

                  <svg
                    viewBox={`0 0 ${chart.width} ${chart.height}`}
                    className="w-full h-32 select-none"
                    onMouseLeave={() => setHoveredIdx(null)}
                  >
                    {/* 90D Average dashed line */}
                    <line
                      x1={chart.padX}
                      x2={chart.width - chart.padX}
                      y1={chart.avgY}
                      y2={chart.avgY}
                      stroke="rgba(244,244,245,0.22)"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <text
                      x={chart.width - chart.padX}
                      y={Math.max(11, chart.avgY - 4)}
                      textAnchor="end"
                      fill="rgba(244,244,245,0.45)"
                      fontSize="9"
                      fontFamily="monospace"
                    >
                      AVG {formatCompactPrice(stats?.average90d || chart.minP, currency)}
                    </text>

                    {/* Area fill */}
                    <path d={chart.areaPath} fill="rgba(16,185,129,0.10)" />

                    {/* Line */}
                    <path
                      d={chart.linePath}
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="2"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />

                    {/* Data Points & Hover Targets */}
                    {chart.points.map((pt, idx) => {
                      const isActive = activePoint?.date === pt.date;
                      return (
                        <g key={pt.date}>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isActive ? 4.5 : 2.5}
                            fill={isActive ? '#10B981' : '#09090B'}
                            stroke="#10B981"
                            strokeWidth="1.5"
                          />
                          <rect
                            x={pt.x - 18}
                            y={0}
                            width={36}
                            height={chart.height}
                            fill="transparent"
                            className="cursor-crosshair"
                            onMouseEnter={() => setHoveredIdx(idx)}
                          />
                        </g>
                      );
                    })}
                  </svg>

                  <div className="flex items-center justify-between font-mono text-[10px] text-[#F4F4F5]/45">
                    <span>{visibleHistory[0]?.date}</span>
                    <span>{visibleHistory[visibleHistory.length - 1]?.date}</span>
                  </div>
                </div>
              )}

              {/* Trusted Retailers List */}
              <div className="space-y-2">
                <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#F4F4F5]/60">
                  Compare Trusted Marketplaces
                </div>
                {data.retailers.map((ret, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-sm border flex items-center justify-between gap-4 ${
                      ret.isBestDeal
                        ? 'bg-[#10B981]/[0.06] border-[#10B981]/35'
                        : 'bg-[#121215] border-[#F4F4F5]/12'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-xs text-[#F4F4F5] flex flex-wrap items-center gap-2">
                        <span>{ret.name}</span>
                        {ret.isBestDeal && (
                          <span className="px-1.5 py-0.5 text-[9px] font-mono font-semibold uppercase tracking-wider bg-[#10B981] text-[#09090B] rounded-sm">
                            Best Deal
                          </span>
                        )}
                        {ret.trustBadge && (
                          <span className="flex items-center gap-1 text-[10px] text-[#10B981] font-mono font-normal">
                            <CheckCircle2 className="w-3 h-3" />
                            {ret.trustBadge}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#F4F4F5]/55 mt-0.5">{ret.shipping}</div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono font-semibold text-sm text-[#F4F4F5]">
                        {formatPrice(ret.price, currency)}
                      </div>
                      {ret.savingsVsMax && ret.savingsVsMax > 0 ? (
                        <div className="text-[10px] font-mono text-[#10B981]">
                          Save {formatPrice(ret.savingsVsMax, currency)}
                        </div>
                      ) : null}
                      <a
                        href={ret.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-[#10B981] hover:underline mt-1"
                      >
                        <span>View on {ret.name}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>

              {/* Card, EMI & Coupon Signals */}
              {data.offers && data.offers.length > 0 && (
                <div className="space-y-2">
                  <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#F4F4F5]/60 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-[#10B981]" />
                    <span>Card Offers &amp; Deal Signals</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {data.offers.map((offer) => (
                      <div
                        key={offer.id}
                        className="p-3 bg-[#121215] border border-[#F4F4F5]/12 rounded-sm space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                          <span className="font-semibold text-[#F4F4F5]">{offer.store}</span>
                          <span className="px-1.5 py-0.5 bg-[#10B981]/10 border border-[#10B981]/30 text-[#10B981] rounded-sm">
                            {offer.badge}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-[#F4F4F5] leading-snug">
                          {offer.title}
                        </div>
                        <p className="text-[11px] text-[#F4F4F5]/60 leading-relaxed">
                          {offer.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Transparency Notice */}
              <div className="p-3 bg-[#121215] border border-[#F4F4F5]/10 rounded-sm text-[11px] text-[#F4F4F5]/60 flex items-start gap-2">
                <Info className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                <span>
                  <strong>Trusted Sources Only{data.catalogLastUpdated ? ` · Synced ${new Date(data.catalogLastUpdated).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}` : ''}:</strong>{' '}
                  Local/unverified shops are excluded. Because Amazon, Flipkart, and Newegg restrict direct automated scraping, store prices and trend curves show estimated market baselines; click <em>View on Store</em> to confirm live checkout price and active card discounts. Daily updater logs real snapshots into price history.
                </span>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
