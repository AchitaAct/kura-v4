import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
  GlassButtonGroupText,
} from '@/components/liquid-glass';
import { KuraGlassCard } from '@/components/glass/KuraGlassCard';
import { useKura } from '@/store/useKuraStore';
import { formatAmount, t } from '@/lib/utils';

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const SummaryTab: React.FC = () => {
  const { state } = useKura();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const monthTxs = useMemo(
    () => state.txs.filter((tx) => (tx.date || '').startsWith(month)),
    [month, state.txs]
  );

  const { income, expense, byPocket, byTag } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    const pocketMap = new Map<string, number>();
    const tagMap = new Map<string, number>();

    for (const tx of monthTxs) {
      if (tx.type === 'income') {
        inc += tx.amount;
      } else if (tx.type === 'expense') {
        exp += tx.amount;
        pocketMap.set(tx.pocket, (pocketMap.get(tx.pocket) || 0) + tx.amount);
        const tags = tx.tags && tx.tags.length ? tx.tags : [tx.category || 'ทั่วไป'];
        for (const tag of tags) {
          tagMap.set(tag, (tagMap.get(tag) || 0) + tx.amount);
        }
      }
    }

    return {
      income: inc,
      expense: exp,
      byPocket: Array.from(pocketMap.entries()).sort((a, b) => b[1] - a[1]),
      byTag: Array.from(tagMap.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8),
    };
  }, [monthTxs]);

  const net = income - expense;
  const savingsRate = income > 0 ? Math.round((net / income) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 className="text-sm font-semibold opacity-85">
          {t(state.lang, 'สรุปรายเดือน', 'Monthly Summary')}
        </h2>
        <GlassButtonGroup size="sm" material="clear">
          <GlassButtonGroupItem
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
            aria-label={t(state.lang, 'เดือนก่อนหน้า', 'Previous month')}
          >
            <ChevronLeft className="h-4 w-4" />
          </GlassButtonGroupItem>
          <GlassButtonGroupSeparator />
          <GlassButtonGroupText className="font-num px-3 text-xs font-semibold">
            {month}
          </GlassButtonGroupText>
          <GlassButtonGroupSeparator />
          <GlassButtonGroupItem
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
            aria-label={t(state.lang, 'เดือนถัดไป', 'Next month')}
          >
            <ChevronRight className="h-4 w-4" />
          </GlassButtonGroupItem>
        </GlassButtonGroup>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KuraGlassCard className="p-4" accentColor="#10b981">
          <p className="text-xs opacity-65">{t(state.lang, 'รายรับรวม', 'Total Income')}</p>
          <p className="font-num mt-1 text-2xl font-bold text-emerald-400">
            +{formatAmount(income, 2, state.privacy)}
          </p>
        </KuraGlassCard>
        <KuraGlassCard className="p-4" accentColor="#f43f5e">
          <p className="text-xs opacity-65">{t(state.lang, 'รายจ่ายรวม', 'Total Expense')}</p>
          <p className="font-num mt-1 text-2xl font-bold text-rose-400">
            -{formatAmount(expense, 2, state.privacy)}
          </p>
        </KuraGlassCard>
        <KuraGlassCard className="p-4" accentColor="#e05a2b">
          <p className="text-xs opacity-65">{t(state.lang, 'คงเหลือสุทธิ', 'Net Cashflow')}</p>
          <p className="font-num mt-1 text-2xl font-bold">
            {net >= 0 ? '+' : ''}
            {formatAmount(net, 2, state.privacy)}
          </p>
          <p className="mt-1 text-[11px] opacity-60">
            {t(state.lang, `อัตราออม ${savingsRate}%`, `Savings rate ${savingsRate}%`)}
          </p>
        </KuraGlassCard>
      </div>

      {/* Breakdown by Pocket & Tags */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <KuraGlassCard className="p-5">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide opacity-70">
            {t(state.lang, 'รายจ่ายแยกตามกระเป๋า', 'Expense by Pocket')}
          </h3>
          {byPocket.length === 0 ? (
            <p className="py-6 text-center text-xs opacity-55">
              {t(state.lang, 'ยังไม่มีรายจ่ายในเดือนนี้', 'No expenses recorded for this month')}
            </p>
          ) : (
            <div className="space-y-3">
              {byPocket.map(([name, val]) => {
                const pct = expense > 0 ? Math.round((val / expense) * 100) : 0;
                const pocketColor = state.pockets.find((p) => p.name === name)?.color || '#e05a2b';
                return (
                  <div key={name}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium">{name}</span>
                      <span className="font-num opacity-80">
                        {formatAmount(val, 2, state.privacy)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: pocketColor }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </KuraGlassCard>

        <KuraGlassCard className="p-5">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide opacity-70">
            {t(state.lang, 'หมวดหมู่ & #tag ยอดนิยม', 'Top Categories & #tags')}
          </h3>
          {byTag.length === 0 ? (
            <p className="py-6 text-center text-xs opacity-55">
              {t(state.lang, 'ใส่ #tag ในโน้ตรายการเพื่อดูสรุปที่นี่', 'Add #tags to transaction notes to see breakdowns here')}
            </p>
          ) : (
            <div className="space-y-3">
              {byTag.map(([tag, val]) => {
                const pct = expense > 0 ? Math.round((val / expense) * 100) : 0;
                return (
                  <div key={tag}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium">{tag}</span>
                      <span className="font-num opacity-80">
                        {formatAmount(val, 2, state.privacy)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-[#e05a2b] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </KuraGlassCard>
      </div>
    </div>
  );
};
