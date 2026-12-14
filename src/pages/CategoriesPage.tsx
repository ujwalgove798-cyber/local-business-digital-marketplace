import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Layers } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CategoryCard } from '../components/marketplace/CategoryCard';
import { EmptyState } from '../components/common/EmptyState';

export const CategoriesPage: React.FC = () => {
  const navigate = useNavigate();
  const { categories, shops, products } = useStore();
  const [search, setSearch] = useState('');

  const approvedShops = useMemo(
    () => shops.filter((s) => s.status === 'approved' || !s.status),
    [shops]
  );

  const visibleCategories = useMemo(() => {
    const active = categories.filter((c) => c.active);
    if (!search.trim()) return active;
    const q = search.toLowerCase();
    return active.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    );
  }, [categories, search]);

  const getCounts = (catName: string) => {
    const lower = catName.toLowerCase();
    const token = lower.split(' ')[0];
    const shopCount = approvedShops.filter((s) => {
      const sCat = (s.category || '').toLowerCase();
      return sCat === lower || sCat.includes(token);
    }).length;
    const productCount = products.filter((p) => {
      const pCat = (p.category || '').toLowerCase();
      return p.active !== false && (pCat === lower || pCat.includes(token));
    }).length;
    return { shopCount, productCount };
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-ivory-100/10">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-gold-400 font-semibold flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            <span>Marketplace Directory</span>
          </p>
          <h1 className="text-3xl font-heading font-bold text-ivory-50 mt-1">
            All Business Categories
          </h1>
          <p className="text-sm text-ivory-300/75 mt-1">
            Select a category to browse matching local shops and real-time product listings.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-gold-400/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter categories..."
            className="w-full bg-obsidian-900 border border-ivory-100/15 focus:border-gold-400 pl-10 pr-4 py-2.5 text-sm text-ivory-50 placeholder-ivory-300/40 outline-none rounded-sm"
          />
        </div>
      </div>

      {visibleCategories.length === 0 ? (
        <EmptyState
          title="No Matching Categories"
          description="Try clearing your filter keyword to see all active marketplace categories."
          actionLabel="Show All Categories"
          onAction={() => setSearch('')}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleCategories.map((cat) => {
            const counts = getCounts(cat.name);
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
      )}
    </div>
  );
};
