import React from 'react';
import { Wallet } from 'lucide-react';
import { useKura } from '@/store/useKuraStore';
import { LiquidCard } from '@/components/glass/LiquidCard';
import { formatAmount, t } from '@/lib/utils';

export const HomeTab: React.FC = () => {
  const { state } = useKura();
  const totalBalance = state.pockets.reduce((sum, p) => sum + (Number(p.balance) || 0), 0);

  return (
    <div className="space-y-5">
      <LiquidCard className="p-5">
        <div className="text-xs opacity-70">
          {t(state.lang, 'ยอดเงินรวมทุกกระเป๋า', 'Total Balance')}
        </div>
        <div className="font-num mt-1 text-3xl font-bold tracking-tight">
          {formatAmount(totalBalance, 2, state.privacy)}
        </div>
        <div className="mt-2 text-xs opacity-60">
          {t(state.lang, `${state.pockets.length} กระเป๋าเงินจริง · ซิงก์กับ Google Sheet`, `${state.pockets.length} real pockets · Google Sheet synced`)}
        </div>
      </LiquidCard>

      <div>
        <h2 className="mb-3 text-sm font-semibold opacity-85">
          {t(state.lang, 'กระเป๋าเงิน', 'Pockets')}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {state.pockets.map((p) => {
            const pct = p.target && p.target > 0 ? Math.min(100, Math.round((p.balance / p.target) * 100)) : null;
            return (
              <LiquidCard key={p.id || p.name} accentColor={p.color} className="p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-xl"
                    style={{ background: `${p.color}22`, color: p.color }}
                  >
                    <Wallet className="h-4 w-4" />
                  </div>
                </div>
                <div className="truncate text-xs opacity-75">{p.name}</div>
                <div className="font-num mt-1 text-lg font-bold">
                  {formatAmount(p.balance, 2, state.privacy)}
                </div>
                {pct !== null && p.target && (
                  <div className="mt-3">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, background: p.color }}
                      />
                    </div>
                    <div className="mt-1 flex justify-between text-[10px] opacity-65 font-num">
                      <span>{pct}%</span>
                      <span>{formatAmount(p.target, 2, state.privacy)}</span>
                    </div>
                  </div>
                )}
              </LiquidCard>
            );
          })}
        </div>
      </div>

      <LiquidCard>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">
            {t(state.lang, 'รายการล่าสุด', 'Recent Activity')}
          </h2>
          <span className="text-xs opacity-60 font-num">{state.txs.length}</span>
        </div>
        {state.txs.length === 0 ? (
          <p className="py-6 text-center text-xs opacity-60">
            {t(state.lang, 'ยังไม่มีรายการ หรือกดซิงก์จาก Google Sheet ด้านบน', 'No transactions yet — tap Sync above')}
          </p>
        ) : (
          <div className="divide-y divide-white/10">
            {state.txs.slice(0, 8).map((tx) => (
              <div key={tx.id} className="flex items-center justify-between py-2.5 text-xs">
                <div className="min-w-0 pr-3">
                  <div className="truncate font-medium">{tx.desc || tx.pocket}</div>
                  <div className="text-[11px] opacity-60">
                    {tx.pocket} · {tx.date}
                  </div>
                </div>
                <div
                  className={`font-num font-semibold ${
                    tx.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {tx.type === 'income' ? '+' : '-'}
                  {formatAmount(tx.amount, 2, state.privacy)}
                </div>
              </div>
            ))}
          </div>
        )}
      </LiquidCard>
    </div>
  );
};
