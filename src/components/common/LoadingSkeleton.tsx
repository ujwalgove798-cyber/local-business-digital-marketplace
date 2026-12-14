import React from 'react';

interface LoadingSkeletonProps {
  count?: number;
  variant?: 'card' | 'row';
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  count = 3,
  variant = 'card',
}) => {
  if (variant === 'row') {
    return (
      <div className="space-y-3">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="h-14 bg-obsidian-900 border border-ivory-100/10 rounded-sm opacity-60"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-obsidian-900 border border-ivory-100/10 rounded-sm overflow-hidden"
        >
          <div className="aspect-[4/3] bg-obsidian-800/70" />
          <div className="p-5 space-y-3">
            <div className="h-3 w-1/3 bg-obsidian-800 rounded-sm" />
            <div className="h-5 w-3/4 bg-obsidian-800 rounded-sm" />
            <div className="h-3 w-full bg-obsidian-800 rounded-sm" />
          </div>
        </div>
      ))}
    </div>
  );
};
