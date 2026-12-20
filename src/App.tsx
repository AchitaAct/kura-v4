import React, { useState } from 'react';
import { X } from 'lucide-react';
import { KuraProvider, useKura } from '@/store/useKuraStore';
import { FloatingHeader } from '@/components/layout/FloatingHeader';
import { MobileDock } from '@/components/layout/MobileDock';
import { HomeTab } from '@/components/tabs/HomeTab';
import { SummaryTab } from '@/components/tabs/SummaryTab';
import { GoalsTab } from '@/components/tabs/GoalsTab';
import { BillsTab } from '@/components/tabs/BillsTab';
import { SettingsTab } from '@/components/tabs/SettingsTab';
import { LiquidCard } from '@/components/glass/LiquidCard';
import { LiquidButton } from '@/components/glass/LiquidButton';
import { t } from '@/lib/utils';

const KuraShell: React.FC = () => {
  const { state, toast, addQuickTransaction } = useKura();
  const [quickOpen, setQuickOpen] = useState(false);
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [pocket, setPocket] = useState(state.pockets[0]?.name || 'freedom');

  const handleSaveQuick = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!Number.isFinite(num) || num <= 0) return;
    await addQuickTransaction({ type: txType, amount: num, pocket, desc });
    setAmount('');
    setDesc('');
    setQuickOpen(false);
  };

  return (
    <div className="min-h-dvh pb-24 md:pb-10">
      <FloatingHeader onOpenQuickLog={() => setQuickOpen(true)} />

      <main className="mx-auto max-w-5xl px-3 pt-4 sm:px-4">
        {state.activeTab === 'home' && <HomeTab />}
        {state.activeTab === 'summary' && <SummaryTab />}
        {state.activeTab === 'goals' && <GoalsTab />}
        {state.activeTab === 'bills' && <BillsTab />}
        {state.activeTab === 'settings' && <SettingsTab />}
      </main>

      <MobileDock />

      {quickOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setQuickOpen(false)}
        >
          <LiquidCard
            className="w-full max-w-md p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {t(state.lang, 'บันทึกรายการด่วน', 'Quick Log')}
              </h3>
              <LiquidButton className="h-8 w-8 p-0" onClick={() => setQuickOpen(false)}>
                <X className="h-4 w-4" />
              </LiquidButton>
            </div>
            <form onSubmit={(e) => void handleSaveQuick(e)} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <LiquidButton
                  variant={txType === 'expense' ? 'accent' : 'pill'}
                  onClick={() => setTxType('expense')}
                >
                  {t(state.lang, 'รายจ่าย', 'Expense')}
                </LiquidButton>
                <LiquidButton
                  variant={txType === 'income' ? 'accent' : 'pill'}
                  onClick={() => setTxType('income')}
                >
                  {t(state.lang, 'รายรับ', 'Income')}
                </LiquidButton>
              </div>
              <input
                type="number"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="font-num w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-lg font-bold outline-none focus:border-[#e05a2b]"
              />
              <select
                value={pocket}
                onChange={(e) => setPocket(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-neutral-900 px-3 py-2 text-xs outline-none"
              >
                {state.pockets.map((p) => (
                  <option key={p.id || p.name} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder={t(state.lang, 'รายละเอียด / #tag', 'Note / #tag')}
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs outline-none focus:border-[#e05a2b]"
              />
              <LiquidButton type="submit" variant="accent" className="w-full py-2.5">
                {t(state.lang, 'บันทึกรายการ', 'Save Transaction')}
              </LiquidButton>
            </form>
          </LiquidCard>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 md:bottom-6">
          <div className="kura-glass-pill px-4 py-2 text-xs font-medium">{toast}</div>
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => (
  <KuraProvider>
    <KuraShell />
  </KuraProvider>
);

export default App;
