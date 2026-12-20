import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  LayoutGrid,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
  GlassInput,
  GlassTabs,
} from '@/components/liquid-glass';
import { KuraGlassCard } from '@/components/glass/KuraGlassCard';
import { VoronoiPocketCanvas } from '@/components/pockets/VoronoiPocketCanvas';
import { useKura } from '@/store/useKuraStore';
import { formatAmount, t } from '@/lib/utils';
import type { PocketViewMode, Transaction } from '@/types/kura';

interface HomeTabProps {
  onOpenQuickLog: (defaultPocket?: string) => void;
  onOpenTransfer: () => void;
  onEditTx: (tx: Transaction) => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  onOpenQuickLog,
  onOpenTransfer,
  onEditTx,
}) => {
  const { state, setPocketView, deleteTransaction } = useKura();
  const [searchQuery, setSearchQuery] = useState('');

  const totalBalance = useMemo(
    () => state.pockets.reduce((sum, p) => sum + (Number(p.balance) || 0), 0),
    [state.pockets]
  );

  // Safe-to-Spend: spendable pockets (freedom + shopping budget + k bank) divided by remaining days in month
  const safeToSpend = useMemo(() => {
    const spendableNames = new Set(['freedom', 'shopping budget', 'k bank']);
    const spendable = state.pockets
      .filter((p) => spendableNames.has(p.name.toLowerCase()))
      .reduce((sum, p) => sum + Math.max(0, Number(p.balance) || 0), 0);
    const now = new Date();
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysLeft = Math.max(1, lastDay - now.getDate() + 1);
    return {
      spendable,
      daysLeft,
      daily: spendable / daysLeft,
    };
  }, [state.pockets]);

  const filteredTxs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = state.txs;
    if (!q) return list.slice(0, 15);
    return list
      .filter(
        (tx) =>
          tx.desc.toLowerCase().includes(q) ||
          tx.pocket.toLowerCase().includes(q) ||
          (tx.category || '').toLowerCase().includes(q) ||
          (tx.tags || []).some((tag) => tag.includes(q))
      )
      .slice(0, 25);
  }, [searchQuery, state.txs]);

  return (
    <div className="space-y-5">
      {/* Hero Net Worth + Safe-to-Spend */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <KuraGlassCard className="p-5 md:col-span-2" accentColor="#e05a2b">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium opacity-65">
                {t(state.lang, 'ยอดเงินรวมทุกกระเป๋า', 'Total Net Worth')}
              </p>
              <div className="font-num mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
                {formatAmount(totalBalance, 2, state.privacy)}
              </div>
              <p className="mt-1.5 text-[11px] opacity-60">
                {state.pockets.length} {t(state.lang, 'กระเป๋า • ซิงก์ Google Sheet อัตโนมัติ', 'pockets • Auto-synced with Google Sheet')}
              </p>
            </div>
            <GlassButtonGroup size="sm" material="clear">
              <GlassButtonGroupItem onClick={() => onOpenQuickLog()}>
                <Plus className="mr-1 h-3.5 w-3.5" />
                {t(state.lang, 'บันทึก', 'Log')}
              </GlassButtonGroupItem>
              <GlassButtonGroupSeparator />
              <GlassButtonGroupItem onClick={onOpenTransfer}>
                <ArrowLeftRight className="mr-1 h-3.5 w-3.5" />
                {t(state.lang, 'แบ่งเงิน', 'Split')}
              </GlassButtonGroupItem>
            </GlassButtonGroup>
          </div>
        </KuraGlassCard>

        <KuraGlassCard className="p-5" accentColor="#10b981">
          <p className="text-xs font-medium opacity-65">
            {t(state.lang, 'ใช้ได้อย่างสบายใจ / วัน', 'Safe-to-Spend / Day')}
          </p>
          <div className="font-num mt-1 text-2xl font-bold text-emerald-400">
            {formatAmount(safeToSpend.daily, 0, state.privacy)}
          </div>
          <p className="mt-1.5 text-[11px] opacity-65">
            {t(
              state.lang,
              `งบใช้ได้ ${formatAmount(safeToSpend.spendable, 0, state.privacy)} • เหลือ ${safeToSpend.daysLeft} วัน`,
              `Spendable ${formatAmount(safeToSpend.spendable, 0, state.privacy)} • ${safeToSpend.daysLeft}d left`
            )}
          </p>
        </KuraGlassCard>
      </div>

      {/* Pockets Section Header + Grid/Voronoi Toggle */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 className="text-sm font-semibold opacity-85">
            {t(state.lang, 'กระเป๋าเงิน (Pockets)', 'Pockets')}
          </h2>
          <GlassTabs<PocketViewMode>
            aria-label={t(state.lang, 'มุมมองกระเป๋า', 'Pocket view mode')}
            size="sm"
            value={state.pocketView}
            onValueChange={setPocketView}
            options={[
              {
                value: 'grid',
                label: t(state.lang, 'การ์ด', 'Grid'),
                icon: <LayoutGrid className="h-3.5 w-3.5" />,
              },
              {
                value: 'voronoi',
                label: 'Voronoi',
                icon: <Sparkles className="h-3.5 w-3.5" />,
              },
            ]}
          />
        </div>

        {state.pocketView === 'voronoi' ? (
          <VoronoiPocketCanvas
            pockets={state.pockets}
            privacy={state.privacy}
            dark={state.dark}
            lang={state.lang}
            onSelectPocket={(name) => onOpenQuickLog(name)}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {state.pockets.map((p) => {
              const pct = p.target ? Math.min(100, Math.round((p.balance / p.target) * 100)) : null;
              return (
                <KuraGlassCard
                  key={p.id || p.name}
                  accentColor={p.color}
                  onClick={() => onOpenQuickLog(p.name)}
                  className="cursor-pointer p-4 hover:-translate-y-0.5"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    <span className="truncate text-xs font-medium opacity-85">{p.name}</span>
                  </div>
                  <div className="font-num mt-2 text-lg font-bold tracking-tight">
                    {formatAmount(p.balance, 2, state.privacy)}
                  </div>
                  {pct !== null && (
                    <div className="mt-2.5">
                      <div className="mb-1 flex justify-between text-[10px] opacity-60">
                        <span>{pct}%</span>
                        <span className="font-num">{formatAmount(p.target || 0, 0, state.privacy)}</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${Math.max(0, pct)}%`, backgroundColor: p.color }}
                        />
                      </div>
                    </div>
                  )}
                </KuraGlassCard>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Transactions with #tag search + Edit / Delete */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 className="text-sm font-semibold opacity-85">
            {t(state.lang, 'รายการล่าสุด', 'Recent Activity')}
          </h2>
          <div className="w-full sm:w-64">
            <GlassInput
              size="sm"
              value={searchQuery}
              onValueChange={setSearchQuery}
              start={<Search className="h-3.5 w-3.5 opacity-60" />}
              placeholder={t(state.lang, 'ค้นหา / #tag / กระเป๋า...', 'Search / #tag / pocket...')}
              clearLabel={t(state.lang, 'ล้าง', 'Clear')}
            />
          </div>
        </div>

        <KuraGlassCard className="divide-y divide-black/5 p-2 dark:divide-white/8">
          {filteredTxs.length === 0 ? (
            <p className="py-8 text-center text-xs opacity-60">
              {searchQuery
                ? t(state.lang, 'ไม่พบรายการที่ค้นหา', 'No matching transactions')
                : t(state.lang, 'ยังไม่มีรายการ กดปุ่ม + เพื่อบันทึกหรือซิงก์จาก Google Sheet', 'No transactions yet. Tap + to log or sync from Google Sheet.')}
            </p>
          ) : (
            filteredTxs.map((tx) => {
              const isInc = tx.type === 'income';
              const isTransfer = tx.type === 'transfer';
              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2.5 transition hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        isTransfer
                          ? 'bg-sky-500/15 text-sky-400'
                          : isInc
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-rose-500/15 text-rose-400'
                      }`}
                    >
                      {isTransfer ? (
                        <ArrowLeftRight className="h-4 w-4" />
                      ) : isInc ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">
                        {tx.desc || tx.category || tx.pocket}
                      </p>
                      <p className="truncate text-[11px] opacity-60">
                        {isTransfer ? `${tx.pocket} → ${tx.toPocket}` : tx.pocket} • {tx.date}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`font-num text-sm font-semibold ${
                        isTransfer
                          ? 'text-sky-400'
                          : isInc
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                      }`}
                    >
                      {isTransfer ? '' : isInc ? '+' : '-'}
                      {formatAmount(tx.amount, 2, state.privacy)}
                    </span>
                    {!isTransfer && (
                      <GlassButton
                        size="sm"
                        material="clear"
                        onClick={() => onEditTx(tx)}
                        aria-label={t(state.lang, 'แก้ไข', 'Edit')}
                        className="h-7 w-7 p-0"
                      >
                        <Pencil className="h-3 w-3" />
                      </GlassButton>
                    )}
                    <GlassButton
                      size="sm"
                      material="clear"
                      onClick={() => void deleteTransaction(tx.id)}
                      aria-label={t(state.lang, 'ลบ', 'Delete')}
                      className="h-7 w-7 p-0 text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </GlassButton>
                  </div>
                </div>
              );
            })
          )}
        </KuraGlassCard>
      </section>
    </div>
  );
};
