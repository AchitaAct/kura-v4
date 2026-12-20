import React from 'react';
import { useKura } from '@/store/useKuraStore';
import { LiquidCard } from '@/components/glass/LiquidCard';
import { cn, formatAmount, t } from '@/lib/utils';
import type { SubBillTab } from '@/types/kura';

const SUBS: { id: SubBillTab; th: string; en: string }[] = [
  { id: 'bills', th: 'บิล', en: 'Bills' },
  { id: 'shopping', th: 'ช้อปปิ้ง', en: 'Shopping' },
  { id: 'debts', th: 'หนี้สิน', en: 'Debts' },
  { id: 'history', th: 'ประวัติ', en: 'History' },
];

export const BillsTab: React.FC = () => {
  const { state, setSubBill } = useKura();

  return (
    <div className="space-y-4">
      <div className="inline-flex kura-glass-pill p-1 gap-1">
        {SUBS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSubBill(s.id)}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer transition',
              state.subBill === s.id ? 'bg-black/25 dark:bg-white/15' : 'opacity-65'
            )}
          >
            {t(state.lang, s.th, s.en)}
          </button>
        ))}
      </div>

      <LiquidCard>
        {state.subBill === 'bills' && (
          <div className="space-y-2.5">
            {state.bills.length === 0 ? (
              <p className="py-6 text-center text-xs opacity-60">
                {t(state.lang, 'ซิงก์ข้อมูลเพื่อดูรายการบิลรายเดือน', 'Sync from Google Sheet to load bills')}
              </p>
            ) : (
              state.bills.map((b) => (
                <div key={b.id} className="flex items-center justify-between py-1.5 text-xs">
                  <span className="font-medium">{b.name}</span>
                  <span className="font-num">{formatAmount(b.amount, 2, state.privacy)}</span>
                </div>
              ))
            )}
          </div>
        )}
        {state.subBill === 'shopping' && (
          <p className="py-6 text-center text-xs opacity-60">
            {t(state.lang, `รายการช้อปปิ้ง: ${state.shopping.length} รายการ`, `Shopping items: ${state.shopping.length}`)}
          </p>
        )}
        {state.subBill === 'debts' && (
          <p className="py-6 text-center text-xs opacity-60">
            {t(state.lang, `รายการหนี้สิน: ${state.debts.length} รายการ`, `Debts: ${state.debts.length}`)}
          </p>
        )}
        {state.subBill === 'history' && (
          <p className="py-6 text-center text-xs opacity-60">
            {t(state.lang, `ประวัติรายการทั้งหมด: ${state.txs.length} รายการ`, `Total history entries: ${state.txs.length}`)}
          </p>
        )}
      </LiquidCard>
    </div>
  );
};
