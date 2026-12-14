import React from 'react';
import { ArrowRight } from 'lucide-react';
import { MarketplaceCategory } from '../../types';
import { ImageWithFallback } from '../common/ImageWithFallback';

interface CategoryCardProps {
  category: MarketplaceCategory;
  shopCount: number;
  productCount: number;
  onClick: () => void;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({
  category,
  shopCount,
  productCount,
  onClick,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group text-left bg-obsidian-900/75 hover:bg-obsidian-900 border border-ivory-100/10 hover:border-gold-400/40 rounded-sm overflow-hidden transition-colors cursor-pointer flex flex-col"
    >
      <div className="aspect-[16/10] w-full overflow-hidden bg-obsidian-950 relative">
        <ImageWithFallback
          src={category.imageUrl}
          alt={category.name}
          fallbackType="category"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950/90 via-obsidian-950/20 to-transparent" />
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-heading text-sm sm:text-base text-ivory-50 group-hover:text-gold-400 transition-colors uppercase tracking-wider">
            {category.name}
          </h3>
          <p className="text-xs text-ivory-300/70 mt-1.5 line-clamp-2 leading-relaxed">
            {category.description}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-ivory-100/10 flex items-center justify-between text-[11px] text-ivory-300/75 tabular-nums">
          <span>
            {shopCount} {shopCount === 1 ? 'shop' : 'shops'} · {productCount}{' '}
            {productCount === 1 ? 'item' : 'items'}
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-gold-400 group-hover:translate-x-1 transition-transform" />
        </div>
      </div>
    </button>
  );
};
