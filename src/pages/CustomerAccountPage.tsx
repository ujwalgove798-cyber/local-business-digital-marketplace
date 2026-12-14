import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { CustomerAddress, MarketplaceReview } from '../types';
import {
  User,
  Package,
  Heart,
  MapPin,
  Calendar,
  LogOut,
  Plus,
  Trash2,
  Truck,
  ShoppingBag,
  Phone,
  Mail,
  Store,
  Clock,
  Star,
  Edit3,
  LayoutDashboard,
  Settings,
} from 'lucide-react';
import { DashboardSidebar, SidebarItem } from '../components/marketplace/DashboardSidebar';
import { ShopCard } from '../components/marketplace/ShopCard';
import { ProductCard } from '../components/product/ProductCard';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { StatusBadge } from '../components/common/StatusBadge';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { Modal } from '../components/common/Modal';
import { StarRating } from '../components/common/StarRating';
import { EmptyState } from '../components/common/EmptyState';
import { ImageWithFallback } from '../components/common/ImageWithFallback';
import {
  validateRequiredText,
  validateEmail,
  validatePhone,
  validatePincode,
  buildWhatsAppUrl,
} from '../utils/marketplaceHelpers';

type CustomerTab =
  | 'overview'
  | 'orders'
  | 'favoriteShops'
  | 'wishlist'
  | 'recent'
  | 'reviews'
  | 'addresses'
  | 'appointments'
  | 'settings';

export const CustomerAccountPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    currentUser,
    userProfile,
    updateUserProfile,
    logoutUser,
    logoutCustomer,
    customerAddresses,
    wishlist,
    favoriteShops,
    recentlyViewedShops,
    recentlyViewedProducts,
    clearRecentlyViewed,
    shops,
    orders,
    cancelOrder,
    products,
    reviews,
    updateReview,
    deleteReview,
    saveCustomerAddress,
    deleteCustomerAddress,
    appointments,
    settings,
    addToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<CustomerTab>('overview');

  const displayName = userProfile?.fullName || currentUser?.name || 'LocalBiz Shopper';
  const displayEmail = userProfile?.email || currentUser?.email || '';
  const displayPhone = userProfile?.phone || currentUser?.phone || '';

  // Profile Settings State
  const [profileForm, setProfileForm] = useState({
    fullName: displayName,
    email: displayEmail,
    phone: displayPhone,
  });

  // New Address State
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [newAddr, setNewAddr] = useState<Omit<CustomerAddress, 'id'>>({
    fullName: displayName,
    phone: displayPhone,
    email: displayEmail,
    houseNumber: '',
    street: '',
    landmark: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '560029',
    isDefault: false,
    deliveryInstructions: '',
  });

  // Validation errors
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [addrErrors, setAddrErrors] = useState<Record<string, string>>({});
  const [reviewError, setReviewError] = useState<string>('');

  // Confirm Dialogs
  const [confirmCancelOrderId, setConfirmCancelOrderId] = useState<string | null>(null);
  const [confirmDeleteReviewId, setConfirmDeleteReviewId] = useState<string | null>(null);
  const [confirmDeleteAddressId, setConfirmDeleteAddressId] = useState<string | null>(null);

  // Edit Review Modal
  const [editingReview, setEditingReview] = useState<MarketplaceReview | null>(null);
  const [editRating, setEditRating] = useState<number>(5);
  const [editComment, setEditComment] = useState<string>('');

  const userOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          (displayPhone && o.phone === displayPhone) ||
          (displayEmail && o.email === displayEmail) ||
          o.customerName === displayName
      ),
    [orders, displayPhone, displayEmail, displayName]
  );

  const userAppointments = useMemo(
    () =>
      appointments.filter(
        (a) =>
          (displayPhone && a.phone.includes(displayPhone)) ||
          a.customerName.toLowerCase() === displayName.toLowerCase()
      ),
    [appointments, displayPhone, displayName]
  );

  const wishlistProducts = useMemo(
    () => products.filter((p) => wishlist.includes(p.productId)),
    [products, wishlist]
  );

  const favShopsList = useMemo(
    () => shops.filter((s) => favoriteShops.includes(s.shopId)),
    [shops, favoriteShops]
  );

  const recentShopsList = useMemo(
    () =>
      recentlyViewedShops
        .map((id) => shops.find((s) => s.shopId === id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s)),
    [recentlyViewedShops, shops]
  );

  const recentProductsList = useMemo(
    () =>
      recentlyViewedProducts
        .map((id) => products.find((p) => p.productId === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [recentlyViewedProducts, products]
  );

  const myReviews = useMemo(
    () =>
      reviews.filter(
        (r) =>
          !r.isDemo ||
          (userProfile?.id && r.customerId === userProfile.id) ||
          r.customerName.toLowerCase() === displayName.toLowerCase()
      ),
    [reviews, userProfile, displayName]
  );

  const handleSaveNewAddress = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const nameCheck = validateRequiredText(newAddr.fullName, 'Full name', 2);
    if (!nameCheck.valid && nameCheck.error) errs.fullName = nameCheck.error;

    const phoneCheck = validatePhone(newAddr.phone);
    if (!phoneCheck.valid && phoneCheck.error) errs.phone = phoneCheck.error;

    const houseCheck = validateRequiredText(newAddr.houseNumber, 'Flat / House / Suite', 1);
    if (!houseCheck.valid && houseCheck.error) errs.houseNumber = houseCheck.error;

    const streetCheck = validateRequiredText(newAddr.street, 'Street & Area', 3);
    if (!streetCheck.valid && streetCheck.error) errs.street = streetCheck.error;

    const cityCheck = validateRequiredText(newAddr.city, 'City', 2);
    if (!cityCheck.valid && cityCheck.error) errs.city = cityCheck.error;

    const stateCheck = validateRequiredText(newAddr.state, 'State', 2);
    if (!stateCheck.valid && stateCheck.error) errs.state = stateCheck.error;

    const pinCheck = validatePincode(newAddr.pinCode, true);
    if (!pinCheck.valid && pinCheck.error) errs.pinCode = pinCheck.error;

    setAddrErrors(errs);
    if (Object.keys(errs).length > 0) {
      addToast('Please correct the highlighted address fields.', 'error');
      return;
    }

    const created: CustomerAddress = {
      ...newAddr,
      fullName: newAddr.fullName.trim(),
      phone: phoneCheck.cleaned,
      houseNumber: newAddr.houseNumber.trim(),
      street: newAddr.street.trim(),
      city: newAddr.city.trim(),
      state: newAddr.state.trim(),
      pinCode: newAddr.pinCode.trim(),
      id: `addr-${Date.now()}`,
    };
    saveCustomerAddress(created);
    setIsAddingAddress(false);
    setAddrErrors({});
    setNewAddr({
      fullName: displayName,
      phone: displayPhone,
      email: displayEmail,
      houseNumber: '',
      street: '',
      landmark: '',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560029',
      isDefault: false,
      deliveryInstructions: '',
    });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const nameCheck = validateRequiredText(profileForm.fullName, 'Full name', 2);
    if (!nameCheck.valid && nameCheck.error) errs.fullName = nameCheck.error;

    const emailCheck = validateEmail(profileForm.email);
    if (!emailCheck.valid && emailCheck.error) errs.email = emailCheck.error;

    if (profileForm.phone.trim()) {
      const phoneCheck = validatePhone(profileForm.phone);
      if (!phoneCheck.valid && phoneCheck.error) errs.phone = phoneCheck.error;
    }

    setProfileErrors(errs);
    if (Object.keys(errs).length > 0) {
      addToast('Please correct the highlighted profile fields.', 'error');
      return;
    }

    updateUserProfile({
      fullName: profileForm.fullName.trim(),
      email: profileForm.email.trim(),
      phone: profileForm.phone.trim(),
    });
  };

  const handleOpenEditReview = (rev: MarketplaceReview) => {
    setEditingReview(rev);
    setEditRating(rev.rating);
    setEditComment(rev.comment);
    setReviewError('');
  };

  const handleSaveEditedReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReview) return;
    const commentCheck = validateRequiredText(editComment, 'Review comment', 5);
    if (!commentCheck.valid) {
      setReviewError(commentCheck.error || 'Please enter a valid review.');
      return;
    }
    setReviewError('');
    updateReview(editingReview.id, editRating, editComment.trim());
    setEditingReview(null);
  };

  const handleSignOut = () => {
    logoutUser();
    logoutCustomer();
    navigate('/login');
  };

  const sidebarItems: SidebarItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'orders', label: 'My Orders', icon: <Package className="w-4 h-4" />, badge: userOrders.length },
    { id: 'favoriteShops', label: 'Favourite Shops', icon: <Store className="w-4 h-4" />, badge: favShopsList.length },
    { id: 'wishlist', label: 'Saved Products', icon: <Heart className="w-4 h-4" />, badge: wishlistProducts.length },
    {
      id: 'recent',
      label: 'Recently Viewed',
      icon: <Clock className="w-4 h-4" />,
      badge: recentShopsList.length + recentProductsList.length,
    },
    { id: 'reviews', label: 'My Reviews', icon: <Star className="w-4 h-4" />, badge: myReviews.length },
    { id: 'addresses', label: 'Saved Addresses', icon: <MapPin className="w-4 h-4" />, badge: customerAddresses.length },
    { id: 'appointments', label: 'Store Visits', icon: <Calendar className="w-4 h-4" />, badge: userAppointments.length },
    { id: 'settings', label: 'Account Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="p-6 sm:p-8 rounded-sm bg-obsidian-900 border border-ivory-100/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-sm bg-gold-500 text-obsidian-950 flex items-center justify-center font-heading text-2xl font-bold shrink-0">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-heading text-2xl font-bold text-ivory-50">{displayName}</h1>
              <StatusBadge label="Customer Account" tone="info" />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-ivory-300/75 mt-1">
              {displayPhone && (
                <span className="flex items-center gap-1.5 tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-gold-400" />
                  <span>{displayPhone}</span>
                </span>
              )}
              {displayEmail && (
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-gold-400" />
                  <span>{displayEmail}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/shops">
            <Button variant="secondary" size="sm" leftIcon={<Store className="w-3.5 h-3.5" />}>
              Explore Local Shops
            </Button>
          </Link>
          <Link to="/book">
            <Button variant="primary" size="sm" leftIcon={<Calendar className="w-3.5 h-3.5" />}>
              Book Store Visit
            </Button>
          </Link>
        </div>
      </div>

      {/* Main Sidebar + Content Grid */}
      <div className="flex flex-col lg:flex-row gap-8">
        <DashboardSidebar
          title="Customer Hub"
          subtitle={displayName}
          items={sidebarItems}
          activeId={activeTab}
          onSelect={(id) => setActiveTab(id as CustomerTab)}
          footerAction={
            <Button
              variant="ghost"
              size="xs"
              onClick={handleSignOut}
              leftIcon={<LogOut className="w-3.5 h-3.5" />}
              className="w-full justify-start text-red-400 hover:text-red-300"
            >
              Sign Out
            </Button>
          }
        />

        <main className="flex-1 min-w-0 space-y-6">
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="p-5 bg-obsidian-900 border border-ivory-100/10 hover:border-gold-400/35 rounded-sm text-left transition-colors cursor-pointer"
                >
                  <p className="text-[10px] uppercase tracking-[0.18em] text-ivory-300/70">Orders</p>
                  <p className="font-heading text-3xl font-bold text-gold-400 mt-1 tabular-nums">
                    {userOrders.length}
                  </p>
                  <p className="text-xs text-ivory-300/60 mt-1">Track shipments</p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('favoriteShops')}
                  className="p-5 bg-obsidian-900 border border-ivory-100/10 hover:border-gold-400/35 rounded-sm text-left transition-colors cursor-pointer"
                >
                  <p className="text-[10px] uppercase tracking-[0.18em] text-ivory-300/70">Favourite Shops</p>
                  <p className="font-heading text-3xl font-bold text-ivory-50 mt-1 tabular-nums">
                    {favShopsList.length}
                  </p>
                  <p className="text-xs text-ivory-300/60 mt-1">Saved stores</p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('wishlist')}
                  className="p-5 bg-obsidian-900 border border-ivory-100/10 hover:border-gold-400/35 rounded-sm text-left transition-colors cursor-pointer"
                >
                  <p className="text-[10px] uppercase tracking-[0.18em] text-ivory-300/70">Wishlist</p>
                  <p className="font-heading text-3xl font-bold text-ivory-50 mt-1 tabular-nums">
                    {wishlistProducts.length}
                  </p>
                  <p className="text-xs text-ivory-300/60 mt-1">Saved products</p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('appointments')}
                  className="p-5 bg-obsidian-900 border border-ivory-100/10 hover:border-gold-400/35 rounded-sm text-left transition-colors cursor-pointer"
                >
                  <p className="text-[10px] uppercase tracking-[0.18em] text-ivory-300/70">Store Visits</p>
                  <p className="font-heading text-3xl font-bold text-emerald-400 mt-1 tabular-nums">
                    {userAppointments.length}
                  </p>
                  <p className="text-xs text-ivory-300/60 mt-1">Scheduled slots</p>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-5 bg-obsidian-900 border border-ivory-100/10 rounded-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-sm uppercase tracking-wider text-ivory-50">
                      Recent Orders
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="text-xs text-gold-400 hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  {userOrders.length === 0 ? (
                    <p className="text-xs text-ivory-300/60 py-4">No orders placed yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {userOrders.slice(0, 3).map((ord) => (
                        <div
                          key={ord.orderId}
                          className="p-3 bg-obsidian-950 border border-ivory-100/10 rounded-sm flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <span className="font-mono text-gold-400 font-semibold">{ord.orderId}</span>
                            <p className="text-ivory-300/70 mt-0.5 tabular-nums">
                              {ord.items.length} items • ₹{ord.totalAmount.toLocaleString('en-IN')}
                            </p>
                          </div>
                          <StatusBadge label={ord.orderStatus} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-5 bg-obsidian-900 border border-ivory-100/10 rounded-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-sm uppercase tracking-wider text-ivory-50">
                      Upcoming Store Visits
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('appointments')}
                      className="text-xs text-gold-400 hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  {userAppointments.length === 0 ? (
                    <p className="text-xs text-ivory-300/60 py-4">No store appointments scheduled.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {userAppointments.slice(0, 3).map((app) => (
                        <div
                          key={app.bookingId}
                          className="p-3 bg-obsidian-950 border border-ivory-100/10 rounded-sm flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <span className="font-mono text-gold-400 font-semibold">{app.bookingId}</span>
                            <p className="text-ivory-300/70 mt-0.5 tabular-nums">
                              {app.appointmentDate} • {app.appointmentTime}
                            </p>
                          </div>
                          <StatusBadge label={app.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                  Order History ({userOrders.length})
                </h2>
              </div>

              {userOrders.length === 0 ? (
                <EmptyState
                  icon={<ShoppingBag className="w-6 h-6" />}
                  title="No Orders Yet"
                  description="Explore verified Bengaluru local shops and place your first order."
                  actionLabel="Browse Products"
                  onAction={() => navigate('/collections')}
                />
              ) : (
                <div className="space-y-4">
                  {userOrders.map((order) => {
                    const canCancel =
                      order.orderStatus === 'Order Placed' || order.orderStatus === 'Order Confirmed';

                    return (
                      <div
                        key={order.orderId}
                        className="p-5 sm:p-6 rounded-sm bg-obsidian-900 border border-ivory-100/10 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-ivory-100/10">
                          <div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-mono text-sm font-bold text-gold-400">
                                {order.orderId}
                              </span>
                              <StatusBadge label={order.orderStatus} />
                            </div>
                            <p className="text-xs text-ivory-300/70 mt-1 tabular-nums">
                              Placed on{' '}
                              {new Date(order.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}{' '}
                              • Payment: {order.paymentMethod} ({order.paymentStatus})
                            </p>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <Link to={`/track-order?id=${order.orderId}`}>
                              <Button variant="secondary" size="xs" leftIcon={<Truck className="w-3.5 h-3.5" />}>
                                Track Parcel
                              </Button>
                            </Link>
                            {canCancel && (
                              <Button
                                variant="danger"
                                size="xs"
                                onClick={() => setConfirmCancelOrderId(order.orderId)}
                              >
                                Cancel
                              </Button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {order.items.map((it, idx) => (
                            <div
                              key={idx}
                              className="flex items-center gap-3 p-3 rounded-sm bg-obsidian-950 border border-ivory-100/10"
                            >
                              <div className="w-12 h-14 rounded-sm overflow-hidden shrink-0 bg-obsidian-900">
                                <ImageWithFallback
                                  src={it.imageUrl}
                                  alt={it.productName}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="flex-1 min-w-0 text-xs">
                                <p className="font-medium text-ivory-50 truncate">{it.productName}</p>
                                <p className="text-[11px] text-ivory-300/70">
                                  {it.size} • {it.color} • Qty {it.quantity}
                                </p>
                                <p className="font-semibold text-gold-400 mt-0.5 tabular-nums">
                                  ₹{(it.price * it.quantity).toLocaleString('en-IN')}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-ivory-100/10 text-xs text-ivory-300/75">
                          <span>
                            Delivery to:{' '}
                            <strong className="text-ivory-100">{order.shippingAddress.fullName}</strong>,{' '}
                            {order.shippingAddress.city} - {order.shippingAddress.pinCode}
                          </span>
                          <span className="font-heading text-sm text-ivory-50 tabular-nums">
                            Total:{' '}
                            <strong className="text-gold-400">
                              ₹{order.totalAmount.toLocaleString('en-IN')}
                            </strong>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* FAVOURITE SHOPS TAB */}
          {activeTab === 'favoriteShops' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                  Favourite Local Shops ({favShopsList.length})
                </h2>
                <Link to="/shops">
                  <Button variant="outline" size="xs">Browse All Shops</Button>
                </Link>
              </div>

              {favShopsList.length === 0 ? (
                <EmptyState
                  icon={<Store className="w-6 h-6" />}
                  title="No Favourite Shops Saved"
                  description="Tap the heart icon on any local shop card to bookmark your go-to neighbourhood storefronts."
                  actionLabel="Discover Local Shops"
                  onAction={() => navigate('/shops')}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {favShopsList.map((shop) => (
                    <ShopCard
                      key={shop.shopId}
                      shop={shop}
                      productCount={products.filter((p) => p.shopId === shop.shopId && p.active).length}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* WISHLIST PRODUCTS TAB */}
          {activeTab === 'wishlist' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                  Saved Products ({wishlistProducts.length})
                </h2>
                <Link to="/collections">
                  <Button variant="outline" size="xs">Browse Catalog</Button>
                </Link>
              </div>

              {wishlistProducts.length === 0 ? (
                <EmptyState
                  icon={<Heart className="w-6 h-6" />}
                  title="No Saved Products Yet"
                  description="Save products while browsing to compare prices and add to your cart later."
                  actionLabel="Explore Products"
                  onAction={() => navigate('/collections')}
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {wishlistProducts.map((p) => (
                    <ProductCard key={p.productId} product={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* RECENTLY VIEWED TAB */}
          {activeTab === 'recent' && (
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                  Recently Viewed History
                </h2>
                {(recentShopsList.length > 0 || recentProductsList.length > 0) && (
                  <Button variant="ghost" size="xs" onClick={clearRecentlyViewed}>
                    Clear History
                  </Button>
                )}
              </div>

              {recentShopsList.length === 0 && recentProductsList.length === 0 ? (
                <EmptyState
                  icon={<Clock className="w-6 h-6" />}
                  title="No Browsing History Yet"
                  description="Shops and products you inspect across LocalBiz will appear here for quick access."
                  actionLabel="Explore Marketplace"
                  onAction={() => navigate('/shops')}
                />
              ) : (
                <>
                  {recentShopsList.length > 0 && (
                    <div className="space-y-4">
                      <h3 className="text-xs uppercase tracking-[0.2em] text-gold-400 font-semibold">
                        Recently Viewed Shops ({recentShopsList.length})
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {recentShopsList.map((shop) => (
                          <ShopCard
                            key={shop.shopId}
                            shop={shop}
                            productCount={products.filter((p) => p.shopId === shop.shopId && p.active).length}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {recentProductsList.length > 0 && (
                    <div className="space-y-4">
                      <h3 className="text-xs uppercase tracking-[0.2em] text-gold-400 font-semibold">
                        Recently Viewed Products ({recentProductsList.length})
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {recentProductsList.map((prod) => (
                          <ProductCard key={prod.productId} product={prod} />
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* MY REVIEWS TAB */}
          {activeTab === 'reviews' && (
            <div className="space-y-5">
              <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                Customer Reviews ({myReviews.length})
              </h2>

              {myReviews.length === 0 ? (
                <EmptyState
                  icon={<Star className="w-6 h-6" />}
                  title="No Reviews Submitted"
                  description="Visit any local shop storefront page to share feedback on service and product quality."
                  actionLabel="Browse Local Shops"
                  onAction={() => navigate('/shops')}
                />
              ) : (
                <div className="space-y-4">
                  {myReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-5 bg-obsidian-900 border border-ivory-100/10 rounded-sm flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <Link
                            to={`/shop/${rev.shopId}`}
                            className="font-heading text-base font-bold text-gold-400 hover:underline"
                          >
                            {rev.shopName}
                          </Link>
                          <StatusBadge
                            label={rev.isDemo ? 'Sample Review' : rev.status}
                            tone={rev.isDemo ? 'neutral' : undefined}
                          />
                        </div>
                        <StarRating rating={rev.rating} showNumeric />
                        <p className="text-sm text-ivory-200 leading-relaxed">"{rev.comment}"</p>
                        <p className="text-[11px] text-ivory-300/60 tabular-nums">
                          By {rev.customerName} • {new Date(rev.createdAt).toLocaleDateString('en-IN')}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="secondary"
                          size="xs"
                          leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                          onClick={() => handleOpenEditReview(rev)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="danger"
                          size="xs"
                          leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                          onClick={() => setConfirmDeleteReviewId(rev.id)}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SAVED ADDRESSES TAB */}
          {activeTab === 'addresses' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                  Saved Delivery Addresses ({customerAddresses.length})
                </h2>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="w-4 h-4" />}
                  onClick={() => setIsAddingAddress(!isAddingAddress)}
                >
                  {isAddingAddress ? 'Cancel' : 'Add Address'}
                </Button>
              </div>

              {isAddingAddress && (
                <form
                  noValidate
                  onSubmit={handleSaveNewAddress}
                  className="p-6 rounded-sm bg-obsidian-900 border border-gold-400/35 space-y-4"
                >
                  <h3 className="font-heading text-sm font-bold text-gold-400 uppercase tracking-wider">
                    New Delivery Address
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Input
                      label="Full Name *"
                      required
                      error={addrErrors.fullName}
                      value={newAddr.fullName}
                      onChange={(e) => {
                        setNewAddr({ ...newAddr, fullName: e.target.value });
                        if (addrErrors.fullName) setAddrErrors((p) => ({ ...p, fullName: '' }));
                      }}
                    />
                    <Input
                      label="Mobile Number *"
                      type="tel"
                      required
                      error={addrErrors.phone}
                      value={newAddr.phone}
                      onChange={(e) => {
                        setNewAddr({ ...newAddr, phone: e.target.value });
                        if (addrErrors.phone) setAddrErrors((p) => ({ ...p, phone: '' }));
                      }}
                    />
                    <Input
                      label="Flat / House / Suite *"
                      required
                      error={addrErrors.houseNumber}
                      value={newAddr.houseNumber}
                      onChange={(e) => {
                        setNewAddr({ ...newAddr, houseNumber: e.target.value });
                        if (addrErrors.houseNumber) setAddrErrors((p) => ({ ...p, houseNumber: '' }));
                      }}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Street & Area *"
                      required
                      error={addrErrors.street}
                      value={newAddr.street}
                      onChange={(e) => {
                        setNewAddr({ ...newAddr, street: e.target.value });
                        if (addrErrors.street) setAddrErrors((p) => ({ ...p, street: '' }));
                      }}
                      placeholder="e.g. 4th Cross, 9th Main, BTM 1st Stage"
                    />
                    <Input
                      label="Landmark"
                      value={newAddr.landmark || ''}
                      onChange={(e) => setNewAddr({ ...newAddr, landmark: e.target.value })}
                      placeholder="Optional"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Input
                      label="City *"
                      required
                      error={addrErrors.city}
                      value={newAddr.city}
                      onChange={(e) => {
                        setNewAddr({ ...newAddr, city: e.target.value });
                        if (addrErrors.city) setAddrErrors((p) => ({ ...p, city: '' }));
                      }}
                    />
                    <Input
                      label="State *"
                      required
                      error={addrErrors.state}
                      value={newAddr.state}
                      onChange={(e) => {
                        setNewAddr({ ...newAddr, state: e.target.value });
                        if (addrErrors.state) setAddrErrors((p) => ({ ...p, state: '' }));
                      }}
                    />
                    <Input
                      label="PIN Code *"
                      required
                      error={addrErrors.pinCode}
                      value={newAddr.pinCode}
                      onChange={(e) => {
                        setNewAddr({ ...newAddr, pinCode: e.target.value });
                        if (addrErrors.pinCode) setAddrErrors((p) => ({ ...p, pinCode: '' }));
                      }}
                    />
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setIsAddingAddress(false);
                        setAddrErrors({});
                      }}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" variant="primary" size="sm">
                      Save Address
                    </Button>
                  </div>
                </form>
              )}

              {customerAddresses.length === 0 ? (
                <EmptyState
                  icon={<MapPin className="w-6 h-6" />}
                  title="No Saved Addresses"
                  description="Add a Bengaluru or home address for faster checkout."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {customerAddresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="p-5 rounded-sm bg-obsidian-900 border border-ivory-100/10 flex flex-col justify-between space-y-3"
                    >
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-ivory-50">{addr.fullName}</span>
                          {addr.isDefault && <StatusBadge label="Default" tone="info" />}
                        </div>
                        <p className="text-ivory-300/80">
                          {addr.houseNumber}, {addr.street}
                        </p>
                        {addr.landmark && <p className="text-ivory-300/60">Near {addr.landmark}</p>}
                        <p className="text-ivory-300/80">
                          {addr.city}, {addr.state} - {addr.pinCode}
                        </p>
                        <p className="text-gold-400 pt-1 tabular-nums">Phone: {addr.phone}</p>
                      </div>

                      <div className="flex justify-end pt-2 border-t border-ivory-100/10">
                        <Button
                          variant="ghost"
                          size="xs"
                          leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                          onClick={() => setConfirmDeleteAddressId(addr.id)}
                          className="text-red-400 hover:text-red-300"
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STORE VISITS / APPOINTMENTS TAB (PRESERVED) */}
          {activeTab === 'appointments' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                  In-Store Appointments ({userAppointments.length})
                </h2>
                <Link to="/book">
                  <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
                    Book Slot
                  </Button>
                </Link>
              </div>

              {userAppointments.length === 0 ? (
                <EmptyState
                  icon={<Calendar className="w-6 h-6" />}
                  title="No Appointments Scheduled"
                  description="Schedule a dedicated in-store fitting or personal shopping visit at our BTM 1st Stage store."
                  actionLabel="Reserve Free Slot"
                  onAction={() => navigate('/book')}
                />
              ) : (
                <div className="space-y-4">
                  {userAppointments.map((app) => (
                    <div
                      key={app.bookingId}
                      className="p-5 rounded-sm bg-obsidian-900 border border-ivory-100/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-sm font-bold text-gold-400">
                            {app.bookingId}
                          </span>
                          <StatusBadge label={app.status} />
                        </div>
                        <p className="text-xs text-ivory-100 font-medium">
                          {app.shoppingCategory} • {app.visitorCount}{' '}
                          {app.visitorCount === 1 ? 'Guest' : 'Guests'}
                        </p>
                        <p className="text-xs text-ivory-300/70 tabular-nums">
                          {app.appointmentDate} at {app.appointmentTime}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link to={`/confirmation/${app.bookingId}`}>
                          <Button variant="secondary" size="xs">View Slip</Button>
                        </Link>
                        <a
                          href={buildWhatsAppUrl(
                            settings.whatsapp,
                            `Hello, regarding my store appointment ${app.bookingId} scheduled on ${app.appointmentDate} at ${app.appointmentTime}.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button variant="outline" size="xs">WhatsApp</Button>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PROFILE & SETTINGS TAB */}
          {activeTab === 'settings' && (
            <div className="bg-obsidian-900 border border-ivory-100/10 rounded-sm p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                  Profile &amp; Account Settings
                </h2>
                <p className="text-xs text-ivory-300/70 mt-1">
                  Keep your contact details updated for order tracking, appointments, and shop enquiries.
                </p>
              </div>

              <form noValidate onSubmit={handleSaveProfile} className="space-y-4 max-w-xl">
                <Input
                  label="Full Name *"
                  required
                  error={profileErrors.fullName}
                  leftIcon={<User className="w-4 h-4" />}
                  value={profileForm.fullName}
                  onChange={(e) => {
                    setProfileForm({ ...profileForm, fullName: e.target.value });
                    if (profileErrors.fullName) setProfileErrors((p) => ({ ...p, fullName: '' }));
                  }}
                />
                <Input
                  label="Email Address *"
                  type="email"
                  required
                  error={profileErrors.email}
                  leftIcon={<Mail className="w-4 h-4" />}
                  value={profileForm.email}
                  onChange={(e) => {
                    setProfileForm({ ...profileForm, email: e.target.value });
                    if (profileErrors.email) setProfileErrors((p) => ({ ...p, email: '' }));
                  }}
                />
                <Input
                  label="Mobile Number"
                  type="tel"
                  error={profileErrors.phone}
                  leftIcon={<Phone className="w-4 h-4" />}
                  value={profileForm.phone}
                  onChange={(e) => {
                    setProfileForm({ ...profileForm, phone: e.target.value });
                    if (profileErrors.phone) setProfileErrors((p) => ({ ...p, phone: '' }));
                  }}
                />
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <Button type="submit" variant="primary" size="sm">
                    Save Changes
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    leftIcon={<LogOut className="w-3.5 h-3.5" />}
                    onClick={handleSignOut}
                  >
                    Sign Out
                  </Button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Confirm Order Cancel */}
      <ConfirmDialog
        isOpen={Boolean(confirmCancelOrderId)}
        onClose={() => setConfirmCancelOrderId(null)}
        onConfirm={() => {
          if (confirmCancelOrderId) {
            cancelOrder(confirmCancelOrderId, 'Cancelled by customer via Account Dashboard');
          }
        }}
        title="Cancel Order"
        description={`Are you sure you want to cancel order ${confirmCancelOrderId}? Reserved stock will be restored immediately.`}
        confirmLabel="Cancel Order"
      />

      {/* Confirm Delete Review */}
      <ConfirmDialog
        isOpen={Boolean(confirmDeleteReviewId)}
        onClose={() => setConfirmDeleteReviewId(null)}
        onConfirm={() => {
          if (confirmDeleteReviewId) deleteReview(confirmDeleteReviewId);
        }}
        title="Delete Review"
        description="Are you sure you want to permanently remove this review?"
        confirmLabel="Delete Review"
      />

      {/* Confirm Delete Address */}
      <ConfirmDialog
        isOpen={Boolean(confirmDeleteAddressId)}
        onClose={() => setConfirmDeleteAddressId(null)}
        onConfirm={() => {
          if (confirmDeleteAddressId) deleteCustomerAddress(confirmDeleteAddressId);
        }}
        title="Remove Saved Address"
        description="Delete this delivery address from your account?"
        confirmLabel="Delete Address"
      />

      {/* Edit Review Modal */}
      <Modal
        isOpen={Boolean(editingReview)}
        onClose={() => setEditingReview(null)}
        title="Edit Your Review"
        subtitle={editingReview?.shopName}
      >
        <form noValidate onSubmit={handleSaveEditedReview} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
              Rating
            </label>
            <StarRating rating={editRating} size="md" interactive onChange={setEditRating} />
          </div>
          <div className="space-y-1.5">
            <label className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
              Review Comment
            </label>
            <textarea
              rows={4}
              required
              value={editComment}
              onChange={(e) => {
                setEditComment(e.target.value);
                if (reviewError) setReviewError('');
              }}
              className={`w-full bg-obsidian-950 border ${
                reviewError ? 'border-red-500/70' : 'border-ivory-100/15 focus:border-gold-400'
              } rounded-sm px-3.5 py-2.5 text-sm text-ivory-50 outline-none`}
            />
            {reviewError && <p className="text-xs text-red-400">{reviewError}</p>}
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setEditingReview(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Update Review
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
