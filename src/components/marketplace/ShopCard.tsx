import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ShieldCheck, Heart, ArrowRight, Navigation } from 'lucide-react';
import { Shop } from '../../types';
import { ImageWithFallback } from '../common/ImageWithFallback';
import { StarRating } from '../common/StarRating';
import { StatusBadge } from '../common/StatusBadge';
import { useStore } from '../../context/StoreContext';

interface ShopCardProps {
  shop: Shop;
  productCount?: number;
  distanceKm?: number | null;
}

export const ShopCard: React.FC<ShopCardProps> = ({ shop, productCount = 0, distanceKm }) => {
  const { isShopFavorited, toggleFavoriteShop } = useStore();
  const favorited = isShopFavorited(shop.shopId);

  return (
    <article className="group bg-obsidian-900/80 hover:bg-obsidian-900 border border-ivory-100/10 hover:border-gold-400/35 rounded-sm overflow-hidden transition-colors flex flex-col">
      <div className="relative aspect-[16/10] bg-obsidian-950 overflow-hidden">
        <Link to={`/shop/${shop.shopId}`} className="block w-full h-full">
          <ImageWithFallback
            src={shop.coverImageUrl || shop.bannerUrl || shop.logoUrl}
            alt={shop.shopName}
            fallbackType="shop"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950/90 via-obsidian-950/20 to-transparent" />
        </Link>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            toggleFavoriteShop(shop.shopId);
          }}
          aria-label={favorited ? `Remove ${shop.shopName} from favourites` : `Save ${shop.shopName} to favourites`}
          className={`absolute top-3 right-3 p-2 rounded-sm border backdrop-blur-sm transition-colors cursor-pointer ${
            favorited
              ? 'bg-red-500/90 border-red-400 text-white'
              : 'bg-obsidian-950/75 border-ivory-100/15 text-ivory-200 hover:text-gold-400 hover:border-gold-400/40'
          }`}
        >
          <Heart className={`w-4 h-4 ${favorited ? 'fill-current' : ''}`} />
        </button>

        <div className="absolute bottom-3 left-3 flex items-center gap-2">
          <div className="w-11 h-11 rounded-sm overflow-hidden border border-gold-400/40 bg-obsidian-950 shrink-0 shadow-md">
            <ImageWithFallback
              src={shop.logoUrl}
              alt={`${shop.shopName} logo`}
              fallbackType="shop"
              className="w-full h-full object-cover"
            />
          </div>
          {shop.featured && <StatusBadge label="Featured" tone="info" />}
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/shop/${shop.shopId}`} className="min-w-0">
            <h3 className="font-heading text-base text-ivory-50 group-hover:text-gold-400 transition-colors truncate flex items-center gap-1.5">
              <span className="truncate">{shop.shopName}</span>
              {shop.verified && (
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-label="Verified shop" />
              )}
            </h3>
          </Link>
        </div>

        <p className="text-[11px] uppercase tracking-[0.16em] text-gold-400 mt-1">
          {shop.category}
        </p>

        <p className="text-xs text-ivory-300/75 mt-2.5 line-clamp-2 leading-relaxed flex-1">
          {shop.description}
        </p>

        <div className="mt-4 pt-3.5 border-t border-ivory-100/10 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="flex items-center gap-1.5 text-ivory-300/80 truncate">
              <MapPin className="w-3.5 h-3.5 text-gold-400 shrink-0" />
              <span className="truncate">{shop.city}</span>
            </span>
            {typeof distanceKm === 'number' && (
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 tabular-nums shrink-0">
                <Navigation className="w-3 h-3" />
                {distanceKm.toFixed(1)} km
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {shop.reviewCount > 0 ? (
              <StarRating
                rating={shop.rating}
                showNumeric
                reviewCount={shop.reviewCount}
              />
            ) : (
              <span className="text-[11px] text-ivory-300/50">New storefront</span>
            )}

            <Link
              to={`/shop/${shop.shopId}`}
              className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.16em] text-gold-400 hover:text-gold-300 font-semibold tabular-nums"
            >
              <span>{productCount} items</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
};
