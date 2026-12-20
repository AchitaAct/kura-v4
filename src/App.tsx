import React, { useState } from 'react';
import { ArrowLeftRight, Check, X } from 'lucide-react';
import {
  GlassActionButton,
  GlassButton,
  GlassInput,
  GlassStyles,
  GlassTabs,
} from '@/components/liquid-glass';
import { KuraGlassCard } from '@/components/glass/KuraGlassCard';
import { KuraProvider, useKura } from '@/store/useKuraStore';
import { FloatingHeader } from '@/components/layout/FloatingHeader';
import { MobileDock } from '@/components/layout/MobileDock';
import { HomeTab } from '@/components/tabs/HomeTab';
import { SummaryTab } from '@/components/tabs/SummaryTab';
import { GoalsTab } from '@/components/tabs/GoalsTab';
import { BillsTab } from '@/components/tabs/BillsTab';
import { SettingsTab } from '@/components/tabs/SettingsTab';
import { t } from '@/lib/utils';
import type { Transaction } from '@/types/kura';

const KuraShell: React.FC = () => {
  const {
    state,
    toast,
    addQuickTransaction,
    updateTransaction,
    transferBetweenPockets,
  } = useKura();

  // Quick Log / Edit Modal
  const [quickOpen, setQuickOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [pocket, setPocket] = useState(state.pockets[0]?.name || 'freedom');

  // Transfer / Split Money Modal
  const [transferOpen, setTransferOpen] = useState(false);
  const [fromPocket, setFromPocket] = useState(state.pockets[0]?.name || 'freedom');
  const [toPocket, setToPocket] = useState(state.pockets[1]?.name || 'เงินสำรองฉุกเฉิน');
  const [transferAmt, setTransferAmt] = useState('');
  const [transferDesc, setTransferDesc] = useState('');

  const openQuickLog = (defaultPocket?: string) => {
    setEditingTx(null);
    setTxType('expense');
    setAmount('');
    setDesc('');
    setPocket(defaultPocket || state.pockets[0]?.name || 'freedom');
    setQuickOpen(true);
  };

  const openEditTx = (tx: Transaction) => {
    if (tx.type === 'transfer') return;
    setEditingTx(tx);
    setTxType(tx.type);
    setAmount(String(tx.amount));
    setDesc(tx.desc);
    setPocket(tx.pocket);
    setQuickOpen(true);
  };

  const handleSaveQuick = async () => {
    const num = parseFloat(amount);
    if (!Number.isFinite(num) || num <= 0) return;
    if (editingTx) {
      await updateTransaction({
        ...editingTx,
        type: txType,
        amount: num,
        pocket,
        desc,
      });
    } else {
      await addQuickTransaction({ type: txType, amount: num, pocket, desc });
    }
    setAmount('');
    setDesc('');
    setEditingTx(null);
    setQuickOpen(false);
  };

  const handleTransfer = async () => {
    const num = parseFloat(transferAmt);
    if (!Number.isFinite(num) || num <= 0 || fromPocket === toPocket) return;
    await transferBetweenPockets({
      fromPocket,
      toPocket,
      amount: num,
      desc: transferDesc,
    });
    setTransferAmt('');
    setTransferDesc('');
    setTransferOpen(false);
  };

  return (
    <>
      <div id="kura-backdrop" aria-hidden="true" />
      <div className="relative z-10 min-h-dvh pb-24 md:pb-10">
        <GlassStyles />
        <FloatingHeader onOpenQuickLog={openQuickLog} />

        <main className="mx-auto max-w-5xl px-3 pt-4 sm:px-4">
          {state.activeTab === 'home' && (
            <HomeTab
              onOpenQuickLog={openQuickLog}
              onOpenTransfer={() => setTransferOpen(true)}
              onEditTx={openEditTx}
            />
          )}
          {state.activeTab === 'summary' && <SummaryTab />}
          {state.activeTab === 'goals' && <GoalsTab />}
          {state.activeTab === 'bills' && <BillsTab />}
          {state.activeTab === 'settings' && <SettingsTab />}
        </main>

        <MobileDock />

        {/* Quick Log / Edit Transaction Modal */}
        {quickOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
            onClick={() => setQuickOpen(false)}
          >
            <KuraGlassCard
              className="w-full max-w-md p-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-bold">
                  {editingTx
                    ? t(state.lang, 'แก้ไขรายการ', 'Edit Transaction')
                    : t(state.lang, 'บันทึกรายการด่วน', 'Quick Log')}
                </h3>
                <GlassButton
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={() => setQuickOpen(false)}
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </GlassButton>
              </div>

              <div className="space-y-3">
                <div className="flex justify-center">
                  <GlassTabs<'expense' | 'income'>
                    aria-label="Transaction type"
                    size="md"
                    value={txType}
                    onValueChange={setTxType}
                    options={[
                      { value: 'expense', label: t(state.lang, 'รายจ่าย', 'Expense') },
                      { value: 'income', label: t(state.lang, 'รายรับ', 'Income') },
                    ]}
                  />
                </div>

                <GlassInput
                  size="lg"
                  type="number"
                  step="0.01"
                  value={amount}
                  onValueChange={setAmount}
                  placeholder="0.00"
                  inputClassName="font-num text-lg font-bold"
                  clearLabel={t(state.lang, 'ล้าง', 'Clear')}
                />

                <select
                  value={pocket}
                  onChange={(e) => setPocket(e.target.value)}
                  className="w-full rounded-2xl border border-black/10 bg-white/70 px-3.5 py-2.5 text-xs outline-none dark:border-white/15 dark:bg-slate-900/90"
                >
                  {state.pockets.map((p) => (
                    <option key={p.id || p.name} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>

                <GlassInput
                  size="md"
                  type="text"
                  value={desc}
                  onValueChange={setDesc}
                  placeholder={t(state.lang, 'รายละเอียด / #tag', 'Note / #tag')}
                  clearLabel={t(state.lang, 'ล้าง', 'Clear')}
                />

                <GlassActionButton
                  size="md"
                  sweep={false}
                  material="tinted"
                  className="w-full bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                  onAction={handleSaveQuick}
                  icon={<Check className="h-4 w-4" />}
                  successLabel={t(state.lang, 'บันทึกแล้ว', 'Saved')}
                  resetAfter={1200}
                >
                  {editingTx
                    ? t(state.lang, 'อัปเดตรายการ', 'Update Transaction')
                    : t(state.lang, 'บันทึกรายการ', 'Save Transaction')}
                </GlassActionButton>
              </div>
            </KuraGlassCard>
          </div>
        )}

        {/* Split Money / Transfer Between Pockets Modal */}
        {transferOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
            onClick={() => setTransferOpen(false)}
          >
            <KuraGlassCard
              className="w-full max-w-md p-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold">
                  <ArrowLeftRight className="h-4 w-4 text-sky-400" />
                  {t(state.lang, 'แบ่งเงิน / โอนระหว่างกระเป๋า', 'Split / Transfer Money')}
                </h3>
                <GlassButton
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={() => setTransferOpen(false)}
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </GlassButton>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-[11px] opacity-65">
                    {t(state.lang, 'จากกระเป๋า', 'From Pocket')}
                  </label>
                  <select
                    value={fromPocket}
                    onChange={(e) => setFromPocket(e.target.value)}
                    className="w-full rounded-2xl border border-black/10 bg-white/70 px-3.5 py-2.5 text-xs outline-none dark:border-white/15 dark:bg-slate-900/90"
                  >
                    {state.pockets.map((p) => (
                      <option key={p.id || p.name} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] opacity-65">
                    {t(state.lang, 'ไปกระเป๋า', 'To Pocket')}
                  </label>
                  <select
                    value={toPocket}
                    onChange={(e) => setToPocket(e.target.value)}
                    className="w-full rounded-2xl border border-black/10 bg-white/70 px-3.5 py-2.5 text-xs outline-none dark:border-white/15 dark:bg-slate-900/90"
                  >
                    {state.pockets.map((p) => (
                      <option key={p.id || p.name} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <GlassInput
                  size="lg"
                  type="number"
                  step="0.01"
                  value={transferAmt}
                  onValueChange={setTransferAmt}
                  placeholder="0.00"
                  inputClassName="font-num text-lg font-bold"
                  clearLabel={t(state.lang, 'ล้าง', 'Clear')}
                />

                <GlassInput
                  size="md"
                  type="text"
                  value={transferDesc}
                  onValueChange={setTransferDesc}
                  placeholder={t(state.lang, 'บันทึกเพิ่มเติม (ไม่บังคับ)', 'Note (optional)')}
                  clearLabel={t(state.lang, 'ล้าง', 'Clear')}
                />

                <GlassActionButton
                  size="md"
                  sweep={false}
                  material="tinted"
                  className="w-full bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                  onAction={handleTransfer}
                  icon={<ArrowLeftRight className="h-4 w-4" />}
                  successLabel={t(state.lang, 'โอนย้ายแล้ว', 'Transferred')}
                  resetAfter={1200}
                >
                  {t(state.lang, 'ยืนยันการโอนย้าย', 'Confirm Transfer')}
                </GlassActionButton>
              </div>
            </KuraGlassCard>
          </div>
        )}

        {toast && (
          <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 md:bottom-6">
            <div className="kura-glass-pill px-4 py-2 text-xs font-medium">{toast}</div>
          </div>
        )}
      </div>
    </>
  );
};

export const App: React.FC = () => (
  <KuraProvider>
    <KuraShell />
  </KuraProvider>
);

export default App;
