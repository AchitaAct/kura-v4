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
import type { BackdropMode, GlassStyleMode } from '@/types/kura';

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
    setBackdrop,
    setGlassStyle,
    setGlassTint,
    setGlassRefraction,
    setGlassDispersion,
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
              className="bg-slate-900 text-white dark:bg-white dark:text-slate-950"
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

      {/* Display & Real WebGL2 Liquid Glass Studio Controls */}
      <KuraGlassCard className="space-y-5 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">
              {t(state.lang, 'การแสดงผล & Liquid Glass Studio', 'Display & Liquid Glass Studio')}
            </h3>
            <p className="text-[11px] opacity-60">
              {t(state.lang, 'WebGL2 Bezel Refraction + Chromatic Dispersion', 'WebGL2 Bezel Refraction + Chromatic Dispersion')}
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
            color="#38bdf8"
            checked={state.dark}
            onChange={() => toggleDark()}
          />
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs font-medium">{t(state.lang, 'ซ่อนตัวเลข (Privacy Mode)', 'Privacy Mode')}</span>
          <Switch
            size="md"
            theme={controlTheme}
            color="#38bdf8"
            checked={state.privacy}
            onChange={() => togglePrivacy()}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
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

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium">{t(state.lang, 'พื้นหลัง (Backdrop)', 'Backdrop')}</span>
          <GlassTabs<BackdropMode>
            aria-label="Backdrop"
            size="sm"
            value={state.backdrop}
            onValueChange={setBackdrop}
            options={[
              { value: 'grid', label: 'Grid' },
              { value: 'dots', label: 'Dots' },
              { value: 'mesh', label: 'Mesh' },
              { value: 'minimal', label: 'Clean' },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium">{t(state.lang, 'สไตล์กระจก (Glass Style)', 'Glass Style')}</span>
          <GlassTabs<GlassStyleMode>
            aria-label="Glass style"
            size="sm"
            value={state.glassStyle}
            onValueChange={setGlassStyle}
            options={[
              { value: 'crystal', label: t(state.lang, 'คริสตัลใส (Crystal)', 'Crystal') },
              { value: 'frosted', label: t(state.lang, 'ฝ้าขุ่น (Frosted)', 'Frosted') },
            ]}
          />
        </div>

        <div className="space-y-4 pt-1">
          <RangeSlider
            label={t(state.lang, 'ความขุ่นฝ้า / ทินต์กระจก (%)', 'Glass Tint / Frost (%)')}
            min={0}
            max={90}
            step={1}
            value={state.glassTint}
            onChange={setGlassTint}
            theme={controlTheme}
            color="#38bdf8"
            size="md"
            showValue
          />
          <RangeSlider
            label={t(state.lang, 'แรงหักเหแสงขอบกระจก (Refraction %)', 'Bezel Refraction (%)')}
            min={50}
            max={260}
            step={5}
            value={state.glassRefraction}
            onChange={setGlassRefraction}
            theme={controlTheme}
            color="#38bdf8"
            size="md"
            showValue
          />
          <RangeSlider
            label={t(state.lang, 'การแยกสีรุ้งขอบกระจก (Dispersion %)', 'Chromatic Dispersion (%)')}
            min={0}
            max={140}
            step={5}
            value={state.glassDispersion}
            onChange={setGlassDispersion}
            theme={controlTheme}
            color="#38bdf8"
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
                {t(state.lang, 'คู่มือการใช้งาน Kura v4.2', 'Kura v4.2 User Guide')}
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
                        ? 'border-sky-400/60 bg-sky-400/15 text-sky-300'
                        : 'border-white/15 bg-white/5 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        active
                          ? 'bg-sky-400 shadow-[0_0_8px_#38bdf8]'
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
                      '• โหมด Crystal ใช้ WebGL2 Bezel Refraction + Chromatic Dispersion หักเหเส้นพื้นหลังและสะท้อนแสงตามเมาส์จริงเหมือน liquid-glass-studio',
                      '• Crystal mode uses WebGL2 Bezel Refraction + Chromatic Dispersion to bend the backdrop and track light live.'
                    )}
                  </p>
                  <p>
                    {t(
                      state.lang,
                      '• ปรับลายพื้นหลัง (Grid / Dots / Mesh) และจูน Refraction / Dispersion ได้แบบเรียลไทม์จากสไลเดอร์ในหน้านี้',
                      '• Switch backdrop patterns and tune Refraction / Dispersion live with the sliders right here.'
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
