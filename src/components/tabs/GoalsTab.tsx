import React from 'react';
import { useKura } from '@/store/useKuraStore';
import { LiquidCard } from '@/components/glass/LiquidCard';
import { cn, formatAmount, t } from '@/lib/utils';

export const GoalsTab: React.FC = () => {
  const { state, setSubGoal } = useKura();

  return (
    <div className="space-y-4">
      <div className="inline-flex kura-glass-pill p-1 gap-1">
        {(['goals', 'portfolio'] as const).map((sub) => (
          <button
            key={sub}
            type="button"
            onClick={() => setSubGoal(sub)}
            className={cn(
              'rounded-full px-4 py-1.5 text-xs font-medium cursor-pointer transition',
              state.subGoal === sub ? 'bg-black/25 dark:bg-white/15' : 'opacity-65'
            )}
          >
            {sub === 'goals' ? t(state.lang, 'เป้าหมาย', 'Goals') : t(state.lang, 'พอร์ตลงทุน', 'Portfolio')}
          </button>
        ))}
      </div>

      {state.subGoal === 'goals' ? (
        <LiquidCard>
          {state.goals.length === 0 ? (
            <p className="py-6 text-center text-xs opacity-60">
              {t(state.lang, 'ซิงก์ข้อมูลจาก Google Sheet เพื่อแสดงเป้าหมายทั้งหมด', 'Sync from Google Sheet to load goals')}
            </p>
          ) : (
            <div className="space-y-3">
              {state.goals.map((g) => (
                <div key={g.id} className="flex items-center justify-between text-xs">
                  <span className="font-medium">{g.name}</span>
                  <span className="font-num">
                    {formatAmount(g.current, 2, state.privacy)} / {formatAmount(g.target, 2, state.privacy)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </LiquidCard>
      ) : (
        <LiquidCard>
          <p className="py-6 text-center text-xs opacity-60">
            {t(state.lang, `รายการพอร์ตลงทุน: ${state.portfolio.length} รายการ`, `Portfolio holdings: ${state.portfolio.length}`)}
          </p>
        </LiquidCard>
      )}
    </div>
  );
};
