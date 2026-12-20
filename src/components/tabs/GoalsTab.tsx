import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { GlassActionButton, GlassButton, GlassInput, GlassTabs } from '@/components/liquid-glass';
import { KuraGlassCard } from '@/components/glass/KuraGlassCard';
import { useKura } from '@/store/useKuraStore';
import { formatAmount, t } from '@/lib/utils';
import type { SubGoalTab } from '@/types/kura';

export const GoalsTab: React.FC = () => {
  const {
    state,
    setSubGoal,
    addGoal,
    contributeGoal,
    deleteGoal,
    addPortfolioEntry,
    deletePortfolioEntry,
  } = useKura();

  // Goal form
  const [gName, setGName] = useState('');
  const [gTarget, setGTarget] = useState('');
  const [gCurrent, setGCurrent] = useState('');

  // Portfolio form
  const [pSymbol, setPSymbol] = useState('');
  const [pName, setPName] = useState('');
  const [pCost, setPCost] = useState('');
  const [pVal, setPVal] = useState('');

  const handleAddGoal = async () => {
    const target = parseFloat(gTarget);
    const current = parseFloat(gCurrent) || 0;
    if (!gName.trim() || !Number.isFinite(target) || target <= 0) return;
    await addGoal({ name: gName.trim(), current, target, color: '#38bdf8' });
    setGName('');
    setGTarget('');
    setGCurrent('');
  };

  const handleAddPortfolio = async () => {
    const cost = parseFloat(pCost) || 0;
    const currentValue = parseFloat(pVal) || cost;
    if (!pSymbol.trim()) return;
    await addPortfolioEntry({
      symbol: pSymbol.trim().toUpperCase(),
      name: pName.trim() || pSymbol.trim().toUpperCase(),
      amount: 1,
      cost,
      currentValue,
    });
    setPSymbol('');
    setPName('');
    setPCost('');
    setPVal('');
  };

  const totalPortVal = state.portfolio.reduce((s, p) => s + (p.currentValue || 0), 0);
  const totalPortCost = state.portfolio.reduce((s, p) => s + (p.cost || 0), 0);
  const totalPortDiff = totalPortVal - totalPortCost;

  return (
    <div className="space-y-4">
      <div className="flex justify-start">
        <GlassTabs<SubGoalTab>
          aria-label={t(state.lang, 'หมวดเป้าหมาย', 'Goals section')}
          size="md"
          value={state.subGoal}
          onValueChange={setSubGoal}
          options={[
            { value: 'goals', label: t(state.lang, 'เป้าหมาย', 'Goals') },
            { value: 'portfolio', label: t(state.lang, 'พอร์ตลงทุน', 'Portfolio') },
          ]}
        />
      </div>

      {state.subGoal === 'goals' ? (
        <div className="space-y-4">
          <KuraGlassCard className="p-4">
            <p className="mb-3 text-xs font-semibold opacity-75">
              {t(state.lang, 'เพิ่มเป้าหมายการออม', 'Add Savings Goal')}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              <GlassInput
                size="sm"
                value={gName}
                onValueChange={setGName}
                placeholder={t(state.lang, 'ชื่อเป้าหมาย', 'Goal name')}
              />
              <GlassInput
                size="sm"
                type="number"
                value={gCurrent}
                onValueChange={setGCurrent}
                placeholder={t(state.lang, 'เก็บได้แล้ว', 'Saved')}
              />
              <GlassInput
                size="sm"
                type="number"
                value={gTarget}
                onValueChange={setGTarget}
                placeholder={t(state.lang, 'เป้าหมายรวม', 'Target')}
              />
              <GlassActionButton
                size="sm"
                sweep={false}
                material="tinted"
                className="bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                onAction={handleAddGoal}
                successLabel={t(state.lang, 'เพิ่มแล้ว', 'Added')}
                resetAfter={1400}
                icon={<Plus className="h-3.5 w-3.5" />}
              >
                {t(state.lang, 'เพิ่มเป้าหมาย', 'Add Goal')}
              </GlassActionButton>
            </div>
          </KuraGlassCard>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {state.goals.length === 0 ? (
              <KuraGlassCard className="p-6 text-center text-xs opacity-60 sm:col-span-2">
                {t(state.lang, 'ยังไม่มีเป้าหมายการออม ลองเพิ่มด้านบนได้เลย', 'No savings goals yet. Add one above.')}
              </KuraGlassCard>
            ) : (
              state.goals.map((g) => {
                const pct = g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
                return (
                  <KuraGlassCard key={g.id} className="p-4" accentColor={g.color || '#38bdf8'}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold">{g.name}</p>
                        <p className="font-num mt-0.5 text-xs opacity-70">
                          {formatAmount(g.current, 0, state.privacy)} / {formatAmount(g.target, 0, state.privacy)} ({pct}%)
                        </p>
                      </div>
                      <GlassButton
                        size="sm"
                        material="clear"
                        onClick={() => void deleteGoal(g.id)}
                        className="h-7 w-7 p-0 text-rose-400"
                        aria-label="Delete goal"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </GlassButton>
                    </div>
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: g.color || '#38bdf8' }}
                      />
                    </div>
                    <div className="mt-3 flex gap-2">
                      <GlassButton size="sm" onClick={() => void contributeGoal(g.id, 500)}>
                        +500
                      </GlassButton>
                      <GlassButton size="sm" onClick={() => void contributeGoal(g.id, 1000)}>
                        +1,000
                      </GlassButton>
                    </div>
                  </KuraGlassCard>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <KuraGlassCard className="p-4" accentColor="#ec4899">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs opacity-65">{t(state.lang, 'มูลค่าพอร์ตรวม', 'Portfolio Value')}</p>
                <p className="font-num text-2xl font-bold">{formatAmount(totalPortVal, 2, state.privacy)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs opacity-65">{t(state.lang, 'กำไร / ขาดทุน', 'Unrealized P/L')}</p>
                <p
                  className={`font-num text-sm font-bold ${
                    totalPortDiff >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {totalPortDiff >= 0 ? '+' : ''}
                  {formatAmount(totalPortDiff, 2, state.privacy)}
                </p>
              </div>
            </div>
          </KuraGlassCard>

          <KuraGlassCard className="p-4">
            <p className="mb-3 text-xs font-semibold opacity-75">
              {t(state.lang, 'เพิ่มสินทรัพย์ในพอร์ต', 'Add Portfolio Entry')}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
              <GlassInput size="sm" value={pSymbol} onValueChange={setPSymbol} placeholder="VOO / BTC" />
              <GlassInput size="sm" value={pName} onValueChange={setPName} placeholder={t(state.lang, 'ชื่อสินทรัพย์', 'Asset name')} />
              <GlassInput size="sm" type="number" value={pCost} onValueChange={setPCost} placeholder={t(state.lang, 'ต้นทุน', 'Cost')} />
              <GlassInput size="sm" type="number" value={pVal} onValueChange={setPVal} placeholder={t(state.lang, 'มูลค่าปัจจุบัน', 'Current value')} />
              <GlassActionButton
                size="sm"
                sweep={false}
                material="tinted"
                className="bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                onAction={handleAddPortfolio}
                successLabel={t(state.lang, 'เพิ่มแล้ว', 'Added')}
                resetAfter={1400}
              >
                {t(state.lang, 'เพิ่ม', 'Add')}
              </GlassActionButton>
            </div>
          </KuraGlassCard>

          <KuraGlassCard className="divide-y divide-black/5 p-2 dark:divide-white/8">
            {state.portfolio.length === 0 ? (
              <p className="py-6 text-center text-xs opacity-60">
                {t(state.lang, 'ยังไม่มีรายการพอร์ตลงทุน', 'No portfolio holdings yet')}
              </p>
            ) : (
              state.portfolio.map((item) => {
                const diff = item.currentValue - item.cost;
                return (
                  <div key={item.id} className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs">
                    <div>
                      <p className="font-bold">{item.symbol}</p>
                      <p className="opacity-65">{item.name}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="font-num font-semibold">
                          {formatAmount(item.currentValue, 2, state.privacy)}
                        </p>
                        <p className={`font-num text-[11px] ${diff >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {diff >= 0 ? '+' : ''}
                          {formatAmount(diff, 2, state.privacy)}
                        </p>
                      </div>
                      <GlassButton
                        size="sm"
                        material="clear"
                        onClick={() => void deletePortfolioEntry(item.id)}
                        className="h-7 w-7 p-0 text-rose-400"
                        aria-label="Delete holding"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </GlassButton>
                    </div>
                  </div>
                );
              })
            )}
          </KuraGlassCard>
        </div>
      )}
    </div>
  );
};
