import React, { useMemo, useRef, useState } from 'react';
import { KuraGlassCard } from '@/components/glass/KuraGlassCard';
import { formatAmount, t } from '@/lib/utils';
import type { Lang } from '@/lib/utils';
import type { Pocket } from '@/types/kura';

interface VoronoiPocketCanvasProps {
  pockets: Pocket[];
  privacy: boolean;
  dark: boolean;
  lang: Lang;
  onSelectPocket: (pocketName: string) => void;
}

interface OrbPos {
  x: number;
  y: number;
}

export const VoronoiPocketCanvas: React.FC<VoronoiPocketCanvasProps> = ({
  pockets,
  privacy,
  dark,
  lang,
  onSelectPocket,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const maxBal = useMemo(() => Math.max(1, ...pockets.map((p) => Math.abs(p.balance))), [pockets]);

  const initialPositions = useMemo(() => {
    const map: Record<string, OrbPos> = {};
    const cols = 5;
    pockets.forEach((p, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      map[p.id || p.name] = {
        x: 11 + col * 19.5 + (row % 2 === 1 ? 4 : 0),
        y: 26 + row * 46,
      };
    });
    return map;
  }, [pockets]);

  const [positions, setPositions] = useState<Record<string, OrbPos>>(initialPositions);
  const dragRef = useRef<{
    key: string;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  const handlePointerDown = (e: React.PointerEvent, key: string) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { key, startX: e.clientX, startY: e.clientY, moved: false };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    const box = containerRef.current;
    if (!d || !box) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.hypot(dx, dy) > 4) d.moved = true;

    const rect = box.getBoundingClientRect();
    const px = Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
    const py = Math.max(16, Math.min(84, ((e.clientY - rect.top) / rect.height) * 100));

    setPositions((prev) => ({
      ...prev,
      [d.key]: { x: px, y: py },
    }));
  };

  const handlePointerUp = (pocketName: string) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (d && !d.moved) {
      onSelectPocket(pocketName);
    }
  };

  return (
    <KuraGlassCard className="p-3 sm:p-4">
      <div className="mb-2 flex items-center justify-between text-[11px] opacity-65">
        <span>{t(lang, 'ลากจัดวางกระเป๋าอิสระ • แตะเพื่อบันทึกรายการ', 'Drag pockets freely • Tap to quick log')}</span>
        <span>{pockets.length} {t(lang, 'กระเป๋า', 'pockets')}</span>
      </div>
      <div
        ref={containerRef}
        className="relative h-[340px] w-full touch-none select-none overflow-hidden rounded-2xl border border-white/10 bg-black/[0.04] dark:bg-white/[0.02]"
      >
        {pockets.map((p) => {
          const key = p.id || p.name;
          const pos = positions[key] ?? initialPositions[key] ?? { x: 50, y: 50 };
          const ratio = Math.sqrt(Math.max(0.08, Math.abs(p.balance) / maxBal));
          const sizePx = Math.round(78 + ratio * 46);

          return (
            <div
              key={key}
              role="button"
              tabIndex={0}
              onPointerDown={(e) => handlePointerDown(e, key)}
              onPointerMove={handlePointerMove}
              onPointerUp={() => handlePointerUp(p.name)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onSelectPocket(p.name);
              }}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                width: `${sizePx}px`,
                height: `${sizePx}px`,
                transform: 'translate(-50%, -50%)',
                borderColor: `${p.color}55`,
                background: dark
                  ? `radial-gradient(circle at 30% 25%, ${p.color}36, rgba(24,18,14,0.68) 72%)`
                  : `radial-gradient(circle at 30% 25%, ${p.color}28, rgba(255,252,247,0.78) 72%)`,
                boxShadow: `inset 0 1px 1px rgba(255,255,255,0.42), 0 10px 24px -12px ${p.color}88`,
              }}
              className="absolute flex cursor-grab flex-col items-center justify-center rounded-full border p-2 text-center backdrop-blur-md transition-shadow active:cursor-grabbing active:scale-105"
            >
              <span className="line-clamp-1 max-w-[92%] text-[10px] font-semibold leading-tight">
                {p.name}
              </span>
              <span className="font-num mt-0.5 text-[11px] font-bold">
                {formatAmount(p.balance, 0, privacy)}
              </span>
            </div>
          );
        })}
      </div>
    </KuraGlassCard>
  );
};
