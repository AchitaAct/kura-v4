import type { GasAction, GasConfig } from '@/types/kura';

const URL_KEYS = ['kura_gas_url_v3', 'kura_v3_gas_url'] as const;
const PIN_KEYS = ['kura_gas_pin_v3', 'kura_v3_gas_pin'] as const;
const DELTA_QUEUE_KEY = 'kura_delta_queue_v3';

export function loadGasConfig(): GasConfig {
  let url = '';
  let pin = '';
  for (const k of URL_KEYS) {
    const v = localStorage.getItem(k);
    if (v && v.trim()) {
      url = v.trim();
      break;
    }
  }
  for (const k of PIN_KEYS) {
    const v = localStorage.getItem(k);
    if (v !== null) {
      pin = v;
      break;
    }
  }
  return { url, pin };
}

export function saveGasConfig(cfg: GasConfig): void {
  const cleanUrl = cfg.url.trim();
  URL_KEYS.forEach((k) => localStorage.setItem(k, cleanUrl));
  PIN_KEYS.forEach((k) => localStorage.setItem(k, cfg.pin));
}

export interface GasResponse<T = unknown> {
  ok: boolean;
  data?: T;
  state?: T;
  rev?: number;
  error?: string;
}

/**
 * Fetch remote state or revision from existing Google Apps Script (Code.gs) doGet().
 */
export async function fetchGasState<T = Record<string, unknown>>(
  mode: 'state' | 'rev' | 'dashboard' = 'state',
  cfg: GasConfig = loadGasConfig()
): Promise<GasResponse<T>> {
  if (!cfg.url) {
    return { ok: false, error: 'GAS URL is not configured yet' };
  }
  const params = new URLSearchParams({ api: '1' });
  if (mode !== 'dashboard') params.set('mode', mode);
  if (cfg.pin) params.set('pin', cfg.pin);

  const sep = cfg.url.includes('?') ? '&' : '?';
  const res = await fetch(`${cfg.url}${sep}${params.toString()}`, {
    method: 'GET',
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as GasResponse<T>;
}

/**
 * Call any of the 23 allowed actions in Code.gs doPost().
 * Uses text/plain to stay CORS-simple with Google Apps Script Web Apps.
 */
export async function callGasAction<T = unknown>(
  action: GasAction,
  args: unknown[] = [],
  cfg: GasConfig = loadGasConfig()
): Promise<GasResponse<T>> {
  if (!cfg.url) {
    return { ok: false, error: 'GAS URL is not configured yet' };
  }
  const res = await fetch(cfg.url, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ pin: cfg.pin, action, args }),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as GasResponse<T>;
}

export interface QueuedDelta {
  id: string;
  action: GasAction;
  args: unknown[];
  ts: number;
}

export function getDeltaQueue(): QueuedDelta[] {
  try {
    const raw = localStorage.getItem(DELTA_QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedDelta[]) : [];
  } catch {
    return [];
  }
}

export function enqueueDelta(action: GasAction, args: unknown[]): void {
  const list = getDeltaQueue();
  list.push({ id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, action, args, ts: Date.now() });
  localStorage.setItem(DELTA_QUEUE_KEY, JSON.stringify(list));
}
