import React from 'react';
import {
  Eye,
  EyeOff,
  Home,
  Moon,
  PieChart,
  Plus,
  Receipt,
  RefreshCw,
  Settings,
  Sun,
  Target,
} from 'lucide-react';
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
  GlassTabs,
  type GlassTabOption,
} from '@/components/liquid-glass';
import { useKura } from '@/store/useKuraStore';
import type { MainTab } from '@/types/kura';
import { t } from '@/lib/utils';

interface FloatingHeaderProps {
  onOpenQuickLog: (defaultPocket?: string) => void;
}

export const FloatingHeader: React.FC<FloatingHeaderProps> = ({ onOpenQuickLog }) => {
  const { state, syncStatus, setActiveTab, toggleDark, togglePrivacy, syncFromSheet } = useKura();

  const navOptions: GlassTabOption<MainTab>[] = [
    {
      value: 'home',
      label: t(state.lang, 'หน้าหลัก', 'Home'),
      icon: <Home className="h-3.5 w-3.5" />,
    },
    {
      value: 'summary',
      label: t(state.lang, 'สรุป', 'Summary'),
      icon: <PieChart className="h-3.5 w-3.5" />,
    },
    {
      value: 'goals',
      label: t(state.lang, 'เป้าหมาย', 'Goals'),
      icon: <Target className="h-3.5 w-3.5" />,
    },
    {
      value: 'bills',
      label: t(state.lang, 'บิล', 'Bills'),
      icon: <Receipt className="h-3.5 w-3.5" />,
    },
    {
      value: 'settings',
      label: t(state.lang, 'ตั้งค่า', 'Settings'),
      icon: <Settings className="h-3.5 w-3.5" />,
    },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-transparent px-3 pt-3 sm:px-4">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
        {/* Sleek v3.90.0 Monochrome Brand Pill */}
        <GlassButton
          size="md"
          material="clear"
          tint={state.dark ? 0.22 : 0.35}
          onClick={() => setActiveTab('home')}
          className="px-3.5"
        >
          <span className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white shadow-sm dark:bg-white dark:text-slate-950">
              蔵
            </span>
            <span className="text-sm font-bold tracking-tight">Kura</span>
            <span className="rounded-full bg-black/8 px-1.5 py-0.5 font-mono text-[10px] font-semibold opacity-75 dark:bg-white/12">
              v4.2
            </span>
          </span>
        </GlassButton>

        {/* Desktop Travelling-Lens Navigation */}
        <div className="hidden md:block">
          <GlassTabs<MainTab>
            aria-label={t(state.lang, 'เมนูหลัก', 'Main navigation')}
            options={navOptions}
            value={state.activeTab}
            onValueChange={(val) => setActiveTab(val)}
            size="md"
          />
        </div>

        {/* Right Utility Glass Controls */}
        <div className="flex items-center gap-2">
          <GlassButtonGroup size="md" material="clear" tint={state.dark ? 0.22 : 0.35}>
            <GlassButtonGroupItem
              onClick={togglePrivacy}
              aria-label={t(state.lang, 'ซ่อนยอดเงิน', 'Toggle privacy')}
            >
              {state.privacy ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </GlassButtonGroupItem>
            <GlassButtonGroupSeparator />
            <GlassButtonGroupItem
              onClick={toggleDark}
              aria-label={t(state.lang, 'สลับธีมมืด/สว่าง', 'Toggle theme')}
            >
              {state.dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </GlassButtonGroupItem>
            <GlassButtonGroupSeparator />
            <GlassButtonGroupItem
              onClick={() => void syncFromSheet()}
              aria-label={t(state.lang, 'ซิงก์กับ Google Sheet', 'Sync with Google Sheet')}
            >
              <RefreshCw
                className={`h-4 w-4 ${syncStatus === 'syncing' ? 'animate-spin text-sky-400' : ''}`}
              />
            </GlassButtonGroupItem>
          </GlassButtonGroup>

          <GlassButton
            material="tinted"
            size="md"
            icon={<Plus className="h-4 w-4" />}
            iconPosition="start"
            onClick={() => onOpenQuickLog()}
            className="bg-slate-900 px-4 text-white dark:bg-white dark:text-slate-950"
          >
            <span className="hidden sm:inline">{t(state.lang, 'บันทึก', 'Log')}</span>
          </GlassButton>
        </div>
      </div>
    </header>
  );
};
