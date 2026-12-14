import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { 
  StoreSettings, 
  Product, 
  GalleryItem, 
  Appointment, 
  AdminUser, 
  ShoppingCategory, 
  AppointmentStatus,
  CartItem,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Coupon,
  CustomerAddress,
  CustomerUser,
  ProductSize,
  Shop,
  VendorApplication,
  Enquiry,
  UserProfile,
  UserRole,
  MarketplaceReview,
  MarketplaceOffer,
  MarketplaceCategory,
  MarketplaceReport,
  ProductAvailability
} from '../types';
import { 
  INITIAL_SETTINGS, 
  INITIAL_PRODUCTS, 
  INITIAL_GALLERY, 
  INITIAL_APPOINTMENTS,
  INITIAL_COUPONS,
  INITIAL_ORDERS,
  INITIAL_SHOPS,
  INITIAL_VENDOR_APPLICATIONS,
  INITIAL_ENQUIRIES,
  INITIAL_USER_PROFILES,
  INITIAL_OFFERS,
  INITIAL_MARKETPLACE_REVIEWS,
  INITIAL_CATEGORIES,
  INITIAL_REPORTS
} from '../data/initialData';
import { generateBookingId } from '../utils/bookingUtils';
import { 
  supabase,
  fetchAppointmentsFromSupabase, 
  saveAppointmentToSupabase, 
  updateAppointmentInSupabase,
  fetchOrdersFromSupabase,
  saveOrderToSupabase,
  updateOrderInSupabase,
  fetchShopsFromSupabase,
  saveShopToSupabase,
  updateShopInSupabase,
  fetchVendorApplicationsFromSupabase,
  saveVendorApplicationToSupabase,
  updateVendorApplicationInSupabase,
  fetchEnquiriesFromSupabase,
  saveEnquiryToSupabase,
  updateEnquiryStatusInSupabase,
  fetchProductsFromSupabase,
  saveProductToSupabase,
  updateProductInSupabase,
  deleteProductFromSupabase,
  fetchCategoriesFromSupabase,
  saveCategoryToSupabase,
  deleteCategoryFromSupabase,
  fetchReviewsFromSupabase,
  saveReviewToSupabase,
  updateReviewInSupabase,
  deleteReviewFromSupabase,
  fetchOffersFromSupabase,
  saveOfferToSupabase,
  updateOfferInSupabase,
  deleteOfferFromSupabase,
  fetchProfilesFromSupabase,
  saveProfileToSupabase,
  syncFavouriteInSupabase,
  fetchFavouritesFromSupabase,
  fetchCouponsFromSupabase,
  saveCouponToSupabase,
  updateCouponInSupabase,
  deleteCouponFromSupabase,
  checkSupabaseStatus 
} from '../lib/supabase';

interface BookAppointmentPayload {
  customerName: string;
  phone: string;
  email?: string;
  visitorCount: number;
  shoppingCategory: ShoppingCategory;
  appointmentDate: string;
  appointmentTime: string;
  additionalRequirements?: string;
}

interface PlaceOrderPayload {
  customerName: string;
  phone: string;
  email: string;
  shippingAddress: CustomerAddress;
  paymentMethod: PaymentMethod;
  notes?: string;
}

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface StoreContextType {
  settings: StoreSettings;
  products: Product[];
  gallery: GalleryItem[];
  appointments: Appointment[];
  orders: Order[];
  coupons: Coupon[];
  cart: CartItem[];
  wishlist: string[];
  customerAddresses: CustomerAddress[];
  customerUser: CustomerUser | null;
  currentUser: CustomerUser | null;
  adminUser: AdminUser | null;
  toasts: ToastMessage[];
  appliedCoupon: Coupon | null;
  supabaseStatus: {
    connected: boolean;
    appointmentsTableExists: boolean;
    ordersTableExists: boolean;
    shopsTableExists?: boolean;
    productsTableExists?: boolean;
    vendorAppsTableExists?: boolean;
    enquiriesTableExists?: boolean;
    categoriesTableExists?: boolean;
    reviewsTableExists?: boolean;
    offersTableExists?: boolean;
    couponsTableExists?: boolean;
    favouritesTableExists?: boolean;
    error?: string;
  };
  isLoadingData: boolean;
  lastSyncError: string | null;

  // Cart actions
  addToCart: (product: Product, size: ProductSize, colorName: string, quantity?: number) => boolean;
  updateCartQuantity: (itemId: string, quantity: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  cartDiscount: number;
  cartDeliveryFee: number;
  cartTotal: number;

  // Coupon actions
  applyCoupon: (code: string) => { success: boolean; message: string };
  removeCoupon: () => void;
  addCoupon: (coupon: Omit<Coupon, 'id'>) => void;
  createCoupon: (coupon: Omit<Coupon, 'id'>) => void;
  toggleCouponActive: (couponId: string) => void;
  deleteCoupon: (couponId: string) => void;

  // Order actions
  placeOrder: (payload: PlaceOrderPayload) => Promise<Order>;
  updateOrderStatus: (
    orderId: string, 
    status: OrderStatus, 
    note?: string, 
    carrier?: string, 
    trackingNumber?: string
  ) => void;
  updatePaymentStatus: (orderId: string, status: PaymentStatus) => void;
  updateOrderPaymentStatus: (orderId: string, status: PaymentStatus) => void;
  cancelOrder: (orderId: string, reason?: string) => void;
  getOrderById: (orderId: string) => Order | undefined;

  // Wishlist actions
  toggleWishlist: (productId: string) => void;
  removeFromWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;

  // Address actions
  saveAddress: (address: Omit<CustomerAddress, 'id'>) => void;
  saveCustomerAddress: (address: CustomerAddress) => void;
  deleteAddress: (id: string) => void;
  deleteCustomerAddress: (id: string) => void;

  // Customer account actions
  loginCustomer: (name: string, phone: string, email: string) => void;
  logoutCustomer: () => void;

  // Toast notifications
  addToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  removeToast: (id: string) => void;

  // Existing Appointment actions (Preserved)
  bookAppointment: (payload: BookAppointmentPayload) => Promise<Appointment>;
  updateAppointmentStatus: (bookingId: string, status: AppointmentStatus, notes?: string) => void;
  rescheduleAppointment: (bookingId: string, newDate: string, newTime: string) => Promise<boolean>;
  getAppointmentById: (bookingId: string) => Appointment | undefined;

  // Admin & Store settings
  updateSettings: (newSettings: Partial<StoreSettings>) => void;
  addProduct: (product: Omit<Product, 'productId'>) => void;
  updateProduct: (product: Product) => void;
  updateProductStock: (productId: string, newStock: number) => void;
  deleteProduct: (productId: string) => void;
  toggleProductActive: (productId: string) => void;
  addGalleryItem: (item: Omit<GalleryItem, 'imageId' | 'createdAt'>) => void;
  deleteGalleryItem: (imageId: string) => void;
  loginAdmin: (email: string, pass: string) => Promise<boolean>;
  logoutAdmin: () => void;
  resetToDefaults: () => void;
  refreshFromSupabase: () => Promise<void>;

  // Marketplace Multi-Vendor State
  shops: Shop[];
  vendorApplications: VendorApplication[];
  enquiries: Enquiry[];
  userProfile: UserProfile | null;
  currentVendorShop: Shop | null;

  // Marketplace Auth & Profiles
  loginUser: (email: string, role?: UserRole, password?: string) => Promise<{ success: boolean; user?: UserProfile; message?: string }>;
  loginWithDemoRole: (role: UserRole, targetShopId?: string) => void;
  logoutUser: () => void;
  registerCustomer: (data: { fullName: string; email: string; phone: string; password?: string }) => Promise<{ success: boolean; message: string }>;
  updateUserProfile: (updates: Partial<UserProfile>) => void;

  // Vendor Application & Onboarding
  registerVendorApplication: (data: Omit<VendorApplication, 'applicationId' | 'status' | 'submittedAt'>) => Promise<{ success: boolean; applicationId: string; message: string }>;
  approveVendorApplication: (applicationId: string) => Promise<{ success: boolean; message: string }>;
  rejectVendorApplication: (applicationId: string, reason?: string) => Promise<{ success: boolean; message: string }>;

  // Shop Management
  updateShopDetails: (shopId: string, updates: Partial<Shop>) => Promise<{ success: boolean; message: string }>;
  toggleShopStatus: (shopId: string, status: 'approved' | 'suspended') => Promise<void>;
  toggleShopFeatured: (shopId: string) => Promise<void>;
  getShopById: (shopId: string) => Shop | undefined;
  getProductsByShop: (shopId: string) => Product[];

  // Vendor Product Management
  addVendorProduct: (productData: Omit<Product, 'productId'>) => Promise<{ success: boolean; product: Product }>;
  updateVendorProduct: (productId: string, updates: Partial<Product>) => Promise<{ success: boolean }>;
  deleteVendorProduct: (productId: string) => Promise<{ success: boolean }>;

  // Customer Enquiries & WhatsApp Leads
  submitEnquiry: (data: Omit<Enquiry, 'enquiryId' | 'status' | 'createdAt'>) => Promise<{ success: boolean; message: string }>;
  updateEnquiryStatus: (enquiryId: string, status: 'new' | 'contacted' | 'resolved') => Promise<void>;

  // Marketplace Offers & Promotions
  offers: MarketplaceOffer[];
  addOffer: (offer: Omit<MarketplaceOffer, 'id'>) => Promise<{ success: boolean; offer: MarketplaceOffer }>;
  deleteOffer: (offerId: string) => Promise<{ success: boolean }>;
  toggleOfferActive: (offerId: string) => Promise<void>;

  // Marketplace Customer Reviews & Ratings
  reviews: MarketplaceReview[];
  addReview: (review: Omit<MarketplaceReview, 'id' | 'createdAt' | 'status'>) => Promise<{ success: boolean; message: string }>;
  updateReview: (reviewId: string, rating: number, comment: string) => void;
  deleteReview: (reviewId: string) => void;
  moderateReview: (reviewId: string, status: 'approved' | 'pending' | 'flagged') => Promise<void>;

  // Location-Based Services
  selectedLocation: string;
  setSelectedLocation: (loc: string) => void;

  // Favorite Shops
  favoriteShops: string[];
  toggleFavoriteShop: (shopId: string) => void;
  isShopFavorited: (shopId: string) => boolean;

  // Recently Viewed & Analytics
  recentlyViewedShops: string[];
  recentlyViewedProducts: string[];
  recordShopView: (shopId: string) => void;
  recordProductView: (productId: string) => void;
  clearRecentlyViewed: () => void;
  trackShopWhatsAppClick: (shopId: string) => void;
  updateProductAvailability: (productId: string, availability: ProductAvailability) => void;

  // Categories CRUD
  categories: MarketplaceCategory[];
  addCategory: (cat: Omit<MarketplaceCategory, 'id' | 'createdAt' | 'slug'> & { slug?: string }) => void;
  updateCategory: (id: string, updates: Partial<MarketplaceCategory>) => void;
  deleteCategory: (id: string) => void;

  // Reports Moderation
  reports: MarketplaceReport[];
  submitReport: (report: Omit<MarketplaceReport, 'id' | 'createdAt' | 'status'>) => void;
  updateReportStatus: (reportId: string, status: MarketplaceReport['status'], adminNote?: string) => void;

  // Admin Users & Settings Management
  userProfiles: UserProfile[];
  toggleUserAccountStatus: (userId: string) => void;
  updateAdminProfile: (updates: { name?: string; email?: string }) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

const STORAGE_KEYS = {
  SETTINGS: 'fashtag_store_settings_v2',
  PRODUCTS: 'fashtag_products_v3',
  GALLERY: 'fashtag_gallery_v2',
  APPOINTMENTS: 'fashtag_appointments_v2',
  ORDERS: 'fashtag_orders_v2',
  COUPONS: 'fashtag_coupons_v2',
  CART: 'fashtag_cart_v2',
  WISHLIST: 'fashtag_wishlist_v2',
  ADDRESSES: 'fashtag_addresses_v2',
  CUSTOMER_USER: 'fashtag_customer_user_v2',
  ADMIN_SESSION: 'fashtag_admin_auth_v2',
  SHOPS: 'fashtag_shops_v2',
  VENDOR_APPLICATIONS: 'fashtag_vendor_applications_v2',
  ENQUIRIES: 'fashtag_enquiries_v2',
  USER_PROFILE: 'fashtag_user_profile_v2',
  USER_PROFILES_LIST: 'fashtag_user_profiles_list_v2',
  OFFERS: 'marketplace_offers_v1',
  REVIEWS: 'marketplace_reviews_v1',
  SELECTED_LOCATION: 'marketplace_selected_location_v1',
  FAVORITE_SHOPS: 'marketplace_favorite_shops_v1',
  RECENT_SHOPS: 'marketplace_recent_shops_v1',
  RECENT_PRODUCTS: 'marketplace_recent_products_v1',
  CATEGORIES: 'marketplace_categories_v1',
  REPORTS: 'marketplace_reports_v1',
};

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // 1. Settings
  const [settings, setSettings] = useState<StoreSettings>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.phone && parsed.phone.includes('91647')) {
          parsed.phone = '+91 97398 41266';
          parsed.whatsapp = '919739841266';
        }
        return { ...INITIAL_SETTINGS, ...parsed };
      }
      return INITIAL_SETTINGS;
    } catch {
      return INITIAL_SETTINGS;
    }
  });

  // 2. Products - Strict demographic synchronization
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
      if (stored) {
        const parsed: Product[] = JSON.parse(stored);
        const initialMap = new Map(INITIAL_PRODUCTS.map((p) => [p.productId, p]));
        const synced = parsed.map((p) => {
          const init = initialMap.get(p.productId);
          if (init) {
            return {
              ...p,
              gender: init.gender,
              category: init.category,
              subCategory: init.subCategory,
            };
          }
          return p;
        });
        const existingIds = new Set(synced.map((p) => p.productId));
        const missing = INITIAL_PRODUCTS.filter((p) => !existingIds.has(p.productId));
        const merged = [...synced, ...missing];
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(merged));
        return merged;
      }
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
      return INITIAL_PRODUCTS;
    } catch {
      return INITIAL_PRODUCTS;
    }
  });

  // 3. Gallery
  const [gallery, setGallery] = useState<GalleryItem[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.GALLERY);
      return stored ? JSON.parse(stored) : INITIAL_GALLERY;
    } catch {
      return INITIAL_GALLERY;
    }
  });

  // 4. Appointments (Existing)
  const [appointments, setAppointments] = useState<Appointment[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.APPOINTMENTS);
      return stored ? JSON.parse(stored) : INITIAL_APPOINTMENTS;
    } catch {
      return INITIAL_APPOINTMENTS;
    }
  });

  // 5. Orders (New)
  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.ORDERS);
      return stored ? JSON.parse(stored) : INITIAL_ORDERS;
    } catch {
      return INITIAL_ORDERS;
    }
  });

  // 6. Coupons (New)
  const [coupons, setCoupons] = useState<Coupon[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.COUPONS);
      return stored ? JSON.parse(stored) : INITIAL_COUPONS;
    } catch {
      return INITIAL_COUPONS;
    }
  });

  // 7. Cart (New)
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CART);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // 8. Wishlist (New)
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.WISHLIST);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // 9. Customer Addresses (New)
  const [customerAddresses, setCustomerAddresses] = useState<CustomerAddress[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.ADDRESSES);
      return stored ? JSON.parse(stored) : [
        {
          id: 'addr-default',
          fullName: 'Vikramaditya Hegde',
          phone: '+91 97398 41266',
          houseNumber: 'Villa 12, Sobha Morzaria',
          street: 'Bannerghatta Main Road, Near BTM 1st Stage',
          city: 'Bengaluru',
          state: 'Karnataka',
          pinCode: '560029',
          isDefault: true,
          deliveryInstructions: 'Leave with concierge if unavailable.',
        }
      ];
    } catch {
      return [];
    }
  });

  // 10. Customer User (New)
  const [customerUser, setCustomerUser] = useState<CustomerUser | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CUSTOMER_USER);
      return stored ? JSON.parse(stored) : {
        id: 'cust-demo-1',
        name: 'Vikramaditya Hegde',
        email: 'vikram.hegde@example.com',
        phone: '+91 97398 41266',
        addresses: [],
        wishlist: [],
      };
    } catch {
      return null;
    }
  });

  // 11. Admin User
  const [adminUser, setAdminUser] = useState<AdminUser | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.ADMIN_SESSION);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  // 12. Active Applied Coupon
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);

  // 13. Supabase Status & Loading
  const [supabaseStatus, setSupabaseStatus] = useState<StoreContextType['supabaseStatus']>({
    connected: false,
    appointmentsTableExists: false,
    ordersTableExists: false,
  });
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);

  // 14. Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // 15. Marketplace: Shops (merge initial coordinate/multi-sector updates cleanly)
  const [shops, setShops] = useState<Shop[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SHOPS);
      if (stored) {
        const parsed: Shop[] = JSON.parse(stored);
        const initialMap = new Map(INITIAL_SHOPS.map((s) => [s.shopId, s]));
        const synced = parsed.map((s) => {
          const init = initialMap.get(s.shopId);
          if (init) {
            return {
              ...init,
              ...s,
              latitude: s.latitude ?? init.latitude,
              longitude: s.longitude ?? init.longitude,
              area: s.area || init.area,
              pincode: s.pincode || init.pincode,
              viewsCount: s.viewsCount ?? init.viewsCount,
              whatsappClicks: s.whatsappClicks ?? init.whatsappClicks,
            };
          }
          return s;
        });
        const existingIds = new Set(synced.map((s) => s.shopId));
        const missing = INITIAL_SHOPS.filter((s) => !existingIds.has(s.shopId));
        return [...synced, ...missing];
      }
      return INITIAL_SHOPS;
    } catch {
      return INITIAL_SHOPS;
    }
  });

  // 16. Marketplace: Vendor Applications
  const [vendorApplications, setVendorApplications] = useState<VendorApplication[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.VENDOR_APPLICATIONS);
      return stored ? JSON.parse(stored) : INITIAL_VENDOR_APPLICATIONS;
    } catch {
      return INITIAL_VENDOR_APPLICATIONS;
    }
  });

  // 17. Marketplace: Enquiries
  const [enquiries, setEnquiries] = useState<Enquiry[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.ENQUIRIES);
      return stored ? JSON.parse(stored) : INITIAL_ENQUIRIES;
    } catch {
      return INITIAL_ENQUIRIES;
    }
  });

  // 18. Marketplace: User Profiles (Demo registry)
  const [userProfiles, setUserProfiles] = useState<UserProfile[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.USER_PROFILES_LIST);
      return stored ? JSON.parse(stored) : INITIAL_USER_PROFILES;
    } catch {
      return INITIAL_USER_PROFILES;
    }
  });

  // 19. Marketplace: Current Logged-in User
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.USER_PROFILE);
      if (stored) return JSON.parse(stored);
      // Default to customer Rahul Sharma
      return INITIAL_USER_PROFILES[0];
    } catch {
      return INITIAL_USER_PROFILES[0];
    }
  });

  // Derived current vendor shop
  const currentVendorShop = useMemo(() => {
    if (!userProfile) return null;
    if (userProfile.role === 'vendor') {
      return shops.find(
        (s) => s.vendorId === userProfile.id || s.shopId === userProfile.shopId
      ) || null;
    }
    return null;
  }, [userProfile, shops]);

  const addToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => removeToast(id), 5500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // 20. Marketplace: Offers & Promotions
  const [offers, setOffers] = useState<MarketplaceOffer[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.OFFERS);
      return stored ? JSON.parse(stored) : INITIAL_OFFERS;
    } catch {
      return INITIAL_OFFERS;
    }
  });

  // 21. Marketplace: Reviews & Ratings
  const [reviews, setReviews] = useState<MarketplaceReview[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.REVIEWS);
      return stored ? JSON.parse(stored) : INITIAL_MARKETPLACE_REVIEWS;
    } catch {
      return INITIAL_MARKETPLACE_REVIEWS;
    }
  });

  // 22. Location Filtering
  const [selectedLocation, setSelectedLocation] = useState<string>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SELECTED_LOCATION);
      return stored || 'All Locations';
    } catch {
      return 'All Locations';
    }
  });

  // 23. Favorite Shops
  const [favoriteShops, setFavoriteShops] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.FAVORITE_SHOPS);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // 24. Recently Viewed Shops & Products
  const [recentlyViewedShops, setRecentlyViewedShops] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.RECENT_SHOPS);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [recentlyViewedProducts, setRecentlyViewedProducts] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.RECENT_PRODUCTS);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // 25. Marketplace Categories
  const [categories, setCategories] = useState<MarketplaceCategory[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      return stored ? JSON.parse(stored) : INITIAL_CATEGORIES;
    } catch {
      return INITIAL_CATEGORIES;
    }
  });

  // 26. Marketplace Reports
  const [reports, setReports] = useState<MarketplaceReport[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.REPORTS);
      return stored ? JSON.parse(stored) : INITIAL_REPORTS;
    } catch {
      return INITIAL_REPORTS;
    }
  });

  // Synchronize state with LocalStorage
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings)); }, [settings]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products)); }, [products]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.GALLERY, JSON.stringify(gallery)); }, [gallery]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(appointments)); }, [appointments]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders)); }, [orders]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.COUPONS, JSON.stringify(coupons)); }, [coupons]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart)); }, [cart]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlist)); }, [wishlist]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.ADDRESSES, JSON.stringify(customerAddresses)); }, [customerAddresses]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.SHOPS, JSON.stringify(shops)); }, [shops]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.VENDOR_APPLICATIONS, JSON.stringify(vendorApplications)); }, [vendorApplications]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.ENQUIRIES, JSON.stringify(enquiries)); }, [enquiries]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.OFFERS, JSON.stringify(offers)); }, [offers]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(reviews)); }, [reviews]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.SELECTED_LOCATION, selectedLocation); }, [selectedLocation]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.FAVORITE_SHOPS, JSON.stringify(favoriteShops)); }, [favoriteShops]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.RECENT_SHOPS, JSON.stringify(recentlyViewedShops)); }, [recentlyViewedShops]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.RECENT_PRODUCTS, JSON.stringify(recentlyViewedProducts)); }, [recentlyViewedProducts]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories)); }, [categories]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(reports)); }, [reports]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.USER_PROFILES_LIST, JSON.stringify(userProfiles)); }, [userProfiles]);
  useEffect(() => {
    if (userProfile) localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(userProfile));
    else localStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
  }, [userProfile]);
  useEffect(() => {
    if (customerUser) localStorage.setItem(STORAGE_KEYS.CUSTOMER_USER, JSON.stringify(customerUser));
    else localStorage.removeItem(STORAGE_KEYS.CUSTOMER_USER);
  }, [customerUser]);
  useEffect(() => {
    if (adminUser) localStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, JSON.stringify(adminUser));
    else localStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
  }, [adminUser]);

  // Load Cloud Data from Supabase
  const refreshFromSupabase = useCallback(async () => {
    setIsLoadingData(true);
    setLastSyncError(null);
    try {
      const status = await checkSupabaseStatus();
      setSupabaseStatus(status);

      if (!status.connected) {
        if (status.error) setLastSyncError(status.error);
        return;
      }

      const tasks: Promise<void>[] = [];

      if (status.appointmentsTableExists) {
        tasks.push(
          fetchAppointmentsFromSupabase().then(({ data }) => {
            if (data && data.length > 0) {
              setAppointments((prevLocal) => {
                const map = new Map<string, Appointment>();
                prevLocal.forEach((a) => map.set(a.bookingId.toLowerCase(), a));
                data.forEach((a) => map.set(a.bookingId.toLowerCase(), a));
                return Array.from(map.values()).sort(
                  (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                );
              });
            }
          })
        );
      }

      if (status.ordersTableExists) {
        tasks.push(
          fetchOrdersFromSupabase().then(({ data }) => {
            if (data && data.length > 0) {
              setOrders((prevLocal) => {
                const map = new Map<string, Order>();
                prevLocal.forEach((o) => map.set(o.orderId.toLowerCase(), o));
                data.forEach((o) => map.set(o.orderId.toLowerCase(), o));
                return Array.from(map.values()).sort(
                  (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                );
              });
            }
          })
        );
      }

      if (status.shopsTableExists) {
        tasks.push(
          fetchShopsFromSupabase().then(({ data }) => {
            if (data && data.length > 0) {
              setShops((prevLocal) => {
                const map = new Map<string, Shop>();
                prevLocal.forEach((s) => map.set(s.shopId, s));
                data.forEach((s) => map.set(s.shopId, { ...map.get(s.shopId), ...s }));
                return Array.from(map.values());
              });
            }
          })
        );
      }

      if (status.vendorAppsTableExists) {
        tasks.push(
          fetchVendorApplicationsFromSupabase().then(({ data }) => {
            if (data && data.length > 0) {
              setVendorApplications((prevLocal) => {
                const map = new Map<string, VendorApplication>();
                prevLocal.forEach((a) => map.set(a.applicationId, a));
                data.forEach((a) => map.set(a.applicationId, a));
                return Array.from(map.values());
              });
            }
          })
        );
      }

      if (status.enquiriesTableExists) {
        tasks.push(
          fetchEnquiriesFromSupabase().then(({ data }) => {
            if (data && data.length > 0) {
              setEnquiries((prevLocal) => {
                const map = new Map<string, Enquiry>();
                prevLocal.forEach((e) => map.set(e.enquiryId, e));
                data.forEach((e) => map.set(e.enquiryId, e));
                return Array.from(map.values());
              });
            }
          })
        );
      }

      if (status.productsTableExists) {
        tasks.push(
          fetchProductsFromSupabase().then(({ data }) => {
            if (data && data.length > 0) {
              setProducts((prevLocal) => {
                const map = new Map<string, Product>();
                prevLocal.forEach((p) => map.set(p.productId, p));
                data.forEach((p) => map.set(p.productId, { ...map.get(p.productId), ...p }));
                return Array.from(map.values());
              });
            }
          })
        );
      }

      if (status.categoriesTableExists) {
        tasks.push(
          fetchCategoriesFromSupabase().then(({ data }) => {
            if (data && data.length > 0) {
              setCategories((prevLocal) => {
                const map = new Map<string, MarketplaceCategory>();
                prevLocal.forEach((c) => map.set(c.slug, c));
                data.forEach((c) => map.set(c.slug, { ...map.get(c.slug), ...c }));
                return Array.from(map.values());
              });
            }
          })
        );
      }

      if (status.reviewsTableExists) {
        tasks.push(
          fetchReviewsFromSupabase().then(({ data }) => {
            if (data && data.length > 0) {
              setReviews((prevLocal) => {
                const map = new Map<string, MarketplaceReview>();
                prevLocal.forEach((r) => map.set(r.id, r));
                data.forEach((r) => map.set(r.id, r));
                return Array.from(map.values());
              });
            }
          })
        );
      }

      if (status.offersTableExists) {
        tasks.push(
          fetchOffersFromSupabase().then(({ data }) => {
            if (data && data.length > 0) {
              setOffers((prevLocal) => {
                const map = new Map<string, MarketplaceOffer>();
                prevLocal.forEach((o) => map.set(o.id, o));
                data.forEach((o) => map.set(o.id, o));
                return Array.from(map.values());
              });
            }
          })
        );
      }

      if (status.couponsTableExists) {
        tasks.push(
          fetchCouponsFromSupabase().then(({ data }) => {
            if (data && data.length > 0) {
              setCoupons((prevLocal) => {
                const map = new Map<string, Coupon>();
                prevLocal.forEach((c) => map.set(c.code.toUpperCase(), c));
                data.forEach((c) => map.set(c.code.toUpperCase(), { ...map.get(c.code.toUpperCase()), ...c }));
                return Array.from(map.values());
              });
            }
          })
        );
      }

      tasks.push(
        fetchProfilesFromSupabase().then(({ data }) => {
          if (data && data.length > 0) {
            setUserProfiles((prevLocal) => {
              const map = new Map<string, UserProfile>();
              prevLocal.forEach((u) => map.set(u.email.toLowerCase(), u));
              data.forEach((u) => map.set(u.email.toLowerCase(), { ...map.get(u.email.toLowerCase()), ...u }));
              return Array.from(map.values());
            });
          }
        })
      );

      await Promise.all(tasks);
    } catch (err: any) {
      setLastSyncError(err?.message || 'Unable to sync with database.');
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    // Clean up any legacy client-side credential cache
    try {
      localStorage.removeItem('marketplace_credentials_v1');
    } catch {
      // ignore storage access issues
    }
    refreshFromSupabase();
  }, [refreshFromSupabase]);

  // Hydrate wishlist & favourite shops from Supabase when active user changes
  useEffect(() => {
    if (!userProfile?.id || !supabaseStatus.connected || !supabaseStatus.favouritesTableExists) return;
    fetchFavouritesFromSupabase(userProfile.id).then(({ shops: favShops, products: favProducts, error }) => {
      if (error) return;
      if (favShops.length > 0) {
        setFavoriteShops((prev) => Array.from(new Set([...favShops, ...prev])));
      }
      if (favProducts.length > 0) {
        setWishlist((prev) => Array.from(new Set([...favProducts, ...prev])));
      }
    });
  }, [userProfile?.id, supabaseStatus.connected, supabaseStatus.favouritesTableExists]);

  // Keep Supabase Auth session synchronized with active user profile
  useEffect(() => {
    let mounted = true;
    const syncAuthUser = (authUser: any) => {
      if (!mounted || !authUser?.email) return;
      const cleanEmail = String(authUser.email).toLowerCase();
      setUserProfiles((prev) => {
        const existing = prev.find((u) => u.email.toLowerCase() === cleanEmail);
        const meta = authUser.user_metadata || {};
        const resolvedRole: UserRole =
          existing?.role ||
          (meta.role === 'vendor' || meta.role === 'admin' ? meta.role : 'customer');
        const profile: UserProfile = existing || {
          id: authUser.id,
          email: cleanEmail,
          fullName: meta.full_name || meta.name || cleanEmail.split('@')[0],
          phone: meta.phone || '',
          role: resolvedRole,
          shopId: meta.shop_id || undefined,
          status: 'active',
          createdAt: authUser.created_at || new Date().toISOString(),
        };
        setUserProfile(profile);
        if (profile.role === 'admin') {
          setAdminUser({
            userId: profile.id,
            email: profile.email,
            name: profile.fullName,
            role: 'admin',
          });
        } else if (profile.role === 'customer') {
          setCustomerUser((curr) => ({
            id: profile.id,
            name: profile.fullName,
            email: profile.email,
            phone: profile.phone,
            addresses: curr?.addresses || [],
            wishlist: curr?.wishlist || [],
          }));
        }
        return existing ? prev : [profile, ...prev];
      });
    };

    supabase.auth.getSession().then(({ data }) => {
      if (data?.session?.user) {
        syncAuthUser(data.session.user);
      }
    }).catch(console.warn);

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (session?.user && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED')) {
        syncAuthUser(session.user);
      } else if (event === 'SIGNED_OUT') {
        setUserProfile(null);
        setAdminUser(null);
      }
    });

    return () => {
      mounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  // ==========================================
  // CART COMPUTATIONS & ACTIONS
  // ==========================================
  const cartCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  const cartSubtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [cart]);

  const cartDiscount = useMemo(() => {
    if (!appliedCoupon || cartSubtotal < appliedCoupon.minOrderAmount) return 0;
    if (appliedCoupon.type === 'percentage') {
      const calc = Math.round((cartSubtotal * appliedCoupon.value) / 100);
      return appliedCoupon.maxDiscount ? Math.min(calc, appliedCoupon.maxDiscount) : calc;
    }
    return Math.min(appliedCoupon.value, cartSubtotal);
  }, [cartSubtotal, appliedCoupon]);

  const cartDeliveryFee = useMemo(() => {
    if (cartSubtotal === 0) return 0;
    return cartSubtotal >= (settings.freeShippingThreshold || 1999) ? 0 : (settings.standardShippingFee || 99);
  }, [cartSubtotal, settings]);

  const cartTotal = useMemo(() => {
    if (cartSubtotal === 0) return 0;
    return Math.max(0, cartSubtotal - cartDiscount + cartDeliveryFee);
  }, [cartSubtotal, cartDiscount, cartDeliveryFee]);

  const addToCart = (product: Product, size: ProductSize, colorName: string, quantity = 1): boolean => {
    if (product.stock <= 0) {
      addToast(`"${product.productName}" is currently out of stock.`, 'error');
      return false;
    }

    const cartItemId = `${product.productId}-${size}-${colorName}`.toLowerCase().replace(/\s+/g, '-');
    const existing = cart.find((i) => i.id === cartItemId);
    const currentQty = existing ? existing.quantity : 0;
    const requestedTotal = currentQty + quantity;

    if (requestedTotal > product.stock) {
      addToast(`Cannot add more. Available stock for this size & color is ${product.stock}.`, 'error');
      return false;
    }

    if (existing) {
      setCart((prev) =>
        prev.map((item) =>
          item.id === cartItemId ? { ...item, quantity: requestedTotal } : item
        )
      );
    } else {
      const newItem: CartItem = {
        id: cartItemId,
        productId: product.productId,
        productName: product.productName,
        price: product.price,
        originalPrice: product.originalPrice,
        imageUrl: product.imageUrl,
        size,
        color: colorName,
        quantity,
        stock: product.stock,
      };
      setCart((prev) => [newItem, ...prev]);
    }

    addToast(`Added "${product.productName}" (${size}, ${colorName}) to cart`, 'success');
    return true;
  };

  const updateCartQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    const item = cart.find((i) => i.id === itemId);
    if (!item) return;

    if (quantity > item.stock) {
      addToast(`Only ${item.stock} item(s) available in stock.`, 'error');
      return;
    }

    setCart((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, quantity } : i))
    );
  };

  const removeFromCart = (itemId: string) => {
    const item = cart.find((i) => i.id === itemId);
    setCart((prev) => prev.filter((i) => i.id !== itemId));
    if (item) {
      addToast(`Removed "${item.productName}" from cart`, 'info');
    }
  };

  const clearCart = () => {
    setCart([]);
    setAppliedCoupon(null);
  };

  // ==========================================
  // COUPON ACTIONS
  // ==========================================
  const applyCoupon = (code: string): { success: boolean; message: string } => {
    const cleanCode = code.trim().toUpperCase();
    const found = coupons.find((c) => c.code === cleanCode && c.active);

    if (!found) {
      addToast(`Invalid coupon code: "${code}"`, 'error');
      return { success: false, message: 'Invalid or inactive promotional code.' };
    }

    const todayStr = new Date().toISOString().split('T')[0];
    if (found.expiryDate < todayStr) {
      addToast(`Coupon "${code}" has expired on ${found.expiryDate}.`, 'error');
      return { success: false, message: 'This coupon code has expired.' };
    }

    if (cartSubtotal < found.minOrderAmount) {
      const needed = found.minOrderAmount - cartSubtotal;
      addToast(`Minimum cart total of ₹${found.minOrderAmount.toLocaleString()} required. Add ₹${needed.toLocaleString()} more.`, 'error');
      return { success: false, message: `Minimum order of ₹${found.minOrderAmount} required.` };
    }

    setAppliedCoupon(found);
    addToast(`Coupon "${found.code}" applied! You save on this order.`, 'success');
    return { success: true, message: `Coupon applied successfully!` };
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    addToast('Coupon removed', 'info');
  };

  const addCoupon = (newCoupon: Omit<Coupon, 'id'>) => {
    const coupon: Coupon = {
      ...newCoupon,
      id: `coup-${Date.now().toString(36)}`,
      code: newCoupon.code.toUpperCase().trim(),
    };
    setCoupons((prev) => [coupon, ...prev]);
    saveCouponToSupabase(coupon).then(({ success }) => {
      addToast(
        success
          ? `Coupon "${coupon.code}" saved to Supabase`
          : `Coupon "${coupon.code}" created locally`,
        'success'
      );
    });
  };

  const toggleCouponActive = (couponId: string) => {
    const target = coupons.find((c) => c.id === couponId);
    const nextActive = target ? !target.active : true;
    setCoupons((prev) =>
      prev.map((c) => (c.id === couponId ? { ...c, active: nextActive } : c))
    );
    if (target?.code) {
      updateCouponInSupabase(target.code, nextActive).catch(console.warn);
    }
  };

  const deleteCoupon = (couponId: string) => {
    const target = coupons.find((c) => c.id === couponId);
    setCoupons((prev) => prev.filter((c) => c.id !== couponId));
    if (target?.code) {
      deleteCouponFromSupabase(target.code).catch(console.warn);
    }
    addToast('Coupon deleted', 'info');
  };

  // ==========================================
  // ORDER ACTIONS & INVENTORY UPDATES
  // ==========================================
  const placeOrder = async (payload: PlaceOrderPayload): Promise<Order> => {
    if (cart.length === 0) {
      throw new Error('Your cart is empty.');
    }

    // Verify stock availability
    for (const item of cart) {
      const prod = products.find((p) => p.productId === item.productId);
      if (!prod || prod.stock < item.quantity) {
        throw new Error(`Insufficient stock for "${item.productName}". Available: ${prod ? prod.stock : 0}`);
      }
    }

    const orderNumber = Math.floor(10000 + Math.random() * 90000);
    const orderId = `FT-ORD-${orderNumber}`;
    const now = new Date();

    // Estimated delivery: 3 days for standard
    const deliveryDate = new Date(now.getTime() + 3 * 86400000);
    const estimatedDeliveryStr = deliveryDate.toISOString().split('T')[0];

    const newOrder: Order = {
      orderId,
      customerName: payload.customerName.trim(),
      phone: payload.phone.trim(),
      email: payload.email.trim(),
      shippingAddress: payload.shippingAddress,
      items: cart.map((i) => ({
        productId: i.productId,
        productName: i.productName,
        price: i.price,
        imageUrl: i.imageUrl,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
      })),
      subtotal: cartSubtotal,
      discount: cartDiscount,
      deliveryCharge: cartDeliveryFee,
      totalAmount: cartTotal,
      paymentMethod: payload.paymentMethod,
      paymentStatus: payload.paymentMethod === 'COD' ? 'pending' : 'completed',
      orderStatus: 'Order Placed',
      couponCode: appliedCoupon ? appliedCoupon.code : undefined,
      createdAt: now.toISOString(),
      estimatedDelivery: estimatedDeliveryStr,
      trackingNumber: `BLR-FT-${orderNumber}`,
      carrier: 'BlueDart Express Delivery',
      notes: payload.notes?.trim() || undefined,
      timeline: [
        {
          status: 'Order Placed',
          timestamp: now.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
          note: payload.paymentMethod === 'COD' 
            ? 'Order placed with Cash on Delivery (COD)' 
            : `Payment received & verified via ${payload.paymentMethod}`,
          completed: true,
        },
        {
          status: 'Order Confirmed',
          timestamp: 'Pending',
          note: 'Store inventory allocated and confirmed',
          completed: false,
        },
        {
          status: 'Processing',
          timestamp: 'Pending',
          note: 'Handcrafted packing and quality check at BTM 1st Stage flagship store',
          completed: false,
        },
        {
          status: 'Packed',
          timestamp: 'Pending',
          note: 'Packaged in FashTag luxury dust cover',
          completed: false,
        },
        {
          status: 'Shipped',
          timestamp: 'Pending',
          note: 'Handed over to delivery courier',
          completed: false,
        },
        {
          status: 'Out for Delivery',
          timestamp: 'Pending',
          note: 'Delivery executive en route to your address',
          completed: false,
        },
        {
          status: 'Delivered',
          timestamp: 'Pending',
          note: 'Delivered safely to customer',
          completed: false,
        },
      ],
    };

    // Deduct stock from products inventory and persist to Supabase
    setProducts((prev) =>
      prev.map((p) => {
        const cartItem = cart.find((i) => i.productId === p.productId);
        if (cartItem) {
          const newStock = Math.max(0, p.stock - cartItem.quantity);
          const nextAvailability: ProductAvailability = newStock > 0 ? 'Available' : 'Out of Stock';
          updateProductInSupabase(p.productId, {
            stock: newStock,
            availability: nextAvailability,
          }).catch(console.warn);
          return { ...p, stock: newStock, availability: nextAvailability };
        }
        return p;
      })
    );

    // Save order locally
    const updatedOrders = [newOrder, ...orders];
    setOrders(updatedOrders);
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(updatedOrders));

    // Clear cart
    clearCart();

    // Sync to Supabase
    saveOrderToSupabase(newOrder).then(({ success, error }) => {
      if (success) {
        addToast(`Order ${newOrder.orderId} synced to Supabase database!`, 'success');
      } else {
        console.warn('Supabase order sync note:', error);
      }
    });

    addToast(`Order placed successfully! ID: ${newOrder.orderId}`, 'success');
    return newOrder;
  };

  const updateOrderStatus = (
    orderId: string, 
    status: OrderStatus, 
    note?: string,
    carrier?: string,
    trackingNumber?: string
  ) => {
    const now = new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
    setOrders((prev) =>
      prev.map((order) => {
        if (order.orderId !== orderId) return order;

        const updatedTimeline = order.timeline.map((event) => {
          if (event.status === status) {
            return {
              ...event,
              timestamp: now,
              note: note || event.note,
              completed: true,
            };
          }
          return event;
        });

        const updatedOrder: Order = {
          ...order,
          orderStatus: status,
          carrier: carrier || order.carrier,
          trackingNumber: trackingNumber || order.trackingNumber,
          timeline: updatedTimeline,
        };

        // Sync to Supabase
        updateOrderInSupabase(orderId, { 
          orderStatus: status, 
          carrier: updatedOrder.carrier,
          trackingNumber: updatedOrder.trackingNumber,
          timeline: updatedTimeline 
        });
        return updatedOrder;
      })
    );
    addToast(`Order ${orderId} status updated to ${status}`, 'info');
  };

  const updatePaymentStatus = (orderId: string, status: PaymentStatus) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.orderId !== orderId) return order;
        const updated = { ...order, paymentStatus: status };
        updateOrderInSupabase(orderId, { paymentStatus: status });
        return updated;
      })
    );
    addToast(`Order ${orderId} payment marked as ${status}`, 'info');
  };

  const updateOrderPaymentStatus = updatePaymentStatus;
  const createCoupon = addCoupon;

  const removeFromWishlist = (productId: string) => {
    setWishlist((prev) => {
      const updated = prev.filter((id) => id !== productId);
      addToast('Removed from Wishlist', 'info');
      return updated;
    });
  };

  const saveCustomerAddress = (addr: CustomerAddress) => {
    setCustomerAddresses((prev) => {
      const filtered = prev.filter((a) => a.id !== addr.id);
      return [addr, ...filtered];
    });
    addToast('Address saved', 'success');
  };

  const deleteCustomerAddress = (id: string) => {
    setCustomerAddresses((prev) => prev.filter((a) => a.id !== id));
    addToast('Address removed', 'info');
  };

  const updateProductStock = (productId: string, newStock: number) => {
    const clampedStock = Math.max(0, newStock);
    const nextAvailability: ProductAvailability = clampedStock > 0 ? 'Available' : 'Out of Stock';
    setProducts((prev) =>
      prev.map((p) =>
        p.productId === productId ? { ...p, stock: clampedStock, availability: nextAvailability } : p
      )
    );
    updateProductInSupabase(productId, { stock: clampedStock, availability: nextAvailability }).catch(
      console.warn
    );
  };

  const cancelOrder = (orderId: string, reason?: string) => {
    const order = orders.find((o) => o.orderId === orderId);
    if (!order) return;

    if (order.orderStatus === 'Shipped' || order.orderStatus === 'Delivered') {
      addToast(`Cannot cancel order once it has been shipped or delivered.`, 'error');
      return;
    }

    // Restore inventory stock and persist to Supabase
    setProducts((prev) =>
      prev.map((p) => {
        const item = order.items.find((i) => i.productId === p.productId);
        if (item) {
          const restoredStock = p.stock + item.quantity;
          updateProductInSupabase(p.productId, {
            stock: restoredStock,
            availability: 'Available',
          }).catch(console.warn);
          return { ...p, stock: restoredStock, availability: 'Available' };
        }
        return p;
      })
    );

    const now = new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
    const updatedTimeline = [
      ...order.timeline,
      {
        status: 'Cancelled' as OrderStatus,
        timestamp: now,
        note: reason || 'Cancelled upon customer request',
        completed: true,
      },
    ];

    setOrders((prev) =>
      prev.map((o) =>
        o.orderId === orderId
          ? { ...o, orderStatus: 'Cancelled', timeline: updatedTimeline }
          : o
      )
    );

    updateOrderInSupabase(orderId, { orderStatus: 'Cancelled', timeline: updatedTimeline });
    addToast(`Order ${orderId} has been cancelled`, 'info');
  };

  const getOrderById = (orderId: string) => {
    return orders.find((o) => o.orderId.toLowerCase() === orderId.toLowerCase());
  };

  // ==========================================
  // WISHLIST ACTIONS
  // ==========================================
  const toggleWishlist = (productId: string) => {
    const exists = wishlist.includes(productId);
    const updated = exists ? wishlist.filter((id) => id !== productId) : [...wishlist, productId];
    setWishlist(updated);
    addToast(exists ? 'Removed from Wishlist' : 'Added to Wishlist', exists ? 'info' : 'success');
    if (userProfile?.id) {
      syncFavouriteInSupabase(userProfile.id, 'product', productId, exists ? 'remove' : 'add').catch(console.warn);
    }
  };

  const isInWishlist = (productId: string) => {
    return wishlist.includes(productId);
  };

  // ==========================================
  // ADDRESS ACTIONS
  // ==========================================
  const saveAddress = (addr: Omit<CustomerAddress, 'id'>) => {
    const newAddress: CustomerAddress = {
      ...addr,
      id: `addr-${Date.now().toString(36)}`,
    };
    setCustomerAddresses((prev) => [newAddress, ...prev]);
    addToast('Delivery address saved', 'success');
  };

  const deleteAddress = (id: string) => {
    setCustomerAddresses((prev) => prev.filter((a) => a.id !== id));
    addToast('Address removed', 'info');
  };

  // ==========================================
  // CUSTOMER ACCOUNT ACTIONS
  // ==========================================
  const loginCustomer = (name: string, phone: string, email: string) => {
    const user: CustomerUser = {
      id: `cust-${Date.now().toString(36)}`,
      name,
      phone,
      email,
      addresses: customerAddresses,
      wishlist,
    };
    setCustomerUser(user);
    addToast(`Welcome back, ${name}!`, 'success');
  };

  const logoutCustomer = () => {
    setCustomerUser(null);
    supabase.auth.signOut().catch(console.warn);
    addToast('Logged out of your customer account', 'info');
  };

  // ==========================================
  // APPOINTMENT ACTIONS (PRESERVED VERBATIM)
  // ==========================================
  const bookAppointment = async (payload: BookAppointmentPayload): Promise<Appointment> => {
    const currentList: Appointment[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.APPOINTMENTS) || '[]');
    
    const existingSlot = currentList.find(
      (app) =>
        app.appointmentDate === payload.appointmentDate &&
        app.appointmentTime === payload.appointmentTime &&
        (app.status === 'confirmed' || app.status === 'pending')
    );

    if (existingSlot) {
      throw new Error(`The slot on ${payload.appointmentDate} at ${payload.appointmentTime} was just booked by another visitor. Please choose another slot.`);
    }

    const dayBookings = currentList.filter(
      (app) => app.appointmentDate === payload.appointmentDate && (app.status === 'confirmed' || app.status === 'pending')
    );
    if (dayBookings.length >= (settings.dailyBookingLimit || 20)) {
      throw new Error(`Daily appointment limit of ${settings.dailyBookingLimit} has been reached for this date.`);
    }

    const newAppointment: Appointment = {
      bookingId: generateBookingId(),
      customerName: payload.customerName.trim(),
      phone: payload.phone.trim(),
      email: payload.email?.trim() || undefined,
      visitorCount: Number(payload.visitorCount) || 1,
      shoppingCategory: payload.shoppingCategory,
      appointmentDate: payload.appointmentDate,
      appointmentTime: payload.appointmentTime,
      status: 'confirmed',
      additionalRequirements: payload.additionalRequirements?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    const updatedList = [newAppointment, ...currentList];
    setAppointments(updatedList);
    localStorage.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(updatedList));

    saveAppointmentToSupabase(newAppointment).then(({ success }) => {
      if (success) {
        addToast(`Appointment saved to Supabase (ID: ${newAppointment.bookingId})`, 'success');
      }
    });

    addToast(`Appointment booked successfully! Booking ID: ${newAppointment.bookingId}`, 'success');
    return newAppointment;
  };

  const updateAppointmentStatus = (bookingId: string, status: AppointmentStatus, notes?: string) => {
    setAppointments((prev) =>
      prev.map((app) =>
        app.bookingId === bookingId
          ? { ...app, status, notes: notes !== undefined ? notes : app.notes }
          : app
      )
    );
    updateAppointmentInSupabase(bookingId, { status, notes });
    addToast(`Appointment ${bookingId} status updated to ${status}`, 'info');
  };

  const rescheduleAppointment = async (bookingId: string, newDate: string, newTime: string): Promise<boolean> => {
    const conflict = appointments.find(
      (app) =>
        app.bookingId !== bookingId &&
        app.appointmentDate === newDate &&
        app.appointmentTime === newTime &&
        (app.status === 'confirmed' || app.status === 'pending')
    );

    if (conflict) {
      addToast(`Slot on ${newDate} at ${newTime} is unavailable.`, 'error');
      return false;
    }

    setAppointments((prev) =>
      prev.map((app) =>
        app.bookingId === bookingId
          ? { ...app, appointmentDate: newDate, appointmentTime: newTime, status: 'confirmed' }
          : app
      )
    );

    updateAppointmentInSupabase(bookingId, {
      appointmentDate: newDate,
      appointmentTime: newTime,
      status: 'confirmed',
    });

    addToast(`Appointment ${bookingId} rescheduled to ${newDate} at ${newTime}`, 'success');
    return true;
  };

  const getAppointmentById = (bookingId: string): Appointment | undefined => {
    return appointments.find((app) => app.bookingId.toLowerCase() === bookingId.toLowerCase());
  };

  // ==========================================
  // STORE / ADMIN SETTINGS & MANAGEMENT
  // ==========================================
  const updateSettings = (newSettings: Partial<StoreSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
    addToast('Store settings updated successfully', 'success');
  };

  const addProduct = (prod: Omit<Product, 'productId'>) => {
    const newProduct: Product = {
      ...prod,
      productId: `ft-prod-${Date.now().toString(36)}`,
    };
    setProducts((prev) => [newProduct, ...prev]);
    saveProductToSupabase(newProduct).then(({ success, error }) => {
      if (success) {
        addToast(`Product "${prod.productName}" saved to catalog & database`, 'success');
      } else {
        addToast(
          `Product "${prod.productName}" saved locally (cloud sync skipped: ${error || 'unavailable'})`,
          'info'
        );
      }
    });
  };

  const updateProduct = (updated: Product) => {
    setProducts((prev) => prev.map((p) => (p.productId === updated.productId ? updated : p)));
    updateProductInSupabase(updated.productId, updated).then(({ success }) => {
      addToast(success ? 'Product updated in database' : 'Product updated locally', 'info');
    });
  };

  const deleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.productId !== productId));
    deleteProductFromSupabase(productId).then(({ success }) => {
      addToast(success ? 'Product deleted from catalog & database' : 'Product removed locally', 'info');
    });
  };

  const toggleProductActive = (productId: string) => {
    const current = products.find((p) => p.productId === productId);
    const nextActive = current ? !current.active : true;
    setProducts((prev) =>
      prev.map((p) => (p.productId === productId ? { ...p, active: nextActive } : p))
    );
    updateProductInSupabase(productId, { active: nextActive }).catch(console.warn);
  };

  const addGalleryItem = (item: Omit<GalleryItem, 'imageId' | 'createdAt'>) => {
    const newItem: GalleryItem = {
      ...item,
      imageId: `gal-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setGallery((prev) => [newItem, ...prev]);
    addToast('Gallery image added', 'success');
  };

  const deleteGalleryItem = (imageId: string) => {
    setGallery((prev) => prev.filter((g) => g.imageId !== imageId));
    addToast('Gallery item removed', 'info');
  };

  const loginAdmin = async (email: string, pass: string): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !pass || pass.length < 6) {
      return false;
    }

    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: pass,
      });

      if (authError || !authData.user) {
        return false;
      }

      const matchedProfile = userProfiles.find((u) => u.email.toLowerCase() === cleanEmail);
      const authRole = (authData.user.user_metadata?.role || matchedProfile?.role) as UserRole | undefined;
      if (authRole !== 'admin') {
        await supabase.auth.signOut().catch(console.warn);
        return false;
      }

      const adminProfile: AdminUser = {
        userId: matchedProfile?.id || authData.user.id,
        email: authData.user.email || cleanEmail,
        name: matchedProfile?.fullName || authData.user.user_metadata?.full_name || 'Marketplace Admin',
        role: 'admin',
      };
      setAdminUser(adminProfile);
      setUserProfile(
        matchedProfile || {
          id: authData.user.id,
          email: adminProfile.email,
          fullName: adminProfile.name,
          phone: '',
          role: 'admin',
          status: 'active',
          createdAt: authData.user.created_at || new Date().toISOString(),
        }
      );
      addToast(`Welcome back, ${adminProfile.name}!`, 'success');
      return true;
    } catch {
      return false;
    }
  };

  const logoutAdmin = () => {
    setAdminUser(null);
    supabase.auth.signOut().catch(console.warn);
    addToast('Logged out of admin console', 'info');
  };

  const resetToDefaults = () => {
    setSettings(INITIAL_SETTINGS);
    setProducts(INITIAL_PRODUCTS);
    setGallery(INITIAL_GALLERY);
    setAppointments(INITIAL_APPOINTMENTS);
    setOrders(INITIAL_ORDERS);
    setCoupons(INITIAL_COUPONS);
    setShops(INITIAL_SHOPS);
    setVendorApplications(INITIAL_VENDOR_APPLICATIONS);
    setEnquiries(INITIAL_ENQUIRIES);
    setUserProfiles(INITIAL_USER_PROFILES);
    setUserProfile(INITIAL_USER_PROFILES[0]);
    setCategories(INITIAL_CATEGORIES);
    setReviews(INITIAL_MARKETPLACE_REVIEWS);
    setOffers(INITIAL_OFFERS);
    setReports(INITIAL_REPORTS);
    setFavoriteShops([]);
    setRecentlyViewedShops([]);
    setRecentlyViewedProducts([]);
    setCart([]);
    addToast('Marketplace reset to default demonstration data', 'info');
  };

  // ==========================================
  // MARKETPLACE: AUTH & USER PROFILES (SUPABASE AUTH)
  // ==========================================
  const loginUser = async (
    email: string,
    role?: UserRole,
    password?: string
  ): Promise<{ success: boolean; user?: UserProfile; message?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      return { success: false, message: 'Please enter a valid email address.' };
    }
    if (!password || password.length < 6) {
      return { success: false, message: 'Please enter your password (at least 6 characters).' };
    }

    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (authError || !authData.user) {
        const msg = authError?.message || 'Invalid login credentials.';
        return {
          success: false,
          message: `${msg} Use Quick Access Profiles above to preview demo accounts, or register a new account.`,
        };
      }

      const existing = userProfiles.find((u) => u.email.toLowerCase() === cleanEmail);
      const meta = authData.user.user_metadata || {};
      const resolvedRole: UserRole =
        existing?.role ||
        (meta.role === 'vendor' || meta.role === 'admin' ? meta.role : 'customer');

      const found: UserProfile = existing || {
        id: authData.user.id,
        email: cleanEmail,
        fullName: meta.full_name || meta.name || cleanEmail.split('@')[0],
        phone: meta.phone || '',
        role: resolvedRole,
        shopId: meta.shop_id || undefined,
        status: 'active',
        createdAt: authData.user.created_at || new Date().toISOString(),
      };

      if (found.status === 'suspended') {
        await supabase.auth.signOut().catch(console.warn);
        return {
          success: false,
          message: 'This account has been suspended. Please contact marketplace support.',
        };
      }

      if (role && found.role !== role && found.role !== 'admin') {
        await supabase.auth.signOut().catch(console.warn);
        return {
          success: false,
          message: `This email is registered as a ${found.role}. Please select the ${found.role} tab to sign in.`,
        };
      }

      if (!existing) {
        setUserProfiles((prev) => [found, ...prev]);
        saveProfileToSupabase(found).catch(console.warn);
      }

      setUserProfile(found);

      if (found.role === 'admin') {
        setAdminUser({
          userId: found.id,
          email: found.email,
          name: found.fullName,
          role: 'admin',
        });
      }

      if (found.role === 'customer') {
        setCustomerUser({
          id: found.id,
          name: found.fullName,
          email: found.email,
          phone: found.phone,
          addresses: customerAddresses,
          wishlist,
        });
      }

      addToast(`Signed in via Supabase Auth as ${found.fullName}`, 'success');
      return { success: true, user: found };
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || 'Unable to authenticate with Supabase right now.',
      };
    }
  };

  const loginWithDemoRole = (role: UserRole, targetShopId?: string) => {
    let demoUser: UserProfile | undefined;

    if (role === 'customer') {
      demoUser = userProfiles.find((u) => u.role === 'customer') || INITIAL_USER_PROFILES[0];
    } else if (role === 'vendor') {
      if (targetShopId) {
        demoUser = userProfiles.find((u) => u.shopId === targetShopId);
      }
      if (!demoUser) {
        demoUser = userProfiles.find((u) => u.role === 'vendor') || INITIAL_USER_PROFILES[1];
      }
    } else if (role === 'admin') {
      demoUser = userProfiles.find((u) => u.role === 'admin') || INITIAL_USER_PROFILES[3];
      setAdminUser({
        userId: demoUser.id,
        email: demoUser.email,
        name: demoUser.fullName,
        role: 'admin',
      });
    }

    if (demoUser) {
      setUserProfile(demoUser);
      addToast(`Switched active view to demo ${role.toUpperCase()}: ${demoUser.fullName}`, 'info');
    }
  };

  const logoutUser = () => {
    setUserProfile(null);
    setAdminUser(null);
    supabase.auth.signOut().catch(console.warn);
    addToast('Logged out of your account', 'info');
  };

  const registerCustomer = async (data: {
    fullName: string;
    email: string;
    phone: string;
    password?: string;
  }): Promise<{ success: boolean; message: string }> => {
    const cleanEmail = data.email.trim().toLowerCase();
    const existing = userProfiles.find((u) => u.email.toLowerCase() === cleanEmail);

    if (existing) {
      return { success: false, message: 'An account with this email address already exists. Please log in.' };
    }

    let authUserId: string | null = null;
    let emailConfirmationRequired = false;

    if (data.password) {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: cleanEmail,
        password: data.password,
        options: {
          data: {
            full_name: data.fullName.trim(),
            phone: data.phone.trim(),
            role: 'customer',
          },
        },
      });

      if (authError) {
        return {
          success: false,
          message: authError.message || 'Unable to register account with Supabase Auth.',
        };
      }
      authUserId = authData.user?.id || null;
      emailConfirmationRequired = Boolean(authData.user && !authData.session);
    }

    const newProfile: UserProfile = {
      id: authUserId || `cust-${Date.now().toString(36)}`,
      email: cleanEmail,
      fullName: data.fullName.trim(),
      phone: data.phone.trim(),
      role: 'customer',
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    setUserProfiles((prev) => [...prev, newProfile]);
    setUserProfile(newProfile);
    setCustomerUser({
      id: newProfile.id,
      name: newProfile.fullName,
      email: newProfile.email,
      phone: newProfile.phone,
      addresses: [],
      wishlist: [],
    });

    const dbRes = await saveProfileToSupabase(newProfile);
    if (dbRes.success) {
      addToast(
        emailConfirmationRequired
          ? `Account created! Please check ${cleanEmail} to verify your email.`
          : `Account created & saved to Supabase! Welcome, ${newProfile.fullName}.`,
        'success'
      );
      return {
        success: true,
        message: emailConfirmationRequired
          ? 'Account registered. Check your inbox to confirm your email.'
          : 'Account registered and synced to Supabase.',
      };
    } else {
      addToast(`Auth account created (${dbRes.error || 'profile sync pending'}).`, 'info');
      return { success: true, message: 'Account registered via Supabase Auth.' };
    }
  };

  const updateUserProfile = (updates: Partial<UserProfile>) => {
    if (!userProfile) return;
    const updated = { ...userProfile, ...updates };
    setUserProfile(updated);
    setUserProfiles((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));

    if (updated.role === 'customer') {
      setCustomerUser((prev) =>
        prev
          ? { ...prev, name: updated.fullName, email: updated.email, phone: updated.phone }
          : null
      );
    }
    saveProfileToSupabase(updated).then(({ success }) => {
      addToast(success ? 'Profile updated & saved to database' : 'Profile updated locally', 'success');
    });
  };

  // ==========================================
  // MARKETPLACE: VENDOR ONBOARDING & SHOPS
  // ==========================================
  const registerVendorApplication = async (
    data: Omit<VendorApplication, 'applicationId' | 'status' | 'submittedAt'>
  ): Promise<{ success: boolean; applicationId: string; message: string }> => {
    const applicationId = `VND-APP-${Math.floor(100 + Math.random() * 900)}`;
    const vendorId = `vendor-${Date.now().toString(36)}`;
    const shopSlug = data.shopName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const shopId = `shop-${shopSlug}-${Math.floor(10 + Math.random() * 90)}`;

    const newApp: VendorApplication = {
      ...data,
      applicationId,
      vendorId,
      status: 'pending',
      submittedAt: new Date().toISOString(),
    };

    const pendingShop: Shop = {
      shopId,
      vendorId,
      shopName: data.shopName,
      slug: shopSlug,
      category: data.category || (data.categories && data.categories[0]) || 'Fashion',
      description: data.description || data.businessDescription || `${data.shopName} - Quality local store`,
      logoUrl: data.logoUrl || 'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=400&q=80',
      coverImageUrl: data.coverImageUrl || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
      address: data.address,
      city: data.city,
      state: data.state,
      pincode: data.pincode,
      gstin: data.gstNumber,
      phone: data.phone,
      whatsappNumber: (data.whatsappNumber || data.whatsapp || data.phone).replace(/\D/g, ''),
      openingHours: data.openingHours || '10:30 AM – 10:30 PM',
      rating: 5.0,
      reviewCount: 0,
      status: 'pending',
      featured: false,
      verified: false,
      createdAt: new Date().toISOString(),
    };

    const newVendorProfile: UserProfile = {
      id: vendorId,
      email: data.email.toLowerCase().trim(),
      fullName: data.ownerName.trim(),
      phone: data.phone.trim(),
      role: 'vendor',
      shopId,
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    setVendorApplications((prev) => [newApp, ...prev]);
    setShops((prev) => [...prev, pendingShop]);
    setUserProfiles((prev) => [...prev, newVendorProfile]);
    setUserProfile(newVendorProfile);

    const [appRes, shopRes] = await Promise.all([
      saveVendorApplicationToSupabase(newApp),
      saveShopToSupabase(pendingShop),
      saveProfileToSupabase(newVendorProfile),
    ]);

    if (appRes.success && shopRes.success) {
      addToast(`Application for "${data.shopName}" saved to database! Admin approval is pending.`, 'success');
      return {
        success: true,
        applicationId,
        message: 'Your vendor application was saved to the database for verification.',
      };
    }

    addToast(
      `Application "${data.shopName}" saved locally (cloud sync note: ${appRes.error || shopRes.error || 'table pending'}).`,
      'info'
    );
    return {
      success: true,
      applicationId,
      message: 'Application submitted locally for verification.',
    };
  };

  const approveVendorApplication = async (
    applicationId: string
  ): Promise<{ success: boolean; message: string }> => {
    const app = vendorApplications.find((a) => a.applicationId === applicationId);
    if (!app) return { success: false, message: 'Application not found' };

    setVendorApplications((prev) =>
      prev.map((a) =>
        a.applicationId === applicationId
          ? { ...a, status: 'approved', reviewedAt: new Date().toISOString() }
          : a
      )
    );

    setShops((prev) => {
      const exists = prev.some((s) => s.vendorId === app.vendorId || s.shopName.toLowerCase() === app.shopName.toLowerCase());
      if (exists) {
        return prev.map((s) =>
          s.vendorId === app.vendorId || s.shopName.toLowerCase() === app.shopName.toLowerCase()
            ? { ...s, status: 'approved', verified: true }
            : s
        );
      }
      const newShop: Shop = {
        shopId: `shop-${Date.now()}`,
        vendorId: app.vendorId || `vendor-${Date.now()}`,
        shopName: app.shopName,
        slug: app.shopName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description: app.businessDescription || `${app.shopName} - Quality local products and direct service.`,
        category: (app.categories && app.categories[0]) || 'Fashion',
        categories: app.categories || ['Fashion'],
        phone: app.phone,
        whatsapp: app.whatsapp || app.phone,
        email: app.email,
        address: app.address,
        area: app.city || 'Bangalore',
        city: app.city || 'Bangalore',
        pincode: app.pincode,
        gstin: app.gstNumber,
        panNumber: app.panNumber,
        status: 'approved',
        verified: true,
        rating: 5.0,
        reviewCount: 0,
        createdAt: new Date().toISOString(),
      };
      return [...prev, newShop];
    });

    setUserProfiles((prev) =>
      prev.map((u) => (u.id === app.vendorId ? { ...u, role: 'vendor' } : u))
    );

    // Sync Supabase
    updateVendorApplicationInSupabase(applicationId, 'approved').catch(console.warn);
    const shopToUpdate = shops.find((s) => s.vendorId === app.vendorId || s.shopName.toLowerCase() === app.shopName.toLowerCase());
    if (shopToUpdate) {
      updateShopInSupabase(shopToUpdate.shopId, { status: 'approved', verified: true }).catch(console.warn);
    }

    addToast(`Vendor application for "${app.shopName}" approved! Shop is now live on marketplace.`, 'success');
    return { success: true, message: `Shop "${app.shopName}" approved.` };
  };

  const rejectVendorApplication = async (
    applicationId: string,
    reason?: string
  ): Promise<{ success: boolean; message: string }> => {
    const app = vendorApplications.find((a) => a.applicationId === applicationId);
    if (!app) return { success: false, message: 'Application not found' };

    setVendorApplications((prev) =>
      prev.map((a) =>
        a.applicationId === applicationId
          ? { ...a, status: 'rejected', rejectionReason: reason || 'Requirements not met', reviewedAt: new Date().toISOString() }
          : a
      )
    );

    setShops((prev) =>
      prev.map((s) =>
        s.vendorId === app.vendorId ? { ...s, status: 'rejected' } : s
      )
    );

    updateVendorApplicationInSupabase(applicationId, 'rejected', reason).catch(console.warn);
    addToast(`Vendor application for "${app.shopName}" rejected`, 'info');
    return { success: true, message: 'Application rejected.' };
  };

  const updateShopDetails = async (
    shopId: string,
    updates: Partial<Shop>
  ): Promise<{ success: boolean; message: string }> => {
    setShops((prev) => prev.map((s) => (s.shopId === shopId ? { ...s, ...updates } : s)));
    updateShopInSupabase(shopId, updates).catch(console.warn);
    addToast('Shop details updated successfully', 'success');
    return { success: true, message: 'Shop details saved.' };
  };

  const toggleShopStatus = async (shopId: string, status: 'approved' | 'suspended') => {
    setShops((prev) => prev.map((s) => (s.shopId === shopId ? { ...s, status } : s)));
    updateShopInSupabase(shopId, { status }).catch(console.warn);
    addToast(`Shop status updated to ${status.toUpperCase()}`, 'info');
  };

  const toggleShopFeatured = async (shopId: string) => {
    const shop = shops.find((s) => s.shopId === shopId);
    if (!shop) return;
    const nextFeatured = !shop.featured;
    setShops((prev) => prev.map((s) => (s.shopId === shopId ? { ...s, featured: nextFeatured } : s)));
    updateShopInSupabase(shopId, { featured: nextFeatured }).catch(console.warn);
    addToast(`Shop "${shop.shopName}" featured status toggled`, 'info');
  };

  const getShopById = (shopId: string): Shop | undefined => {
    return shops.find((s) => s.shopId === shopId || s.slug === shopId);
  };

  const getProductsByShop = (shopId: string): Product[] => {
    return products.filter((p) => p.shopId === shopId);
  };

  // ==========================================
  // MARKETPLACE: VENDOR PRODUCT MANAGEMENT
  // ==========================================
  const addVendorProduct = async (
    productData: Omit<Product, 'productId'>
  ): Promise<{ success: boolean; product: Product }> => {
    const shop = currentVendorShop || shops.find((s) => s.shopId === productData.shopId) || shops[0];
    const newProduct: Product = {
      ...productData,
      productId: `ft-prod-${Date.now().toString(36)}`,
      shopId: shop.shopId,
      shopName: shop.shopName,
      vendorId: shop.vendorId,
      city: shop.city,
    };

    setProducts((prev) => [newProduct, ...prev]);
    const dbRes = await saveProductToSupabase(newProduct);
    addToast(
      dbRes.success
        ? `Product "${newProduct.productName}" saved to ${shop.shopName} & database!`
        : `Product "${newProduct.productName}" saved locally (${dbRes.error || 'cloud sync pending'}).`,
      dbRes.success ? 'success' : 'info'
    );
    return { success: true, product: newProduct };
  };

  const updateVendorProduct = async (
    productId: string,
    updates: Partial<Product>
  ): Promise<{ success: boolean }> => {
    setProducts((prev) =>
      prev.map((p) => (p.productId === productId ? { ...p, ...updates } : p))
    );
    const dbRes = await updateProductInSupabase(productId, updates);
    addToast(
      dbRes.success ? 'Product updated in database' : 'Product updated locally',
      dbRes.success ? 'success' : 'info'
    );
    return { success: true };
  };

  const deleteVendorProduct = async (productId: string): Promise<{ success: boolean }> => {
    setProducts((prev) => prev.filter((p) => p.productId !== productId));
    const dbRes = await deleteProductFromSupabase(productId);
    addToast(
      dbRes.success ? 'Product deleted from catalog & database' : 'Product removed locally',
      'info'
    );
    return { success: true };
  };

  // ==========================================
  // MARKETPLACE: CUSTOMER ENQUIRIES & LEADS
  // ==========================================
  const submitEnquiry = async (
    data: Omit<Enquiry, 'enquiryId' | 'status' | 'createdAt'>
  ): Promise<{ success: boolean; message: string }> => {
    const enquiryId = `ENQ-${Math.floor(100 + Math.random() * 900)}`;
    const newEnquiry: Enquiry = {
      ...data,
      enquiryId,
      status: 'new',
      createdAt: new Date().toISOString(),
    };

    setEnquiries((prev) => [newEnquiry, ...prev]);
    const dbRes = await saveEnquiryToSupabase(newEnquiry);

    if (dbRes.success) {
      addToast(`Your enquiry for "${data.shopName}" was saved & sent to the shop owner.`, 'success');
      return { success: true, message: 'Enquiry saved to database. The shop owner has been notified.' };
    }

    addToast(`Enquiry recorded locally (${dbRes.error || 'cloud sync pending'}).`, 'info');
    return { success: true, message: 'Enquiry saved locally.' };
  };

  const updateEnquiryStatus = async (
    enquiryId: string,
    status: 'new' | 'contacted' | 'resolved'
  ) => {
    setEnquiries((prev) =>
      prev.map((e) => (e.enquiryId === enquiryId ? { ...e, status } : e))
    );
    const dbRes = await updateEnquiryStatusInSupabase(enquiryId, status);
    addToast(
      dbRes.success
        ? `Enquiry marked as ${status.toUpperCase()} in database`
        : `Enquiry marked as ${status.toUpperCase()} locally`,
      'info'
    );
  };

  // ==========================================
  // MARKETPLACE: OFFERS & PROMOTIONS
  // ==========================================
  const addOffer = async (
    offerData: Omit<MarketplaceOffer, 'id'>
  ): Promise<{ success: boolean; offer: MarketplaceOffer }> => {
    const newOffer: MarketplaceOffer = {
      ...offerData,
      id: `offer-${Date.now()}`,
    };
    setOffers((prev) => [newOffer, ...prev]);
    const dbRes = await saveOfferToSupabase(newOffer);
    addToast(
      dbRes.success
        ? `Offer "${offerData.title}" published & saved to database!`
        : `Offer "${offerData.title}" saved locally.`,
      dbRes.success ? 'success' : 'info'
    );
    return { success: true, offer: newOffer };
  };

  const deleteOffer = async (offerId: string): Promise<{ success: boolean }> => {
    setOffers((prev) => prev.filter((o) => o.id !== offerId));
    await deleteOfferFromSupabase(offerId);
    addToast('Offer removed', 'info');
    return { success: true };
  };

  const toggleOfferActive = async (offerId: string): Promise<void> => {
    const target = offers.find((o) => o.id === offerId);
    const nextActive = target ? !(target.isActive ?? target.active ?? true) : true;
    setOffers((prev) =>
      prev.map((o) => (o.id === offerId ? { ...o, isActive: nextActive, active: nextActive } : o))
    );
    await updateOfferInSupabase(offerId, nextActive);
  };

  // ==========================================
  // MARKETPLACE: CUSTOMER REVIEWS & RATINGS
  // ==========================================
  const addReview = async (
    reviewData: Omit<MarketplaceReview, 'id' | 'createdAt' | 'status'>
  ): Promise<{ success: boolean; message: string }> => {
    const newReview: MarketplaceReview = {
      ...reviewData,
      id: `rev-${Date.now()}`,
      status: 'approved',
      createdAt: new Date().toISOString(),
    };

    setReviews((prev) => [newReview, ...prev]);

    setShops((prev) =>
      prev.map((s) => {
        if (s.shopId === reviewData.shopId) {
          const shopReviews = [
            ...reviews.filter((r) => r.shopId === reviewData.shopId && r.status === 'approved'),
            newReview,
          ];
          const avg = Number(
            (shopReviews.reduce((sum, r) => sum + r.rating, 0) / shopReviews.length).toFixed(1)
          );
          return {
            ...s,
            rating: avg,
            reviewCount: shopReviews.length,
          };
        }
        return s;
      })
    );

    const dbRes = await saveReviewToSupabase(newReview);
    addToast(
      dbRes.success
        ? 'Thank you! Your review has been published to the database.'
        : 'Thank you! Your review has been posted locally.',
      dbRes.success ? 'success' : 'info'
    );
    return { success: true, message: 'Review submitted.' };
  };

  const moderateReview = async (
    reviewId: string,
    status: 'approved' | 'pending' | 'flagged'
  ): Promise<void> => {
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, status } : r))
    );
    await updateReviewInSupabase(reviewId, { status });
    addToast(`Review marked as ${status.toUpperCase()}`, 'info');
  };

  const updateReview = (reviewId: string, rating: number, comment: string) => {
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, rating, comment } : r))
    );
    updateReviewInSupabase(reviewId, { rating, comment }).then(({ success }) => {
      addToast(success ? 'Review updated in database' : 'Review updated locally', 'success');
    });
  };

  const deleteReview = (reviewId: string) => {
    setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    deleteReviewFromSupabase(reviewId).catch(console.warn);
    addToast('Review deleted', 'info');
  };

  // ==========================================
  // FAVORITE SHOPS & RECENTLY VIEWED & ANALYTICS
  // ==========================================
  const toggleFavoriteShop = (shopId: string) => {
    const exists = favoriteShops.includes(shopId);
    const updated = exists
      ? favoriteShops.filter((id) => id !== shopId)
      : [shopId, ...favoriteShops];
    setFavoriteShops(updated);
    addToast(exists ? 'Removed shop from favourites' : 'Added shop to favourites', exists ? 'info' : 'success');
    if (userProfile?.id) {
      syncFavouriteInSupabase(userProfile.id, 'shop', shopId, exists ? 'remove' : 'add').catch(console.warn);
    }
  };

  const isShopFavorited = (shopId: string) => favoriteShops.includes(shopId);

  const recordShopView = useCallback((shopId: string) => {
    if (!shopId) return;
    setRecentlyViewedShops((prev) => [shopId, ...prev.filter((id) => id !== shopId)].slice(0, 12));
    setShops((prev) =>
      prev.map((s) => (s.shopId === shopId ? { ...s, viewsCount: (s.viewsCount || 0) + 1 } : s))
    );
  }, []);

  const recordProductView = useCallback((productId: string) => {
    if (!productId) return;
    setRecentlyViewedProducts((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 16));
    setProducts((prev) =>
      prev.map((p) => (p.productId === productId ? { ...p, viewsCount: (p.viewsCount || 0) + 1 } : p))
    );
  }, []);

  const clearRecentlyViewed = () => {
    setRecentlyViewedShops([]);
    setRecentlyViewedProducts([]);
    addToast('Recently viewed history cleared', 'info');
  };

  const trackShopWhatsAppClick = useCallback((shopId: string) => {
    if (!shopId) return;
    setShops((prev) =>
      prev.map((s) => (s.shopId === shopId ? { ...s, whatsappClicks: (s.whatsappClicks || 0) + 1 } : s))
    );
  }, []);

  const updateProductAvailability = (productId: string, availability: ProductAvailability) => {
    const target = products.find((p) => p.productId === productId);
    const nextStock = availability === 'Out of Stock' ? 0 : Math.max(1, target?.stock ?? 1);
    setProducts((prev) =>
      prev.map((p) =>
        p.productId === productId
          ? {
              ...p,
              availability,
              stock: nextStock,
            }
          : p
      )
    );
    updateProductInSupabase(productId, { availability, stock: nextStock }).then(({ success }) => {
      addToast(
        success
          ? `Availability updated to ${availability} in database`
          : `Product marked as ${availability} locally`,
        'info'
      );
    });
  };

  // ==========================================
  // CATEGORIES CRUD
  // ==========================================
  const addCategory = (cat: Omit<MarketplaceCategory, 'id' | 'createdAt' | 'slug'> & { slug?: string }) => {
    const slug = (cat.slug || cat.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const created: MarketplaceCategory = {
      id: `cat-${Date.now().toString(36)}`,
      name: cat.name.trim(),
      slug,
      description: cat.description.trim(),
      imageUrl: cat.imageUrl.trim() || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80',
      active: cat.active ?? true,
      createdAt: new Date().toISOString(),
    };
    setCategories((prev) => [...prev, created]);
    saveCategoryToSupabase(created).then(({ success }) => {
      addToast(
        success ? `Category "${created.name}" saved to database` : `Category "${created.name}" created locally`,
        'success'
      );
    });
  };

  const updateCategory = (id: string, updates: Partial<MarketplaceCategory>) => {
    const current = categories.find((c) => c.id === id);
    const updated = current ? { ...current, ...updates } : null;
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    if (updated) {
      saveCategoryToSupabase(updated).catch(console.warn);
    }
    addToast('Category updated', 'success');
  };

  const deleteCategory = (id: string) => {
    const current = categories.find((c) => c.id === id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
    if (current?.slug) {
      deleteCategoryFromSupabase(current.slug).catch(console.warn);
    }
    addToast('Category deleted', 'info');
  };

  // ==========================================
  // REPORTS MODERATION
  // ==========================================
  const submitReport = (reportData: Omit<MarketplaceReport, 'id' | 'createdAt' | 'status'>) => {
    const newReport: MarketplaceReport = {
      ...reportData,
      id: `REP-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    setReports((prev) => [newReport, ...prev]);
    addToast('Report submitted. Our moderation team will review it shortly.', 'success');
  };

  const updateReportStatus = (reportId: string, status: MarketplaceReport['status'], adminNote?: string) => {
    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status, adminNote: adminNote ?? r.adminNote } : r))
    );
    addToast(`Report ${reportId} marked as ${status}`, 'info');
  };

  // ==========================================
  // ADMIN USERS & PROFILE SETTINGS
  // ==========================================
  const toggleUserAccountStatus = (userId: string) => {
    setUserProfiles((prev) =>
      prev.map((u) =>
        u.id === userId ? { ...u, status: u.status === 'suspended' ? 'active' : 'suspended' } : u
      )
    );
    addToast('User account status updated', 'info');
  };

  const updateAdminProfile = (updates: { name?: string; email?: string }) => {
    setAdminUser((prev) =>
      prev
        ? { ...prev, name: updates.name ?? prev.name, email: updates.email ?? prev.email }
        : { userId: 'admin-01', name: updates.name || 'Super Admin', email: updates.email || 'admin@localbiz.in', role: 'admin' }
    );
    if (userProfile?.role === 'admin') {
      updateUserProfile({
        fullName: updates.name ?? userProfile.fullName,
        email: updates.email ?? userProfile.email,
      });
    } else {
      addToast('Admin profile updated', 'success');
    }
  };

  return (
    <StoreContext.Provider
      value={{
        settings,
        products,
        gallery,
        appointments,
        orders,
        coupons,
        cart,
        wishlist,
        customerAddresses,
        customerUser,
        currentUser: customerUser,
        adminUser,
        toasts,
        appliedCoupon,
        supabaseStatus,
        isLoadingData,
        lastSyncError,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        cartSubtotal,
        cartDiscount,
        cartDeliveryFee,
        cartTotal,
        applyCoupon,
        removeCoupon,
        addCoupon,
        createCoupon,
        toggleCouponActive,
        deleteCoupon,
        placeOrder,
        updateOrderStatus,
        updatePaymentStatus,
        updateOrderPaymentStatus,
        cancelOrder,
        getOrderById,
        toggleWishlist,
        removeFromWishlist,
        isInWishlist,
        saveAddress,
        saveCustomerAddress,
        deleteAddress,
        deleteCustomerAddress,
        loginCustomer,
        logoutCustomer,
        addToast,
        removeToast,
        bookAppointment,
        updateAppointmentStatus,
        rescheduleAppointment,
        getAppointmentById,
        updateSettings,
        addProduct,
        updateProduct,
        updateProductStock,
        deleteProduct,
        toggleProductActive,
        addGalleryItem,
        deleteGalleryItem,
        loginAdmin,
        logoutAdmin,
        resetToDefaults,
        refreshFromSupabase,

        // Marketplace Multi-Vendor
        shops,
        vendorApplications,
        enquiries,
        userProfile,
        currentVendorShop,
        loginUser,
        loginWithDemoRole,
        logoutUser,
        registerCustomer,
        updateUserProfile,
        registerVendorApplication,
        approveVendorApplication,
        rejectVendorApplication,
        updateShopDetails,
        toggleShopStatus,
        toggleShopFeatured,
        getShopById,
        getProductsByShop,
        addVendorProduct,
        updateVendorProduct,
        deleteVendorProduct,
        submitEnquiry,
        updateEnquiryStatus,

        // Offers, Reviews & Location
        offers,
        addOffer,
        deleteOffer,
        toggleOfferActive,
        reviews,
        addReview,
        updateReview,
        deleteReview,
        moderateReview,
        selectedLocation,
        setSelectedLocation,

        // Extended Marketplace State
        favoriteShops,
        toggleFavoriteShop,
        isShopFavorited,
        recentlyViewedShops,
        recentlyViewedProducts,
        recordShopView,
        recordProductView,
        clearRecentlyViewed,
        trackShopWhatsAppClick,
        updateProductAvailability,
        categories,
        addCategory,
        updateCategory,
        deleteCategory,
        reports,
        submitReport,
        updateReportStatus,
        userProfiles,
        toggleUserAccountStatus,
        updateAdminProfile,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
