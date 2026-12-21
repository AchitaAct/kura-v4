export const APP_VERSION = '4.5.0';
export const STORAGE_KEY = 'kura_v3_state_v1';
export const GAS_URL_KEY = 'kura_v3_gas_url';
export const GAS_PIN_KEY = 'kura_v3_gas_pin';

export type Lang = 'th' | 'en';

export interface Pocket {
  id: string;
  name: string;
  customName?: string;
  balance: number;
  color?: string;
  icon?: string;
  role?: string;
  hidden?: boolean;
}

export interface Tx {
  id: string;
  type: 'expense' | 'income' | 'transfer';
  title: string;
  amount: number;
  pocketId: string;
  toPocketId?: string;
  date: string; // YYYY-MM-DD
  note?: string;
  category?: string;
}

export interface GoalItem {
  id: string;
  name: string;
  current?: number;
  target?: number;
  color?: string;
}

export interface BudgetItem {
  id: string;
  name: string;
  spent?: number;
  limit?: number;
  color?: string;
}

export interface BillItem {
  id: string;
  name: string;
  amount: number;
  paid?: boolean;
  cycle?: string;
  dueDay?: number;
}

export interface KuraState {
  lang: Lang;
  dark: boolean;
  glass: boolean;
  privacy: boolean;
  hideDecimals?: boolean;
  pockets: Pocket[];
  txs: Tx[];
  goals: GoalItem[];
  budgets: BudgetItem[];
  bills: BillItem[];
  shopping: unknown[];
  purchaseHistory: unknown[];
  debts: unknown[];
  [key: string]: unknown;
}

export function defaultState(): KuraState {
  return {
    lang: 'th',
    dark: true,
    glass: true,
    privacy: false,
    hideDecimals: false,
    pockets: [],
    txs: [],
    goals: [],
    budgets: [],
    bills: [],
    shopping: [],
    purchaseHistory: [],
    debts: [],
  };
}

export function loadLocalState(): KuraState {
  const base = defaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          ...base,
          ...parsed,
          lang: parsed.lang === 'en' ? 'en' : 'th',
          dark: parsed.dark !== false,
          glass: parsed.glass !== false,
          pockets: Array.isArray(parsed.pockets) ? parsed.pockets : [],
          txs: Array.isArray(parsed.txs) ? parsed.txs : [],
          goals: Array.isArray(parsed.goals) ? parsed.goals : [],
          budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
          bills: Array.isArray(parsed.bills) ? parsed.bills : [],
        };
      }
    }
  } catch (err) {
    console.warn('[Kura v4.5] Local load skipped:', err);
  }
  return base;
}

export function saveLocalState(state: KuraState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('[Kura v4.5] Local save failed:', err);
  }
}

export function getGasConfig() {
  return {
    url: (localStorage.getItem(GAS_URL_KEY) || localStorage.getItem('kura_gas_url_v3') || '').trim(),
    pin: (localStorage.getItem(GAS_PIN_KEY) || localStorage.getItem('kura_gas_pin_v3') || '').trim(),
  };
}

export function saveGasConfig(url: string, pin: string) {
  const cleanUrl = url.trim();
  const cleanPin = pin.trim();
  localStorage.setItem(GAS_URL_KEY, cleanUrl);
  localStorage.setItem(GAS_PIN_KEY, cleanPin);
}

export async function pullFromGAS(): Promise<{ ok: boolean; state?: Partial<KuraState>; error?: string }> {
  const { url, pin } = getGasConfig();
  if (!url) return { ok: false, error: 'NO_URL' };
  const sep = url.includes('?') ? '&' : '?';
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 18000);
  try {
    const resp = await fetch(
      `${url}${sep}api=1&mode=state&pin=${encodeURIComponent(pin)}&_t=${Date.now()}`,
      { cache: 'no-store', signal: ctrl.signal },
    );
    const data = await resp.json();
    if (!data || data.ok === false) {
      return { ok: false, error: data?.error || 'Sync failed' };
    }
    return { ok: true, state: data.state };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  } finally {
    clearTimeout(timer);
  }
}

export async function pushToGAS(state: KuraState): Promise<{ ok: boolean; error?: string }> {
  const { url, pin } = getGasConfig();
  if (!url) return { ok: false, error: 'NO_URL' };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const resp = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'saveFullState', pin, args: [state, true] }),
      signal: ctrl.signal,
    });
    const data = await resp.json().catch(() => ({ ok: true }));
    if (data && data.ok === false) {
      return { ok: false, error: data.error || 'Push failed' };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  } finally {
    clearTimeout(timer);
  }
}

export function fmtAmt(n: number, privacy = false, hideDecimals = false): string {
  if (privacy) return '•••••';
  const val = Number.isFinite(n) ? n : 0;
  return val.toLocaleString('en-US', {
    minimumFractionDigits: hideDecimals ? 0 : 2,
    maximumFractionDigits: hideDecimals ? 0 : 2,
  });
}

export function parseSemVer(v: string): number[] {
  return String(v || '')
    .replace(/^v/i, '')
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
}

export function isRemoteNewer(remote: string, current: string): boolean {
  const a = parseSemVer(remote);
  const b = parseSemVer(current);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] || 0) > (b[i] || 0)) return true;
    if ((a[i] || 0) < (b[i] || 0)) return false;
  }
  return false;
}

export async function checkAppUpdate(): Promise<string | null> {
  try {
    const resp = await fetch(`./version.json?_t=${Date.now()}`, { cache: 'no-store' });
    if (!resp.ok) return null;
    const data = await resp.json();
    const remote = String(data?.version || '').trim();
    return remote && isRemoteNewer(remote, APP_VERSION) ? remote : null;
  } catch {
    return null;
  }
}
