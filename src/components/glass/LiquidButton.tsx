import React from 'react';
import { cn } from '@/lib/utils';

interface LiquidButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'pill' | 'accent';
}

export const LiquidButton: React.FC<LiquidButtonProps> = ({
  variant = 'pill',
  className,
  children,
  ...props
}) => {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium cursor-pointer select-none',
        variant === 'accent' ? 'kura-glass-accent font-semibold' : 'kura-glass-pill',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};
