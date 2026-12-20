import React from 'react';
import { GlassCard, type GlassCardProps } from '@/components/liquid-glass';
import { getKuraGlassOptics } from '@/lib/optics';
import { useKura } from '@/store/useKuraStore';
import { cn } from '@/lib/utils';

interface KuraGlassCardProps extends Omit<GlassCardProps, 'tint' | 'blur' | 'optics'> {
  accentColor?: string;
  live?: boolean;
  tintOverride?: number;
  blurOverride?: number;
}

export const KuraGlassCard: React.FC<KuraGlassCardProps> = ({
  accentColor,
  className,
  children,
  live = false,
  tintOverride,
  blurOverride,
  ...rest
}) => {
  const { state } = useKura();
  const { tint, blur, optics } = getKuraGlassOptics({
    dark: state.dark,
    glassTint: state.glassTint,
    glassStyle: state.glassStyle,
    glassRefraction: state.glassRefraction,
    glassDispersion: state.glassDispersion,
  });

  return (
    <GlassCard
      material="clear"
      tint={tintOverride ?? tint}
      blur={blurOverride ?? blur}
      live={live}
      optics={optics}
      className={cn(
        'kura-glass-card relative overflow-hidden rounded-[26px] transition-transform duration-200',
        className
      )}
      {...rest}
    >
      {accentColor && (
        <span
          aria-hidden
          className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full blur-2xl"
          style={{
            background: accentColor,
            opacity: state.dark ? 0.11 : 0.08,
          }}
        />
      )}
      <div className="relative z-[1]">{children}</div>
    </GlassCard>
  );
};
