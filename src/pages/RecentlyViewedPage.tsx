import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Trash2, Store, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/product/ProductCard';
import { ShopCard } from '../components/marketplace/ShopCard';
import { EmptyState } from '../components/common/EmptyState';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

export const RecentlyViewedPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    recentlyViewedShops,
    recentlyViewedProducts,
    shops,
    products,
    clearRecentlyViewed,
  } = useStore();
  const [confirmClear, setConfirmClear] = useState(false);

  const viewedShopObjects = useMemo(
    () =>
      recentlyViewedShops
        .map((id) => shops.find((s) => s.shopId === id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s)),
    [recentlyViewedShops, shops]
  );

  const viewedProductObjects = useMemo(
    () =>
      recentlyViewedProducts
        .map((id) => products.find((p) => p.productId === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [recentlyViewedProducts, products]
  );

  const getShopProductCount = (shopId: string) =>
    products.filter((p) => p.shopId === shopId && p.active !== false).length;

  const hasAny = viewedShopObjects.length > 0 || viewedProductObjects.length > 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-ivory-100/10">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-gold-400 font-semibold flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>Browsing History</span>
          </p>
          <h1 className="text-3xl font-heading font-bold text-ivory-50 mt-1">
            Recently Viewed
          </h1>
          <p className="text-sm text-ivory-300/75 mt-1">
            Quickly return to neighborhood shops and products you inspected.
          </p>
        </div>

        {hasAny && (
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={() => setConfirmClear(true)}
          >
            Clear History
          </Button>
        )}
      </div>

      {!hasAny ? (
        <EmptyState
          icon={<Clock className="w-5 h-5" />}
          title="No Browsing History Yet"
          description="As you open local shop storefronts and product details, they will appear here for easy access."
          actionLabel="Explore Local Shops"
          onAction={() => navigate('/shops')}
        />
      ) : (
        <>
          {viewedShopObjects.length > 0 && (
            <section className="space-y-5">
              <h2 className="font-heading text-lg text-ivory-50 uppercase tracking-wider flex items-center gap-2">
                <Store className="w-4 h-4 text-gold-400" />
                <span>Recently Visited Shops ({viewedShopObjects.length})</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {viewedShopObjects.map((shop) => (
                  <ShopCard
                    key={shop.shopId}
                    shop={shop}
                    productCount={getShopProductCount(shop.shopId)}
                  />
                ))}
              </div>
            </section>
          )}

          {viewedProductObjects.length > 0 && (
            <section className="space-y-5">
              <h2 className="font-heading text-lg text-ivory-50 uppercase tracking-wider flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-gold-400" />
                <span>Recently Viewed Products ({viewedProductObjects.length})</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {viewedProductObjects.map((product) => (
                  <ProductCard key={product.productId} product={product} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <ConfirmDialog
        isOpen={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={clearRecentlyViewed}
        title="Clear Recently Viewed History?"
        description="This removes all tracked shops and products from your browsing history."
        confirmLabel="Clear History"
        variant="danger"
      />
    </div>
  );
};
