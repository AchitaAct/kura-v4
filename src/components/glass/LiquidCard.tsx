import React from 'react';
import { cn } from '@/lib/utils';

interface LiquidCardProps extends React.HTMLAttributes<HTMLDivElement> {
  accentColor?: string;
}

export const LiquidCard: React.FC<LiquidCardProps> = ({
  accentColor,
  className,
  children,
  ...props
}) => {
  return (
    <div className={cn('kura-glass-card p-4', className)} {...props}>
      {accentColor && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-2 z-0 overflow-hidden rounded-[inherit]"
        >
          <span
            className="absolute -right-6 -top-6 h-24 w-3/5 rounded-full blur-3xl opacity-[0.11] dark:opacity-[0.12]"
            style={{ background: accentColor }}
          />
          <span
            className="absolute -bottom-6 -left-6 h-20 w-1/2 rounded-full blur-3xl opacity-[0.08] dark:opacity-[0.10]"
            style={{ background: accentColor }}
          />
        </div>
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
};
