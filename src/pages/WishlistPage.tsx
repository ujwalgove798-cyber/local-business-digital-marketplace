import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Store, ShoppingBag, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/product/ProductCard';
import { ShopCard } from '../components/marketplace/ShopCard';
import { EmptyState } from '../components/common/EmptyState';

export const WishlistPage: React.FC = () => {
  const navigate = useNavigate();
  const { wishlist, favoriteShops, products, shops } = useStore();
  const [tab, setTab] = useState<'products' | 'shops'>('products');

  const savedProducts = useMemo(
    () => products.filter((p) => wishlist.includes(p.productId)),
    [products, wishlist]
  );

  const savedShops = useMemo(
    () => shops.filter((s) => favoriteShops.includes(s.shopId)),
    [shops, favoriteShops]
  );

  const getShopProductCount = (shopId: string) =>
    products.filter((p) => p.shopId === shopId && p.active !== false).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-ivory-100/10">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-gold-400 font-semibold flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5" />
            <span>Personal Collection</span>
          </p>
          <h1 className="text-3xl font-heading font-bold text-ivory-50 mt-1">
            Saved Products & Favourite Shops
          </h1>
          <p className="text-sm text-ivory-300/75 mt-1">
            Keep track of local storefronts you follow and items you plan to purchase or visit.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('products')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-wider rounded-sm border transition-colors cursor-pointer tabular-nums ${
              tab === 'products'
                ? 'bg-gold-500 text-obsidian-950 border-gold-400 font-semibold'
                : 'bg-obsidian-900 text-ivory-200 border-ivory-100/15 hover:border-gold-400/40'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Products ({savedProducts.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('shops')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-wider rounded-sm border transition-colors cursor-pointer tabular-nums ${
              tab === 'shops'
                ? 'bg-gold-500 text-obsidian-950 border-gold-400 font-semibold'
                : 'bg-obsidian-900 text-ivory-200 border-ivory-100/15 hover:border-gold-400/40'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            <span>Shops ({savedShops.length})</span>
          </button>
        </div>
      </div>

      {tab === 'products' ? (
        savedProducts.length === 0 ? (
          <EmptyState
            icon={<Heart className="w-5 h-5" />}
            title="No Saved Products Yet"
            description="Tap the heart icon on any product listing to save it here for quick comparison or checkout."
            actionLabel="Browse Products"
            onAction={() => navigate('/collections')}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {savedProducts.map((product) => (
              <ProductCard key={product.productId} product={product} />
            ))}
          </div>
        )
      ) : savedShops.length === 0 ? (
        <EmptyState
          icon={<Store className="w-5 h-5" />}
          title="No Favourite Shops Yet"
          description="Save your favorite neighborhood shops to check new arrivals and store offers anytime."
          actionLabel="Explore Local Shops"
          onAction={() => navigate('/shops')}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {savedShops.map((shop) => (
            <ShopCard
              key={shop.shopId}
              shop={shop}
              productCount={getShopProductCount(shop.shopId)}
            />
          ))}
        </div>
      )}

      <div className="pt-4 border-t border-ivory-100/10 flex flex-wrap items-center justify-between gap-4 text-xs text-ivory-300/70">
        <span>Looking for shops you visited earlier?</span>
        <Link
          to="/recently-viewed"
          className="inline-flex items-center gap-1.5 text-gold-400 hover:underline font-medium"
        >
          <span>View Recently Viewed History</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};
