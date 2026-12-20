import React, { useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  GlassActionButton,
  GlassButton,
  GlassInput,
  GlassTabs,
} from '@/components/liquid-glass';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox';
import { KuraGlassCard } from '@/components/glass/KuraGlassCard';
import { useKura } from '@/store/useKuraStore';
import { formatAmount, t } from '@/lib/utils';
import type { SubBillTab } from '@/types/kura';

export const BillsTab: React.FC = () => {
  const {
    state,
    setSubBill,
    toggleBillPaid,
    addBill,
    resetMonthlyBills,
    addShoppingItem,
    toggleShoppingOwned,
    addDebt,
    adjustDebt,
    addPurchaseHistory,
    deletePurchaseHistory,
  } = useKura();

  // Forms
  const [billName, setBillName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [shopName, setShopName] = useState('');
  const [shopPrice, setShopPrice] = useState('');
  const [debtName, setDebtName] = useState('');
  const [debtTotal, setDebtTotal] = useState('');
  const [histName, setHistName] = useState('');
  const [histPrice, setHistPrice] = useState('');

  const controlTheme = state.dark ? 'dark' : 'light';

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto pb-1">
        <GlassTabs<SubBillTab>
          aria-label={t(state.lang, 'หมวดบิลและแผนซื้อของ', 'Bills section')}
          size="md"
          value={state.subBill}
          onValueChange={setSubBill}
          options={[
            { value: 'bills', label: t(state.lang, 'บิลประจำ', 'Bills') },
            { value: 'shopping', label: t(state.lang, 'แผนซื้อของ', 'Shopping') },
            { value: 'debts', label: t(state.lang, 'หนี้สิน', 'Debts') },
            { value: 'history', label: t(state.lang, 'ประวัติซื้อ', 'History') },
          ]}
        />
      </div>

      {state.subBill === 'bills' && (
        <div className="space-y-3">
          <KuraGlassCard className="p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold opacity-75">
                {t(state.lang, 'เพิ่มบิลประจำ', 'Add Recurring Bill')}
              </p>
              <GlassActionButton
                size="sm"
                sweep={false}
                onAction={resetMonthlyBills}
                icon={<RotateCcw className="h-3.5 w-3.5" />}
                successLabel={t(state.lang, 'รีเซ็ตแล้ว', 'Reset')}
                resetAfter={1400}
              >
                {t(state.lang, 'รีเซ็ตรายเดือน', 'Reset Monthly')}
              </GlassActionButton>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <GlassInput
                size="sm"
                value={billName}
                onValueChange={setBillName}
                placeholder={t(state.lang, 'ชื่อบิล (เช่น ค่าเน็ต, Apple Music)', 'Bill name')}
              />
              <GlassInput
                size="sm"
                type="number"
                value={billAmount}
                onValueChange={setBillAmount}
                placeholder={t(state.lang, 'ยอดเงิน', 'Amount')}
              />
              <GlassActionButton
                size="sm"
                sweep={false}
                material="tinted"
                className="bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                onAction={async () => {
                  const amt = parseFloat(billAmount);
                  if (!billName.trim() || !Number.isFinite(amt) || amt <= 0) return;
                  await addBill({ name: billName.trim(), amount: amt, cycle: 'monthly' });
                  setBillName('');
                  setBillAmount('');
                }}
                icon={<Plus className="h-3.5 w-3.5" />}
                successLabel={t(state.lang, 'เพิ่มแล้ว', 'Added')}
                resetAfter={1400}
              >
                {t(state.lang, 'เพิ่มบิล', 'Add Bill')}
              </GlassActionButton>
            </div>
          </KuraGlassCard>

          <KuraGlassCard className="divide-y divide-black/5 p-2 dark:divide-white/8">
            {state.bills.length === 0 ? (
              <p className="py-6 text-center text-xs opacity-60">
                {t(state.lang, 'ยังไม่มีรายการบิลประจำ', 'No recurring bills yet')}
              </p>
            ) : (
              state.bills.map((b) => (
                <div key={b.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs">
                  <div>
                    <p className={`font-semibold ${b.paid ? 'line-through opacity-55' : ''}`}>{b.name}</p>
                    <p className="opacity-60">{b.cycle}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-num font-semibold">
                      {formatAmount(b.amount, 2, state.privacy)}
                    </span>
                    <Switch
                      size="sm"
                      theme={controlTheme}
                      color="#10b981"
                      checked={b.paid}
                      onChange={() => void toggleBillPaid(b.id)}
                    />
                  </div>
                </div>
              ))
            )}
          </KuraGlassCard>
        </div>
      )}

      {state.subBill === 'shopping' && (
        <div className="space-y-3">
          <KuraGlassCard className="p-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <GlassInput
                size="sm"
                value={shopName}
                onValueChange={setShopName}
                placeholder={t(state.lang, 'ของที่อยากซื้อ', 'Item name')}
              />
              <GlassInput
                size="sm"
                type="number"
                value={shopPrice}
                onValueChange={setShopPrice}
                placeholder={t(state.lang, 'ราคาประมาณ', 'Price')}
              />
              <GlassActionButton
                size="sm"
                sweep={false}
                material="tinted"
                className="bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                onAction={async () => {
                  const price = parseFloat(shopPrice);
                  if (!shopName.trim() || !Number.isFinite(price) || price <= 0) return;
                  await addShoppingItem({ name: shopName.trim(), price, saved: 0, priority: 'medium' });
                  setShopName('');
                  setShopPrice('');
                }}
                successLabel={t(state.lang, 'เพิ่มแล้ว', 'Added')}
                resetAfter={1400}
              >
                {t(state.lang, 'เพิ่มรายการ', 'Add Item')}
              </GlassActionButton>
            </div>
          </KuraGlassCard>

          <KuraGlassCard className="divide-y divide-black/5 p-2 dark:divide-white/8">
            {state.shopping.length === 0 ? (
              <p className="py-6 text-center text-xs opacity-60">
                {t(state.lang, 'ยังไม่มีแผนซื้อของ', 'No shopping plan items yet')}
              </p>
            ) : (
              state.shopping.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      size="sm"
                      theme={controlTheme}
                      color="#38bdf8"
                      checked={Boolean(s.owned)}
                      onChange={() => void toggleShoppingOwned(s.id)}
                    />
                    <span className={`font-semibold ${s.owned ? 'line-through opacity-55' : ''}`}>
                      {s.name}
                    </span>
                  </div>
                  <span className="font-num font-semibold">
                    {formatAmount(s.price, 0, state.privacy)}
                  </span>
                </div>
              ))
            )}
          </KuraGlassCard>
        </div>
      )}

      {state.subBill === 'debts' && (
        <div className="space-y-3">
          <KuraGlassCard className="p-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <GlassInput
                size="sm"
                value={debtName}
                onValueChange={setDebtName}
                placeholder={t(state.lang, 'ชื่อรายการหนี้ / ผ่อน', 'Debt / installment name')}
              />
              <GlassInput
                size="sm"
                type="number"
                value={debtTotal}
                onValueChange={setDebtTotal}
                placeholder={t(state.lang, 'ยอดคงเหลือ', 'Remaining amount')}
              />
              <GlassActionButton
                size="sm"
                sweep={false}
                material="tinted"
                className="bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                onAction={async () => {
                  const amt = parseFloat(debtTotal);
                  if (!debtName.trim() || !Number.isFinite(amt) || amt <= 0) return;
                  await addDebt({ name: debtName.trim(), remaining: amt, total: amt });
                  setDebtName('');
                  setDebtTotal('');
                }}
                successLabel={t(state.lang, 'เพิ่มแล้ว', 'Added')}
                resetAfter={1400}
              >
                {t(state.lang, 'เพิ่มรายการหนี้', 'Add Debt')}
              </GlassActionButton>
            </div>
          </KuraGlassCard>

          <KuraGlassCard className="divide-y divide-black/5 p-2 dark:divide-white/8">
            {state.debts.length === 0 ? (
              <p className="py-6 text-center text-xs opacity-60">
                {t(state.lang, 'ไม่มีหนี้ค้างชำระ', 'No active debts')}
              </p>
            ) : (
              state.debts.map((d) => (
                <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold">{d.name}</p>
                    <p className="font-num text-[11px] opacity-65">
                      {t(state.lang, 'เหลือ', 'Left')} {formatAmount(d.remaining, 2, state.privacy)} / {formatAmount(d.total, 2, state.privacy)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <GlassButton size="sm" onClick={() => void adjustDebt(d.id, 500)}>
                      -500
                    </GlassButton>
                    <GlassButton size="sm" onClick={() => void adjustDebt(d.id, 1000)}>
                      -1,000
                    </GlassButton>
                  </div>
                </div>
              ))
            )}
          </KuraGlassCard>
        </div>
      )}

      {state.subBill === 'history' && (
        <div className="space-y-3">
          <KuraGlassCard className="p-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <GlassInput
                size="sm"
                value={histName}
                onValueChange={setHistName}
                placeholder={t(state.lang, 'ชื่อสินค้าที่ซื้อแล้ว', 'Purchased item')}
              />
              <GlassInput
                size="sm"
                type="number"
                value={histPrice}
                onValueChange={setHistPrice}
                placeholder={t(state.lang, 'ราคา', 'Price')}
              />
              <GlassActionButton
                size="sm"
                sweep={false}
                material="tinted"
                className="bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                onAction={async () => {
                  const price = parseFloat(histPrice);
                  if (!histName.trim() || !Number.isFinite(price) || price <= 0) return;
                  await addPurchaseHistory({
                    date: new Date().toISOString().slice(0, 10),
                    name: histName.trim(),
                    price,
                  });
                  setHistName('');
                  setHistPrice('');
                }}
                successLabel={t(state.lang, 'บันทึกแล้ว', 'Logged')}
                resetAfter={1400}
              >
                {t(state.lang, 'บันทึกประวัติ', 'Log Purchase')}
              </GlassActionButton>
            </div>
          </KuraGlassCard>

          <KuraGlassCard className="divide-y divide-black/5 p-2 dark:divide-white/8">
            {state.purchaseHistory.length === 0 ? (
              <p className="py-6 text-center text-xs opacity-60">
                {t(state.lang, 'ยังไม่มีประวัติการซื้อ', 'No purchase history yet')}
              </p>
            ) : (
              state.purchaseHistory.map((h) => (
                <div key={h.id} className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold">{h.name}</p>
                    <p className="text-[11px] opacity-60">{h.date}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-num font-semibold">
                      {formatAmount(h.price, 2, state.privacy)}
                    </span>
                    <GlassButton
                      size="sm"
                      material="clear"
                      onClick={() => void deletePurchaseHistory(h.id)}
                      className="h-7 w-7 p-0 text-rose-400"
                      aria-label="Delete purchase"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </GlassButton>
                  </div>
                </div>
              ))
            )}
          </KuraGlassCard>
        </div>
      )}
    </div>
  );
};
