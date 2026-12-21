import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  Sparkles,
  Sun,
  Moon,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassCard } from '@/components/liquid-glass/glass-card';
import { GlassTabs } from '@/components/liquid-glass/glass-tabs';
import { fmtAmt, type KuraState } from '@/lib/kura-store';

interface OverviewPageProps {
  state: KuraState;
  onToggleDark: () => void;
  onToggleGlass: () => void;
  onOpenLog: (defaultPocketId?: string) => void;
}

const TH_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function OverviewPage({
  state,
  onToggleDark,
  onToggleGlass,
  onOpenLog,
}: OverviewPageProps) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [pocketView, setPocketView] = useState<'grid' | 'list'>('grid');
  const [selectedPocketId, setSelectedPocketId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const isTh = state.lang === 'th';
  const L = (th: string, en: string) => (isTh ? th : en);

  const monthLabel = isTh
    ? `${TH_MONTHS[viewMonth]} ${String((viewYear + 543) % 100).padStart(2, '0')}`
    : `${EN_MONTHS[viewMonth]} ${viewYear}`;

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const visiblePockets = useMemo(
    () => state.pockets.filter((p) => !p.hidden),
    [state.pockets],
  );

  const totalBalance = useMemo(
    () => visiblePockets.reduce((s, p) => s + (Number(p.balance) || 0), 0),
    [visiblePockets],
  );

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;

  const monthTxs = useMemo(
    () =>
      state.txs
        .filter((tx) => String(tx.date || '').startsWith(monthPrefix))
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))),
    [state.txs, monthPrefix],
  );

  const { monthIncome, monthExpense } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const tx of monthTxs) {
      const amt = Math.abs(Number(tx.amount) || 0);
      if (tx.type === 'income') inc += amt;
      else if (tx.type === 'expense') exp += amt;
    }
    return { monthIncome: inc, monthExpense: exp };
  }, [monthTxs]);

  const filteredTxs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return monthTxs
      .filter((tx) => {
        if (selectedPocketId !== 'all' && tx.pocketId !== selectedPocketId) return false;
        if (!q) return true;
        const pk = state.pockets.find((p) => p.id === tx.pocketId);
        const hay = `${tx.title || ''} ${tx.note || ''} ${pk?.customName || pk?.name || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 40);
  }, [monthTxs, selectedPocketId, searchQuery, state.pockets]);

  const pocketName = (id: string) => {
    const pk = state.pockets.find((p) => p.id === id);
    return pk ? pk.customName || pk.name : id;
  };

  const pocketColor = (id: string) => {
    const pk = state.pockets.find((p) => p.id === id);
    return pk?.color || '#FB923C';
  };

  const Surface = ({
    children,
    className = '',
    tint,
  }: {
    children: React.ReactNode;
    className?: string;
    tint?: number;
  }) =>
    state.glass ? (
      <GlassCard
        material="clear"
        tint={tint ?? (state.dark ? 0.24 : 0.34)}
        blur={6}
        className={`kura-surface-card kura-ios27-edge ${className}`}
      >
        {children}
      </GlassCard>
    ) : (
      <div className={`kura-surface-card ${className}`}>{children}</div>
    );

  return (
    <div className="space-y-4">
      {/* 1. Hero Balance Card (Real WebGL2 Liquid Glass vs Solid Mode!) */}
      <Surface className="p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 rounded-full bg-black/10 dark:bg-white/10 px-1.5 py-1 border border-black/10 dark:border-white/15">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 text-xs font-semibold tabular-nums whitespace-nowrap">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <GlassButton
              size="sm"
              material="clear"
              tint={state.dark ? 0.2 : 0.35}
              onClick={onToggleGlass}
              className="!h-8 !px-3 text-xs"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{state.glass ? L('กระจกใส', 'Glass') : L('โหมดทึบ', 'Solid')}</span>
            </GlassButton>
            <GlassButton
              size="sm"
              material="clear"
              tint={state.dark ? 0.2 : 0.35}
              onClick={onToggleDark}
              className="!h-8 !w-8 !px-0"
              aria-label="Toggle Dark Mode"
            >
              {state.dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </GlassButton>
          </div>
        </div>

        <div className="mt-4">
          <div className="text-xs font-medium opacity-70">{L('ยอดเงินรวมทั้งหมด', 'Total Balance')}</div>
          <div className="mt-1 text-4xl font-bold tracking-tight tabular-nums">
            {fmtAmt(totalBalance, state.privacy, state.hideDecimals)}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-emerald-500/12 border border-emerald-500/20 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>{L('รายรับเดือนนี้', 'Monthly Income')}</span>
            </div>
            <div className="mt-1 text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              +{fmtAmt(monthIncome, state.privacy, state.hideDecimals)}
            </div>
          </div>

          <div className="rounded-2xl bg-rose-500/12 border border-rose-500/20 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400">
              <TrendingDown className="h-3.5 w-3.5" />
              <span>{L('รายจ่ายเดือนนี้', 'Monthly Expense')}</span>
            </div>
            <div className="mt-1 text-base font-bold tabular-nums text-rose-700 dark:text-rose-300">
              -{fmtAmt(monthExpense, state.privacy, state.hideDecimals)}
            </div>
          </div>
        </div>
      </Surface>

      {/* 2. Pockets Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-orange-500" />
            <h2 className="text-sm font-bold">{L('กระเป๋าเงินของคุณ', 'Your Pockets')}</h2>
            <span className="rounded-full bg-black/10 dark:bg-white/10 px-2 py-0.5 text-[11px] font-semibold">
              {visiblePockets.length}
            </span>
          </div>

          <GlassTabs
            aria-label="Pocket layout"
            size="sm"
            value={pocketView}
            onValueChange={setPocketView}
            options={[
              { value: 'grid', label: L('การ์ด', 'Grid') },
              { value: 'list', label: L('รายการ', 'List') },
            ]}
          />
        </div>

        {visiblePockets.length === 0 ? (
          <Surface className="p-6 text-center">
            <div className="text-sm font-medium opacity-80">
              {L('ยังไม่มีข้อมูลกระเป๋าเงิน', 'No pockets synced yet')}
            </div>
            <div className="mt-1 text-xs opacity-60">
              {L('ไปที่หน้า "ตั้งค่า" เพื่อเชื่อม Google Sheet หรือกดปุ่มซิงก์ด้านบน', 'Open Settings to connect your Google Sheet or tap Sync above.')}
            </div>
          </Surface>
        ) : pocketView === 'grid' ? (
          <div className="grid grid-cols-2 gap-3">
            {visiblePockets.map((pk) => {
              const bal = Number(pk.balance) || 0;
              const pct = totalBalance > 0 ? Math.max(0, Math.round((bal / totalBalance) * 100)) : 0;
              const active = selectedPocketId === pk.id;
              return (
                <button
                  key={pk.id}
                  type="button"
                  onClick={() => setSelectedPocketId(active ? 'all' : pk.id)}
                  className="text-left transition-transform active:scale-[0.98]"
                >
                  <Surface
                    tint={state.dark ? 0.28 : 0.42}
                    className={`p-3.5 h-full ${
                      active ? 'ring-2 ring-orange-500/80' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: pk.color || '#FB923C' }}
                      />
                      <span className="text-[11px] font-semibold opacity-60 tabular-nums">
                        {pct}%
                      </span>
                    </div>
                    <div className="mt-2 truncate text-xs font-semibold opacity-85">
                      {pk.customName || pk.name}
                    </div>
                    <div className="mt-1 text-lg font-bold tabular-nums">
                      {fmtAmt(bal, state.privacy, state.hideDecimals)}
                    </div>
                  </Surface>
                </button>
              );
            })}
          </div>
        ) : (
          <Surface className="divide-y divide-black/5 dark:divide-white/10 overflow-hidden">
            {visiblePockets.map((pk) => {
              const active = selectedPocketId === pk.id;
              return (
                <button
                  key={pk.id}
                  type="button"
                  onClick={() => setSelectedPocketId(active ? 'all' : pk.id)}
                  className={`flex w-full items-center justify-between px-4 py-3 text-left transition ${
                    active ? 'bg-orange-500/12' : 'hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: pk.color || '#FB923C' }}
                    />
                    <span className="truncate text-sm font-medium">
                      {pk.customName || pk.name}
                    </span>
                  </div>
                  <span className="text-sm font-bold tabular-nums shrink-0 ml-2">
                    {fmtAmt(Number(pk.balance) || 0, state.privacy, state.hideDecimals)}
                  </span>
                </button>
              );
            })}
          </Surface>
        )}
      </div>

      {/* 3. Recent Transactions + Search */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <h2 className="text-sm font-bold">
            {L('รายการเคลื่อนไหว', 'Transactions')} ({filteredTxs.length})
          </h2>
          {selectedPocketId !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedPocketId('all')}
              className="inline-flex items-center gap-1 rounded-full bg-orange-500/15 px-2.5 py-1 text-[11px] font-semibold text-orange-600 dark:text-orange-300"
            >
              <span>{pocketName(selectedPocketId)}</span>
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <Surface className="p-2.5">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 opacity-50" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={L('ค้นหารายการ หรือชื่อกระเป๋า...', 'Search transactions or pockets...')}
              className="w-full rounded-2xl bg-black/5 dark:bg-white/8 py-2 pl-9 pr-9 text-sm outline-none placeholder:opacity-50"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/15 dark:bg-white/20 text-xs transition-transform active:scale-110"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </Surface>

        <Surface className="divide-y divide-black/5 dark:divide-white/10 overflow-hidden">
          {filteredTxs.length === 0 ? (
            <div className="p-6 text-center text-xs opacity-65">
              {L('ไม่พบรายการในเดือนนี้', 'No transactions in this month')}
            </div>
          ) : (
            filteredTxs.map((tx) => {
              const isInc = tx.type === 'income';
              const isTrans = tx.type === 'transfer';
              return (
                <div
                  key={tx.id}
                  onClick={() => onOpenLog(tx.pocketId)}
                  className="flex items-center justify-between gap-3 px-4 py-3 cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{tx.title || L('ไม่ระบุชื่อ', 'Untitled')}</div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] opacity-65">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: pocketColor(tx.pocketId) }}
                      />
                      <span className="truncate">{pocketName(tx.pocketId)}</span>
                      <span>·</span>
                      <span className="tabular-nums">{tx.date}</span>
                    </div>
                  </div>
                  <div
                    className={`shrink-0 text-sm font-bold tabular-nums ${
                      isInc
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : isTrans
                          ? 'text-sky-600 dark:text-sky-400'
                          : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {isInc ? '+' : isTrans ? '' : '-'}
                    {fmtAmt(Math.abs(Number(tx.amount) || 0), state.privacy, state.hideDecimals)}
                  </div>
                </div>
              );
            })
          )}
        </Surface>
      </div>
    </div>
  );
}
