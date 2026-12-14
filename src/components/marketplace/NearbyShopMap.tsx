import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Navigation, ShieldCheck, ArrowRight, Star } from 'lucide-react';
import { Shop } from '../../types';
import { ImageWithFallback } from '../common/ImageWithFallback';

interface NearbyShopMapProps {
  shops: Shop[];
  userCoords: { lat: number; lng: number } | null;
  getDistanceKm: (shop: Shop) => number | null;
}

export const NearbyShopMap: React.FC<NearbyShopMapProps> = ({
  shops,
  userCoords,
  getDistanceKm,
}) => {
  const mappableShops = useMemo(
    () => shops.filter((s) => typeof s.latitude === 'number' && typeof s.longitude === 'number'),
    [shops]
  );

  const [selectedShopId, setSelectedShopId] = useState<string>(
    mappableShops[0]?.shopId || ''
  );

  const selectedShop = useMemo(
    () => mappableShops.find((s) => s.shopId === selectedShopId) || mappableShops[0],
    [mappableShops, selectedShopId]
  );

  // Project Bengaluru neighborhood coordinates cleanly onto a 100x100 grid
  const bounds = useMemo(() => {
    const lats = mappableShops.map((s) => s.latitude as number);
    const lngs = mappableShops.map((s) => s.longitude as number);
    if (userCoords) {
      lats.push(userCoords.lat);
      lngs.push(userCoords.lng);
    }
    const minLat = Math.min(...lats, 12.90);
    const maxLat = Math.max(...lats, 12.99);
    const minLng = Math.min(...lngs, 77.57);
    const maxLng = Math.max(...lngs, 77.66);
    return {
      minLat: minLat - 0.01,
      maxLat: maxLat + 0.01,
      minLng: minLng - 0.01,
      maxLng: maxLng + 0.01,
    };
  }, [mappableShops, userCoords]);

  const toPercent = (lat: number, lng: number) => {
    const x = ((lng - bounds.minLng) / Math.max(0.01, bounds.maxLng - bounds.minLng)) * 84 + 8;
    const y = 92 - ((lat - bounds.minLat) / Math.max(0.01, bounds.maxLat - bounds.minLat)) * 84;
    return { x: Math.max(6, Math.min(94, x)), y: Math.max(8, Math.min(92, y)) };
  };

  if (mappableShops.length === 0) {
    return null;
  }

  return (
    <div className="bg-obsidian-900 border border-ivory-100/10 rounded-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
      {/* Interactive Neighborhood Plot */}
      <div className="lg:col-span-8 relative min-h-[360px] sm:min-h-[420px] bg-[#0d1018] overflow-hidden border-b lg:border-b-0 lg:border-r border-ivory-100/10">
        {/* Subtle coordinate grid */}
        <svg className="absolute inset-0 w-full h-full opacity-20" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="mapGrid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#d4af37" strokeWidth="0.4" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#mapGrid)" />
        </svg>

        {/* Top legend */}
        <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 z-10 pointer-events-none">
          <div className="bg-obsidian-950/90 border border-ivory-100/15 px-3 py-1.5 rounded-sm text-[11px] text-ivory-200 flex items-center gap-2 pointer-events-auto">
            <MapPin className="w-3.5 h-3.5 text-gold-400" />
            <span>Interactive Neighborhood Shop Explorer · Click any pin</span>
          </div>
          {userCoords && (
            <div className="bg-emerald-500/15 border border-emerald-500/35 px-3 py-1.5 rounded-sm text-[11px] text-emerald-300 flex items-center gap-1.5">
              <Navigation className="w-3 h-3" />
              <span>Your Location Active</span>
            </div>
          )}
        </div>

        {/* User location marker */}
        {userCoords && (() => {
          const pos = toPercent(userCoords.lat, userCoords.lng);
          return (
            <div
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center"
              title="Your Approximate Location"
            >
              <div className="w-4 h-4 rounded-full bg-emerald-400 border-2 border-obsidian-950 shadow-lg" />
              <span className="mt-1 px-1.5 py-0.5 bg-obsidian-950/90 border border-emerald-400/40 text-[9px] uppercase tracking-wider text-emerald-300 rounded-sm whitespace-nowrap">
                You
              </span>
            </div>
          );
        })()}

        {/* Shop Pins */}
        {mappableShops.map((shop) => {
          const pos = toPercent(shop.latitude!, shop.longitude!);
          const isSelected = selectedShop?.shopId === shop.shopId;
          return (
            <button
              key={shop.shopId}
              type="button"
              onClick={() => setSelectedShopId(shop.shopId)}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 group cursor-pointer transition-transform ${
                isSelected ? 'scale-110 z-30' : 'hover:scale-105'
              }`}
              aria-label={`Select ${shop.shopName}`}
            >
              <div
                className={`px-2.5 py-1 rounded-sm border text-[10px] font-semibold flex items-center gap-1.5 shadow-lg whitespace-nowrap transition-colors ${
                  isSelected
                    ? 'bg-gold-500 text-obsidian-950 border-gold-300'
                    : 'bg-obsidian-950/95 text-ivory-100 border-gold-400/35 hover:border-gold-400'
                }`}
              >
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="max-w-[120px] truncate">{shop.shopName}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Shop Preview Drawer */}
      <div className="lg:col-span-4 p-5 flex flex-col justify-between bg-obsidian-950/60">
        {selectedShop && (
          <div>
            <div className="aspect-[16/9] rounded-sm overflow-hidden border border-ivory-100/10 mb-4 bg-obsidian-900">
              <ImageWithFallback
                src={selectedShop.coverImageUrl || selectedShop.logoUrl}
                alt={selectedShop.shopName}
                fallbackType="shop"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex items-start justify-between gap-2">
              <h3 className="font-heading text-base text-ivory-50 flex items-center gap-1.5">
                <span>{selectedShop.shopName}</span>
                {selectedShop.verified && (
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
              </h3>
              <span className="inline-flex items-center gap-1 text-xs text-gold-400 tabular-nums shrink-0">
                <Star className="w-3.5 h-3.5 fill-gold-400" />
                {selectedShop.rating.toFixed(1)}
              </span>
            </div>

            <p className="text-[11px] uppercase tracking-[0.16em] text-gold-400 mt-1">
              {selectedShop.category}
            </p>

            <p className="text-xs text-ivory-300/80 mt-3 leading-relaxed">
              {selectedShop.address}, {selectedShop.city}
            </p>

            {(() => {
              const dist = getDistanceKm(selectedShop);
              if (dist === null) return null;
              return (
                <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1.5 tabular-nums">
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{dist.toFixed(1)} km from your location</span>
                </p>
              );
            })()}
          </div>
        )}

        {selectedShop && (
          <div className="mt-5 pt-4 border-t border-ivory-100/10 flex items-center justify-between gap-3">
            <Link
              to={`/shop/${selectedShop.shopId}`}
              className="w-full inline-flex items-center justify-center gap-2 bg-gold-500 hover:bg-gold-400 text-obsidian-950 font-semibold text-xs uppercase tracking-wider py-2.5 px-4 rounded-sm transition-colors"
            >
              <span>Visit Storefront</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};
