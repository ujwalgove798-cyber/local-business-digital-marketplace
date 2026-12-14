import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  max?: number;
  size?: 'sm' | 'md';
  showNumeric?: boolean;
  reviewCount?: number;
  interactive?: boolean;
  onChange?: (rating: number) => void;
}

export const StarRating: React.FC<StarRatingProps> = ({
  rating,
  max = 5,
  size = 'sm',
  showNumeric = false,
  reviewCount,
  interactive = false,
  onChange,
}) => {
  const iconSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-5 h-5';

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5">
        {Array.from({ length: max }).map((_, idx) => {
          const val = idx + 1;
          const filled = val <= Math.round(rating);
          if (interactive && onChange) {
            return (
              <button
                key={val}
                type="button"
                onClick={() => onChange(val)}
                aria-label={`Rate ${val} out of ${max}`}
                className="cursor-pointer p-0.5 transition-transform hover:scale-110"
              >
                <Star
                  className={`${iconSize} ${
                    filled ? 'text-gold-400 fill-gold-400' : 'text-ivory-300/30'
                  }`}
                />
              </button>
            );
          }
          return (
            <Star
              key={val}
              className={`${iconSize} ${
                filled ? 'text-gold-400 fill-gold-400' : 'text-ivory-300/25'
              }`}
            />
          );
        })}
      </div>
      {showNumeric && (
        <span className="text-xs text-ivory-200 font-medium tabular-nums">
          {rating.toFixed(1)}
          {typeof reviewCount === 'number' && (
            <span className="text-ivory-300/60 ml-1 font-normal">({reviewCount})</span>
          )}
        </span>
      )}
    </div>
  );
};
