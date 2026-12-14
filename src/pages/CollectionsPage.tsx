import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductSize } from '../types';
import { ProductCard } from '../components/product/ProductCard';
import { EmptyState } from '../components/common/EmptyState';
import { Button } from '../components/common/Button';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { StrictGender, filterAndSortProducts } from '../utils/marketplaceHelpers';

export type PrimaryGender = StrictGender;

const PRICE_TIERS = [
  { id: 'all', label: 'All Budgets', min: 0, max: 100000 },
  { id: 'under-999', label: 'Under ₹999', min: 0, max: 999 },
  { id: '1k-3k', label: '₹1,000 – ₹2,999', min: 1000, max: 2999 },
  { id: '3k-6k', label: '₹3,000 – ₹5,999', min: 3000, max: 5999 },
  { id: '6k-10k', label: '₹6,000 – ₹9,999', min: 6000, max: 9999 },
  { id: '10k-plus', label: '₹10,000 & Above', min: 10000, max: 100000 },
];

const ALL_SIZES: ProductSize[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'];

export const CollectionsPage: React.FC = () => {
  const { products, categories, shops, isLoadingData, addToast } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedCategory, setSelectedCategory] = useState<string>(
    () => searchParams.get('category') || 'All Categories'
  );
  const [primaryGender, setPrimaryGender] = useState<PrimaryGender>(() => {
    const catParam = searchParams.get('cat') || '';
    if (catParam.toLowerCase().startsWith('men')) return 'Men';
    if (catParam.toLowerCase().startsWith('women')) return 'Women';
    if (catParam.toLowerCase().startsWith('kid')) return 'Kids';
    return 'All';
  });
  const [searchTerm, setSearchTerm] = useState(
    () => searchParams.get('search') || searchParams.get('q') || ''
  );
  const [selectedLocation, setSelectedLocation] = useState(
    () => searchParams.get('location') || 'All Locations'
  );
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available'>('all');
  const [selectedSizes, setSelectedSizes] = useState<ProductSize[]>([]);
  const [selectedPriceTierId, setSelectedPriceTierId] = useState<string>('all');
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(25000);
  const [sortBy, setSortBy] = useState<
    'featured' | 'price-asc' | 'price-desc' | 'rating' | 'popular'
  >('featured');
  const [showFilters, setShowFilters] = useState(true);

  useEffect(() => {
    const catParam = searchParams.get('category');
    const qParam = searchParams.get('search') || searchParams.get('q');
    const locParam = searchParams.get('location');
    if (catParam) setSelectedCategory(catParam);
    if (qParam !== null) setSearchTerm(qParam);
    if (locParam) setSelectedLocation(locParam);
  }, [searchParams]);

  const categoryTabs = useMemo(
    () => ['All Categories', ...categories.filter((c) => c.active).map((c) => c.name)],
    [categories]
  );

  const locations = useMemo(() => {
    const areas = new Set<string>(['All Locations']);
    shops.forEach((s) => {
      if (s.area) areas.add(s.area);
      else if (s.city) areas.add(s.city.split(',')[0].trim());
    });
    return Array.from(areas);
  }, [shops]);

  const handleToggleSize = (size: ProductSize) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const handlePriceTier = (tier: (typeof PRICE_TIERS)[number]) => {
    setSelectedPriceTierId(tier.id);
    setMinPrice(tier.min);
    setMaxPrice(tier.max);
  };

  const handleReset = () => {
    setSelectedCategory('All Categories');
    setPrimaryGender('All');
    setSearchTerm('');
    setSelectedLocation('All Locations');
    setAvailabilityFilter('all');
    setSelectedSizes([]);
    setSelectedPriceTierId('all');
    setMinPrice(0);
    setMaxPrice(25000);
    setSearchParams({});
    addToast('Filters cleared', 'info');
  };

  const filteredProducts = useMemo(
    () =>
      filterAndSortProducts(products, shops, {
        primaryGender,
        selectedCategory,
        availabilityFilter,
        selectedLocation,
        selectedSizes,
        minPrice,
        maxPrice,
        searchTerm,
        sortBy,
      }),
    [
      products,
      shops,
      primaryGender,
      selectedCategory,
      availabilityFilter,
      selectedLocation,
      selectedSizes,
      minPrice,
      maxPrice,
      searchTerm,
      sortBy,
    ]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-ivory-100/10">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-gold-400 font-semibold">
            Marketplace Product Directory
          </p>
          <h1 className="text-3xl font-heading font-bold text-ivory-50 mt-1">
            Explore Products & Collections
          </h1>
          <p className="text-sm text-ivory-300/75 mt-1">
            Filter across verified neighborhood stores by category, demographic, price tier, size, and availability.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<SlidersHorizontal className="w-3.5 h-3.5" />}
            onClick={() => setShowFilters(!showFilters)}
          >
            {showFilters ? 'Hide Filters' : 'Show Filters'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={handleReset}
          >
            Reset
          </Button>
        </div>
      </div>

      {/* Category Switcher Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {categoryTabs.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setSelectedCategory(cat);
              if (cat === "Men's Fashion") setPrimaryGender('Men');
              else if (cat === "Women's Fashion") setPrimaryGender('Women');
              else if (cat === "Kids' Fashion") setPrimaryGender('Kids');
              else setPrimaryGender('All');
            }}
            className={`px-3.5 py-2 rounded-sm text-xs whitespace-nowrap border transition-colors cursor-pointer ${
              selectedCategory === cat
                ? 'bg-gold-500 text-obsidian-950 border-gold-400 font-semibold'
                : 'bg-obsidian-900 text-ivory-200 border-ivory-100/10 hover:border-gold-400/40'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Strict Demographic Switcher + Search + Sort Row */}
      <div className="bg-obsidian-900 border border-ivory-100/10 rounded-sm p-4 space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          {/* Audience Switcher */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] uppercase tracking-wider text-ivory-300/70 mr-1">
              Audience:
            </span>
            {(['All', 'Men', 'Women', 'Kids'] as PrimaryGender[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setPrimaryGender(g)}
                className={`px-3 py-1.5 rounded-sm text-xs border transition-colors cursor-pointer ${
                  primaryGender === g
                    ? 'bg-gold-500/20 text-gold-400 border-gold-400 font-semibold'
                    : 'bg-obsidian-950 text-ivory-300 border-ivory-100/10 hover:border-gold-400/30'
                }`}
              >
                {g === 'All' ? 'All Items' : g}
              </button>
            ))}
          </div>

          {/* Search + Location + Availability + Sort */}
          <div className="flex flex-wrap items-center gap-2.5 flex-1 lg:justify-end">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-gold-400/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products or shops..."
                className="w-full pl-9 pr-3 py-2 bg-obsidian-950 border border-ivory-100/15 focus:border-gold-400 rounded-sm text-xs text-ivory-50 outline-none"
              />
            </div>

            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              aria-label="Filter by neighborhood"
              className="bg-obsidian-950 border border-ivory-100/15 rounded-sm px-3 py-2 text-xs text-ivory-100 outline-none cursor-pointer"
            >
              {locations.map((loc) => (
                <option key={loc} value={loc} className="bg-obsidian-950">
                  {loc}
                </option>
              ))}
            </select>

            <select
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value as 'all' | 'available')}
              aria-label="Filter by availability"
              className="bg-obsidian-950 border border-ivory-100/15 rounded-sm px-3 py-2 text-xs text-ivory-100 outline-none cursor-pointer"
            >
              <option value="all" className="bg-obsidian-950">All Stock Status</option>
              <option value="available" className="bg-obsidian-950">Available Now</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort products"
              className="bg-obsidian-950 border border-ivory-100/15 rounded-sm px-3 py-2 text-xs text-ivory-100 outline-none cursor-pointer"
            >
              <option value="featured" className="bg-obsidian-950">Featured</option>
              <option value="price-asc" className="bg-obsidian-950">Price: Low to High</option>
              <option value="price-desc" className="bg-obsidian-950">Price: High to Low</option>
              <option value="rating" className="bg-obsidian-950">Top Rated</option>
              <option value="popular" className="bg-obsidian-950">Most Viewed</option>
            </select>
          </div>
        </div>

        {/* Collapsible Price & Size Row */}
        {showFilters && (
          <div className="pt-4 border-t border-ivory-100/10 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="uppercase tracking-wider text-ivory-300/75 font-medium">
                  Price Tier
                </span>
                <span className="text-gold-400 font-semibold tabular-nums">
                  ₹{minPrice.toLocaleString('en-IN')} – ₹{maxPrice >= 100000 ? '25,000+' : maxPrice.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRICE_TIERS.map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => handlePriceTier(tier)}
                    className={`px-2.5 py-1 rounded-sm text-xs border transition-colors cursor-pointer ${
                      selectedPriceTierId === tier.id
                        ? 'bg-gold-500 text-obsidian-950 border-gold-400 font-semibold'
                        : 'bg-obsidian-950 text-ivory-200 border-ivory-100/10 hover:border-gold-400/40'
                    }`}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={500}
                max={25000}
                step={500}
                value={Math.min(25000, maxPrice)}
                onChange={(e) => {
                  setMaxPrice(Number(e.target.value));
                  setSelectedPriceTierId('custom');
                }}
                aria-label="Maximum price slider"
                className="w-full accent-[#d4af37] h-1.5 bg-obsidian-800 rounded-sm cursor-pointer"
              />
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="uppercase tracking-wider text-ivory-300/75 font-medium">
                  Size Filter (Apparel & Footwear)
                </span>
                {selectedSizes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedSizes([])}
                    className="text-red-400 hover:underline cursor-pointer"
                  >
                    Clear sizes
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {ALL_SIZES.map((sz) => {
                  const selected = selectedSizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => handleToggleSize(sz)}
                      className={`px-3 py-1.5 rounded-sm text-xs border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-gold-500 text-obsidian-950 border-gold-400 font-semibold'
                          : 'bg-obsidian-950 text-ivory-200 border-ivory-100/15 hover:border-gold-400/40'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-ivory-300/75 tabular-nums">
        <span>
          Showing <strong className="text-ivory-50">{filteredProducts.length}</strong> of{' '}
          {products.filter((p) => p.active !== false).length} active products
        </span>
      </div>

      {/* Products Grid */}
      {isLoadingData && filteredProducts.length === 0 ? (
        <LoadingSkeleton count={6} />
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" />}
          title="No Matching Products Found"
          description="Try widening your price tier, switching categories, or clearing active size filters."
          actionLabel="Reset All Filters"
          onAction={handleReset}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.productId} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};
