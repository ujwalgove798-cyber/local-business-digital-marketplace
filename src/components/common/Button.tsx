import React from 'react';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-gold-500 text-obsidian-950 hover:bg-gold-400 border border-gold-400 font-semibold shadow-sm',
  secondary:
    'bg-obsidian-800 text-ivory-100 hover:bg-obsidian-700 border border-ivory-100/15 font-medium',
  outline:
    'bg-transparent text-gold-400 hover:bg-gold-500/10 border border-gold-400/40 hover:border-gold-400 font-medium',
  ghost:
    'bg-transparent text-ivory-200 hover:text-gold-400 hover:bg-obsidian-900/80 border border-transparent font-medium',
  danger:
    'bg-red-500/15 text-red-400 hover:bg-red-500/25 border border-red-500/35 font-medium',
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  xs: 'px-2.5 py-1.5 text-[11px] tracking-wider',
  sm: 'px-3.5 py-2 text-xs tracking-wider',
  md: 'px-5 py-2.5 text-xs tracking-[0.14em]',
  lg: 'px-7 py-3.5 text-xs sm:text-sm tracking-[0.16em]',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  children,
  className = '',
  disabled,
  type = 'button',
  ...rest
}) => {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center gap-2 uppercase transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed rounded-sm ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : leftIcon}
      <span>{children}</span>
      {!isLoading && rightIcon}
    </button>
  );
};
