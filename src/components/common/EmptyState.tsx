import React from 'react';
import { Inbox } from 'lucide-react';
import { Button } from './Button';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}) => {
  return (
    <div
      className={`border border-ivory-100/10 bg-obsidian-900/50 rounded-sm py-14 px-6 text-center max-w-xl mx-auto ${className}`}
    >
      <div className="w-12 h-12 mx-auto mb-4 flex items-center justify-center border border-gold-400/25 bg-obsidian-950 text-gold-400 rounded-sm">
        {icon || <Inbox className="w-5 h-5" />}
      </div>
      <h3 className="font-heading text-lg text-ivory-50 uppercase tracking-wider mb-2">
        {title}
      </h3>
      <p className="text-sm text-ivory-300/75 leading-relaxed mb-6">{description}</p>
      {actionLabel && onAction && (
        <Button variant="outline" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
