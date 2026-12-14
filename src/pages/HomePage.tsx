import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Store,
  MessageCircle,
  ArrowRight,
  CheckCircle2,
  ShoppingBag,
  Sparkles,
  Tag,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/product/ProductCard';
import { SearchBar } from '../components/marketplace/SearchBar';
import { CategoryCard } from '../components/marketplace/CategoryCard';
import { ShopCard } from '../components/marketplace/ShopCard';
import { StarRating } from '../components/common/StarRating';
import { ImageWithFallback } from '../components/common/ImageWithFallback';

const AREAS = [
  'All Locations',
  'BTM Layout',
  'Indiranagar',
  'Koramangala',
  'Jayanagar',
  'HSR Layout',
  'MG Road',
];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    shops,
    products,
    categories,
    offers,
    reviews,
    selectedLocation,
    setSelectedLocation,
  } = useStore();

  const [searchMode, setSearchMode] = useState<'products' | 'shops'>('products');

  const approvedShops = useMemo(
    () => shops.filter((s) => s.status === 'approved' || !s.status),
    [shops]
  );

  // Featured shops prioritized
  const featuredShops = useMemo(() => {
    const featured = approvedShops.filter((s) => s.featured);
    const list = featured.length > 0 ? featured : approvedShops;
    return list.slice(0, 4);
  }, [approvedShops]);

  // Recently added shops (excluding featured to avoid duplicate cards on the same screen)
  const recentShops = useMemo(() => {
    const featuredIds = new Set(featuredShops.map((s) => s.shopId));
    const remaining = approvedShops.filter((s) => !featuredIds.has(s.shopId));
    return [...remaining]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 4);
  }, [approvedShops, featuredShops]);

  // Popular products (active only, prioritized by featured or views)
  const popularProducts = useMemo(() => {
    const active = products.filter((p) => p.active !== false);
    return [...active]
      .sort((a, b) => {
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return (b.viewsCount || 0) - (a.viewsCount || 0);
      })
      .slice(0, 8);
  }, [products]);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.active).slice(0, 6),
    [categories]
  );

  const activeOffers = useMemo(
    () => offers.filter((o) => o.active !== false && o.isActive !== false).slice(0, 3),
    [offers]
  );

  const approvedReviews = useMemo(
    () => reviews.filter((r) => r.status === 'approved').slice(0, 3),
    [reviews]
  );

  const handleHeroSearch = (query: string, loc: string) => {
    setSelectedLocation(loc);
    const params = new URLSearchParams();
    if (query) params.set('search', query);
    if (loc && loc !== 'All Locations' && loc !== 'All Bengaluru') {
      params.set('location', loc);
    }
    const qs = params.toString();
    if (searchMode === 'shops') {
      navigate(qs ? `/shops?${qs}` : '/shops');
    } else {
      navigate(qs ? `/collections?${qs}` : '/collections');
    }
  };

  const getCategoryCounts = (catName: string) => {
    const lower = catName.toLowerCase();
    const shopCount = approvedShops.filter((s) => {
      const sCat = (s.category || '').toLowerCase();
      return sCat === lower || sCat.includes(lower.split(' ')[0]);
    }).length;
    const productCount = products.filter((p) => {
      const pCat = (p.category || '').toLowerCase();
      return p.active !== false && (pCat === lower || pCat.includes(lower.split(' ')[0]));
    }).length;
    return { shopCount, productCount };
  };

  const getShopProductCount = (shopId: string) =>
    products.filter((p) => p.shopId === shopId && p.active !== false).length;

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative pt-14 pb-16 sm:pt-20 sm:pb-20 px-4 bg-gradient-to-b from-[#10131e] via-[#0b0c10] to-[#0b0c10] border-b border-ivory-100/10">
        <div className="max-w-5xl mx-auto text-center space-y-7">
          <div className="space-y-3">
            <p className="text-[11px] uppercase tracking-[0.26em] text-gold-400 font-semibold">
              Empowering Local Businesses · Zero Commission Discovery
            </p>
            <h1 className="text-3xl sm:text-5xl md:text-6xl font-heading font-bold text-ivory-50 tracking-tight leading-[1.12]">
              Local Business{' '}
              <span className="text-gold-400">Digital Marketplace</span>
            </h1>
            <p className="text-ivory-300/80 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
              Discover verified neighborhood shops, explore real-time product catalogs, and connect directly with local store owners via WhatsApp or phone.
            </p>
          </div>

          {/* Search Mode Toggle + Unified Search Bar */}
          <div className="max-w-3xl mx-auto space-y-3">
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setSearchMode('products')}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs uppercase tracking-wider rounded-sm border transition-colors cursor-pointer ${
                  searchMode === 'products'
                    ? 'bg-gold-500 text-obsidian-950 border-gold-400 font-semibold'
                    : 'bg-obsidian-900 text-ivory-300 border-ivory-100/15 hover:border-gold-400/40'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Search Products</span>
              </button>
              <button
                type="button"
                onClick={() => setSearchMode('shops')}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs uppercase tracking-wider rounded-sm border transition-colors cursor-pointer ${
                  searchMode === 'shops'
                    ? 'bg-gold-500 text-obsidian-950 border-gold-400 font-semibold'
                    : 'bg-obsidian-900 text-ivory-300 border-ivory-100/15 hover:border-gold-400/40'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>Search Local Shops</span>
              </button>
            </div>

            <SearchBar
              locations={AREAS}
              selectedLocation={selectedLocation}
              onLocationChange={setSelectedLocation}
              onSubmit={handleHeroSearch}
              placeholder={
                searchMode === 'shops'
                  ? 'Search local boutiques, organic grocers, bakeries, electronics...'
                  : 'Search linen shirts, sarees, organic ghee, headphones, pastries...'
              }
            />

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs text-ivory-300/70">
              <span>Popular searches:</span>
              {['Linen Shirt', 'Silk Saree', 'Organic Ghee', 'Truffles', 'Headphones'].map(
                (term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() =>
                      navigate(`/collections?search=${encodeURIComponent(term)}`)
                    }
                    className="text-gold-400 hover:text-gold-300 underline underline-offset-4 cursor-pointer"
                  >
                    {term}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Real Marketplace Snapshot Metrics */}
          <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto pt-4 border-t border-ivory-100/10 tabular-nums">
            <div>
              <p className="font-heading text-xl sm:text-2xl font-bold text-ivory-50">
                {approvedShops.length}
              </p>
              <p className="text-[11px] uppercase tracking-wider text-ivory-300/70 mt-0.5">
                Verified Local Shops
              </p>
            </div>
            <div>
              <p className="font-heading text-xl sm:text-2xl font-bold text-ivory-50">
                {products.filter((p) => p.active !== false).length}
              </p>
              <p className="text-[11px] uppercase tracking-wider text-ivory-300/70 mt-0.5">
                Listed Products
              </p>
            </div>
            <div>
              <p className="font-heading text-xl sm:text-2xl font-bold text-gold-400">
                0%
              </p>
              <p className="text-[11px] uppercase tracking-wider text-ivory-300/70 mt-0.5">
                Platform Commission
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold-400 font-semibold">
              Marketplace Categories
            </p>
            <h2 className="text-2xl sm:text-3xl font-heading font-bold text-ivory-50 mt-1">
              Browse by Category
            </h2>
          </div>
          <Link
            to="/categories"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-gold-400 hover:text-gold-300 font-semibold"
          >
            <span>View All {categories.length} Categories</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeCategories.map((cat) => {
            const counts = getCategoryCounts(cat.name);
            return (
              <CategoryCard
                key={cat.id}
                category={cat}
                shopCount={counts.shopCount}
                productCount={counts.productCount}
                onClick={() =>
                  navigate(`/collections?category=${encodeURIComponent(cat.name)}`)
                }
              />
            );
          })}
        </div>
      </section>

      {/* Featured Local Businesses */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold-400 font-semibold">
              Verified Storefronts
            </p>
            <h2 className="text-2xl sm:text-3xl font-heading font-bold text-ivory-50 mt-1">
              Featured Local Businesses
            </h2>
          </div>
          <Link
            to="/shops"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-gold-400 hover:text-gold-300 font-semibold"
          >
            <span>Explore All {approvedShops.length} Shops</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredShops.map((shop) => (
            <ShopCard
              key={shop.shopId}
              shop={shop}
              productCount={getShopProductCount(shop.shopId)}
            />
          ))}
        </div>
      </section>

      {/* Popular Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold-400 font-semibold">
              Live Storefront Catalog
            </p>
            <h2 className="text-2xl sm:text-3xl font-heading font-bold text-ivory-50 mt-1">
              Popular Local Products
            </h2>
          </div>
          <Link
            to="/collections"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-gold-400 hover:text-gold-300 font-semibold"
          >
            <span>Browse Full Catalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {popularProducts.map((product) => (
            <ProductCard key={product.productId} product={product} />
          ))}
        </div>
      </section>

      {/* Active Offers */}
      {activeOffers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-obsidian-900 border border-gold-400/25 rounded-sm p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-gold-400 font-semibold flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" />
                  <span>Shop Deals & Offers</span>
                </p>
                <h2 className="text-xl sm:text-2xl font-heading font-bold text-ivory-50 mt-1">
                  Active Store Promotions
                </h2>
              </div>
              <Link
                to="/shops"
                className="text-xs uppercase tracking-wider text-gold-400 hover:text-gold-300 font-semibold inline-flex items-center gap-1"
              >
                <span>View Participating Shops</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {activeOffers.map((offer) => {
                const discountLabel = offer.discountText || offer.discountValue || 'Special Offer';
                const promoCode = offer.code || offer.promoCode;
                return (
                  <div
                    key={offer.id}
                    className="p-5 bg-obsidian-950 border border-ivory-100/10 rounded-sm flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs mb-2">
                        <span className="text-gold-400 font-semibold truncate">
                          {offer.shopName}
                        </span>
                        <span className="text-emerald-400 text-[11px] font-semibold shrink-0">
                          {discountLabel}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-ivory-50">{offer.title}</h3>
                      <p className="text-xs text-ivory-300/75 mt-1.5 leading-relaxed">
                        {offer.description}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-ivory-100/10 flex items-center justify-between text-xs">
                      <span className="font-mono text-gold-400">
                        {promoCode ? `Code: ${promoCode}` : 'In-Store Deal'}
                      </span>
                      {offer.shopId && (
                        <Link
                          to={`/shop/${offer.shopId}`}
                          className="text-ivory-100 hover:text-gold-400 font-medium inline-flex items-center gap-1"
                        >
                          <span>Visit Shop</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Recently Added Shops */}
      {recentShops.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-gold-400 font-semibold">
                New Onboardings
              </p>
              <h2 className="text-2xl sm:text-3xl font-heading font-bold text-ivory-50 mt-1">
                Recently Added Shops
              </h2>
            </div>
            <Link
              to="/shops"
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-gold-400 hover:text-gold-300 font-semibold"
            >
              <span>Discover Neighborhood Directory</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentShops.map((shop) => (
              <ShopCard
                key={shop.shopId}
                shop={shop}
                productCount={getShopProductCount(shop.shopId)}
              />
            ))}
          </div>
        </section>
      )}

      {/* How It Works (Customers & Shop Owners) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-[11px] uppercase tracking-[0.22em] text-gold-400 font-semibold">
            Simple & Direct
          </p>
          <h2 className="text-2xl sm:text-3xl font-heading font-bold text-ivory-50 mt-1">
            How the Marketplace Works
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* For Customers */}
          <div className="bg-obsidian-900 border border-ivory-100/10 rounded-sm p-6 sm:p-8 space-y-5">
            <p className="text-xs uppercase tracking-[0.18em] text-gold-400 font-semibold">
              For Neighborhood Shoppers
            </p>
            <ol className="space-y-4">
              {[
                {
                  step: '01',
                  title: 'Search by Neighborhood or Category',
                  desc: 'Find verified local boutiques, grocers, bakeries, electronics, and home stores near you.',
                },
                {
                  step: '02',
                  title: 'Check Live Stock & Availability',
                  desc: 'See upfront prices, product availability, and shop opening hours before stepping out.',
                },
                {
                  step: '03',
                  title: 'Connect Directly or Order',
                  desc: 'Message shop owners on WhatsApp, book an in-store visit slot, or check out online.',
                },
              ].map((item) => (
                <li key={item.step} className="flex items-start gap-4">
                  <span className="font-mono text-sm font-bold text-gold-400 pt-0.5 tabular-nums">
                    {item.step}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-ivory-50">{item.title}</h3>
                    <p className="text-xs text-ivory-300/75 mt-1 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* For Shop Owners */}
          <div className="bg-obsidian-900 border border-ivory-100/10 rounded-sm p-6 sm:p-8 space-y-5">
            <p className="text-xs uppercase tracking-[0.18em] text-gold-400 font-semibold">
              For Local Business Owners
            </p>
            <ol className="space-y-4">
              {[
                {
                  step: '01',
                  title: 'Register Your Storefront Free',
                  desc: 'Submit your shop details, address, and storefront photo in under two minutes.',
                },
                {
                  step: '02',
                  title: 'Showcase Your Inventory',
                  desc: 'Publish products with pricing, availability status, offers, and store branding.',
                },
                {
                  step: '03',
                  title: 'Receive Direct Enquiries & Footfall',
                  desc: 'Respond directly to customer leads, WhatsApp clicks, and store visits with 0% commission.',
                },
              ].map((item) => (
                <li key={item.step} className="flex items-start gap-4">
                  <span className="font-mono text-sm font-bold text-gold-400 pt-0.5 tabular-nums">
                    {item.step}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-ivory-50">{item.title}</h3>
                    <p className="text-xs text-ivory-300/75 mt-1 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-obsidian-900 border border-ivory-100/10 rounded-sm p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold-400 font-semibold">
              Why LocalBiz Marketplace
            </p>
            <h2 className="text-2xl sm:text-3xl font-heading font-bold text-ivory-50">
              Built for Neighborhood Trust and Honest Pricing
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {[
                {
                  title: 'Verified Local Merchants',
                  desc: 'Every storefront is reviewed by our marketplace team before going live.',
                },
                {
                  title: 'Same-Day Store Pickup',
                  desc: 'Verify product quality in person or collect items the very same day.',
                },
                {
                  title: 'Direct Owner Communication',
                  desc: 'Ask about custom sizes, bulk pricing, or availability directly.',
                },
                {
                  title: 'Zero Commission Model',
                  desc: 'Keep 100% of value in your neighborhood without aggregator markups.',
                },
              ].map((b) => (
                <div key={b.title} className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-gold-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs sm:text-sm font-semibold text-ivory-50">{b.title}</h3>
                    <p className="text-xs text-ivory-300/75 mt-0.5 leading-relaxed">{b.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="aspect-[4/3] rounded-sm overflow-hidden border border-ivory-100/10 bg-obsidian-950">
              <ImageWithFallback
                src="https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=900&q=80"
                alt="Local boutique interior showcase"
                fallbackType="shop"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Customer Reviews */}
      {approvedReviews.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold-400 font-semibold">
              Community Feedback
            </p>
            <h2 className="text-2xl sm:text-3xl font-heading font-bold text-ivory-50 mt-1">
              Recent Shop Reviews
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {approvedReviews.map((review) => (
              <div
                key={review.id}
                className="p-5 rounded-sm bg-obsidian-900 border border-ivory-100/10 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <StarRating rating={review.rating} />
                    <span className="text-[11px] text-ivory-300/55 tabular-nums">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-ivory-200/85 leading-relaxed">
                    "{review.comment}"
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-ivory-100/10 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-ivory-50">{review.customerName}</p>
                    <p className="text-[11px] text-ivory-300/65">{review.shopName}</p>
                  </div>
                  {review.isDemo && (
                    <span className="text-[10px] uppercase tracking-wider text-ivory-300/50">
                      Sample Review
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Vendor Registration CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-obsidian-900 border border-gold-400/35 rounded-sm p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold-400 font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>For Shop Owners</span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-heading font-bold text-ivory-50">
              Own a Local Shop? Showcase Your Catalog Online for Free.
            </h2>
            <p className="text-sm text-ivory-300/80 leading-relaxed">
              Reach customers across your neighborhood, list unlimited products, and receive direct WhatsApp leads and enquiries with zero platform commission.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/vendor/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-sm bg-gold-500 hover:bg-gold-400 text-obsidian-950 font-semibold text-xs uppercase tracking-wider transition-colors"
            >
              <Store className="w-4 h-4" />
              <span>Register Your Shop</span>
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-sm bg-obsidian-950 border border-ivory-100/20 hover:border-gold-400/50 text-ivory-100 text-xs uppercase tracking-wider font-semibold transition-colors"
            >
              <span>Shop Owner Login</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
