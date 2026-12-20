import React from 'react';
import { Eye, EyeOff, Home, PieChart, Plus, Receipt, RefreshCw, Settings, Target } from 'lucide-react';
import { useKura } from '@/store/useKuraStore';
import { LiquidButton } from '@/components/glass/LiquidButton';
import { cn, t } from '@/lib/utils';
import type { MainTab } from '@/types/kura';

interface FloatingHeaderProps {
  onOpenQuickLog: () => void;
}

const NAV_ITEMS: { id: MainTab; th: string; en: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', th: 'ภาพรวม', en: 'Home', Icon: Home },
  { id: 'summary', th: 'สถิติ', en: 'Stats', Icon: PieChart },
  { id: 'goals', th: 'เป้าหมาย', en: 'Goals', Icon: Target },
  { id: 'bills', th: 'วางแผน', en: 'Plan', Icon: Receipt },
  { id: 'settings', th: 'ตั้งค่า', en: 'Settings', Icon: Settings },
];

export const FloatingHeader: React.FC<FloatingHeaderProps> = ({ onOpenQuickLog }) => {
  const { state, syncStatus, setActiveTab, togglePrivacy, syncFromSheet } = useKura();

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 pb-2 sm:px-4 pointer-events-none">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="pointer-events-auto kura-glass-pill flex items-center gap-2 px-3.5 py-2 cursor-pointer"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-[#e05a2b]" />
          <span className="text-sm font-bold tracking-tight">Kura</span>
          <span
            className={cn(
              'h-2 w-2 rounded-full transition-colors',
              syncStatus === 'syncing'
                ? 'bg-amber-400 animate-pulse'
                : syncStatus === 'error'
                  ? 'bg-rose-500'
                  : 'bg-emerald-500'
            )}
          />
        </button>

        <nav className="pointer-events-auto hidden md:flex items-center gap-1 kura-glass-pill p-1">
          {NAV_ITEMS.map(({ id, th, en, Icon }) => {
            const active = state.activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={cn(
                  'flex flex-col items-center justify-center rounded-full px-4 py-1.5 text-[11px] font-medium transition-all cursor-pointer',
                  active
                    ? 'bg-black/25 dark:bg-white/12 text-inherit shadow-inner'
                    : 'opacity-70 hover:opacity-100'
                )}
              >
                <Icon className="h-4 w-4 mb-0.5" />
                <span>{t(state.lang, th, en)}</span>
              </button>
            );
          })}
        </nav>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <LiquidButton
            onClick={() => void syncFromSheet()}
            aria-label="Sync"
            className="h-9 w-9 p-0"
          >
            <RefreshCw className={cn('h-4 w-4', syncStatus === 'syncing' && 'animate-spin')} />
          </LiquidButton>
          <LiquidButton
            onClick={togglePrivacy}
            aria-label="Privacy"
            className="h-9 w-9 p-0"
          >
            {state.privacy ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </LiquidButton>
          <LiquidButton variant="accent" onClick={onOpenQuickLog} className="px-4 py-2">
            <Plus className="h-3.5 w-3.5" />
            <span>{t(state.lang, 'บันทึก', 'Log')}</span>
          </LiquidButton>
        </div>
      </div>
    </header>
  );
};
