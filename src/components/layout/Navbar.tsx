import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  Phone,
  ShieldCheck,
  MapPin,
  ShoppingBag,
  Heart,
  User,
  Truck,
  Store,
  ChevronDown,
  Navigation,
  Bell,
  Clock,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSelector } from '../common/LanguageSelector';

const AVAILABLE_LOCATIONS = [
  'All Locations',
  'BTM Layout',
  'Indiranagar',
  'Koramangala',
  'Jayanagar',
  'HSR Layout',
  'Whitefield',
  'MG Road',
];

export const Navbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const locationMenuRef = useRef<HTMLDivElement | null>(null);
  const notifMenuRef = useRef<HTMLDivElement | null>(null);
  const location = useLocation();
  const {
    settings,
    adminUser,
    cartCount,
    wishlist,
    favoriteShops,
    userProfile,
    currentVendorShop,
    selectedLocation,
    setSelectedLocation,
    vendorApplications,
    enquiries,
    reports,
    addToast,
  } = useStore();
  const { t } = useLanguage();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (locationMenuRef.current && !locationMenuRef.current.contains(target)) {
        setIsLocationOpen(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(target)) {
        setIsNotifOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsLocationOpen(false);
        setIsNotifOpen(false);
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    setIsOpen(false);
    setIsLocationOpen(false);
    setIsNotifOpen(false);
  }, [location.pathname]);

  const savedWishlistTotal = (wishlist?.length || 0) + (favoriteShops?.length || 0);

  // Role-aware notifications
  const pendingVendorAppsCount = vendorApplications.filter((a) => a.status === 'pending').length;
  const openReportsCount = reports.filter((r) => r.status === 'open').length;
  const vendorNewEnquiriesCount = currentVendorShop
    ? enquiries.filter((e) => e.shopId === currentVendorShop.shopId && e.status === 'new').length
    : 0;

  const notificationItems: Array<{ label: string; to: string }> = [];
  if (userProfile?.role === 'admin' || adminUser) {
    if (pendingVendorAppsCount > 0) {
      notificationItems.push({
        label: `${pendingVendorAppsCount} pending shop approval(s)`,
        to: '/admin',
      });
    }
    if (openReportsCount > 0) {
      notificationItems.push({
        label: `${openReportsCount} open moderation report(s)`,
        to: '/admin',
      });
    }
  }
  if (userProfile?.role === 'vendor' && vendorNewEnquiriesCount > 0) {
    notificationItems.push({
      label: `${vendorNewEnquiriesCount} unread customer enquiry(ies)`,
      to: '/vendor/dashboard',
    });
  }

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Local Shops', path: '/shops' },
    { name: 'Categories', path: '/categories' },
    { name: 'Products', path: '/collections' },
    { name: 'Book Visit', path: '/book' },
  ];

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      addToast('Geolocation is not supported by your browser', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => {
        setSelectedLocation('BTM Layout');
        setIsLocationOpen(false);
        addToast('Location set to BTM Layout, Bengaluru', 'success');
      },
      () => {
        setSelectedLocation('BTM Layout');
        setIsLocationOpen(false);
        addToast('Defaulted to BTM Layout, Bengaluru', 'info');
      }
    );
  };

  return (
    <>
      {/* Top Utility Bar */}
      <div className="bg-[#07080b] border-b border-ivory-100/10 text-xs py-2 px-4 text-ivory-300/80 hidden md:block">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-5">
            <span className="text-[11px] uppercase tracking-[0.16em] text-gold-400 font-medium">
              Neighborhood Retail Discovery · Zero Commission
            </span>

            {/* Location Selector Dropdown */}
            <div ref={locationMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsLocationOpen(!isLocationOpen)}
                className="flex items-center gap-1.5 text-xs text-ivory-100 bg-obsidian-900 px-2.5 py-1 rounded-sm border border-ivory-100/15 hover:border-gold-400/50 transition-colors cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-gold-400" />
                <span className="max-w-[140px] truncate">{selectedLocation || 'All Locations'}</span>
                <ChevronDown className="w-3 h-3 text-ivory-300/60" />
              </button>

              {isLocationOpen && (
                <div className="absolute left-0 mt-2 w-60 bg-obsidian-900 border border-gold-400/25 rounded-sm shadow-2xl py-2 z-50 text-left">
                  <div className="px-3 py-1.5 border-b border-ivory-100/10 flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-ivory-300/70">
                      Select Neighborhood
                    </span>
                    <button
                      type="button"
                      onClick={handleUseMyLocation}
                      className="text-[11px] text-gold-400 hover:underline flex items-center gap-1 font-medium cursor-pointer"
                    >
                      <Navigation className="w-3 h-3" />
                      Detect
                    </button>
                  </div>
                  <div className="max-h-56 overflow-y-auto py-1">
                    {AVAILABLE_LOCATIONS.map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => {
                          setSelectedLocation(loc);
                          setIsLocationOpen(false);
                          addToast(`Marketplace filtered to ${loc}`, 'info');
                        }}
                        className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between hover:bg-obsidian-800 transition-colors cursor-pointer ${
                          selectedLocation === loc
                            ? 'text-gold-400 font-semibold bg-gold-500/10'
                            : 'text-ivory-200'
                        }`}
                      >
                        <span>{loc}</span>
                        {selectedLocation === loc && (
                          <span className="text-[10px] text-gold-400">Active</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <Link
              to="/recently-viewed"
              className="hover:text-gold-400 transition-colors flex items-center gap-1"
            >
              <Clock className="w-3.5 h-3.5 text-gold-400/80" />
              <span>Recently Viewed</span>
            </Link>
            <span className="text-ivory-100/15">|</span>
            <Link
              to="/track-order"
              className="flex items-center gap-1 hover:text-gold-400 transition-colors"
            >
              <Truck className="w-3.5 h-3.5 text-gold-400/80" />
              <span>{t('store.trackOrder', 'Track Order')}</span>
            </Link>
            <span className="text-ivory-100/15">|</span>
            <Link
              to="/contact"
              className="hover:text-gold-400 transition-colors"
            >
              Help & Contact
            </Link>
            <span className="text-ivory-100/15">|</span>
            <Link
              to={adminUser || userProfile?.role === 'admin' ? '/admin' : '/admin/login'}
              className="text-ivory-300/75 hover:text-gold-400 flex items-center gap-1 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{adminUser || userProfile?.role === 'admin' ? 'Admin Console' : 'Admin'}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header
        className={`sticky top-0 z-40 transition-all duration-200 ${
          scrolled
            ? 'bg-obsidian-950/95 backdrop-blur-md shadow-2xl py-3 border-b border-ivory-100/15'
            : 'bg-obsidian-950/90 backdrop-blur-sm py-3.5 border-b border-ivory-100/10'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            {/* Brand */}
            <Link to="/" className="group flex items-center gap-3 shrink-0">
              <div className="w-9 h-9 rounded-sm border border-gold-400/50 flex items-center justify-center bg-obsidian-900 group-hover:border-gold-400 transition-colors">
                <Store className="w-4 h-4 text-gold-400" />
              </div>
              <div>
                <span className="font-heading text-lg sm:text-xl font-bold tracking-[0.14em] text-ivory-50 group-hover:text-gold-400 transition-colors block">
                  LOCALBIZ
                </span>
                <span className="text-[9px] tracking-[0.2em] text-gold-400 uppercase block -mt-0.5 font-medium">
                  Digital Marketplace
                </span>
              </div>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center space-x-1" aria-label="Primary">
              {navLinks.map((link) => {
                const isActive = location.pathname === link.path;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`px-3 py-2 text-xs font-medium tracking-[0.14em] uppercase transition-colors relative group ${
                      isActive ? 'text-gold-400' : 'text-ivory-200 hover:text-ivory-50'
                    }`}
                  >
                    <span>{link.name}</span>
                    <span
                      className={`absolute bottom-0 left-3 right-3 h-[1.5px] bg-gold-400 transition-transform duration-200 ${
                        isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                      }`}
                    />
                  </Link>
                );
              })}

              {/* Role-Aware Vendor/Admin CTA */}
              {userProfile?.role === 'admin' || adminUser ? (
                <Link
                  to="/admin"
                  className="ml-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm text-[11px] font-semibold tracking-wider uppercase bg-gold-500 text-obsidian-950 hover:bg-gold-400 transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin Panel</span>
                </Link>
              ) : (
                <Link
                  to={
                    userProfile?.role === 'vendor' || currentVendorShop
                      ? '/vendor/dashboard'
                      : '/vendor/register'
                  }
                  className="ml-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm text-[11px] font-semibold tracking-wider uppercase bg-gold-500 text-obsidian-950 hover:bg-gold-400 transition-colors"
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>
                    {userProfile?.role === 'vendor' || currentVendorShop
                      ? 'Vendor Dashboard'
                      : 'Sell With Us'}
                  </span>
                </Link>
              )}
            </nav>

            {/* Right Action Controls */}
            <div className="flex items-center gap-2">
              {/* Single Desktop Language Selector */}
              <div className="hidden sm:block">
                <LanguageSelector variant="navbar" />
              </div>

              {/* Notifications Bell */}
              {notificationItems.length > 0 && (
                <div ref={notifMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setIsNotifOpen(!isNotifOpen)}
                    className="p-2 rounded-sm text-ivory-200 hover:text-gold-400 hover:bg-obsidian-900 transition-colors relative cursor-pointer"
                    aria-label="Notifications"
                  >
                    <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-gold-400" />
                  </button>
                  {isNotifOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-obsidian-900 border border-gold-400/25 rounded-sm shadow-2xl py-2 z-50">
                      <p className="px-3.5 py-1.5 text-[10px] uppercase tracking-wider text-ivory-300/70 border-b border-ivory-100/10">
                        Action Alerts
                      </p>
                      {notificationItems.map((n, i) => (
                        <Link
                          key={i}
                          to={n.to}
                          onClick={() => setIsNotifOpen(false)}
                          className="block px-3.5 py-2.5 text-xs text-ivory-100 hover:bg-obsidian-800 hover:text-gold-400 transition-colors"
                        >
                          {n.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Account */}
              <Link
                to={userProfile ? '/account' : '/login'}
                className="p-2 rounded-sm text-ivory-200 hover:text-gold-400 hover:bg-obsidian-900 transition-colors relative"
                title={userProfile ? `${userProfile.fullName} Dashboard` : 'Sign In'}
                aria-label="Account"
              >
                <User className="w-4 h-4 sm:w-5 sm:h-5" />
                {userProfile && (
                  <span className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400" />
                )}
              </Link>

              {/* Dedicated Wishlist Link */}
              <Link
                to="/wishlist"
                className="p-2 rounded-sm text-ivory-200 hover:text-red-400 hover:bg-obsidian-900 transition-colors relative"
                title="Saved Shops & Products"
                aria-label="Wishlist"
              >
                <Heart className="w-4 h-4 sm:w-5 sm:h-5" />
                {savedWishlistTotal > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-sm bg-red-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {savedWishlistTotal}
                  </span>
                )}
              </Link>

              {/* Shopping Cart */}
              <Link
                to="/cart"
                className="p-2 rounded-sm bg-obsidian-900 border border-ivory-100/15 text-ivory-100 hover:border-gold-400/50 hover:text-gold-400 transition-colors relative"
                title={t('nav.cart', 'Shopping Cart')}
                aria-label="Cart"
              >
                <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-4 px-1 rounded-sm bg-gold-500 text-obsidian-950 text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                )}
              </Link>

              {/* Mobile Hamburger */}
              <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="lg:hidden p-2 rounded-sm text-ivory-200 hover:text-gold-400 hover:bg-obsidian-900 cursor-pointer"
                aria-label="Toggle menu"
              >
                {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5 text-gold-400" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isOpen && (
          <div className="lg:hidden fixed inset-x-0 top-[65px] bottom-0 bg-obsidian-950/98 border-t border-ivory-100/10 overflow-y-auto z-50">
            <div className="px-5 py-5 space-y-2">
              {navLinks.map((link) => {
                const isActive = location.pathname === link.path;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`block px-4 py-3 rounded-sm text-xs font-semibold tracking-[0.16em] uppercase transition-colors ${
                      isActive
                        ? 'bg-gold-500/15 text-gold-400 border border-gold-400/30'
                        : 'text-ivory-200 hover:bg-obsidian-900'
                    }`}
                  >
                    {link.name}
                  </Link>
                );
              })}

              <div className="pt-2">
                <LanguageSelector variant="mobile" />
              </div>

              <div className="pt-4 border-t border-ivory-100/10 space-y-2">
                <Link
                  to="/wishlist"
                  className="flex items-center justify-between px-4 py-2.5 rounded-sm bg-obsidian-900 text-xs font-medium text-ivory-100"
                >
                  <span className="flex items-center gap-2">
                    <Heart className="w-4 h-4 text-red-400" />
                    <span>Saved Wishlist</span>
                  </span>
                  <span className="text-gold-400 tabular-nums">{savedWishlistTotal}</span>
                </Link>

                <Link
                  to="/recently-viewed"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-sm bg-obsidian-900 text-xs font-medium text-ivory-100"
                >
                  <Clock className="w-4 h-4 text-gold-400" />
                  <span>Recently Viewed</span>
                </Link>

                <Link
                  to={
                    userProfile?.role === 'vendor' || currentVendorShop
                      ? '/vendor/dashboard'
                      : '/vendor/register'
                  }
                  className="flex items-center gap-2 px-4 py-2.5 rounded-sm bg-gold-500 text-obsidian-950 text-xs font-semibold uppercase tracking-wider"
                >
                  <Store className="w-4 h-4" />
                  <span>
                    {userProfile?.role === 'vendor' || currentVendorShop
                      ? 'Vendor Dashboard'
                      : 'Register Local Shop'}
                  </span>
                </Link>

                <Link
                  to={userProfile ? '/account' : '/login'}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-sm bg-obsidian-900 text-xs font-medium text-ivory-100"
                >
                  <User className="w-4 h-4 text-gold-400" />
                  <span>{userProfile ? 'Customer Dashboard' : 'Sign In / Register'}</span>
                </Link>

                <Link
                  to={adminUser || userProfile?.role === 'admin' ? '/admin' : '/admin/login'}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-sm bg-obsidian-900 text-xs font-medium text-ivory-300"
                >
                  <ShieldCheck className="w-4 h-4 text-gold-400" />
                  <span>Admin Console</span>
                </Link>

                <a
                  href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                  className="flex items-center gap-2 px-4 py-2 text-xs text-ivory-300/80"
                >
                  <Phone className="w-3.5 h-3.5 text-gold-400" />
                  <span>Support: {settings.phone}</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
};
