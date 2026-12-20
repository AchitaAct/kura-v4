import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { callGasAction, enqueueDelta, fetchGasState, loadGasConfig, saveGasConfig } from '@/services/kuraApi';
import { extractTags } from '@/lib/optics';
import type {
  BackdropMode,
  BillItem,
  DebtItem,
  GasConfig,
  GlassStyleMode,
  GoalItem,
  KuraState,
  MainTab,
  Pocket,
  PocketViewMode,
  PortfolioItem,
  PurchaseHistoryItem,
  ShoppingItem,
  SubBillTab,
  SubGoalTab,
  Transaction,
} from '@/types/kura';

const LOCAL_STATE_KEY = 'kura_v4_state_cache';

export const DEFAULT_POCKETS: Pocket[] = [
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
  purchaseHistory: [],
  portfolio: [],
  dark: true,
  lang: 'th',
  privacy: false,
  backdrop: 'grid',
  glassStyle: 'crystal',
  glassTint: 28,
  glassRefraction: 165,
  glassDispersion: 70,
  pocketView: 'grid',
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
  setPocketView: (mode: PocketViewMode) => void;
  setBackdrop: (mode: BackdropMode) => void;
  setGlassStyle: (mode: GlassStyleMode) => void;
  toggleDark: () => void;
  togglePrivacy: () => void;
  setLang: (lang: 'th' | 'en') => void;
  setGlassTint: (val: number) => void;
  setGlassRefraction: (val: number) => void;
  setGlassDispersion: (val: number) => void;
  updateGasConfig: (cfg: GasConfig) => void;
  syncFromSheet: () => Promise<void>;
  addQuickTransaction: (payload: {
    type: 'income' | 'expense';
    amount: number;
    pocket: string;
    desc: string;
    category?: string;
    date?: string;
  }) => Promise<void>;
  updateTransaction: (tx: Transaction) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  transferBetweenPockets: (payload: {
    fromPocket: string;
    toPocket: string;
    amount: number;
    desc?: string;
  }) => Promise<void>;
  toggleBillPaid: (id: string) => Promise<void>;
  addBill: (bill: Omit<BillItem, 'id' | 'paid'>) => Promise<void>;
  resetMonthlyBills: () => Promise<void>;
  addGoal: (goal: Omit<GoalItem, 'id'>) => Promise<void>;
  contributeGoal: (id: string, delta: number) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  addPortfolioEntry: (item: Omit<PortfolioItem, 'id'>) => Promise<void>;
  deletePortfolioEntry: (id: string) => Promise<void>;
  addShoppingItem: (item: Omit<ShoppingItem, 'id' | 'owned'>) => Promise<void>;
  toggleShoppingOwned: (id: string) => Promise<void>;
  addDebt: (debt: Omit<DebtItem, 'id'>) => Promise<void>;
  adjustDebt: (id: string, paidAmount: number) => Promise<void>;
  addPurchaseHistory: (item: Omit<PurchaseHistoryItem, 'id'>) => Promise<void>;
  deletePurchaseHistory: (id: string) => Promise<void>;
}

const KuraContext = createContext<KuraContextValue | null>(null);

export const KuraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<KuraState>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<KuraState>;
        return {
          ...INITIAL_STATE,
          ...parsed,
          pockets: Array.isArray(parsed.pockets) && parsed.pockets.length ? parsed.pockets : DEFAULT_POCKETS,
          purchaseHistory: Array.isArray(parsed.purchaseHistory) ? parsed.purchaseHistory : [],
        };
      }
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
    }, 2800);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.dark);
    document.documentElement.setAttribute('data-backdrop', state.backdrop);
    const tNorm = Math.max(0, Math.min(1, state.glassTint / 100));
    document.documentElement.style.setProperty('--lg-tint', tNorm.toFixed(2));
    document.documentElement.style.setProperty('--lg-pocket-blur', `${Math.round(8 + tNorm * 10)}px`);
    try {
      localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(state));
    } catch {
      // storage quota full
    }
  }, [state]);

  const dispatchGas = useCallback(
    async (action: Parameters<typeof callGasAction>[0], args: unknown[], okTh: string, okEn: string) => {
      if (!gasConfig.url) {
        showToast(state.lang === 'en' ? `${okEn} (local)` : `${okTh} (ในเครื่อง)`);
        return;
      }
      try {
        const res = await callGasAction(action, args, gasConfig);
        if (!res.ok) throw new Error(res.error || 'Sync failed');
        showToast(state.lang === 'en' ? okEn : okTh);
      } catch {
        enqueueDelta(action, args);
        showToast(state.lang === 'en' ? 'Saved locally (queued for sync)' : 'บันทึกในเครื่องแล้ว (รอซิงก์)');
      }
    },
    [gasConfig, showToast, state.lang]
  );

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
          purchaseHistory: Array.isArray(res.state?.purchaseHistory) ? res.state.purchaseHistory : prev.purchaseHistory,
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
    const newTx: Transaction = {
      id: `tx_${Date.now()}`,
      date: payload.date || new Date().toISOString().slice(0, 10),
      time: new Date().toTimeString().slice(0, 5),
      type: payload.type,
      amount: payload.amount,
      pocket: payload.pocket,
      desc: payload.desc,
      category: payload.category || (payload.type === 'income' ? 'รายรับ' : 'ทั่วไป'),
      tags: extractTags(payload.desc),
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
    await dispatchGas('addTransaction', [newTx], 'บันทึกรายการแล้ว', 'Transaction saved');
  };

  const updateTransaction: KuraContextValue['updateTransaction'] = async (updated) => {
    const cleanUpdated: Transaction = { ...updated, tags: extractTags(updated.desc) };
    setState((prev) => {
      const old = prev.txs.find((x) => x.id === cleanUpdated.id);
      let nextPockets = prev.pockets;
      if (old && old.type !== 'transfer' && cleanUpdated.type !== 'transfer') {
        nextPockets = prev.pockets.map((p) => {
          let bal = p.balance;
          if (p.name === old.pocket) bal -= old.type === 'income' ? old.amount : -old.amount;
          if (p.name === cleanUpdated.pocket) bal += cleanUpdated.type === 'income' ? cleanUpdated.amount : -cleanUpdated.amount;
          return { ...p, balance: bal };
        });
      }
      return {
        ...prev,
        pockets: nextPockets,
        txs: prev.txs.map((x) => (x.id === cleanUpdated.id ? cleanUpdated : x)),
      };
    });
    await dispatchGas('updateTransaction', [cleanUpdated], 'แก้ไขรายการแล้ว', 'Transaction updated');
  };

  const deleteTransaction: KuraContextValue['deleteTransaction'] = async (id) => {
    setState((prev) => {
      const target = prev.txs.find((x) => x.id === id);
      let nextPockets = prev.pockets;
      if (target) {
        nextPockets = prev.pockets.map((p) => {
          if (target.type === 'transfer') {
            if (p.name === target.pocket) return { ...p, balance: p.balance + target.amount };
            if (p.name === target.toPocket) return { ...p, balance: p.balance - target.amount };
            return p;
          }
          if (p.name === target.pocket) {
            return { ...p, balance: p.balance - (target.type === 'income' ? target.amount : -target.amount) };
          }
          return p;
        });
      }
      return { ...prev, pockets: nextPockets, txs: prev.txs.filter((x) => x.id !== id) };
    });
    await dispatchGas('deleteTransaction', [id], 'ลบรายการแล้ว', 'Transaction deleted');
  };

  const transferBetweenPockets: KuraContextValue['transferBetweenPockets'] = async ({
    fromPocket,
    toPocket,
    amount,
    desc,
  }) => {
    if (!fromPocket || !toPocket || fromPocket === toPocket || amount <= 0) return;
    const tx: Transaction = {
      id: `tr_${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      time: new Date().toTimeString().slice(0, 5),
      type: 'transfer',
      amount,
      pocket: fromPocket,
      toPocket,
      desc: desc || `${fromPocket} → ${toPocket}`,
      category: 'โอนย้าย',
      tags: extractTags(desc || ''),
    };
    setState((prev) => ({
      ...prev,
      txs: [tx, ...prev.txs],
      pockets: prev.pockets.map((p) => {
        if (p.name === fromPocket) return { ...p, balance: p.balance - amount };
        if (p.name === toPocket) return { ...p, balance: p.balance + amount };
        return p;
      }),
    }));
    await dispatchGas(
      'transferBetweenPockets',
      [fromPocket, toPocket, amount, tx.desc],
      'โอนย้ายระหว่างกระเป๋าแล้ว',
      'Transferred between pockets'
    );
  };

  const toggleBillPaid = async (id: string) => {
    let nextPaid = false;
    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) => {
        if (b.id !== id) return b;
        nextPaid = !b.paid;
        return { ...b, paid: nextPaid };
      }),
    }));
    await dispatchGas('toggleSubscriptionPaid', [id, nextPaid], 'อัปเดตสถานะบิลแล้ว', 'Bill status updated');
  };

  const addBill = async (bill: Omit<BillItem, 'id' | 'paid'>) => {
    const created: BillItem = { ...bill, id: `bill_${Date.now()}`, paid: false };
    let nextState: KuraState | null = null;
    setState((prev) => {
      nextState = { ...prev, bills: [...prev.bills, created] };
      return nextState;
    });
    if (nextState) {
      await dispatchGas('saveFullState', [nextState], 'เพิ่มบิลประจำแล้ว', 'Recurring bill added');
    }
  };

  const resetMonthlyBills = async () => {
    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) => (b.cycle === 'monthly' ? { ...b, paid: false } : b)),
    }));
    await dispatchGas('resetMonthlySubscriptions', [], 'รีเซ็ตบิลรายเดือนแล้ว', 'Monthly bills reset');
  };

  const addGoal = async (goal: Omit<GoalItem, 'id'>) => {
    const created: GoalItem = { ...goal, id: `goal_${Date.now()}` };
    let nextState: KuraState | null = null;
    setState((prev) => {
      nextState = { ...prev, goals: [...prev.goals, created] };
      return nextState;
    });
    if (nextState) {
      await dispatchGas('saveFullState', [nextState], 'เพิ่มเป้าหมายแล้ว', 'Goal added');
    }
  };

  const contributeGoal = async (id: string, delta: number) => {
    let nextState: KuraState | null = null;
    setState((prev) => {
      nextState = {
        ...prev,
        goals: prev.goals.map((g) => (g.id === id ? { ...g, current: Math.max(0, g.current + delta) } : g)),
      };
      return nextState;
    });
    if (nextState) {
      await dispatchGas('saveFullState', [nextState], 'อัปเดตยอดเป้าหมายแล้ว', 'Goal progress updated');
    }
  };

  const deleteGoal = async (id: string) => {
    let nextState: KuraState | null = null;
    setState((prev) => {
      nextState = { ...prev, goals: prev.goals.filter((g) => g.id !== id) };
      return nextState;
    });
    if (nextState) {
      await dispatchGas('saveFullState', [nextState], 'ลบเป้าหมายแล้ว', 'Goal deleted');
    }
  };

  const addPortfolioEntry = async (item: Omit<PortfolioItem, 'id'>) => {
    const created: PortfolioItem = { ...item, id: `port_${Date.now()}` };
    setState((prev) => ({ ...prev, portfolio: [...prev.portfolio, created] }));
    await dispatchGas('addPortfolioEntry', [created], 'เพิ่มสินทรัพย์ในพอร์ตแล้ว', 'Portfolio entry added');
  };

  const deletePortfolioEntry = async (id: string) => {
    setState((prev) => ({ ...prev, portfolio: prev.portfolio.filter((p) => p.id !== id) }));
    await dispatchGas('deletePortfolioEntry', [id], 'ลบรายการพอร์ตแล้ว', 'Portfolio entry removed');
  };

  const addShoppingItem = async (item: Omit<ShoppingItem, 'id' | 'owned'>) => {
    const created: ShoppingItem = { ...item, id: `shop_${Date.now()}`, owned: false };
    setState((prev) => ({ ...prev, shopping: [created, ...prev.shopping] }));
    await dispatchGas('addShoppingPlanItem', [created], 'เพิ่มแผนซื้อของแล้ว', 'Shopping item added');
  };

  const toggleShoppingOwned = async (id: string) => {
    let nowOwned = false;
    setState((prev) => ({
      ...prev,
      shopping: prev.shopping.map((s) => {
        if (s.id !== id) return s;
        nowOwned = !s.owned;
        return { ...s, owned: nowOwned };
      }),
    }));
    await dispatchGas(
      nowOwned ? 'markShoppingItemOwned' : 'unmarkShoppingItemOwned',
      [id],
      nowOwned ? 'ติ๊กว่าซื้อแล้ว' : 'ยกเลิกสถานะซื้อแล้ว',
      nowOwned ? 'Marked as owned' : 'Unmarked owned'
    );
  };

  const addDebt = async (debt: Omit<DebtItem, 'id'>) => {
    const created: DebtItem = { ...debt, id: `debt_${Date.now()}` };
    setState((prev) => ({ ...prev, debts: [...prev.debts, created] }));
    await dispatchGas('addDebtItem', [created], 'เพิ่มรายการหนี้แล้ว', 'Debt added');
  };

  const adjustDebt = async (id: string, paidAmount: number) => {
    setState((prev) => ({
      ...prev,
      debts: prev.debts.map((d) =>
        d.id === id ? { ...d, remaining: Math.max(0, d.remaining - paidAmount) } : d
      ),
    }));
    await dispatchGas('adjustDebtAndSync', [id, paidAmount], 'อัปเดตยอดชำระหนี้แล้ว', 'Debt balance updated');
  };

  const addPurchaseHistory = async (item: Omit<PurchaseHistoryItem, 'id'>) => {
    const created: PurchaseHistoryItem = { ...item, id: `ph_${Date.now()}` };
    setState((prev) => ({ ...prev, purchaseHistory: [created, ...prev.purchaseHistory] }));
    await dispatchGas('addPurchaseHistoryItem', [created], 'บันทึกประวัติซื้อแล้ว', 'Purchase logged');
  };

  const deletePurchaseHistory = async (id: string) => {
    setState((prev) => ({ ...prev, purchaseHistory: prev.purchaseHistory.filter((x) => x.id !== id) }));
    await dispatchGas('deletePurchaseHistoryItem', [id], 'ลบประวัติซื้อแล้ว', 'Purchase removed');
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
        setPocketView: (pocketView) => setState((s) => ({ ...s, pocketView })),
        setBackdrop: (backdrop) => setState((s) => ({ ...s, backdrop })),
        setGlassStyle: (glassStyle) => setState((s) => ({ ...s, glassStyle })),
        toggleDark: () => setState((s) => ({ ...s, dark: !s.dark })),
        togglePrivacy: () => setState((s) => ({ ...s, privacy: !s.privacy })),
        setLang: (lang) => setState((s) => ({ ...s, lang })),
        setGlassTint: (glassTint) => setState((s) => ({ ...s, glassTint })),
        setGlassRefraction: (glassRefraction) => setState((s) => ({ ...s, glassRefraction })),
        setGlassDispersion: (glassDispersion) => setState((s) => ({ ...s, glassDispersion })),
        updateGasConfig: (cfg) => {
          saveGasConfig(cfg);
          setGasConfig(cfg);
          showToast(state.lang === 'en' ? 'Saved connection settings' : 'บันทึกการเชื่อมต่อ Google Sheet แล้ว');
        },
        syncFromSheet,
        addQuickTransaction,
        updateTransaction,
        deleteTransaction,
        transferBetweenPockets,
        toggleBillPaid,
        addBill,
        resetMonthlyBills,
        addGoal,
        contributeGoal,
        deleteGoal,
        addPortfolioEntry,
        deletePortfolioEntry,
        addShoppingItem,
        toggleShoppingOwned,
        addDebt,
        adjustDebt,
        addPurchaseHistory,
        deletePurchaseHistory,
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
