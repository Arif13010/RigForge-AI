import type { BuyhatkeStats, MarketplaceOffer, PriceHistoryPoint, Product } from '../types.js';

export type TrustedStoreName = 'Amazon' | 'Amazon.in' | 'Flipkart' | 'Newegg' | 'Newegg Global';

export interface TrustedRetailerListing {
  name: TrustedStoreName;
  price: number;
  inStock: boolean;
  url: string;
  shipping: string;
  trustBadge: string;
  isBestDeal: boolean;
  savingsVsMax: number;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Generates direct search links and estimated baseline comparisons
 * exclusively for Amazon, Flipkart, and Newegg (no local/unverified stores).
 */
export function buildTrustedRetailerLinks(
  productName: string,
  basePriceUsd: number,
  region: 'IN' | 'US' = 'IN'
): TrustedRetailerListing[] {
  const q = encodeURIComponent(productName);

  const raw: Omit<TrustedRetailerListing, 'isBestDeal' | 'savingsVsMax'>[] =
    region === 'IN'
      ? [
          {
            name: 'Amazon.in',
            price: Math.round(basePriceUsd),
            inStock: true,
            url: `https://www.amazon.in/s?k=${q}`,
            shipping: 'Prime Delivery · GST Invoice Available',
            trustBadge: 'Verified Marketplace',
          },
          {
            name: 'Flipkart',
            price: Math.round(basePriceUsd * 1.02),
            inStock: true,
            url: `https://www.flipkart.com/search?q=${q}`,
            shipping: 'Flipkart Assured · Pan-India Delivery',
            trustBadge: 'Flipkart Assured',
          },
          {
            name: 'Newegg Global',
            price: Math.round(basePriceUsd * 1.08),
            inStock: true,
            url: `https://www.newegg.com/global/in-en/p/pl?d=${q}`,
            shipping: 'Direct Import · Duties Estimated at Checkout',
            trustBadge: 'Official Global Store',
          },
        ]
      : [
          {
            name: 'Newegg',
            price: Math.round(basePriceUsd),
            inStock: true,
            url: `https://www.newegg.com/p/pl?d=${q}`,
            shipping: 'Sold & Shipped by Newegg US',
            trustBadge: 'Authorized Retailer',
          },
          {
            name: 'Amazon',
            price: Math.round(basePriceUsd * 1.01),
            inStock: true,
            url: `https://www.amazon.com/s?k=${q}`,
            shipping: 'Free Prime Shipping',
            trustBadge: 'Verified Marketplace',
          },
          {
            name: 'Flipkart',
            price: Math.round(basePriceUsd * 1.05),
            inStock: true,
            url: `https://www.flipkart.com/search?q=${q}`,
            shipping: 'India Marketplace Reference',
            trustBadge: 'Flipkart Assured',
          },
        ];

  const sorted = [...raw].sort((a, b) => a.price - b.price);
  const minPrice = sorted[0].price;
  const maxPrice = sorted[sorted.length - 1].price;

  return sorted.map((entry) => ({
    ...entry,
    isBestDeal: entry.price === minPrice,
    savingsVsMax: Math.max(0, maxPrice - entry.price),
  }));
}

function getCategoryTrendBias(category: string): number {
  // Reflect real 2026 market direction:
  // RAM/Storage surged sharply above historical average (favor WAIT/FAIR),
  // CPUs saw healthy holiday discounts (favor BUY_NOW),
  // GPUs trade moderately above launch MSRP.
  switch (category) {
    case 'ram':
      return -0.22; // older points were lower than today
    case 'storage':
      return -0.18;
    case 'gpu':
      return -0.06;
    case 'cpu':
      return 0.08; // older points were higher than today
    case 'cooler':
    case 'psu':
    case 'case':
      return 0.02;
    default:
      return 0;
  }
}

export function generateBuyhatkeInsights(
  product: Pick<Product, 'id' | 'category' | 'price' | 'name'>,
  region: 'IN' | 'US' = 'IN',
  loggedHistory: PriceHistoryPoint[] = []
): {
  priceHistory: PriceHistoryPoint[];
  stats: BuyhatkeStats;
  offers: MarketplaceOffer[];
} {
  const currentPrice = Math.max(1, Math.round(product.price));
  const seed = hashSeed(product.id);
  const trendBias = getCategoryTrendBias(product.category);
  const now = new Date();

  // Build 12 baseline points spanning ~360 days (every 30 days)
  // and merge any real logged snapshots from data/price_history.json.
  const byDate = new Map<string, PriceHistoryPoint>();
  const totalPoints = 12;
  for (let i = totalPoints - 1; i >= 1; i--) {
    const dt = new Date(now.getTime() - i * 30 * 24 * 60 * 60 * 1000);
    const isoDate = dt.toISOString().slice(0, 10);
    const wave = Math.sin((seed % 17) + i * 0.9) * 0.06 + Math.cos((seed % 11) + i * 0.45) * 0.03;
    const distanceFactor = i / totalPoints;
    const multiplier = Math.max(0.62, Math.min(1.42, 1 + trendBias * distanceFactor + wave));
    byDate.set(isoDate, {
      date: isoDate,
      price: Math.max(1, Math.round(currentPrice * multiplier)),
      source: 'baseline',
    });
  }

  for (const pt of loggedHistory) {
    if (pt && pt.date && Number.isFinite(pt.price) && pt.price > 0) {
      byDate.set(pt.date.slice(0, 10), {
        date: pt.date.slice(0, 10),
        price: Math.round(pt.price),
        source: 'logged',
      });
    }
  }

  const todayIso = now.toISOString().slice(0, 10);
  byDate.set(todayIso, {
    date: todayIso,
    price: currentPrice,
    source: loggedHistory.some((p) => p.date.slice(0, 10) === todayIso) ? 'logged' : 'baseline',
  });

  const priceHistory = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  const prices = priceHistory.map((p) => p.price);
  const allTimeLow = Math.min(...prices);
  const allTimeHigh = Math.max(...prices);

  const cutoff90d = new Date(now.getTime() - 95 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const recentPrices = priceHistory.filter((p) => p.date >= cutoff90d).map((p) => p.price);
  const avgPool = recentPrices.length > 0 ? recentPrices : prices;
  const average90d = Math.round(avgPool.reduce((s, n) => s + n, 0) / avgPool.length);

  const deltaFromAvgPct = Math.round(((currentPrice - average90d) / Math.max(average90d, 1)) * 1000) / 10;

  // Buy Score (0–100): higher when current price is closer to historical low and below average
  const range = Math.max(1, allTimeHigh - allTimeLow);
  const positionScore = ((allTimeHigh - currentPrice) / range) * 70;
  const avgScore = Math.max(-25, Math.min(25, -deltaFromAvgPct * 1.4));
  const buyScore = Math.max(12, Math.min(98, Math.round(35 + positionScore * 0.75 + avgScore)));

  let verdict: BuyhatkeStats['verdict'] = 'FAIR_PRICE';
  let verdictSummary = 'Trading close to its 90-day average across Amazon, Flipkart, and Newegg.';
  if (buyScore >= 68) {
    verdict = 'BUY_NOW';
    verdictSummary = 'Good entry point — priced below or near its recent 90-day low.';
  } else if (buyScore < 44) {
    verdict = 'WAIT';
    verdictSummary = 'Elevated above its historical average. Set a price drop alert to catch a dip.';
  }

  const offers: MarketplaceOffer[] =
    region === 'IN'
      ? [
          {
            id: 'amz-icici',
            store: 'Amazon',
            title: 'Amazon Pay ICICI Card Cashback',
            detail: 'Up to 5% unlimited cashback for Prime members (3% non-Prime) + No-Cost EMI check.',
            badge: 'Up to 5% Back',
          },
          {
            id: 'fk-axis',
            store: 'Flipkart',
            title: 'Flipkart Axis / Bank Instant Discount',
            detail: 'Check Flipkart product page for 5% cashback & festival bank instant offers on PC hardware.',
            badge: 'Bank Offer',
          },
          {
            id: 'ne-combo',
            store: 'Newegg',
            title: 'Newegg Global Combo & Promo Check',
            detail: 'Compare total landed cost with shipping/customs before choosing import over Amazon.in or Flipkart.',
            badge: 'Import Check',
          },
        ]
      : [
          {
            id: 'ne-promo',
            store: 'Newegg',
            title: 'Newegg Promo & Combo Savings',
            detail: 'Look for shell-shocker, clip-on promo checkboxes, and CPU+Motherboard combo discounts.',
            badge: 'Bundle Deal',
          },
          {
            id: 'amz-prime',
            store: 'Amazon',
            title: 'Amazon Prime Card & Coupon Clip',
            detail: 'Check on-page coupon boxes and Prime Visa 5% back on eligible PC components.',
            badge: 'Up to 5% Back',
          },
          {
            id: 'fk-ref',
            store: 'Flipkart',
            title: 'Flipkart Regional Benchmark',
            detail: 'Displayed as India marketplace comparison reference for cross-region pricing checks.',
            badge: 'IN Reference',
          },
        ];

  return {
    priceHistory,
    stats: {
      allTimeLow,
      allTimeHigh,
      average90d,
      deltaFromAvgPct,
      buyScore,
      verdict,
      verdictSummary,
    },
    offers,
  };
}
