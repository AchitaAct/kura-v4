import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronDown,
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
  const { state, setPocketView, setActiveTab, setSubBill, deleteTransaction } = useKura();
  const [searchQuery, setSearchQuery] = useState('');
  const [dueBillsOpen, setDueBillsOpen] = useState(false);

  const totalBalance = useMemo(
    () => state.pockets.reduce((sum, p) => sum + (Number(p.balance) || 0), 0),
    [state.pockets]
  );

  // Current month income & expense mini-stats (v3.90.0 hero bar)
  const monthStats = useMemo(() => {
    const ym = new Date().toISOString().slice(0, 7);
    let inc = 0;
    let exp = 0;
    for (const tx of state.txs) {
      if (!(tx.date || '').startsWith(ym)) continue;
      if (tx.type === 'income') inc += tx.amount;
      if (tx.type === 'expense') exp += tx.amount;
    }
    return { inc, exp };
  }, [state.txs]);

  // Safe-to-Spend: spendable pockets divided by remaining days in month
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

  const unpaidBills = useMemo(() => state.bills.filter((b) => !b.paid), [state.bills]);
  const unpaidTotal = useMemo(
    () => unpaidBills.reduce((s, b) => s + (Number(b.amount) || 0), 0),
    [unpaidBills]
  );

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
      {/* v3.90.0-Faithful Hero Net Worth + Safe-to-Spend */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <KuraGlassCard className="p-5 md:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider opacity-60">
                {t(state.lang, 'ยอดเงินรวมทุกกระเป๋า', 'Total Net Worth')}
              </p>
              <div className="font-num mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
                {formatAmount(totalBalance, 2, state.privacy)}
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 font-num font-medium text-emerald-400">
                  +{formatAmount(monthStats.inc, 0, state.privacy)}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-2.5 py-0.5 font-num font-medium text-rose-400">
                  -{formatAmount(monthStats.exp, 0, state.privacy)}
                </span>
                <span className="opacity-55">
                  {state.pockets.length} {t(state.lang, 'กระเป๋า', 'pockets')}
                </span>
              </div>
            </div>

            <GlassButtonGroup size="sm" material="clear" tint={state.dark ? 0.2 : 0.35}>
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
          <p className="text-[11px] font-medium uppercase tracking-wider opacity-60">
            {t(state.lang, 'ใช้ได้อย่างสบายใจ / วัน', 'Safe-to-Spend / Day')}
          </p>
          <div className="font-num mt-1 text-3xl font-bold tracking-tight text-emerald-400">
            {formatAmount(safeToSpend.daily, 0, state.privacy)}
          </div>
          <p className="mt-2.5 text-[11px] opacity-65">
            {t(
              state.lang,
              `งบใช้ได้ ${formatAmount(safeToSpend.spendable, 0, state.privacy)} • เหลือ ${safeToSpend.daysLeft} วัน`,
              `Spendable ${formatAmount(safeToSpend.spendable, 0, state.privacy)} • ${safeToSpend.daysLeft}d left`
            )}
          </p>
        </KuraGlassCard>
      </div>

      {/* Pockets Section Header + Grid/Voronoi Toggle (4-column like v3.90.0) */}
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
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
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

      {/* v3.90.0 Collapsible Upcoming Bills Summary Pill */}
      <KuraGlassCard className="overflow-hidden">
        <button
          type="button"
          onClick={() => setDueBillsOpen((o) => !o)}
          className="flex w-full items-center justify-between px-4 py-3 text-xs transition hover:bg-black/5 dark:hover:bg-white/5"
        >
          <span className="flex items-center gap-2.5 font-medium">
            <span className="font-num flex h-5 w-5 items-center justify-center rounded-full bg-black/10 text-[11px] font-semibold dark:bg-white/15">
              {unpaidBills.length}
            </span>
            <span>{t(state.lang, 'บิลที่ยังไม่ได้จ่ายเดือนนี้', 'Upcoming Unpaid Bills')}</span>
          </span>
          <span className="flex items-center gap-2">
            <span className="font-num font-semibold opacity-80">
              {formatAmount(unpaidTotal, 0, state.privacy)}
            </span>
            <ChevronDown
              className={`h-4 w-4 opacity-60 transition-transform ${dueBillsOpen ? 'rotate-180' : ''}`}
            />
          </span>
        </button>
        {dueBillsOpen && (
          <div className="border-t border-black/5 px-4 py-3 text-xs dark:border-white/10">
            {unpaidBills.length === 0 ? (
              <p className="py-1 opacity-60">
                {t(state.lang, 'ไม่มีบิลค้างจ่ายในเดือนนี้', 'All bills paid for this month')}
              </p>
            ) : (
              <div className="space-y-2">
                {unpaidBills.map((b) => (
                  <div key={b.id} className="flex items-center justify-between">
                    <span>{b.name}</span>
                    <span className="font-num font-semibold">
                      {formatAmount(b.amount, 2, state.privacy)}
                    </span>
                  </div>
                ))}
                <div className="pt-1">
                  <GlassButton
                    size="sm"
                    onClick={() => {
                      setSubBill('bills');
                      setActiveTab('bills');
                    }}
                  >
                    {t(state.lang, 'จัดการบิลทั้งหมด', 'Manage all bills')}
                  </GlassButton>
                </div>
              </div>
            )}
          </div>
        )}
      </KuraGlassCard>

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
