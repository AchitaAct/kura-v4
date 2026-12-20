import React from 'react';
import { Home, PieChart, Receipt, Settings, Target } from 'lucide-react';
import { useKura } from '@/store/useKuraStore';
import { cn, t } from '@/lib/utils';
import type { MainTab } from '@/types/kura';

const ITEMS: { id: MainTab; th: string; en: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', th: 'ภาพรวม', en: 'Home', Icon: Home },
  { id: 'summary', th: 'สถิติ', en: 'Stats', Icon: PieChart },
  { id: 'goals', th: 'เป้าหมาย', en: 'Goals', Icon: Target },
  { id: 'bills', th: 'วางแผน', en: 'Plan', Icon: Receipt },
  { id: 'settings', th: 'ตั้งค่า', en: 'Settings', Icon: Settings },
];

export const MobileDock: React.FC = () => {
  const { state, setActiveTab } = useKura();

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(10px+env(safe-area-inset-bottom))] md:hidden pointer-events-none">
      <nav className="pointer-events-auto kura-glass-pill mx-auto grid h-16 max-w-md grid-cols-5 items-center p-1.5">
        {ITEMS.map(({ id, th, en, Icon }) => {
          const active = state.activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={cn(
                'flex h-full flex-col items-center justify-center rounded-full text-[10px] font-medium transition-all cursor-pointer',
                active
                  ? 'bg-black/20 dark:bg-white/14 opacity-100'
                  : 'opacity-65'
              )}
            >
              <Icon className="h-4 w-4 mb-0.5" />
              <span>{t(state.lang, th, en)}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
