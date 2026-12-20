import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { callGasAction, fetchGasState, loadGasConfig, saveGasConfig } from '@/services/kuraApi';
import type { GasConfig, KuraState, MainTab, Pocket, SubBillTab, SubGoalTab } from '@/types/kura';

const LOCAL_STATE_KEY = 'kura_v4_state_cache';

const DEFAULT_POCKETS: Pocket[] = [
  { id: 'emergency', name: 'เงินสำรองฉุกเฉิน', balance: 0, target: 3000, color: '#10b981' },
  { id: 'invest', name: 'ลงทุน', balance: 0, target: 500, color: '#ec4899' },
  { id: 'yearly', name: 'เงินเก็บจ่ายรายปี', balance: 0, target: 1178, color: '#3b82f6' },
  { id: 'monthly', name: 'เงินเก็บรายเดือน', balance: 0, target: 1000, color: '#8b5cf6' },
  { id: 'freedom', name: 'freedom', balance: 0, color: '#f59e0b' },
  { id: 'shopping', name: 'shopping budget', balance: 0, color: '#a855f7' },
  { id: 'installment', name: 'ผ่อน จอย', balance: 0, target: 476, color: '#f97316' },
  { id: 'interest', name: 'interest', balance: 0, color: '#14b8a6' },
  { id: 'kbank', name: 'k bank', balance: 0, color: '#22c55e' },
  { id: 'spay', name: 'SPayLater', balance: 0, color: '#ea580c' },
];

const INITIAL_STATE: KuraState = {
  pockets: DEFAULT_POCKETS,
  txs: [],
  bills: [],
  goals: [],
  debts: [],
  shopping: [],
  portfolio: [],
  dark: true,
  lang: 'th',
  privacy: false,
  glassTint: 45,
  activeTab: 'home',
  subBill: 'bills',
  subGoal: 'goals',
};

type SyncStatus = 'idle' | 'syncing' | 'ok' | 'error';

interface KuraContextValue {
  state: KuraState;
  gasConfig: GasConfig;
  syncStatus: SyncStatus;
  toast: string | null;
  showToast: (msg: string) => void;
  setActiveTab: (tab: MainTab) => void;
  setSubBill: (sub: SubBillTab) => void;
  setSubGoal: (sub: SubGoalTab) => void;
  toggleDark: () => void;
  togglePrivacy: () => void;
  setLang: (lang: 'th' | 'en') => void;
  setGlassTint: (val: number) => void;
  updateGasConfig: (cfg: GasConfig) => void;
  syncFromSheet: () => Promise<void>;
  addQuickTransaction: (payload: {
    type: 'income' | 'expense';
    amount: number;
    pocket: string;
    desc: string;
  }) => Promise<void>;
}

const KuraContext = createContext<KuraContextValue | null>(null);

export const KuraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<KuraState>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_STATE_KEY);
      if (raw) return { ...INITIAL_STATE, ...(JSON.parse(raw) as Partial<KuraState>) };
    } catch {
      // ignore corrupted cache
    }
    return INITIAL_STATE;
  });

  const [gasConfig, setGasConfig] = useState<GasConfig>(() => loadGasConfig());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 2600);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.dark);
    const tNorm = Math.max(0, Math.min(1, state.glassTint / 100));
    document.documentElement.style.setProperty('--lg-tint', tNorm.toFixed(2));
    document.documentElement.style.setProperty('--lg-pocket-blur', `${Math.round(9 + tNorm * 9)}px`);
    try {
      localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(state));
    } catch {
      // storage quota full
    }
  }, [state]);

  const syncFromSheet = useCallback(async () => {
    if (!gasConfig.url) {
      showToast(state.lang === 'en' ? 'Set Google Apps Script URL in Settings first' : 'กรุณาใส่ลิงก์ Google Apps Script ในหน้าตั้งค่าก่อน');
      return;
    }
    setSyncStatus('syncing');
    try {
      const res = await fetchGasState<Partial<KuraState>>('state', gasConfig);
      if (!res.ok) throw new Error(res.error || 'Sync failed');
      if (res.state) {
        setState((prev) => ({
          ...prev,
          pockets: Array.isArray(res.state?.pockets) && res.state.pockets.length ? res.state.pockets : prev.pockets,
          txs: Array.isArray(res.state?.txs) ? res.state.txs : prev.txs,
          bills: Array.isArray(res.state?.bills) ? res.state.bills : prev.bills,
          goals: Array.isArray(res.state?.goals) ? res.state.goals : prev.goals,
          debts: Array.isArray(res.state?.debts) ? res.state.debts : prev.debts,
          shopping: Array.isArray(res.state?.shopping) ? res.state.shopping : prev.shopping,
          portfolio: Array.isArray(res.state?.portfolio) ? res.state.portfolio : prev.portfolio,
        }));
      }
      setSyncStatus('ok');
      showToast(state.lang === 'en' ? 'Synced with Google Sheet' : 'ซิงก์ข้อมูลจาก Google Sheet แล้ว');
    } catch (err) {
      setSyncStatus('error');
      showToast(err instanceof Error ? err.message : 'Sync error');
    }
  }, [gasConfig, showToast, state.lang]);

  useEffect(() => {
    if (gasConfig.url) {
      void syncFromSheet();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addQuickTransaction: KuraContextValue['addQuickTransaction'] = async (payload) => {
    const newTx = {
      id: `tx_${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      type: payload.type,
      amount: payload.amount,
      pocket: payload.pocket,
      desc: payload.desc,
    };
    setState((prev) => ({
      ...prev,
      txs: [newTx, ...prev.txs],
      pockets: prev.pockets.map((p) =>
        p.name === payload.pocket
          ? { ...p, balance: p.balance + (payload.type === 'income' ? payload.amount : -payload.amount) }
          : p
      ),
    }));
    if (gasConfig.url) {
      try {
        await callGasAction('addTransaction', [newTx], gasConfig);
        showToast(state.lang === 'en' ? 'Saved to Google Sheet' : 'บันทึกลง Google Sheet แล้ว');
      } catch {
        showToast(state.lang === 'en' ? 'Saved locally (offline)' : 'บันทึกในเครื่องแล้ว (รอซิงก์)');
      }
    } else {
      showToast(state.lang === 'en' ? 'Saved locally' : 'บันทึกรายการในเครื่องแล้ว');
    }
  };

  return (
    <KuraContext.Provider
      value={{
        state,
        gasConfig,
        syncStatus,
        toast,
        showToast,
        setActiveTab: (activeTab) => setState((s) => ({ ...s, activeTab })),
        setSubBill: (subBill) => setState((s) => ({ ...s, subBill })),
        setSubGoal: (subGoal) => setState((s) => ({ ...s, subGoal })),
        toggleDark: () => setState((s) => ({ ...s, dark: !s.dark })),
        togglePrivacy: () => setState((s) => ({ ...s, privacy: !s.privacy })),
        setLang: (lang) => setState((s) => ({ ...s, lang })),
        setGlassTint: (glassTint) => setState((s) => ({ ...s, glassTint })),
        updateGasConfig: (cfg) => {
          saveGasConfig(cfg);
          setGasConfig(cfg);
          showToast(state.lang === 'en' ? 'Saved connection settings' : 'บันทึกการเชื่อมต่อ Google Sheet แล้ว');
        },
        syncFromSheet,
        addQuickTransaction,
      }}
    >
      {children}
    </KuraContext.Provider>
  );
};

export function useKura() {
  const ctx = useContext(KuraContext);
  if (!ctx) throw new Error('useKura must be used inside KuraProvider');
  return ctx;
}
