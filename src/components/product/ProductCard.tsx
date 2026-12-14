import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  ShoppingBag,
  MessageCircle,
  Store,
  Zap,
  MapPin,
} from 'lucide-react';
import { Product } from '../../types';
import { useStore } from '../../context/StoreContext';
import { ImageWithFallback } from '../common/ImageWithFallback';
import { StatusBadge } from '../common/StatusBadge';
import { StarRating } from '../common/StarRating';
import {
  buildWhatsAppUrl,
  buildProductWhatsAppMessage,
} from '../../utils/marketplaceHelpers';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const navigate = useNavigate();
  const {
    addToCart,
    toggleWishlist,
    isInWishlist,
    shops,
    trackShopWhatsAppClick,
  } = useStore();
  const inWishlist = isInWishlist(product.productId);

  const shop = shops.find((s) => s.shopId === product.shopId);
  const shopName = shop ? shop.shopName : product.shopName || 'Verified Local Store';
  const shopCity = shop ? shop.city : product.city || 'Bengaluru';
  const rawWhatsApp = shop
    ? shop.whatsappNumber || shop.whatsapp || '919739841266'
    : '919739841266';

  const availability =
    product.availability || (product.stock <= 0 ? 'Out of Stock' : 'Available');
  const isAvailable = availability === 'Available' && product.stock > 0;

  const whatsappUrl = buildWhatsAppUrl(
    rawWhatsApp,
    buildProductWhatsAppMessage(product.productName, shopName, product.price)
  );

  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(
          ((product.originalPrice - product.price) / product.originalPrice) * 100
        )
      : null;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAvailable) return;
    const defaultSize = product.sizes[0] || 'Free Size';
    const defaultColor = product.colors[0]?.name || 'Standard';
    addToCart(product, defaultSize, defaultColor, 1);
  };

  const handleQuickBuy = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAvailable) return;
    const defaultSize = product.sizes[0] || 'Free Size';
    const defaultColor = product.colors[0]?.name || 'Standard';
    if (addToCart(product, defaultSize, defaultColor, 1)) {
      navigate('/checkout');
    }
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.productId);
  };

  const hasRating =
    typeof product.rating === 'number' &&
    product.rating > 0 &&
    (product.reviewCount ?? 0) > 0;

  return (
    <article className="group bg-obsidian-900/85 hover:bg-obsidian-900 border border-ivory-100/10 hover:border-gold-400/40 rounded-sm overflow-hidden transition-colors flex flex-col justify-between">
      <div>
        {/* Product Image Area */}
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-obsidian-950">
          <Link to={`/product/${product.productId}`} className="block w-full h-full">
            <ImageWithFallback
              src={product.imageUrl}
              alt={product.productName}
              fallbackType="product"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
          </Link>
          <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950/90 via-transparent to-black/20 pointer-events-none" />

          {/* Top-left discount or unavailability status */}
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 items-start">
            {!isAvailable && <StatusBadge label={availability} />}
            {isAvailable && discountPercent && (
              <span className="px-2 py-0.5 bg-gold-500 text-obsidian-950 text-[10px] font-bold tracking-wider uppercase rounded-sm tabular-nums">
                {discountPercent}% Off
              </span>
            )}
          </div>

          {/* Wishlist Button */}
          <button
            type="button"
            onClick={handleWishlist}
            className={`absolute top-2.5 right-2.5 p-2 rounded-sm border backdrop-blur-sm transition-colors cursor-pointer ${
              inWishlist
                ? 'bg-red-500 border-red-400 text-white'
                : 'bg-obsidian-950/75 border-ivory-100/15 text-ivory-200 hover:text-gold-400 hover:border-gold-400/40'
            }`}
            aria-label={inWishlist ? 'Remove from Wishlist' : 'Save to Wishlist'}
          >
            <Heart className={`w-4 h-4 ${inWishlist ? 'fill-current' : ''}`} />
          </button>

          {/* Quick Action Bar */}
          {isAvailable && (
            <div className="absolute bottom-2.5 inset-x-2.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex gap-1.5">
              <button
                type="button"
                onClick={handleQuickAdd}
                className="flex-1 py-2 px-2.5 rounded-sm bg-obsidian-950/90 backdrop-blur-md border border-gold-400/45 text-gold-400 text-[11px] uppercase tracking-wider font-semibold flex items-center justify-center gap-1.5 hover:bg-gold-500 hover:text-obsidian-950 transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add to Cart</span>
              </button>
              <button
                type="button"
                onClick={handleQuickBuy}
                className="py-2 px-3 rounded-sm bg-gold-500 hover:bg-gold-400 text-obsidian-950 text-[11px] font-bold flex items-center justify-center transition-colors cursor-pointer"
                title="Instant Checkout"
                aria-label="Buy Now"
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
              </button>
            </div>
          )}
        </div>

        {/* Product Details */}
        <div className="p-4">
          <div className="flex items-center justify-between gap-2 text-[11px] text-ivory-300/70 mb-1">
            {product.shopId ? (
              <Link
                to={`/shop/${product.shopId}`}
                className="inline-flex items-center gap-1 text-gold-400 hover:underline truncate"
              >
                <Store className="w-3 h-3 shrink-0" />
                <span className="truncate">{shopName}</span>
              </Link>
            ) : (
              <span className="truncate text-gold-400/90">{shopName}</span>
            )}
            <span className="inline-flex items-center gap-1 shrink-0 text-[10px]">
              <MapPin className="w-2.5 h-2.5 text-ivory-300/50" />
              <span className="truncate max-w-[80px]">{shopCity.split(',')[0]}</span>
            </span>
          </div>

          <Link to={`/product/${product.productId}`}>
            <h3 className="font-heading text-sm font-semibold text-ivory-50 hover:text-gold-400 transition-colors line-clamp-1">
              {product.productName}
            </h3>
          </Link>

          <p className="text-[11px] text-ivory-300/60 mt-0.5 truncate">
            {product.category}
            {product.gender && product.gender !== 'All' ? ` · ${product.gender}` : ''}
          </p>

          {/* Rating & Availability Inline */}
          <div className="flex items-center justify-between gap-2 mt-2">
            {hasRating ? (
              <StarRating
                rating={product.rating!}
                showNumeric
                reviewCount={product.reviewCount}
              />
            ) : (
              <span className="text-[11px] text-ivory-300/50">New Listing</span>
            )}
            {isAvailable && (
              <span className="text-[10px] text-emerald-400 uppercase tracking-wider font-semibold">
                In Stock
              </span>
            )}
          </div>

          {/* Pricing */}
          <div className="flex items-baseline gap-2 mt-2.5 tabular-nums">
            <span className="text-base font-bold text-ivory-50">
              ₹{product.price.toLocaleString('en-IN')}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-xs text-ivory-300/45 line-through">
                ₹{product.originalPrice.toLocaleString('en-IN')}
              </span>
            )}
          </div>

          {/* Clean inline sizes list (max 4 + overflow) */}
          {product.sizes && product.sizes.length > 0 && product.sizes[0] !== 'Free Size' && (
            <p className="text-[11px] text-ivory-300/60 mt-2 truncate">
              Sizes: {product.sizes.slice(0, 5).join(' · ')}
            </p>
          )}
        </div>
      </div>

      {/* Direct WhatsApp Contact Seller CTA */}
      <div className="px-4 pb-4 pt-1">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => shop && trackShopWhatsAppClick(shop.shopId)}
          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-sm bg-emerald-950/60 hover:bg-emerald-700 text-emerald-300 hover:text-white border border-emerald-500/30 text-[11px] uppercase tracking-wider font-semibold transition-colors"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>Ask Seller</span>
        </a>
      </div>
    </article>
  );
};
