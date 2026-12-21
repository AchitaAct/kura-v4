import { useState } from 'react';
import { Cloud, RefreshCw, Check } from 'lucide-react';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassCard } from '@/components/liquid-glass/glass-card';
import { GlassTabs } from '@/components/liquid-glass/glass-tabs';
import {
  APP_VERSION,
  getGasConfig,
  saveGasConfig,
  type KuraState,
  type Lang,
} from '@/lib/kura-store';

interface SettingsPageProps {
  state: KuraState;
  syncing: boolean;
  lastSyncMsg: string;
  onPatch: (patch: Partial<KuraState>) => void;
  onSyncNow: () => void;
  onCheckUpdate: () => void;
}

export function SettingsPage({
  state,
  syncing,
  lastSyncMsg,
  onPatch,
  onSyncNow,
  onCheckUpdate,
}: SettingsPageProps) {
  const isTh = state.lang === 'th';
  const L = (th: string, en: string) => (isTh ? th : en);

  const initialGas = getGasConfig();
  const [gasUrl, setGasUrl] = useState(initialGas.url);
  const [gasPin, setGasPin] = useState(initialGas.pin);
  const [savedNotice, setSavedNotice] = useState(false);

  const theme = state.dark ? 'dark' : 'light';

  const Surface = ({ children, className = '' }: { children: React.ReactNode; className?: string }) =>
    state.glass ? (
      <GlassCard
        material="clear"
        tint={state.dark ? 0.28 : 0.42}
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
      <h2 className="px-1 text-lg font-bold">{L('ตั้งค่า', 'Settings')}</h2>

      {/* Display & Liquid Glass Controls (Real Glass Canvas Switches!) */}
      <Surface className="p-4 space-y-4">
        <div className="text-xs font-semibold uppercase tracking-wider opacity-60">
          {L('การแสดงผลและกระจกใส', 'Appearance & Liquid Glass')}
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold">{L('โหมดมืด (Dark Mode)', 'Dark Mode')}</div>
            <div className="text-xs opacity-65">
              {L('สลับพื้นหลังวัดญี่ปุ่นโหมดมืด / โหมดสว่าง iOS 26', 'Switch between Dark Temple & Light iOS 26 backdrop')}
            </div>
          </div>
          <Switch
            checked={state.dark}
            onChange={(v) => onPatch({ dark: v })}
            theme={theme}
            color="#EA580C"
            size="md"
          />
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-black/8 dark:border-white/10 pt-3">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold">{L('เอฟเฟกต์ Liquid Glass', 'Liquid Glass Effects')}</div>
            <div className="text-xs opacity-65">
              {L('ปิดเพื่อใช้โหมดผิวทึบ (Solid Mode) ที่คมชัดและประหยัดแบต', 'Turn off for crisp opaque Solid Mode')}
            </div>
          </div>
          <Switch
            checked={state.glass}
            onChange={(v) => onPatch({ glass: v })}
            theme={theme}
            color="#10B981"
            size="md"
          />
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-black/8 dark:border-white/10 pt-3">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold">{L('ซ่อนยอดเงิน (Privacy)', 'Hide Balances')}</div>
            <div className="text-xs opacity-65">
              {L('ซ่อนตัวเลขทั้งหมดในหน้าจอ', 'Mask all financial figures')}
            </div>
          </div>
          <Switch
            checked={state.privacy}
            onChange={(v) => onPatch({ privacy: v })}
            theme={theme}
            color="#3B82F6"
            size="md"
          />
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-black/8 dark:border-white/10 pt-3">
          <div className="text-sm font-semibold">{L('ภาษา', 'Language')}</div>
          <GlassTabs<Lang>
            aria-label="Language"
            size="sm"
            value={state.lang}
            onValueChange={(lang) => onPatch({ lang })}
            options={[
              { value: 'th', label: 'ไทย' },
              { value: 'en', label: 'EN' },
            ]}
          />
        </div>
      </Surface>

      {/* Google Sheet Cloud Sync */}
      <Surface className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Cloud className="h-4 w-4 text-emerald-500" />
          <div className="text-sm font-semibold">{L('ซิงก์ Google Sheet (Code.gs)', 'Google Sheet Sync')}</div>
        </div>
        {lastSyncMsg && <div className="text-xs opacity-70">{lastSyncMsg}</div>}

        <input
          type="url"
          value={gasUrl}
          onChange={(e) => setGasUrl(e.target.value)}
          placeholder="https://script.google.com/macros/s/.../exec"
          className="w-full rounded-2xl bg-black/8 dark:bg-white/10 px-3.5 py-2.5 text-xs outline-none border border-black/10 dark:border-white/15"
        />
        <input
          type="password"
          value={gasPin}
          onChange={(e) => setGasPin(e.target.value)}
          placeholder={L('PIN เชื่อมต่อ (ถ้ามี)', 'Sync PIN (optional)')}
          className="w-full rounded-2xl bg-black/8 dark:bg-white/10 px-3.5 py-2.5 text-xs outline-none border border-black/10 dark:border-white/15"
        />

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <GlassButton
            size="sm"
            material="clear"
            onClick={() => {
              saveGasConfig(gasUrl, gasPin);
              setSavedNotice(true);
              setTimeout(() => setSavedNotice(false), 1800);
            }}
          >
            {savedNotice ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : null}
            <span>{savedNotice ? L('บันทึกแล้ว', 'Saved') : L('บันทึกการตั้งค่า', 'Save URL')}</span>
          </GlassButton>

          <GlassButton
            size="sm"
            material="tinted"
            className="bg-orange-600 text-white"
            onClick={() => {
              saveGasConfig(gasUrl, gasPin);
              onSyncNow();
            }}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? L('กำลังซิงก์...', 'Syncing...') : L('ซิงก์ตอนนี้', 'Sync Now')}</span>
          </GlassButton>
        </div>
      </Surface>

      {/* Version Card */}
      <Surface className="p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold">Kura</span>
          <span className="rounded-full bg-black/10 dark:bg-white/12 px-2.5 py-0.5 text-xs font-semibold">
            v{APP_VERSION}
          </span>
        </div>
        <GlassButton size="sm" material="clear" onClick={onCheckUpdate}>
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{L('เช็กอัปเดต', 'Check Update')}</span>
        </GlassButton>
      </Surface>
    </div>
  );
}
