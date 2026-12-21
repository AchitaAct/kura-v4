import { useEffect, useState } from 'react';
import { APP_VERSION } from '@/lib/kura-store';

interface HikidoGateSplashProps {
  ready: boolean;
  statusText: string;
  onFinish: () => void;
}

export function HikidoGateSplash({ ready, statusText, onFinish }: HikidoGateSplashProps) {
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (!ready) return;
    const t1 = setTimeout(() => setOpening(true), 240);
    const t2 = setTimeout(() => onFinish(), 1020);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [ready, onFinish]);

  return (
    <div
      onClick={() => {
        setOpening(true);
        setTimeout(onFinish, 650);
      }}
      className={`fixed inset-0 z-[100] overflow-hidden select-none cursor-pointer transition-opacity duration-500 ${
        opening ? 'hikido-opening pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{ background: '#0A0708' }}
    >
      {/* Top Temple Eaves + Warm Lantern Glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-24 bg-gradient-to-b from-[#1A100C] via-[#1A100C]/85 to-transparent flex items-start justify-center pt-5">
        <div className="flex items-center gap-3 px-4 py-1.5 rounded-full bg-orange-500/15 border border-amber-300/25 shadow-[0_0_30px_rgba(234,88,12,0.35)]">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-b from-amber-400 to-orange-600 text-[11px] font-bold text-[#1A0D08] shadow-inner">
            蔵
          </span>
          <span className="text-xs font-semibold tracking-wider text-amber-100/90">
            KURA · v{APP_VERSION}
          </span>
        </div>
      </div>

      {/* Left & Right Wooden Sliding Hikido Doors */}
      <div className="absolute inset-0 flex">
        <div
          className="hikido-door-left relative h-full w-1/2 border-r border-amber-200/15"
          style={{
            background:
              'repeating-linear-gradient(90deg, #1A110E 0px, #1A110E 28px, #140D0B 28px, #140D0B 30px)',
            boxShadow: 'inset -12px 0 28px rgba(0,0,0,0.65)',
          }}
        >
          <div className="absolute inset-y-24 inset-x-5 rounded-xl border border-amber-200/10 bg-gradient-to-b from-amber-500/[0.04] to-transparent" />
          <div className="absolute right-4 top-1/2 -translate-y-1/2 h-14 w-2 rounded-full bg-amber-300/25 border border-amber-200/30" />
        </div>
        <div
          className="hikido-door-right relative h-full w-1/2 border-l border-amber-200/15"
          style={{
            background:
              'repeating-linear-gradient(90deg, #1A110E 0px, #1A110E 28px, #140D0B 28px, #140D0B 30px)',
            boxShadow: 'inset 12px 0 28px rgba(0,0,0,0.65)',
          }}
        >
          <div className="absolute inset-y-24 inset-x-5 rounded-xl border border-amber-200/10 bg-gradient-to-b from-amber-500/[0.04] to-transparent" />
          <div className="absolute left-4 top-1/2 -translate-y-1/2 h-14 w-2 rounded-full bg-amber-300/25 border border-amber-200/30" />
        </div>
      </div>

      {/* Center Torii Crest & Status */}
      <div className="relative z-30 flex h-full flex-col items-center justify-center px-6 text-center">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-white/[0.06] border border-amber-200/25 backdrop-blur-xl shadow-[0_0_50px_rgba(234,88,12,0.28)]">
          <svg className="h-11 w-11" viewBox="0 0 100 100" fill="none" aria-hidden="true">
            <circle cx="50" cy="44" r="24.5" fill="#ECC374" opacity="0.92" />
            <g fill="#DC3324">
              <path d="M11 29.5 Q50 39 89 29.5 L86.5 36.2 Q50 44.5 13.5 36.2 Z" />
              <path d="M17.5 39.2 Q50 46 82.5 39.2 L80.8 44.5 Q50 50.2 19.2 44.5 Z" />
              <rect x="46.8" y="43.5" width="6.4" height="11.5" />
              <rect x="19" y="53.5" width="62" height="5.8" rx="0.6" />
              <polygon points="31.5,44 37.8,44 34.4,86.5 27.6,86.5" />
              <polygon points="62.2,44 68.5,44 72.4,86.5 65.6,86.5" />
              <rect x="24.5" y="85.8" width="13.2" height="3.2" rx="0.5" />
              <rect x="62.3" y="85.8" width="13.2" height="3.2" rx="0.5" />
            </g>
          </svg>
        </div>
        <div className="text-xl font-bold tracking-tight text-amber-50">Kura</div>
        <div className="mt-1.5 text-xs text-amber-200/70">{statusText}</div>
        <div className="mt-4 h-1 w-36 overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-400 transition-all duration-500 ${
              ready ? 'w-full' : 'w-2/3 animate-pulse'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
