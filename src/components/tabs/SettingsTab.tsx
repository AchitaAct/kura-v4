import React, { useState } from 'react';
import { useKura } from '@/store/useKuraStore';
import { LiquidCard } from '@/components/glass/LiquidCard';
import { LiquidButton } from '@/components/glass/LiquidButton';
import { t } from '@/lib/utils';

export const SettingsTab: React.FC = () => {
  const { state, gasConfig, toggleDark, setLang, setGlassTint, updateGasConfig, syncFromSheet } = useKura();
  const [url, setUrl] = useState(gasConfig.url);
  const [pin, setPin] = useState(gasConfig.pin);

  return (
    <div className="space-y-4 max-w-2xl">
      <LiquidCard className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">
            {t(state.lang, 'เชื่อมต่อ Google Sheet (Code.gs เดิม)', 'Google Sheet Backend (Code.gs)')}
          </h2>
          <p className="text-xs opacity-65 mt-0.5">
            {t(state.lang, 'ใช้ Web App URL และ PIN เดิมจาก Kura v3 ได้ทันทีโดยไม่ต้องแก้สเปรดชีต', 'Reuse your existing Kura v3 Web App URL & PIN')}
          </p>
        </div>
        <div className="space-y-2">
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://script.google.com/macros/s/.../exec"
            className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs outline-none focus:border-[#e05a2b]"
          />
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder={t(state.lang, 'PIN (ถ้ามี)', 'PIN (optional)')}
            className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs outline-none focus:border-[#e05a2b]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <LiquidButton variant="accent" onClick={() => updateGasConfig({ url, pin })}>
            {t(state.lang, 'บันทึกการเชื่อมต่อ', 'Save Connection')}
          </LiquidButton>
          <LiquidButton onClick={() => void syncFromSheet()}>
            {t(state.lang, 'ทดสอบซิงก์เดี๋ยวนี้', 'Sync Now')}
          </LiquidButton>
        </div>
      </LiquidCard>

      <LiquidCard className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold">{t(state.lang, 'โหมดมืด / สว่าง', 'Dark / Light Mode')}</div>
            <div className="text-xs opacity-65">{state.dark ? 'Dark' : 'Light'}</div>
          </div>
          <LiquidButton onClick={toggleDark}>
            {state.dark ? t(state.lang, 'สลับเป็นโหมดสว่าง', 'Switch to Light') : t(state.lang, 'สลับเป็นโหมดมืด', 'Switch to Dark')}
          </LiquidButton>
        </div>

        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold">{t(state.lang, 'ภาษา', 'Language')}</div>
          <div className="flex gap-1.5">
            <LiquidButton variant={state.lang === 'th' ? 'accent' : 'pill'} onClick={() => setLang('th')}>
              ไทย
            </LiquidButton>
            <LiquidButton variant={state.lang === 'en' ? 'accent' : 'pill'} onClick={() => setLang('en')}>
              EN
            </LiquidButton>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex justify-between text-xs">
            <span className="font-semibold">{t(state.lang, 'ระดับความเบลอ Liquid Glass', 'Liquid Glass Frost')}</span>
            <span className="font-num">{state.glassTint}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={state.glassTint}
            onChange={(e) => setGlassTint(Number(e.target.value))}
            className="w-full accent-[#e05a2b]"
          />
        </div>
      </LiquidCard>
    </div>
  );
};
