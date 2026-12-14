import React, { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Store,
  MapPin,
  Search,
  Filter,
  Navigation,
  LayoutGrid,
  Map as MapIcon,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Shop } from '../types';
import { ShopCard } from '../components/marketplace/ShopCard';
import { NearbyShopMap } from '../components/marketplace/NearbyShopMap';
import { EmptyState } from '../components/common/EmptyState';
import { Button } from '../components/common/Button';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { calculateDistanceKm, filterAndSortShops } from '../utils/marketplaceHelpers';

const LOCATIONS = [
  'All Locations',
  'BTM Layout',
  'Indiranagar',
  'Koramangala',
  'Jayanagar',
  'MG Road',
  'HSR Layout',
];

export const ShopsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const {
    shops,
    products,
    categories,
    selectedLocation: storeLocation,
    setSelectedLocation: setStoreLocation,
    isLoadingData,
    addToast,
  } = useStore();

  const categoryOptions = useMemo(
    () => ['All Categories', ...categories.filter((c) => c.active).map((c) => c.name)],
    [categories]
  );

  const [searchQuery, setSearchQuery] = useState(
    () => searchParams.get('search') || ''
  );
  const [selectedCategory, setSelectedCategory] = useState(() => {
    const catParam = searchParams.get('category');
    if (catParam) {
      const match = categoryOptions.find((c) =>
        c.toLowerCase().includes(catParam.toLowerCase())
      );
      return match || 'All Categories';
    }
    return 'All Categories';
  });
  const [selectedLocation, setSelectedLocation] = useState(
    () => searchParams.get('location') || storeLocation || 'All Locations'
  );
  const [sortBy, setSortBy] = useState<'rating' | 'reviews' | 'name' | 'nearest'>('rating');
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    const locParam = searchParams.get('location');
    if (locParam) {
      setSelectedLocation(locParam);
    } else if (storeLocation) {
      setSelectedLocation(storeLocation);
    }
    const qParam = searchParams.get('search');
    if (qParam !== null) {
      setSearchQuery(qParam);
    }
  }, [searchParams, storeLocation]);

  const getDistanceKm = (shop: Shop): number | null => {
    if (
      !userCoords ||
      typeof shop.latitude !== 'number' ||
      typeof shop.longitude !== 'number'
    ) {
      return null;
    }
    return calculateDistanceKm(userCoords.lat, userCoords.lng, shop.latitude, shop.longitude);
  };

  const handleFindNearMe = () => {
    if (!navigator.geolocation) {
      addToast('Geolocation is not supported by your browser', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSelectedLocation('All Locations');
        setSortBy('nearest');
        setLocating(false);
        addToast('Sorted verified local shops by distance from your location', 'success');
      },
      () => {
        setUserCoords({ lat: 12.9279, lng: 77.6101 });
        setSelectedLocation('All Locations');
        setSortBy('nearest');
        setLocating(false);
        addToast('Location access unavailable — centered on South Bengaluru hub', 'info');
      },
      { timeout: 6000 }
    );
  };

  const filteredShops = useMemo(
    () =>
      filterAndSortShops(shops, {
        searchQuery,
        selectedCategory,
        selectedLocation,
        sortBy,
        userCoords,
      }),
    [shops, searchQuery, selectedCategory, selectedLocation, sortBy, userCoords]
  );

  const getShopProductCount = (shopId: string) =>
    products.filter((p) => p.shopId === shopId && p.active !== false).length;

  return (
    <div className="min-h-screen bg-[#0b0c10] text-ivory-100 pb-20">
      {/* Header Banner */}
      <section className="border-b border-ivory-100/10 bg-gradient-to-b from-[#121520] to-[#0b0c10] py-12 sm:py-16 px-4">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold-400 font-semibold">
              Verified Storefront Directory
            </p>
            <h1 className="font-heading text-3xl sm:text-4xl font-bold text-ivory-50">
              Explore Local Shops & Businesses
            </h1>
            <p className="text-sm text-ivory-300/80 leading-relaxed">
              Browse verified neighborhood boutiques, grocers, electronics hubs, bakeries, and home stores. Filter by locality or use the interactive map finder.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              isLoading={locating}
              leftIcon={<Navigation className="w-3.5 h-3.5" />}
              onClick={handleFindNearMe}
            >
              Find Shops Near Me
            </Button>
            <Link
              to="/vendor/register"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-gold-500 hover:bg-gold-400 text-obsidian-950 text-xs font-semibold uppercase tracking-wider transition-colors"
            >
              <Store className="w-3.5 h-3.5" />
              <span>List Your Shop</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Filter Toolbar */}
      <section className="sticky top-[65px] z-30 bg-obsidian-950/95 backdrop-blur-md border-b border-ivory-100/10 py-3.5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-gold-400/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search shop name, neighborhood, or pincode..."
                className="w-full pl-10 pr-16 py-2 bg-obsidian-900 border border-ivory-100/15 focus:border-gold-400 rounded-sm text-sm text-ivory-50 placeholder-ivory-300/40 outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-ivory-300/70 hover:text-gold-400 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Dropdowns + Grid/Map Switcher */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 bg-obsidian-900 border border-ivory-100/15 rounded-sm px-3 py-2 text-xs">
                <MapPin className="w-3.5 h-3.5 text-gold-400 shrink-0" />
                <select
                  value={selectedLocation}
                  onChange={(e) => {
                    setSelectedLocation(e.target.value);
                    setStoreLocation(e.target.value);
                  }}
                  aria-label="Filter by neighborhood"
                  className="bg-transparent text-ivory-100 outline-none cursor-pointer"
                >
                  {LOCATIONS.map((loc) => (
                    <option key={loc} value={loc} className="bg-obsidian-950 text-ivory-100">
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 bg-obsidian-900 border border-ivory-100/15 rounded-sm px-3 py-2 text-xs">
                <Filter className="w-3.5 h-3.5 text-gold-400 shrink-0" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="Sort shops"
                  className="bg-transparent text-ivory-100 outline-none cursor-pointer"
                >
                  <option value="rating" className="bg-obsidian-950">Top Rated</option>
                  <option value="reviews" className="bg-obsidian-950">Most Reviewed</option>
                  {userCoords && (
                    <option value="nearest" className="bg-obsidian-950">Nearest First</option>
                  )}
                  <option value="name" className="bg-obsidian-950">Alphabetical</option>
                </select>
              </div>

              <div className="flex items-center border border-ivory-100/15 rounded-sm overflow-hidden bg-obsidian-900">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs cursor-pointer transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-gold-500 text-obsidian-950 font-semibold'
                      : 'text-ivory-200 hover:text-gold-400'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('map')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs cursor-pointer transition-colors ${
                    viewMode === 'map'
                      ? 'bg-gold-500 text-obsidian-950 font-semibold'
                      : 'text-ivory-200 hover:text-gold-400'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>Map</span>
                </button>
              </div>
            </div>
          </div>

          {/* Category Filter Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {categoryOptions.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-sm text-xs whitespace-nowrap border transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-gold-500 text-obsidian-950 border-gold-400 font-semibold'
                    : 'bg-obsidian-900 text-ivory-200 border-ivory-100/10 hover:border-gold-400/40'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        <div className="flex items-center justify-between text-xs text-ivory-300/75 tabular-nums">
          <span>
            Showing <strong className="text-ivory-50">{filteredShops.length}</strong> approved{' '}
            {filteredShops.length === 1 ? 'shop' : 'shops'}
            {selectedLocation !== 'All Locations' ? ` in ${selectedLocation}` : ''}
          </span>
          {userCoords && (
            <span className="text-emerald-400">Distance indicator active</span>
          )}
        </div>

        {isLoadingData && filteredShops.length === 0 ? (
          <LoadingSkeleton count={6} />
        ) : filteredShops.length === 0 ? (
          <EmptyState
            icon={<Store className="w-5 h-5" />}
            title="No Shops Match Your Filter"
            description="Try clearing your search keyword or switching neighborhood and category filters."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearchQuery('');
              setSelectedCategory('All Categories');
              setSelectedLocation('All Locations');
            }}
          />
        ) : (
          <>
            {viewMode === 'map' && (
              <NearbyShopMap
                shops={filteredShops}
                userCoords={userCoords}
                getDistanceKm={getDistanceKm}
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredShops.map((shop) => (
                <ShopCard
                  key={shop.shopId}
                  shop={shop}
                  productCount={getShopProductCount(shop.shopId)}
                  distanceKm={getDistanceKm(shop)}
                />
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
};
