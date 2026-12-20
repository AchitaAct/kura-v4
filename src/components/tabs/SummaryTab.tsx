import React from 'react';
import { useKura } from '@/store/useKuraStore';
import { LiquidCard } from '@/components/glass/LiquidCard';
import { formatAmount, t } from '@/lib/utils';

export const SummaryTab: React.FC = () => {
  const { state } = useKura();
  const income = state.txs.filter((x) => x.type === 'income').reduce((a, b) => a + b.amount, 0);
  const expense = state.txs.filter((x) => x.type === 'expense').reduce((a, b) => a + b.amount, 0);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <LiquidCard accentColor="#10b981">
        <div className="text-xs opacity-70">{t(state.lang, 'รายรับรวม', 'Total Income')}</div>
        <div className="font-num mt-1 text-2xl font-bold text-emerald-400">
          +{formatAmount(income, 2, state.privacy)}
        </div>
      </LiquidCard>
      <LiquidCard accentColor="#f43f5e">
        <div className="text-xs opacity-70">{t(state.lang, 'รายจ่ายรวม', 'Total Expense')}</div>
        <div className="font-num mt-1 text-2xl font-bold text-rose-400">
          -{formatAmount(expense, 2, state.privacy)}
        </div>
      </LiquidCard>
    </div>
  );
};
