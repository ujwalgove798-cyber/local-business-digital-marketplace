import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Store,
  Package,
  MessageCircle,
  Settings,
  Plus,
  Edit3,
  Trash2,
  ExternalLink,
  Star,
  AlertCircle,
  Upload,
  BadgePercent,
  BarChart3,
  LayoutDashboard,
  LogOut,
  PlusSquare,
  Eye,
  User,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  Product,
  ProductSize,
  ProductCategory,
  ProductAvailability,
} from '../types';
import { DashboardSidebar, SidebarItem } from '../components/marketplace/DashboardSidebar';
import { Button } from '../components/common/Button';
import { Input, Textarea } from '../components/common/Input';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { StatusBadge } from '../components/common/StatusBadge';
import { ImageWithFallback } from '../components/common/ImageWithFallback';
import { EmptyState } from '../components/common/EmptyState';
import {
  validateRequiredText,
  validateEmail,
  validatePhone,
  validatePincode,
  readImageFileAsDataUrl,
  buildWhatsAppUrl,
} from '../utils/marketplaceHelpers';
import { uploadImageToSupabaseStorage } from '../lib/supabase';

type VendorTab =
  | 'overview'
  | 'shop'
  | 'products'
  | 'addProduct'
  | 'enquiries'
  | 'offers'
  | 'analytics'
  | 'settings';

const ALL_SIZES: ProductSize[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'];
const AVAILABILITY_OPTIONS: ProductAvailability[] = [
  'Available',
  'Out of Stock',
  'Temporarily Unavailable',
];

export const VendorDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    userProfile,
    updateUserProfile,
    logoutUser,
    currentVendorShop,
    shops,
    products,
    categories,
    enquiries,
    vendorApplications,
    addVendorProduct,
    updateVendorProduct,
    deleteVendorProduct,
    updateProductAvailability,
    updateShopDetails,
    updateEnquiryStatus,
    offers,
    addOffer,
    deleteOffer,
    toggleOfferActive,
    addToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<VendorTab>('overview');
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<string | null>(null);
  const [confirmDeleteOfferId, setConfirmDeleteOfferId] = useState<string | null>(null);

  const vendorShop = useMemo(() => {
    if (currentVendorShop) return currentVendorShop;
    if (userProfile && userProfile.role === 'vendor') {
      return (
        shops.find(
          (s) => s.vendorId === userProfile.id || s.shopId === userProfile.shopId
        ) || shops[0]
      );
    }
    return shops[0];
  }, [currentVendorShop, userProfile, shops]);

  const vendorProducts = useMemo(() => {
    if (!vendorShop) return [];
    return products.filter((p) => p.shopId === vendorShop.shopId);
  }, [vendorShop, products]);

  const vendorEnquiries = useMemo(() => {
    if (!vendorShop) return [];
    return enquiries.filter((e) => e.shopId === vendorShop.shopId);
  }, [vendorShop, enquiries]);

  const vendorOffers = useMemo(() => {
    if (!vendorShop) return [];
    return offers.filter((o) => o.shopId === vendorShop.shopId || !o.shopId);
  }, [vendorShop, offers]);

  const vendorApp = useMemo(() => {
    if (!userProfile) return null;
    return (
      vendorApplications.find(
        (a) => a.vendorId === userProfile.id || a.email === userProfile.email
      ) || null
    );
  }, [userProfile, vendorApplications]);

  const categoryOptions = useMemo(() => {
    const names = categories.filter((c) => c.active).map((c) => c.name);
    const fashionDefaults = ["Men's Fashion", "Women's Fashion", "Kids' Fashion", 'Accessories', 'Footwear', 'Shirts & Jeans', 'Casual Wear', 'Party Wear'];
    return Array.from(new Set([...names, ...fashionDefaults])) as ProductCategory[];
  }, [categories]);

  // Add / Edit Product State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const blankProductForm = useMemo(
    () => ({
      productName: '',
      category: String(categoryOptions[0] || "Men's Fashion"),
      gender: 'All' as 'Men' | 'Women' | 'Kids' | 'All',
      description: '',
      price: 1499,
      originalPrice: 1999,
      stock: 15,
      availability: 'Available' as ProductAvailability,
      imageUrl:
        'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=1000&q=80',
      sizes: ['Free Size'] as ProductSize[],
      fabric: '',
      fit: '',
    }),
    [categoryOptions]
  );

  const [productForm, setProductForm] = useState(blankProductForm);

  // Offer state
  const [isAddingOffer, setIsAddingOffer] = useState(false);
  const [newOfferForm, setNewOfferForm] = useState({
    title: '',
    discountValue: '20% OFF',
    promoCode: '',
    description: '',
  });

  // Shop Profile state
  const [shopForm, setShopForm] = useState({
    shopName: vendorShop?.shopName || '',
    category: vendorShop?.category || '',
    description: vendorShop?.description || '',
    address: vendorShop?.address || '',
    area: vendorShop?.area || '',
    city: vendorShop?.city || '',
    pincode: vendorShop?.pincode || '',
    phone: vendorShop?.phone || '',
    whatsappNumber: vendorShop?.whatsappNumber || '',
    openingHours: vendorShop?.openingHours || '',
    logoUrl: vendorShop?.logoUrl || '',
    coverImageUrl: vendorShop?.coverImageUrl || '',
  });

  useEffect(() => {
    if (vendorShop) {
      setShopForm({
        shopName: vendorShop.shopName || '',
        category: vendorShop.category || '',
        description: vendorShop.description || '',
        address: vendorShop.address || '',
        area: vendorShop.area || '',
        city: vendorShop.city || '',
        pincode: vendorShop.pincode || '',
        phone: vendorShop.phone || '',
        whatsappNumber: vendorShop.whatsappNumber || '',
        openingHours: vendorShop.openingHours || '',
        logoUrl: vendorShop.logoUrl || '',
        coverImageUrl: vendorShop.coverImageUrl || '',
      });
    }
  }, [vendorShop]);

  // Owner Account Settings State
  const [ownerForm, setOwnerForm] = useState({
    fullName: userProfile?.fullName || '',
    email: userProfile?.email || '',
    phone: userProfile?.phone || '',
  });

  useEffect(() => {
    if (userProfile) {
      setOwnerForm({
        fullName: userProfile.fullName,
        email: userProfile.email,
        phone: userProfile.phone,
      });
    }
  }, [userProfile]);

  // Validation & Loading states
  const [productErrors, setProductErrors] = useState<Record<string, string>>({});
  const [shopErrors, setShopErrors] = useState<Record<string, string>>({});
  const [ownerErrors, setOwnerErrors] = useState<Record<string, string>>({});
  const [offerErrors, setOfferErrors] = useState<Record<string, string>>({});
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [isSavingShop, setIsSavingShop] = useState(false);
  const [isSavingOffer, setIsSavingOffer] = useState(false);

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onResult: (url: string) => void,
    label: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const folder = label.toLowerCase().includes('product') ? 'products' : 'shops';
      const storageRes = await uploadImageToSupabaseStorage(file, folder);
      if (storageRes.url) {
        onResult(storageRes.url);
        addToast(`${label} uploaded to Supabase Storage`, 'success');
        return;
      }
      const dataUrl = await readImageFileAsDataUrl(file, 2);
      onResult(dataUrl);
      addToast(`${label} loaded for preview (local fallback)`, 'info');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to read selected image.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const validateProductForm = () => {
    const errs: Record<string, string> = {};
    const nameCheck = validateRequiredText(productForm.productName, 'Product name', 2);
    if (!nameCheck.valid && nameCheck.error) errs.productName = nameCheck.error;

    if (!Number.isFinite(Number(productForm.price)) || Number(productForm.price) <= 0) {
      errs.price = 'Price must be greater than ₹0.';
    }
    if (
      productForm.originalPrice !== undefined &&
      Number(productForm.originalPrice) > 0 &&
      Number(productForm.originalPrice) < Number(productForm.price)
    ) {
      errs.originalPrice = 'MRP cannot be lower than the selling price.';
    }
    if (!Number.isFinite(Number(productForm.stock)) || Number(productForm.stock) < 0) {
      errs.stock = 'Stock units cannot be negative.';
    }
    const imgCheck = validateRequiredText(productForm.imageUrl, 'Product image URL', 5);
    if (!imgCheck.valid && imgCheck.error) errs.imageUrl = imgCheck.error;

    setProductErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleOpenEditProduct = (prod: Product) => {
    setEditingProduct(prod);
    setProductErrors({});
    setProductForm({
      productName: prod.productName,
      category: String(prod.category),
      gender: prod.gender || 'All',
      description: prod.description,
      price: prod.price,
      originalPrice: prod.originalPrice || prod.price,
      stock: prod.stock,
      availability:
        prod.availability || (prod.stock > 0 ? 'Available' : 'Out of Stock'),
      imageUrl: prod.imageUrl,
      sizes: prod.sizes,
      fabric: prod.fabric || '',
      fit: prod.fit || '',
    });
    setIsEditModalOpen(true);
  };

  const handleSaveEditedProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    if (!validateProductForm()) {
      addToast('Please fix the highlighted product fields.', 'error');
      return;
    }
    setIsSavingProduct(true);
    try {
      await updateVendorProduct(editingProduct.productId, {
        productName: productForm.productName.trim(),
        category: productForm.category,
        gender: productForm.gender,
        description: productForm.description.trim(),
        price: Number(productForm.price),
        originalPrice: Number(productForm.originalPrice) || Number(productForm.price),
        stock: Number(productForm.stock),
        availability: productForm.availability,
        imageUrl: productForm.imageUrl.trim(),
        sizes: productForm.sizes.length > 0 ? productForm.sizes : ['Free Size'],
        fabric: productForm.fabric,
        fit: productForm.fit,
      });
      setIsEditModalOpen(false);
      setEditingProduct(null);
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateProductForm()) {
      addToast('Please fix the highlighted product fields.', 'error');
      return;
    }
    setIsSavingProduct(true);
    try {
      await addVendorProduct({
        productName: productForm.productName.trim(),
        category: productForm.category,
        gender: productForm.gender,
        description: productForm.description.trim() || 'Quality local store product.',
        price: Number(productForm.price),
        originalPrice: Number(productForm.originalPrice) || Number(productForm.price),
        stock:
          productForm.availability === 'Out of Stock'
            ? 0
            : Math.max(0, Number(productForm.stock)),
        availability: productForm.availability,
        imageUrl: productForm.imageUrl.trim(),
        sizes: productForm.sizes.length > 0 ? productForm.sizes : ['Free Size'],
        colors: [{ name: 'Standard', hex: '#111111' }],
        active: true,
        fabric: productForm.fabric || undefined,
        fit: productForm.fit || undefined,
        shopId: vendorShop?.shopId,
        shopName: vendorShop?.shopName,
      });
      setProductForm(blankProductForm);
      setProductErrors({});
      setActiveTab('products');
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleSaveShopSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorShop) return;
    const errs: Record<string, string> = {};
    const shopCheck = validateRequiredText(shopForm.shopName, 'Shop name', 2);
    if (!shopCheck.valid && shopCheck.error) errs.shopName = shopCheck.error;

    const phoneCheck = validatePhone(shopForm.phone);
    if (!phoneCheck.valid && phoneCheck.error) errs.phone = phoneCheck.error;

    const waCheck = validatePhone(shopForm.whatsappNumber);
    if (!waCheck.valid && waCheck.error) errs.whatsappNumber = waCheck.error;

    const addrCheck = validateRequiredText(shopForm.address, 'Physical address', 5);
    if (!addrCheck.valid && addrCheck.error) errs.address = addrCheck.error;

    const cityCheck = validateRequiredText(shopForm.city, 'City', 2);
    if (!cityCheck.valid && cityCheck.error) errs.city = cityCheck.error;

    const pinCheck = validatePincode(shopForm.pincode, false);
    if (!pinCheck.valid && pinCheck.error) errs.pincode = pinCheck.error;

    const hoursCheck = validateRequiredText(shopForm.openingHours, 'Opening hours', 3);
    if (!hoursCheck.valid && hoursCheck.error) errs.openingHours = hoursCheck.error;

    setShopErrors(errs);
    if (Object.keys(errs).length > 0) {
      addToast('Please correct the highlighted shop profile fields.', 'error');
      return;
    }

    setIsSavingShop(true);
    try {
      await updateShopDetails(vendorShop.shopId, {
        ...shopForm,
        shopName: shopForm.shopName.trim(),
        phone: phoneCheck.cleaned,
        whatsappNumber: waCheck.cleaned,
        address: shopForm.address.trim(),
        city: shopForm.city.trim(),
        pincode: shopForm.pincode.trim(),
        openingHours: shopForm.openingHours.trim(),
      });
    } finally {
      setIsSavingShop(false);
    }
  };

  const handleSaveOwnerAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const nameCheck = validateRequiredText(ownerForm.fullName, 'Owner name', 2);
    if (!nameCheck.valid && nameCheck.error) errs.fullName = nameCheck.error;

    const emailCheck = validateEmail(ownerForm.email);
    if (!emailCheck.valid && emailCheck.error) errs.email = emailCheck.error;

    const phoneCheck = validatePhone(ownerForm.phone);
    if (!phoneCheck.valid && phoneCheck.error) errs.phone = phoneCheck.error;

    setOwnerErrors(errs);
    if (Object.keys(errs).length > 0) {
      addToast('Please correct the highlighted account fields.', 'error');
      return;
    }

    updateUserProfile({
      fullName: ownerForm.fullName.trim(),
      email: ownerForm.email.trim(),
      phone: phoneCheck.cleaned,
    });
  };

  const isPendingApproval =
    vendorShop?.status === 'pending' || (vendorApp && vendorApp.status === 'pending');

  const unreadEnquiries = vendorEnquiries.filter((e) => e.status === 'new').length;
  const totalProductViews = vendorProducts.reduce(
    (sum, p) => sum + (p.viewsCount || 0),
    0
  );
  const topViewedProducts = useMemo(
    () =>
      [...vendorProducts]
        .sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0))
        .slice(0, 5),
    [vendorProducts]
  );

  const sidebarItems: SidebarItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'shop', label: 'My Shop Profile', icon: <Store className="w-4 h-4" /> },
    { id: 'products', label: 'Manage Products', icon: <Package className="w-4 h-4" />, badge: vendorProducts.length },
    { id: 'addProduct', label: 'Add Product', icon: <PlusSquare className="w-4 h-4" /> },
    { id: 'enquiries', label: 'Customer Enquiries', icon: <MessageCircle className="w-4 h-4" />, badge: unreadEnquiries },
    { id: 'offers', label: 'Offers & Deals', icon: <BadgePercent className="w-4 h-4" />, badge: vendorOffers.length },
    { id: 'analytics', label: 'Store Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'settings', label: 'Account Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-obsidian-950 text-ivory-100 pb-20">
      {/* Header Bar */}
      <div className="bg-obsidian-900 border-b border-ivory-100/10 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-sm border border-gold-400/50 overflow-hidden bg-obsidian-950 shrink-0">
              <ImageWithFallback
                src={vendorShop?.logoUrl}
                alt={vendorShop?.shopName || 'Shop Logo'}
                fallbackType="shop"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-heading text-xl sm:text-2xl font-bold text-ivory-50">
                  {vendorShop?.shopName || 'Shop Owner Dashboard'}
                </h1>
                <StatusBadge
                  label={
                    vendorShop?.status === 'approved'
                      ? 'Verified & Live'
                      : vendorShop?.status === 'suspended'
                      ? 'Suspended'
                      : 'Pending Verification'
                  }
                />
              </div>
              <p className="text-xs text-ivory-300/70 mt-1">
                {vendorShop?.city} • {vendorShop?.category}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {vendorShop && (
              <Link to={`/shop/${vendorShop.shopId}`}>
                <Button variant="secondary" size="sm" leftIcon={<ExternalLink className="w-3.5 h-3.5" />}>
                  View Storefront
                </Button>
              </Link>
            )}
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setProductForm(blankProductForm);
                setActiveTab('addProduct');
              }}
            >
              Add Product
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {isPendingApproval && (
          <div className="p-4 rounded-sm bg-amber-500/10 border border-amber-500/35 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-200/90 leading-relaxed">
              <strong className="block font-semibold text-amber-200 mb-0.5">
                Application Pending Verification
              </strong>
              Your shop registration is currently under admin review. You can upload your logo, shop description, and add products right now—your catalog will go live publicly once approved.
            </div>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-8">
          <DashboardSidebar
            title="Shop Owner Console"
            subtitle={vendorShop?.shopName}
            items={sidebarItems}
            activeId={activeTab}
            onSelect={(id) => setActiveTab(id as VendorTab)}
            footerAction={
              <Button
                variant="ghost"
                size="xs"
                leftIcon={<LogOut className="w-3.5 h-3.5" />}
                onClick={() => {
                  logoutUser();
                  navigate('/login');
                }}
                className="w-full justify-start text-red-400 hover:text-red-300"
              >
                Sign Out
              </Button>
            }
          />

          <main className="flex-1 min-w-0 space-y-6">
            {/* TAB: OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-5 bg-obsidian-900 border border-ivory-100/10 rounded-sm">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-ivory-300/70">
                      Listed Products
                    </p>
                    <p className="font-heading text-3xl font-bold text-ivory-50 mt-1 tabular-nums">
                      {vendorProducts.length}
                    </p>
                    <p className="text-xs text-emerald-400 mt-1 tabular-nums">
                      {vendorProducts.filter((p) => p.stock > 0).length} available
                    </p>
                  </div>

                  <div className="p-5 bg-obsidian-900 border border-ivory-100/10 rounded-sm">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-ivory-300/70">
                      Shop Enquiries
                    </p>
                    <p className="font-heading text-3xl font-bold text-gold-400 mt-1 tabular-nums">
                      {vendorEnquiries.length}
                    </p>
                    <p className="text-xs text-amber-300 mt-1 tabular-nums">
                      {unreadEnquiries} unread leads
                    </p>
                  </div>

                  <div className="p-5 bg-obsidian-900 border border-ivory-100/10 rounded-sm">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-ivory-300/70">
                      Storefront Views
                    </p>
                    <p className="font-heading text-3xl font-bold text-ivory-50 mt-1 tabular-nums">
                      {vendorShop?.viewsCount || 0}
                    </p>
                    <p className="text-xs text-ivory-300/60 mt-1 tabular-nums">
                      {vendorShop?.whatsappClicks || 0} WhatsApp clicks
                    </p>
                  </div>

                  <div className="p-5 bg-obsidian-900 border border-ivory-100/10 rounded-sm">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-ivory-300/70">
                      Shop Rating
                    </p>
                    <p className="font-heading text-3xl font-bold text-gold-400 mt-1 tabular-nums flex items-center gap-1.5">
                      <span>{vendorShop?.rating?.toFixed(1) || '5.0'}</span>
                      <Star className="w-5 h-5 fill-current" />
                    </p>
                    <p className="text-xs text-ivory-300/60 mt-1 tabular-nums">
                      {vendorShop?.reviewCount || 0} reviews
                    </p>
                  </div>
                </div>

                {/* Recent Enquiries Snapshot */}
                <div className="p-6 bg-obsidian-900 border border-ivory-100/10 rounded-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading text-base uppercase tracking-wider text-ivory-50">
                      Recent Buyer Enquiries
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('enquiries')}
                      className="text-xs text-gold-400 hover:underline cursor-pointer"
                    >
                      Manage All Leads
                    </button>
                  </div>

                  {vendorEnquiries.length === 0 ? (
                    <p className="text-xs text-ivory-300/60 py-4">
                      No buyer enquiries received yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {vendorEnquiries.slice(0, 4).map((enq) => (
                        <div
                          key={enq.enquiryId}
                          className="p-3.5 bg-obsidian-950 border border-ivory-100/10 rounded-sm flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-ivory-50">{enq.customerName}</p>
                            <p className="text-ivory-300/70 truncate">
                              {enq.productName ? `${enq.productName} — ` : ''}
                              {enq.message}
                            </p>
                          </div>
                          <StatusBadge label={enq.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB: MY SHOP PROFILE */}
            {activeTab === 'shop' && (
              <div className="bg-obsidian-900 border border-ivory-100/10 rounded-sm p-6 sm:p-8 space-y-6">
                <div>
                  <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                    Storefront Profile &amp; Branding
                  </h2>
                  <p className="text-xs text-ivory-300/70 mt-1">
                    Update public store details, opening hours, logo, cover banner, and WhatsApp lead number.
                  </p>
                </div>

                <form noValidate onSubmit={handleSaveShopSettings} className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Shop Name *"
                      required
                      error={shopErrors.shopName}
                      value={shopForm.shopName}
                      onChange={(e) => {
                        setShopForm({ ...shopForm, shopName: e.target.value });
                        if (shopErrors.shopName) setShopErrors((p) => ({ ...p, shopName: '' }));
                      }}
                    />
                    <div className="space-y-1.5">
                      <label className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                        Primary Category *
                      </label>
                      <select
                        value={shopForm.category}
                        onChange={(e) => setShopForm({ ...shopForm, category: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-obsidian-950 border border-ivory-100/15 focus:border-gold-400 rounded-sm text-sm text-ivory-50 outline-none cursor-pointer"
                      >
                        {categoryOptions.map((c) => (
                          <option key={c} value={c} className="bg-obsidian-950">
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Input
                      label="Phone *"
                      type="tel"
                      required
                      error={shopErrors.phone}
                      value={shopForm.phone}
                      onChange={(e) => {
                        setShopForm({ ...shopForm, phone: e.target.value });
                        if (shopErrors.phone) setShopErrors((p) => ({ ...p, phone: '' }));
                      }}
                    />
                    <Input
                      label="WhatsApp Number *"
                      type="tel"
                      required
                      error={shopErrors.whatsappNumber}
                      value={shopForm.whatsappNumber}
                      onChange={(e) => {
                        setShopForm({ ...shopForm, whatsappNumber: e.target.value });
                        if (shopErrors.whatsappNumber)
                          setShopErrors((p) => ({ ...p, whatsappNumber: '' }));
                      }}
                    />
                    <div className="sm:col-span-2">
                      <Input
                        label="Physical Address *"
                        required
                        error={shopErrors.address}
                        value={shopForm.address}
                        onChange={(e) => {
                          setShopForm({ ...shopForm, address: e.target.value });
                          if (shopErrors.address) setShopErrors((p) => ({ ...p, address: '' }));
                        }}
                      />
                    </div>
                    <Input
                      label="Area / Neighbourhood"
                      value={shopForm.area}
                      onChange={(e) => setShopForm({ ...shopForm, area: e.target.value })}
                    />
                    <Input
                      label="City *"
                      required
                      error={shopErrors.city}
                      value={shopForm.city}
                      onChange={(e) => {
                        setShopForm({ ...shopForm, city: e.target.value });
                        if (shopErrors.city) setShopErrors((p) => ({ ...p, city: '' }));
                      }}
                    />
                    <Input
                      label="PIN Code"
                      error={shopErrors.pincode}
                      value={shopForm.pincode}
                      onChange={(e) => {
                        setShopForm({ ...shopForm, pincode: e.target.value });
                        if (shopErrors.pincode) setShopErrors((p) => ({ ...p, pincode: '' }));
                      }}
                    />
                    <Input
                      label="Opening Hours *"
                      required
                      error={shopErrors.openingHours}
                      value={shopForm.openingHours}
                      onChange={(e) => {
                        setShopForm({ ...shopForm, openingHours: e.target.value });
                        if (shopErrors.openingHours)
                          setShopErrors((p) => ({ ...p, openingHours: '' }));
                      }}
                    />
                    <div className="sm:col-span-2">
                      <Textarea
                        label="Storefront Description"
                        rows={3}
                        value={shopForm.description}
                        onChange={(e) => setShopForm({ ...shopForm, description: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* Logo & Cover Upload */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-ivory-100/10">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                          Shop Logo
                        </span>
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-obsidian-950 border border-gold-400/35 text-[11px] text-gold-400 cursor-pointer hover:bg-obsidian-800">
                          <Upload className="w-3 h-3" />
                          <span>Upload File</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              handleFileUpload(
                                e,
                                (url) => setShopForm((prev) => ({ ...prev, logoUrl: url })),
                                'Logo'
                              )
                            }
                            className="sr-only"
                          />
                        </label>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-16 h-16 rounded-sm overflow-hidden border border-ivory-100/15 bg-obsidian-950 shrink-0">
                          <ImageWithFallback
                            src={shopForm.logoUrl}
                            alt="Logo preview"
                            fallbackType="shop"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1">
                          <Input
                            type="url"
                            value={shopForm.logoUrl}
                            onChange={(e) => setShopForm({ ...shopForm, logoUrl: e.target.value })}
                            placeholder="Logo image URL"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                          Cover Banner
                        </span>
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-obsidian-950 border border-gold-400/35 text-[11px] text-gold-400 cursor-pointer hover:bg-obsidian-800">
                          <Upload className="w-3 h-3" />
                          <span>Upload File</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              handleFileUpload(
                                e,
                                (url) => setShopForm((prev) => ({ ...prev, coverImageUrl: url })),
                                'Cover Photo'
                              )
                            }
                            className="sr-only"
                          />
                        </label>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-24 h-16 rounded-sm overflow-hidden border border-ivory-100/15 bg-obsidian-950 shrink-0">
                          <ImageWithFallback
                            src={shopForm.coverImageUrl}
                            alt="Cover preview"
                            fallbackType="shop"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1">
                          <Input
                            type="url"
                            value={shopForm.coverImageUrl}
                            onChange={(e) =>
                              setShopForm({ ...shopForm, coverImageUrl: e.target.value })
                            }
                            placeholder="Cover photo URL"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" variant="primary" isLoading={isSavingShop}>
                      Save Store Profile
                    </Button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB: MANAGE PRODUCTS */}
            {activeTab === 'products' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                      Manage Products ({vendorProducts.length})
                    </h2>
                    <p className="text-xs text-ivory-300/70">
                      Update prices, stock availability states, or edit product listings.
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus className="w-4 h-4" />}
                    onClick={() => {
                      setProductForm(blankProductForm);
                      setActiveTab('addProduct');
                    }}
                  >
                    New Product
                  </Button>
                </div>

                {vendorProducts.length === 0 ? (
                  <EmptyState
                    icon={<Package className="w-6 h-6" />}
                    title="No Products Listed Yet"
                    description="Add your store's first item with photo, pricing, and live availability."
                    actionLabel="Add First Product"
                    onAction={() => {
                      setProductForm(blankProductForm);
                      setActiveTab('addProduct');
                    }}
                  />
                ) : (
                  <div className="bg-obsidian-900 border border-ivory-100/10 rounded-sm overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-obsidian-950/70 border-b border-ivory-100/10 text-[10px] uppercase tracking-[0.18em] text-ivory-300/75">
                          <th className="py-3.5 px-4">Product</th>
                          <th className="py-3.5 px-4">Category</th>
                          <th className="py-3.5 px-4">Price</th>
                          <th className="py-3.5 px-4">Availability</th>
                          <th className="py-3.5 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ivory-100/5">
                        {vendorProducts.map((p) => {
                          const currentAvail: ProductAvailability =
                            p.availability ||
                            (p.stock > 0 ? 'Available' : 'Out of Stock');
                          return (
                            <tr key={p.productId} className="hover:bg-obsidian-950/40">
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-11 h-12 rounded-sm overflow-hidden bg-obsidian-950 border border-ivory-100/10 shrink-0">
                                    <ImageWithFallback
                                      src={p.imageUrl}
                                      alt={p.productName}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-semibold text-ivory-50 truncate max-w-[200px]">
                                      {p.productName}
                                    </p>
                                    <p className="text-[11px] text-ivory-300/60 tabular-nums">
                                      Stock: {p.stock} • {p.viewsCount || 0} views
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-ivory-200">{p.category}</td>
                              <td className="py-3.5 px-4 tabular-nums">
                                <span className="font-semibold text-gold-400">
                                  ₹{p.price.toLocaleString('en-IN')}
                                </span>
                                {p.originalPrice && p.originalPrice > p.price && (
                                  <span className="block text-[10px] text-ivory-300/50 line-through">
                                    ₹{p.originalPrice.toLocaleString('en-IN')}
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-4">
                                <select
                                  value={currentAvail}
                                  onChange={(e) =>
                                    updateProductAvailability(
                                      p.productId,
                                      e.target.value as ProductAvailability
                                    )
                                  }
                                  aria-label={`Availability for ${p.productName}`}
                                  className="px-2.5 py-1.5 bg-obsidian-950 border border-ivory-100/15 focus:border-gold-400 rounded-sm text-xs text-ivory-100 outline-none cursor-pointer"
                                >
                                  {AVAILABILITY_OPTIONS.map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditProduct(p)}
                                    className="p-1.5 rounded-sm bg-obsidian-950 border border-ivory-100/10 text-ivory-200 hover:text-gold-400 cursor-pointer"
                                    aria-label={`Edit ${p.productName}`}
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteProductId(p.productId)}
                                    className="p-1.5 rounded-sm bg-obsidian-950 border border-ivory-100/10 text-ivory-200 hover:text-red-400 cursor-pointer"
                                    aria-label={`Delete ${p.productName}`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB: ADD PRODUCT */}
            {activeTab === 'addProduct' && (
              <div className="bg-obsidian-900 border border-ivory-100/10 rounded-sm p-6 sm:p-8 space-y-6">
                <div>
                  <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                    Publish New Product
                  </h2>
                  <p className="text-xs text-ivory-300/70 mt-1">
                    Add a new item to {vendorShop?.shopName || 'your store'} across any marketplace category.
                  </p>
                </div>

                <form noValidate onSubmit={handleCreateProduct} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <Input
                        label="Product Name *"
                        required
                        error={productErrors.productName}
                        value={productForm.productName}
                        onChange={(e) => {
                          setProductForm({ ...productForm, productName: e.target.value });
                          if (productErrors.productName)
                            setProductErrors((p) => ({ ...p, productName: '' }));
                        }}
                        placeholder="e.g. Cold-Pressed Groundnut Oil (1L) or Linen Blazer"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                        Category *
                      </label>
                      <select
                        value={productForm.category}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            category: e.target.value as ProductCategory,
                          })
                        }
                        className="w-full px-3.5 py-2.5 bg-obsidian-950 border border-ivory-100/15 focus:border-gold-400 rounded-sm text-sm text-ivory-50 outline-none cursor-pointer"
                      >
                        {categoryOptions.map((c) => (
                          <option key={c} value={c} className="bg-obsidian-950">
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                        Demographic / Segment
                      </label>
                      <select
                        value={productForm.gender}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            gender: e.target.value as 'Men' | 'Women' | 'Kids' | 'All',
                          })
                        }
                        className="w-full px-3.5 py-2.5 bg-obsidian-950 border border-ivory-100/15 focus:border-gold-400 rounded-sm text-sm text-ivory-50 outline-none cursor-pointer"
                      >
                        <option value="All">General / All</option>
                        <option value="Men">Men Only</option>
                        <option value="Women">Women Only</option>
                        <option value="Kids">Kids Only</option>
                      </select>
                    </div>

                    <Input
                      label="Selling Price (₹) *"
                      type="number"
                      min="1"
                      required
                      error={productErrors.price}
                      value={productForm.price}
                      onChange={(e) => {
                        setProductForm({ ...productForm, price: Number(e.target.value) });
                        if (productErrors.price) setProductErrors((p) => ({ ...p, price: '' }));
                      }}
                    />

                    <Input
                      label="MRP / Original Price (₹)"
                      type="number"
                      min="1"
                      error={productErrors.originalPrice}
                      value={productForm.originalPrice}
                      onChange={(e) => {
                        setProductForm({
                          ...productForm,
                          originalPrice: Number(e.target.value),
                        });
                        if (productErrors.originalPrice)
                          setProductErrors((p) => ({ ...p, originalPrice: '' }));
                      }}
                    />

                    <Input
                      label="Stock Units *"
                      type="number"
                      min="0"
                      required
                      error={productErrors.stock}
                      value={productForm.stock}
                      onChange={(e) => {
                        setProductForm({ ...productForm, stock: Number(e.target.value) });
                        if (productErrors.stock) setProductErrors((p) => ({ ...p, stock: '' }));
                      }}
                    />

                    <div className="space-y-1.5">
                      <label className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                        Availability Status
                      </label>
                      <select
                        value={productForm.availability}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            availability: e.target.value as ProductAvailability,
                          })
                        }
                        className="w-full px-3.5 py-2.5 bg-obsidian-950 border border-ivory-100/15 focus:border-gold-400 rounded-sm text-sm text-ivory-50 outline-none cursor-pointer"
                      >
                        {AVAILABILITY_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Product Photo Upload + URL + Preview */}
                  <div className="space-y-3 pt-2 border-t border-ivory-100/10">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                        Product Image *
                      </span>
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-obsidian-950 border border-gold-400/35 text-[11px] text-gold-400 cursor-pointer hover:bg-obsidian-800">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            handleFileUpload(
                              e,
                              (url) => setProductForm((prev) => ({ ...prev, imageUrl: url })),
                              'Product Image'
                            )
                          }
                          className="sr-only"
                        />
                      </label>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="w-20 h-24 rounded-sm overflow-hidden border border-ivory-100/15 bg-obsidian-950 shrink-0">
                        <ImageWithFallback
                          src={productForm.imageUrl}
                          alt="Product preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1">
                        <Input
                          type="url"
                          required
                          error={productErrors.imageUrl}
                          value={productForm.imageUrl}
                          onChange={(e) => {
                            setProductForm({ ...productForm, imageUrl: e.target.value });
                            if (productErrors.imageUrl)
                              setProductErrors((p) => ({ ...p, imageUrl: '' }));
                          }}
                          placeholder="https://..."
                        />
                      </div>
                    </div>
                  </div>

                  {/* Sizes */}
                  <div className="space-y-2">
                    <span className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                      Variants / Sizes
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {ALL_SIZES.map((sz) => {
                        const selected = productForm.sizes.includes(sz);
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() =>
                              setProductForm({
                                ...productForm,
                                sizes: selected
                                  ? productForm.sizes.filter((s) => s !== sz)
                                  : [...productForm.sizes, sz],
                              })
                            }
                            className={`px-3 py-1.5 rounded-sm text-xs font-semibold border cursor-pointer transition-colors ${
                              selected
                                ? 'bg-gold-500 border-gold-400 text-obsidian-950'
                                : 'bg-obsidian-950 border-ivory-100/15 text-ivory-300 hover:text-ivory-50'
                            }`}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <Textarea
                    label="Description & Care Notes"
                    rows={3}
                    value={productForm.description}
                    onChange={(e) =>
                      setProductForm({ ...productForm, description: e.target.value })
                    }
                    placeholder="Key highlights, weight, material, or warranty details..."
                  />

                  <div className="flex justify-end gap-3">
                    <Button variant="ghost" onClick={() => setActiveTab('products')}>
                      Cancel
                    </Button>
                    <Button type="submit" variant="primary" isLoading={isSavingProduct}>
                      Publish Product
                    </Button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB: CUSTOMER ENQUIRIES */}
            {activeTab === 'enquiries' && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                    Customer Enquiries &amp; Leads ({vendorEnquiries.length})
                  </h2>
                  <p className="text-xs text-ivory-300/70">
                    Respond to customer enquiries directly on WhatsApp or update follow-up status.
                  </p>
                </div>

                {vendorEnquiries.length === 0 ? (
                  <EmptyState
                    icon={<MessageCircle className="w-6 h-6" />}
                    title="No Customer Enquiries"
                    description="Direct product enquiries and store visit requests from customers will appear here."
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {vendorEnquiries.map((enq) => {
                      const replyText = `Hello ${enq.customerName}, this is ${vendorShop?.shopName}. Thank you for your enquiry${
                        enq.productName ? ` about "${enq.productName}"` : ''
                      }. How can we assist you?`;
                      const replyUrl = buildWhatsAppUrl(enq.customerPhone, replyText);

                      return (
                        <div
                          key={enq.enquiryId}
                          className="p-5 rounded-sm bg-obsidian-900 border border-ivory-100/10 flex flex-col justify-between space-y-4"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-xs text-gold-400 font-semibold">
                                {enq.enquiryId}
                              </span>
                              <StatusBadge label={enq.status} />
                            </div>

                            <div>
                              <h3 className="text-sm font-bold text-ivory-50">{enq.customerName}</h3>
                              <p className="text-xs text-ivory-300/70 tabular-nums">
                                {enq.customerPhone}
                                {enq.customerEmail && ` • ${enq.customerEmail}`}
                              </p>
                            </div>

                            {enq.productName && (
                              <div className="p-2.5 rounded-sm bg-obsidian-950 border border-ivory-100/10 text-xs text-gold-400">
                                Product: <strong>{enq.productName}</strong>
                                {enq.productPrice && ` (₹${enq.productPrice.toLocaleString('en-IN')})`}
                              </div>
                            )}

                            <p className="text-xs text-ivory-200 bg-obsidian-950 p-3 rounded-sm border border-ivory-100/5 leading-relaxed">
                              "{enq.message}"
                            </p>
                          </div>

                          <div className="pt-3 border-t border-ivory-100/10 flex items-center justify-between gap-2">
                            <a
                              href={replyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => updateEnquiryStatus(enq.enquiryId, 'contacted')}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-sm bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 hover:bg-emerald-500/25 text-xs font-semibold"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>Reply on WhatsApp</span>
                            </a>
                            <Button
                              variant="secondary"
                              size="xs"
                              onClick={() =>
                                updateEnquiryStatus(
                                  enq.enquiryId,
                                  enq.status === 'resolved' ? 'new' : 'resolved'
                                )
                              }
                            >
                              {enq.status === 'resolved' ? 'Reopen' : 'Mark Resolved'}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB: OFFERS & DEALS */}
            {activeTab === 'offers' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                      Store Offers &amp; Deals ({vendorOffers.length})
                    </h2>
                    <p className="text-xs text-ivory-300/70">
                      Publish discounts featured across LocalBiz home and your storefront.
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus className="w-4 h-4" />}
                    onClick={() => setIsAddingOffer(!isAddingOffer)}
                  >
                    {isAddingOffer ? 'Cancel' : 'Create Offer'}
                  </Button>
                </div>

                {isAddingOffer && (
                  <form
                    noValidate
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const errs: Record<string, string> = {};
                      const titleCheck = validateRequiredText(newOfferForm.title, 'Offer title', 3);
                      if (!titleCheck.valid && titleCheck.error) errs.title = titleCheck.error;
                      const discountCheck = validateRequiredText(
                        newOfferForm.discountValue,
                        'Discount label',
                        2
                      );
                      if (!discountCheck.valid && discountCheck.error)
                        errs.discountValue = discountCheck.error;

                      setOfferErrors(errs);
                      if (Object.keys(errs).length > 0 || !vendorShop) {
                        addToast('Please complete the offer title and discount label.', 'error');
                        return;
                      }
                      setIsSavingOffer(true);
                      try {
                        await addOffer({
                          shopId: vendorShop.shopId,
                          shopName: vendorShop.shopName,
                          title: newOfferForm.title.trim(),
                          discountValue: newOfferForm.discountValue.trim(),
                          promoCode: newOfferForm.promoCode.trim().toUpperCase() || 'LOCALDEAL',
                          description:
                            newOfferForm.description.trim() || 'Limited-time local shop offer.',
                          isActive: true,
                        });
                        setNewOfferForm({
                          title: '',
                          discountValue: '20% OFF',
                          promoCode: '',
                          description: '',
                        });
                        setOfferErrors({});
                        setIsAddingOffer(false);
                      } finally {
                        setIsSavingOffer(false);
                      }
                    }}
                    className="p-6 bg-obsidian-900 border border-gold-400/35 rounded-sm space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <Input
                        label="Offer Title *"
                        required
                        error={offerErrors.title}
                        placeholder="e.g. Weekend Pantry Deal"
                        value={newOfferForm.title}
                        onChange={(e) => {
                          setNewOfferForm({ ...newOfferForm, title: e.target.value });
                          if (offerErrors.title) setOfferErrors((p) => ({ ...p, title: '' }));
                        }}
                      />
                      <Input
                        label="Discount Label *"
                        required
                        error={offerErrors.discountValue}
                        placeholder="e.g. 20% OFF"
                        value={newOfferForm.discountValue}
                        onChange={(e) => {
                          setNewOfferForm({ ...newOfferForm, discountValue: e.target.value });
                          if (offerErrors.discountValue)
                            setOfferErrors((p) => ({ ...p, discountValue: '' }));
                        }}
                      />
                      <Input
                        label="Promo Code"
                        placeholder="e.g. WEEKEND20"
                        value={newOfferForm.promoCode}
                        onChange={(e) =>
                          setNewOfferForm({ ...newOfferForm, promoCode: e.target.value })
                        }
                      />
                    </div>
                    <Textarea
                      label="Terms / Description"
                      rows={2}
                      value={newOfferForm.description}
                      onChange={(e) =>
                        setNewOfferForm({ ...newOfferForm, description: e.target.value })
                      }
                      placeholder="Valid on store visits and direct orders..."
                    />
                    <div className="flex justify-end gap-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setIsAddingOffer(false);
                          setOfferErrors({});
                        }}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" variant="primary" size="sm" isLoading={isSavingOffer}>
                        Publish Offer
                      </Button>
                    </div>
                  </form>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {vendorOffers.map((offer) => (
                    <div
                      key={offer.id}
                      className="p-5 rounded-sm bg-obsidian-900 border border-ivory-100/10 flex flex-col justify-between space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge label={offer.discountValue || 'OFFER'} tone="success" />
                        <span className="font-mono text-xs text-gold-400 bg-obsidian-950 px-2 py-0.5 border border-gold-400/25 rounded-sm">
                          {offer.promoCode || 'IN-STORE'}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-heading text-base font-bold text-ivory-50">
                          {offer.title}
                        </h3>
                        <p className="text-xs text-ivory-300/75 mt-1">{offer.description}</p>
                      </div>
                      <div className="pt-3 border-t border-ivory-100/10 flex items-center justify-between text-xs">
                        <button
                          type="button"
                          onClick={() => toggleOfferActive(offer.id)}
                          className={`font-semibold cursor-pointer ${
                            offer.isActive !== false ? 'text-emerald-400' : 'text-ivory-300/50'
                          }`}
                        >
                          {offer.isActive !== false ? 'Active' : 'Paused'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteOfferId(offer.id)}
                          className="text-red-400 hover:text-red-300 font-semibold cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: ANALYTICS */}
            {activeTab === 'analytics' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                    Storefront Engagement Analytics
                  </h2>
                  <p className="text-xs text-ivory-300/70">
                    Real-time engagement tracked from storefront visits, product views, and WhatsApp enquiries.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-5 bg-obsidian-900 border border-ivory-100/10 rounded-sm">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-ivory-300/70 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-gold-400" />
                      <span>Shop Views</span>
                    </p>
                    <p className="font-heading text-3xl font-bold text-ivory-50 mt-1 tabular-nums">
                      {vendorShop?.viewsCount || 0}
                    </p>
                  </div>
                  <div className="p-5 bg-obsidian-900 border border-ivory-100/10 rounded-sm">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-ivory-300/70 flex items-center gap-1.5">
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                      <span>WhatsApp Clicks</span>
                    </p>
                    <p className="font-heading text-3xl font-bold text-emerald-400 mt-1 tabular-nums">
                      {vendorShop?.whatsappClicks || 0}
                    </p>
                  </div>
                  <div className="p-5 bg-obsidian-900 border border-ivory-100/10 rounded-sm">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-ivory-300/70">
                      Product Views
                    </p>
                    <p className="font-heading text-3xl font-bold text-gold-400 mt-1 tabular-nums">
                      {totalProductViews}
                    </p>
                  </div>
                  <div className="p-5 bg-obsidian-900 border border-ivory-100/10 rounded-sm">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-ivory-300/70">
                      Enquiries Submitted
                    </p>
                    <p className="font-heading text-3xl font-bold text-ivory-50 mt-1 tabular-nums">
                      {vendorEnquiries.length}
                    </p>
                  </div>
                </div>

                {/* Top Viewed Products Breakdown */}
                <div className="p-6 bg-obsidian-900 border border-ivory-100/10 rounded-sm space-y-4">
                  <h3 className="font-heading text-sm uppercase tracking-wider text-ivory-50">
                    Top Viewed Products
                  </h3>
                  {topViewedProducts.length === 0 ? (
                    <p className="text-xs text-ivory-300/60">No product view metrics yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {topViewedProducts.map((p) => {
                        const maxV = Math.max(
                          1,
                          ...topViewedProducts.map((item) => item.viewsCount || 0)
                        );
                        const views = p.viewsCount || 0;
                        const pct = Math.max(4, Math.round((views / maxV) * 100));
                        return (
                          <div key={p.productId} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-ivory-100 truncate pr-4">{p.productName}</span>
                              <span className="text-gold-400 font-mono tabular-nums shrink-0">
                                {views} views
                              </span>
                            </div>
                            <div className="h-2 bg-obsidian-950 border border-ivory-100/10 rounded-sm overflow-hidden">
                              <div
                                className="h-full bg-gold-500 transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB: ACCOUNT SETTINGS */}
            {activeTab === 'settings' && (
              <div className="bg-obsidian-900 border border-ivory-100/10 rounded-sm p-6 sm:p-8 space-y-6">
                <div>
                  <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                    Owner Account Settings
                  </h2>
                  <p className="text-xs text-ivory-300/70 mt-1">
                    Manage your personal shop owner credentials and contact details.
                  </p>
                </div>

                <form noValidate onSubmit={handleSaveOwnerAccount} className="space-y-4 max-w-xl">
                  <Input
                    label="Owner Full Name *"
                    required
                    error={ownerErrors.fullName}
                    leftIcon={<User className="w-4 h-4" />}
                    value={ownerForm.fullName}
                    onChange={(e) => {
                      setOwnerForm({ ...ownerForm, fullName: e.target.value });
                      if (ownerErrors.fullName) setOwnerErrors((p) => ({ ...p, fullName: '' }));
                    }}
                  />
                  <Input
                    label="Account Email *"
                    type="email"
                    required
                    error={ownerErrors.email}
                    value={ownerForm.email}
                    onChange={(e) => {
                      setOwnerForm({ ...ownerForm, email: e.target.value });
                      if (ownerErrors.email) setOwnerErrors((p) => ({ ...p, email: '' }));
                    }}
                  />
                  <Input
                    label="Personal Mobile *"
                    type="tel"
                    required
                    error={ownerErrors.phone}
                    value={ownerForm.phone}
                    onChange={(e) => {
                      setOwnerForm({ ...ownerForm, phone: e.target.value });
                      if (ownerErrors.phone) setOwnerErrors((p) => ({ ...p, phone: '' }));
                    }}
                  />
                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <Button type="submit" variant="primary" size="sm">
                      Save Account Details
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      leftIcon={<LogOut className="w-3.5 h-3.5" />}
                      onClick={() => {
                        logoutUser();
                        navigate('/login');
                      }}
                    >
                      Sign Out
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Edit Product Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Product"
        subtitle={editingProduct?.productName}
        maxWidthClass="max-w-2xl"
      >
        <form noValidate onSubmit={handleSaveEditedProduct} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Input
                label="Product Name *"
                required
                error={productErrors.productName}
                value={productForm.productName}
                onChange={(e) => {
                  setProductForm({ ...productForm, productName: e.target.value });
                  if (productErrors.productName)
                    setProductErrors((p) => ({ ...p, productName: '' }));
                }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                Category
              </label>
              <select
                value={productForm.category}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    category: e.target.value as ProductCategory,
                  })
                }
                className="w-full px-3.5 py-2.5 bg-obsidian-950 border border-ivory-100/15 rounded-sm text-sm text-ivory-50 outline-none"
              >
                {categoryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                Availability
              </label>
              <select
                value={productForm.availability}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    availability: e.target.value as ProductAvailability,
                  })
                }
                className="w-full px-3.5 py-2.5 bg-obsidian-950 border border-ivory-100/15 rounded-sm text-sm text-ivory-50 outline-none"
              >
                {AVAILABILITY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Price (₹)"
              type="number"
              min="1"
              required
              error={productErrors.price}
              value={productForm.price}
              onChange={(e) => {
                setProductForm({ ...productForm, price: Number(e.target.value) });
                if (productErrors.price) setProductErrors((p) => ({ ...p, price: '' }));
              }}
            />

            <Input
              label="Original Price / MRP (₹)"
              type="number"
              min="1"
              error={productErrors.originalPrice}
              value={productForm.originalPrice}
              onChange={(e) => {
                setProductForm({ ...productForm, originalPrice: Number(e.target.value) });
                if (productErrors.originalPrice)
                  setProductErrors((p) => ({ ...p, originalPrice: '' }));
              }}
            />

            <Input
              label="Stock Units"
              type="number"
              min="0"
              error={productErrors.stock}
              value={productForm.stock}
              onChange={(e) => {
                setProductForm({ ...productForm, stock: Number(e.target.value) });
                if (productErrors.stock) setProductErrors((p) => ({ ...p, stock: '' }));
              }}
            />

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                  Photo
                </span>
                <label className="text-[11px] text-gold-400 cursor-pointer hover:underline">
                  Upload File
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      handleFileUpload(
                        e,
                        (url) => setProductForm((prev) => ({ ...prev, imageUrl: url })),
                        'Product Photo'
                      )
                    }
                    className="sr-only"
                  />
                </label>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-sm overflow-hidden border border-ivory-100/15 bg-obsidian-950 shrink-0">
                  <ImageWithFallback
                    src={productForm.imageUrl}
                    alt="Edit preview"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1">
                  <Input
                    type="url"
                    error={productErrors.imageUrl}
                    value={productForm.imageUrl}
                    onChange={(e) => {
                      setProductForm({ ...productForm, imageUrl: e.target.value });
                      if (productErrors.imageUrl)
                        setProductErrors((p) => ({ ...p, imageUrl: '' }));
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <Textarea
            label="Description"
            rows={3}
            value={productForm.description}
            onChange={(e) =>
              setProductForm({ ...productForm, description: e.target.value })
            }
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isSavingProduct}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Product */}
      <ConfirmDialog
        isOpen={Boolean(confirmDeleteProductId)}
        onClose={() => setConfirmDeleteProductId(null)}
        onConfirm={() => {
          if (confirmDeleteProductId) deleteVendorProduct(confirmDeleteProductId);
        }}
        title="Delete Product"
        description="Are you sure you want to remove this product from your storefront catalog?"
        confirmLabel="Delete Product"
      />

      {/* Confirm Delete Offer */}
      <ConfirmDialog
        isOpen={Boolean(confirmDeleteOfferId)}
        onClose={() => setConfirmDeleteOfferId(null)}
        onConfirm={() => {
          if (confirmDeleteOfferId) deleteOffer(confirmDeleteOfferId);
        }}
        title="Remove Store Offer"
        description="Are you sure you want to delete this promotional offer?"
        confirmLabel="Remove Offer"
      />
    </div>
  );
};
