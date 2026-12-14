import React from 'react';

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
  className?: string;
}

const TONE_MAP: Record<StatusTone, string> = {
  success: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  warning: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
  danger: 'text-red-400 border-red-500/30 bg-red-500/10',
  info: 'text-gold-400 border-gold-400/30 bg-gold-500/10',
  neutral: 'text-ivory-300 border-ivory-100/15 bg-obsidian-900',
};

const DOT_MAP: Record<StatusTone, string> = {
  success: 'bg-emerald-400',
  warning: 'bg-amber-400',
  danger: 'bg-red-400',
  info: 'bg-gold-400',
  neutral: 'bg-ivory-300/60',
};

export function inferStatusTone(status: string): StatusTone {
  const s = status.toLowerCase();
  if (
    s.includes('approved') ||
    s.includes('verified') ||
    s.includes('available') && !s.includes('unavailable') ||
    s.includes('delivered') ||
    s.includes('confirmed') ||
    s.includes('completed') ||
    s.includes('resolved') ||
    s === 'active'
  ) {
    return 'success';
  }
  if (
    s.includes('pending') ||
    s.includes('processing') ||
    s.includes('packed') ||
    s.includes('new') ||
    s.includes('reviewed') ||
    s.includes('open')
  ) {
    return 'warning';
  }
  if (
    s.includes('rejected') ||
    s.includes('suspended') ||
    s.includes('out of stock') ||
    s.includes('temporarily unavailable') ||
    s.includes('cancelled') ||
    s.includes('flagged') ||
    s.includes('failed')
  ) {
    return 'danger';
  }
  if (s.includes('shipped') || s.includes('contacted') || s.includes('featured')) {
    return 'info';
  }
  return 'neutral';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  tone,
  className = '',
}) => {
  const resolvedTone = tone || inferStatusTone(label);

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] font-semibold border rounded-sm whitespace-nowrap ${TONE_MAP[resolvedTone]} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${DOT_MAP[resolvedTone]}`} />
      <span>{label}</span>
    </span>
  );
};
