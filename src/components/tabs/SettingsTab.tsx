import React, { useState } from 'react';
import { BookOpen, RefreshCw, Save, X } from 'lucide-react';
import {
  GlassActionButton,
  GlassButton,
  GlassInput,
  GlassTabs,
} from '@/components/liquid-glass';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import { RangeSlider } from '@/components/liquid-glass/controls/RangeSlider';
import { KuraGlassCard } from '@/components/glass/KuraGlassCard';
import { useKura } from '@/store/useKuraStore';
import { t } from '@/lib/utils';

type GuideSection = 'start' | 'glass' | 'sync';

export const SettingsTab: React.FC = () => {
  const {
    state,
    gasConfig,
    updateGasConfig,
    syncFromSheet,
    toggleDark,
    togglePrivacy,
    setLang,
    setGlassTint,
  } = useKura();

  const [url, setUrl] = useState(gasConfig.url);
  const [pin, setPin] = useState(gasConfig.pin);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideSec, setGuideSec] = useState<GuideSection>('start');

  const controlTheme = state.dark ? 'dark' : 'light';

  return (
    <div className="space-y-4">
      {/* Google Sheet Connection */}
      <KuraGlassCard className="p-5">
        <h3 className="text-sm font-semibold">
          {t(state.lang, 'เชื่อมต่อ Google Sheet (Code.gs เดิม)', 'Google Sheet Connection (Code.gs)')}
        </h3>
        <p className="mt-1 text-xs opacity-65">
          {t(
            state.lang,
            'ใช้ Web App URL และ PIN เดิมจาก v3 ได้ทันที ข้อมูลซิงก์แบบเรียลไทม์ไม่หาย',
            'Reuse your existing v3 Web App URL and PIN directly for instant two-way sync.'
          )}
        </p>

        <div className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">
              Google Apps Script Web App URL
            </label>
            <GlassInput
              size="md"
              type="url"
              value={url}
              onValueChange={setUrl}
              placeholder="https://script.google.com/macros/s/.../exec"
              clearLabel={t(state.lang, 'ล้าง', 'Clear')}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">PIN</label>
            <GlassInput
              size="md"
              type="password"
              value={pin}
              onValueChange={setPin}
              placeholder="••••"
              clearLabel={t(state.lang, 'ล้าง', 'Clear')}
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <GlassActionButton
              size="md"
              sweep={false}
              material="tinted"
              className="bg-[#e05a2b] text-white"
              onAction={() => updateGasConfig({ url, pin })}
              icon={<Save className="h-4 w-4" />}
              successLabel={t(state.lang, 'บันทึกแล้ว', 'Saved')}
              resetAfter={1600}
            >
              {t(state.lang, 'บันทึกการเชื่อมต่อ', 'Save Connection')}
            </GlassActionButton>
            <GlassActionButton
              size="md"
              sweep={false}
              onAction={syncFromSheet}
              icon={<RefreshCw className="h-4 w-4" />}
              pendingLabel={t(state.lang, 'กำลังซิงก์...', 'Syncing...')}
              successLabel={t(state.lang, 'ซิงก์แล้ว', 'Synced')}
              resetAfter={1800}
            >
              {t(state.lang, 'ซิงก์ข้อมูลตอนนี้', 'Sync Now')}
            </GlassActionButton>
          </div>
        </div>
      </KuraGlassCard>

      {/* Display & Real WebGL2 Liquid Glass Controls (No Aurora Glow, No Desktop Swipe-Back) */}
      <KuraGlassCard className="space-y-5 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">
              {t(state.lang, 'การแสดงผล & Liquid Glass', 'Display & Liquid Glass')}
            </h3>
            <p className="text-[11px] opacity-60">
              {t(state.lang, 'WebGL2 DOM Refraction (RI 1.40)', 'WebGL2 DOM Refraction (RI 1.40)')}
            </p>
          </div>
          <GlassButton
            size="sm"
            icon={<BookOpen className="h-3.5 w-3.5" />}
            iconPosition="start"
            onClick={() => setGuideOpen(true)}
          >
            {t(state.lang, 'คู่มือใช้งาน', 'Guide')}
          </GlassButton>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs font-medium">{t(state.lang, 'โหมดมืด (Dark Mode)', 'Dark Mode')}</span>
          <Switch
            size="md"
            theme={controlTheme}
            color="#e05a2b"
            checked={state.dark}
            onChange={() => toggleDark()}
          />
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs font-medium">{t(state.lang, 'ซ่อนตัวเลข (Privacy Mode)', 'Privacy Mode')}</span>
          <Switch
            size="md"
            theme={controlTheme}
            color="#e05a2b"
            checked={state.privacy}
            onChange={() => togglePrivacy()}
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium">{t(state.lang, 'ภาษา / Language', 'Language')}</span>
          <GlassTabs<'th' | 'en'>
            aria-label="Language"
            size="sm"
            value={state.lang}
            onValueChange={setLang}
            options={[
              { value: 'th', label: 'ไทย' },
              { value: 'en', label: 'EN' },
            ]}
          />
        </div>

        <div className="pt-1">
          <RangeSlider
            label={t(state.lang, 'ความขุ่นฝ้า & การหักเห Liquid Glass (%)', 'Liquid Glass Frost & Refraction (%)')}
            min={10}
            max={90}
            step={1}
            value={state.glassTint}
            onChange={setGlassTint}
            theme={controlTheme}
            color="#e05a2b"
            size="md"
            showValue
          />
        </div>
      </KuraGlassCard>

      {/* User Guide Modal with Pill Buttons & Glowing Active Indicator */}
      {guideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setGuideOpen(false)}
        >
          <KuraGlassCard
            className="w-full max-w-lg p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {t(state.lang, 'คู่มือการใช้งาน Kura v4.1', 'Kura v4.1 User Guide')}
              </h3>
              <GlassButton
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => setGuideOpen(false)}
                aria-label="Close guide"
              >
                <X className="h-4 w-4" />
              </GlassButton>
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
              {(
                [
                  ['start', t(state.lang, 'เริ่มต้นใช้งาน', 'Getting Started')],
                  ['glass', t(state.lang, 'Liquid Glass', 'Liquid Glass')],
                  ['sync', t(state.lang, 'ซิงก์ Google Sheet', 'Sheet Sync')],
                ] as const
              ).map(([id, label]) => {
                const active = guideSec === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setGuideSec(id)}
                    className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'border-[#e05a2b]/60 bg-[#e05a2b]/18 text-[#ff865c]'
                        : 'border-white/15 bg-white/5 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        active
                          ? 'bg-[#e05a2b] shadow-[0_0_8px_#e05a2b]'
                          : 'bg-current opacity-35'
                      }`}
                    />
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 text-xs leading-relaxed opacity-85">
              {guideSec === 'start' && (
                <>
                  <p>
                    {t(
                      state.lang,
                      '• แตะการ์ดกระเป๋าใบใดก็ได้ (หรือสลับเป็นมุมมอง Voronoi เพื่อลากจัดวางอิสระ) เพื่อบันทึกรายรับ-รายจ่ายทันที',
                      '• Tap any pocket card (or switch to draggable Voronoi view) to log income or expenses right away.'
                    )}
                  </p>
                  <p>
                    {t(
                      state.lang,
                      '• ใส่ #tag ในช่องโน้ต เช่น #อาหาร #กาแฟ เพื่อค้นหาและดูสรุปรายเดือนในแท็บสรุป',
                      '• Add #tags in transaction notes to search and aggregate spending in Monthly Summary.'
                    )}
                  </p>
                </>
              )}
              {guideSec === 'glass' && (
                <>
                  <p>
                    {t(
                      state.lang,
                      '• Kura v4.1 ใช้เอนจิน WebGL2 Liquid Glass จริงในการหักเหฉากหลัง (Refractive Index 1.40) พร้อมเลนส์ขยายที่เลื่อนตามแท็บ',
                      '• Kura v4.1 uses a real WebGL2 Liquid Glass refraction engine (RI 1.40) with a travelling magnifying lens across tabs.'
                    )}
                  </p>
                  <p>
                    {t(
                      state.lang,
                      '• ปรับระดับความขุ่นฝ้าและการหักเหได้แบบเรียลไทม์จากสไลเดอร์ในหน้าตั้งค่านี้',
                      '• Adjust frost and refraction live using the RangeSlider right here in Settings.'
                    )}
                  </p>
                </>
              )}
              {guideSec === 'sync' && (
                <>
                  <p>
                    {t(
                      state.lang,
                      '• วางลิงก์ Web App URL จาก Google Apps Script (Code.gs เดิม) และ PIN แล้วกดบันทึกเพื่อซิงก์สองทางทันที',
                      '• Paste your existing Google Apps Script Web App URL and PIN, then save for instant two-way sync.'
                    )}
                  </p>
                  <p>
                    {t(
                      state.lang,
                      '• หากใช้งานแบบออฟไลน์ ระบบจะเก็บคิวรายการไว้ในเครื่องอัตโนมัติ',
                      '• Offline actions are safely queued locally until your connection returns.'
                    )}
                  </p>
                </>
              )}
            </div>
          </KuraGlassCard>
        </div>
      )}
    </div>
  );
};
