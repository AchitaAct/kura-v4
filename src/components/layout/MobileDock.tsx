import React from 'react';
import { Home, PieChart, Receipt, Settings, Target } from 'lucide-react';
import { GlassTabs, type GlassTabOption } from '@/components/liquid-glass';
import { useKura } from '@/store/useKuraStore';
import type { MainTab } from '@/types/kura';
import { t } from '@/lib/utils';

export const MobileDock: React.FC = () => {
  const { state, setActiveTab } = useKura();

  const options: GlassTabOption<MainTab>[] = [
    { value: 'home', label: <Home className="h-4 w-4" />, 'aria-label': t(state.lang, 'หน้าหลัก', 'Home') },
    { value: 'summary', label: <PieChart className="h-4 w-4" />, 'aria-label': t(state.lang, 'สรุป', 'Summary') },
    { value: 'goals', label: <Target className="h-4 w-4" />, 'aria-label': t(state.lang, 'เป้าหมาย', 'Goals') },
    { value: 'bills', label: <Receipt className="h-4 w-4" />, 'aria-label': t(state.lang, 'บิล', 'Bills') },
    { value: 'settings', label: <Settings className="h-4 w-4" />, 'aria-label': t(state.lang, 'ตั้งค่า', 'Settings') },
  ];

  return (
    <nav
      aria-label={t(state.lang, 'แถบเมนูด้านล่าง', 'Bottom navigation')}
      className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 md:hidden"
    >
      <GlassTabs<MainTab>
        aria-label={t(state.lang, 'เมนูมือถือ', 'Mobile navigation')}
        options={options}
        value={state.activeTab}
        onValueChange={(val) => setActiveTab(val)}
        size="lg"
      />
    </nav>
  );
};
