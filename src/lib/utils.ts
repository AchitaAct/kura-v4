import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format money amounts strictly WITHOUT any Thai Baht symbol.
 */
export function formatAmount(value: number, decimals = 2, hidden = false): string {
  if (hidden) return '••••••';
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export type Lang = 'th' | 'en';

export function t(lang: Lang, thText: string, enText: string): string {
  return lang === 'en' ? enText : thText;
}
