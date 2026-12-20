export type CurrencyCode = 'INR' | 'USD';

export const USD_TO_INR_RATE = 93;

let runtimeUsdToInrRate: number = USD_TO_INR_RATE;

export function setLiveUsdToInrRate(rate: number): void {
  if (Number.isFinite(rate) && rate >= 50 && rate <= 150) {
    runtimeUsdToInrRate = Math.round(rate * 100) / 100;
  }
}

export function getUsdToInrRate(): number {
  return runtimeUsdToInrRate;
}

export function convertPrice(usdPrice: number, currency: CurrencyCode): number {
  if (currency === 'INR') {
    return Math.round((usdPrice * runtimeUsdToInrRate) / 10) * 10;
  }
  return Math.round(usdPrice);
}

export function formatPrice(usdPrice: number, currency: CurrencyCode): string {
  const val = convertPrice(usdPrice, currency);
  if (currency === 'INR') {
    return `₹${val.toLocaleString('en-IN')}`;
  }
  return `$${val.toLocaleString('en-US')}`;
}

export function formatCompactPrice(usdPrice: number, currency: CurrencyCode): string {
  const val = convertPrice(usdPrice, currency);
  if (currency === 'INR') {
    if (val >= 100000) {
      return `₹${(val / 100000).toFixed(2).replace(/\.00$/, '')}L`;
    }
    if (val >= 1000) {
      return `₹${Math.round(val / 1000)}k`;
    }
    return `₹${val}`;
  }
  return `$${val.toLocaleString('en-US')}`;
}
