import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import {
  Appointment,
  StoreSettings,
  Order,
  OrderStatus,
  ProductSize,
  ProductAvailability,
  MarketplaceCategory,
  MarketplaceReport,
  GalleryItem,
} from '../types';
import {
  Users,
  Calendar,
  Clock,
  CheckCircle2,
  Search,
  Edit3,
  Trash2,
  Plus,
  LogOut,
  Layers,
  Settings as SettingsIcon,
  Image as ImageIcon,
  RefreshCw,
  Eye,
  Check,
  X,
  Phone,
  Sparkles,
  ExternalLink,
  Database,
  Copy,
  ShoppingBag,
  Truck,
  MapPin,
  Percent,
  Store,
  Star,
  Flag,
  FolderTree,
  UserCheck,
  ShieldAlert,
  Upload,
  AlertCircle,
} from 'lucide-react';
import {
  SUPABASE_PROJECT_ID,
  SUPABASE_URL,
  SUPABASE_SCHEMA_SQL,
  uploadImageToSupabaseStorage,
} from '../lib/supabase';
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
  readImageFileAsDataUrl,
} from '../utils/marketplaceHelpers';

type AdminTab =
  | 'overview'
  | 'customers'
  | 'vendorApplications'
  | 'shops'
  | 'products'
  | 'categories'
  | 'reviews'
  | 'reports'
  | 'orders'
  | 'appointments'
  | 'coupons'
  | 'gallery'
  | 'settings'
  | 'database';

const ALL_ORDER_STATUSES: OrderStatus[] = [
  'Order Placed',
  'Order Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const AVAILABILITY_OPTIONS: ProductAvailability[] = [
  'Available',
  'Out of Stock',
  'Temporarily Unavailable',
];

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    adminUser,
    logoutAdmin,
    updateAdminProfile,
    appointments,
    updateAppointmentStatus,
    rescheduleAppointment,
    settings,
    updateSettings,
    products,
    addProduct,
    deleteProduct,
    toggleProductActive,
    updateProductStock,
    updateProductAvailability,
    orders,
    updateOrderStatus,
    updateOrderPaymentStatus,
    coupons,
    createCoupon,
    toggleCouponActive,
    deleteCoupon,
    gallery,
    addGalleryItem,
    deleteGalleryItem,
    resetToDefaults,
    addToast,
    shops,
    vendorApplications,
    reviews,
    categories,
    addCategory,
    updateCategory,
    deleteCategory,
    reports,
    updateReportStatus,
    userProfiles,
    toggleUserAccountStatus,
    approveVendorApplication,
    rejectVendorApplication,
    toggleShopStatus,
    toggleShopFeatured,
    moderateReview,
    deleteReview,
    supabaseStatus,
    isLoadingData,
    lastSyncError,
    refreshFromSupabase,
  } = useStore();

  useEffect(() => {
    if (!adminUser) {
      navigate('/admin/login');
    }
  }, [adminUser, navigate]);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [copiedSql, setCopiedSql] = useState(false);

  // ConfirmDialog state
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    confirmLabel?: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    description: '',
    onConfirm: () => {},
  });

  // Customers filter
  const [customerSearch, setCustomerSearch] = useState('');

  // Vendor Applications State
  const [vendorSearch, setVendorSearch] = useState('');
  const [vendorStatusFilter, setVendorStatusFilter] = useState<
    'all' | 'pending' | 'approved' | 'rejected'
  >('all');
  const [rejectModalAppId, setRejectModalAppId] = useState<string | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');

  // Shops State
  const [shopSearch, setShopSearch] = useState('');

  // Products State
  const [productSearch, setProductSearch] = useState('');
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [newProdName, setNewProdName] = useState('');
  const [newProdCat, setNewProdCat] = useState<string>("Men's Fashion");
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdPrice, setNewProdPrice] = useState<number>(1499);
  const [newProdOriginalPrice, setNewProdOriginalPrice] = useState<number>(1999);
  const [newProdStock, setNewProdStock] = useState<number>(10);
  const [newProdImage, setNewProdImage] = useState('');
  const [newProdFeatured, setNewProdFeatured] = useState(false);
  const [newProdFabric, setNewProdFabric] = useState('Standard Retail Quality');

  // Categories CRUD State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<MarketplaceCategory | null>(null);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    description: '',
    imageUrl: '',
    active: true,
  });

  // Reviews State
  const [reviewSearch, setReviewSearch] = useState('');

  // Reports State
  const [reportFilter, setReportFilter] = useState<'all' | MarketplaceReport['status']>('all');
  const [reportNoteModal, setReportNoteModal] = useState<{
    report: MarketplaceReport;
    status: MarketplaceReport['status'];
    adminNote: string;
  } | null>(null);

  // Appointments State
  const [appointmentSearch, setAppointmentSearch] = useState('');
  const [appointmentStatusFilter, setAppointmentStatusFilter] = useState<string>('all');
  const [appointmentDateFilter, setAppointmentDateFilter] = useState<string>('');
  const [selectedAppointmentForDetails, setSelectedAppointmentForDetails] =
    useState<Appointment | null>(null);
  const [rescheduleData, setRescheduleData] = useState<{
    appointment: Appointment;
    newDate: string;
    newTime: string;
  } | null>(null);

  // Orders State
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [selectedOrderForDetails, setSelectedOrderForDetails] = useState<Order | null>(null);
  const [statusUpdateModal, setStatusUpdateModal] = useState<{
    order: Order;
    newStatus: OrderStatus;
    note: string;
    carrier: string;
    trackingNumber: string;
  } | null>(null);

  // Coupons State
  const [isAddingCoupon, setIsAddingCoupon] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState<'percentage' | 'fixed'>('percentage');
  const [couponValue, setCouponValue] = useState<number>(10);
  const [couponMinOrder, setCouponMinOrder] = useState<number>(1999);
  const [couponMaxDiscount, setCouponMaxDiscount] = useState<number>(1000);
  const [couponExpiry, setCouponExpiry] = useState('2026-12-31');
  const [couponDesc, setCouponDesc] = useState('');

  // Gallery State
  const [isAddingGallery, setIsAddingGallery] = useState(false);
  const [newGalTitle, setNewGalTitle] = useState('');
  const [newGalCat, setNewGalCat] = useState<GalleryItem['category']>('Store Interior');
  const [newGalUrl, setNewGalUrl] = useState('');

  // Admin Profile & Store Settings State
  const [adminProfileForm, setAdminProfileForm] = useState({
    name: adminUser?.name || '',
    email: adminUser?.email || '',
  });
  const [storeForm, setStoreForm] = useState<StoreSettings>(settings);
  const [newBlockedDate, setNewBlockedDate] = useState('');

  // Form validation & sync states
  const [prodErrors, setProdErrors] = useState<Record<string, string>>({});
  const [catErrors, setCatErrors] = useState<Record<string, string>>({});
  const [couponErrors, setCouponErrors] = useState<Record<string, string>>({});
  const [galleryErrors, setGalleryErrors] = useState<Record<string, string>>({});
  const [adminProfileErrors, setAdminProfileErrors] = useState<Record<string, string>>({});
  const [storeFormErrors, setStoreFormErrors] = useState<Record<string, string>>({});
  const [isSyncingDb, setIsSyncingDb] = useState(false);

  useEffect(() => {
    setStoreForm(settings);
  }, [settings]);

  useEffect(() => {
    if (adminUser) {
      setAdminProfileForm({ name: adminUser.name, email: adminUser.email });
    }
  }, [adminUser]);

  const today = new Date();
  const todayYMD = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(today.getDate()).padStart(2, '0')}`;

  const stats = useMemo(() => {
    const customersCount = userProfiles.filter((u) => u.role === 'customer').length;
    const ownersCount = userProfiles.filter((u) => u.role === 'vendor').length;
    const approvedShops = shops.filter((s) => s.status === 'approved').length;
    const verifiedShops = shops.filter((s) => s.verified).length;
    const pendingApps = vendorApplications.filter((v) => v.status === 'pending').length;
    const openReports = reports.filter((r) => r.status === 'open').length;
    const totalOrders = orders.length;
    const totalRevenue = orders
      .filter((o) => o.orderStatus !== 'Cancelled')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    const activeProducts = products.filter((p) => p.active).length;

    return {
      customersCount,
      ownersCount,
      approvedShops,
      verifiedShops,
      pendingApps,
      openReports,
      totalOrders,
      totalRevenue,
      activeProducts,
    };
  }, [userProfiles, shops, vendorApplications, reports, orders, products]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    return userProfiles
      .filter((u) => u.role === 'customer')
      .filter(
        (u) =>
          !q ||
          u.fullName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.phone.includes(q)
      );
  }, [userProfiles, customerSearch]);

  const filteredApplications = useMemo(() => {
    return vendorApplications.filter((app) => {
      const q = vendorSearch.toLowerCase();
      const matchesSearch =
        app.shopName.toLowerCase().includes(q) ||
        app.ownerName.toLowerCase().includes(q) ||
        app.phone.includes(vendorSearch) ||
        app.email.toLowerCase().includes(q);
      const matchesStatus =
        vendorStatusFilter === 'all' || app.status === vendorStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [vendorApplications, vendorSearch, vendorStatusFilter]);

  const filteredShopsList = useMemo(() => {
    const q = shopSearch.toLowerCase();
    return shops.filter(
      (s) =>
        s.shopName.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        (s.area && s.area.toLowerCase().includes(q)) ||
        (s.category && s.category.toLowerCase().includes(q))
    );
  }, [shops, shopSearch]);

  const filteredProductsList = useMemo(() => {
    const q = productSearch.toLowerCase();
    return products.filter(
      (p) =>
        !q ||
        p.productName.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.shopName && p.shopName.toLowerCase().includes(q))
    );
  }, [products, productSearch]);

  const filteredReviewsList = useMemo(() => {
    const q = reviewSearch.toLowerCase();
    return reviews.filter(
      (r) =>
        r.customerName.toLowerCase().includes(q) ||
        r.shopName.toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q)
    );
  }, [reviews, reviewSearch]);

  const filteredReportsList = useMemo(() => {
    return reports.filter((r) => reportFilter === 'all' || r.status === reportFilter);
  }, [reports, reportFilter]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const q = orderSearch.toLowerCase();
      const matchSearch =
        o.orderId.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.includes(orderSearch) ||
        o.shippingAddress.pinCode.includes(orderSearch);
      const matchStatus = orderStatusFilter === 'all' || o.orderStatus === orderStatusFilter;
      return matchSearch && matchStatus;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((a) => {
      const q = appointmentSearch.toLowerCase();
      const matchSearch =
        a.customerName.toLowerCase().includes(q) ||
        a.phone.includes(appointmentSearch) ||
        a.bookingId.toLowerCase().includes(q);
      const matchStatus =
        appointmentStatusFilter === 'all' || a.status === appointmentStatusFilter;
      const matchDate = !appointmentDateFilter || a.appointmentDate === appointmentDateFilter;
      return matchSearch && matchStatus && matchDate;
    });
  }, [appointments, appointmentSearch, appointmentStatusFilter, appointmentDateFilter]);

  const categoryOptions = useMemo(() => {
    const catNames = categories.map((c) => c.name);
    const base = ["Men's Fashion", "Women's Fashion", "Kids' Fashion", 'Accessories'];
    return Array.from(new Set([...catNames, ...base]));
  }, [categories]);

  const openConfirm = (
    title: string,
    description: string,
    onConfirm: () => void,
    confirmLabel = 'Confirm'
  ) => {
    setConfirmState({ isOpen: true, title, description, confirmLabel, onConfirm });
  };

  const handleAdminImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onResult: (url: string) => void,
    label: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const storageRes = await uploadImageToSupabaseStorage(file, 'admin');
      if (storageRes.url) {
        onResult(storageRes.url);
        addToast(`${label} uploaded to Supabase Storage`, 'success');
        return;
      }
      const dataUrl = await readImageFileAsDataUrl(file, 2);
      onResult(dataUrl);
      addToast(`${label} ready for preview (local fallback)`, 'info');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to load image.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const nameCheck = validateRequiredText(storeForm.businessName, 'Platform name', 2);
    if (!nameCheck.valid && nameCheck.error) errs.businessName = nameCheck.error;
    const phoneCheck = validatePhone(storeForm.phone);
    if (!phoneCheck.valid && phoneCheck.error) errs.phone = phoneCheck.error;
    if (storeForm.freeShippingThreshold < 0) errs.freeShippingThreshold = 'Cannot be negative.';
    if (storeForm.standardShippingFee < 0) errs.standardShippingFee = 'Cannot be negative.';

    setStoreFormErrors(errs);
    if (Object.keys(errs).length > 0) {
      addToast('Please correct the highlighted store configuration fields.', 'error');
      return;
    }
    updateSettings(storeForm);
  };

  const handleSaveAdminProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const nameCheck = validateRequiredText(adminProfileForm.name, 'Admin name', 2);
    if (!nameCheck.valid && nameCheck.error) errs.name = nameCheck.error;
    const emailCheck = validateEmail(adminProfileForm.email);
    if (!emailCheck.valid && emailCheck.error) errs.email = emailCheck.error;

    setAdminProfileErrors(errs);
    if (Object.keys(errs).length > 0) {
      addToast('Please enter a valid admin name and email.', 'error');
      return;
    }
    updateAdminProfile({
      name: adminProfileForm.name.trim(),
      email: adminProfileForm.email.trim(),
    });
  };

  const handleAddBlockedDate = () => {
    if (!newBlockedDate) return;
    if (storeForm.blockedDates.includes(newBlockedDate)) {
      addToast('Date already blocked', 'error');
      return;
    }
    const updatedDates = [...storeForm.blockedDates, newBlockedDate];
    setStoreForm((prev) => ({ ...prev, blockedDates: updatedDates }));
    updateSettings({ blockedDates: updatedDates });
    setNewBlockedDate('');
  };

  const handleRemoveBlockedDate = (d: string) => {
    const updatedDates = storeForm.blockedDates.filter((x) => x !== d);
    setStoreForm((prev) => ({ ...prev, blockedDates: updatedDates }));
    updateSettings({ blockedDates: updatedDates });
  };

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const nameCheck = validateRequiredText(newProdName, 'Product name', 2);
    if (!nameCheck.valid && nameCheck.error) errs.name = nameCheck.error;
    if (!Number.isFinite(Number(newProdPrice)) || Number(newProdPrice) <= 0) {
      errs.price = 'Price must be greater than ₹0.';
    }
    if (Number(newProdOriginalPrice) > 0 && Number(newProdOriginalPrice) < Number(newProdPrice)) {
      errs.originalPrice = 'Original price cannot be less than selling price.';
    }
    if (!Number.isFinite(Number(newProdStock)) || Number(newProdStock) < 0) {
      errs.stock = 'Stock units cannot be negative.';
    }
    const imgCheck = validateRequiredText(newProdImage, 'Image URL', 5);
    if (!imgCheck.valid && imgCheck.error) errs.image = imgCheck.error;

    setProdErrors(errs);
    if (Object.keys(errs).length > 0) {
      addToast('Please fix the highlighted product fields.', 'error');
      return;
    }

    addProduct({
      productName: newProdName.trim(),
      category: newProdCat as any,
      description: newProdDesc.trim() || 'Curated marketplace catalog product.',
      price: Number(newProdPrice),
      originalPrice: Number(newProdOriginalPrice) || Number(newProdPrice),
      stock: Number(newProdStock),
      availability: Number(newProdStock) > 0 ? 'Available' : 'Out of Stock',
      sizes: ['S', 'M', 'L', 'XL'] as ProductSize[],
      colors: [
        { name: 'Standard', hex: '#111111' },
      ],
      fabric: newProdFabric,
      imageUrl: newProdImage.trim(),
      active: true,
      featured: newProdFeatured,
      tags: [newProdCat, 'Verified'],
      shopId: shops[0]?.shopId,
      shopName: shops[0]?.shopName,
    });
    setNewProdName('');
    setNewProdDesc('');
    setNewProdImage('');
    setNewProdPrice(1499);
    setNewProdOriginalPrice(1999);
    setNewProdStock(10);
    setNewProdFeatured(false);
    setProdErrors({});
    setIsAddingProduct(false);
  };

  const handleOpenCreateCategory = () => {
    setEditingCategory(null);
    setCatErrors({});
    setCategoryForm({
      name: '',
      description: '',
      imageUrl:
        'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80',
      active: true,
    });
    setIsCategoryModalOpen(true);
  };

  const handleOpenEditCategory = (cat: MarketplaceCategory) => {
    setEditingCategory(cat);
    setCatErrors({});
    setCategoryForm({
      name: cat.name,
      description: cat.description,
      imageUrl: cat.imageUrl,
      active: cat.active,
    });
    setIsCategoryModalOpen(true);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const nameCheck = validateRequiredText(categoryForm.name, 'Category name', 2);
    if (!nameCheck.valid && nameCheck.error) errs.name = nameCheck.error;
    const imgCheck = validateRequiredText(categoryForm.imageUrl, 'Cover image URL', 5);
    if (!imgCheck.valid && imgCheck.error) errs.imageUrl = imgCheck.error;

    setCatErrors(errs);
    if (Object.keys(errs).length > 0) {
      addToast('Please correct the category form fields.', 'error');
      return;
    }

    if (editingCategory) {
      updateCategory(editingCategory.id, {
        name: categoryForm.name.trim(),
        description: categoryForm.description.trim(),
        imageUrl: categoryForm.imageUrl.trim(),
        active: categoryForm.active,
      });
    } else {
      addCategory({
        name: categoryForm.name.trim(),
        description: categoryForm.description.trim() || 'Local retail storefronts and products.',
        imageUrl: categoryForm.imageUrl.trim(),
        active: categoryForm.active,
      });
    }
    setIsCategoryModalOpen(false);
  };

  const handleCreateCouponSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const codeCheck = validateRequiredText(couponCode, 'Coupon code', 3);
    if (!codeCheck.valid && codeCheck.error) errs.code = codeCheck.error;
    if (!Number.isFinite(Number(couponValue)) || Number(couponValue) <= 0) {
      errs.value = 'Discount value must be greater than 0.';
    } else if (couponType === 'percentage' && Number(couponValue) > 100) {
      errs.value = 'Percentage discount cannot exceed 100%.';
    }
    if (Number(couponMinOrder) < 0) errs.minOrder = 'Minimum order cannot be negative.';

    setCouponErrors(errs);
    if (Object.keys(errs).length > 0) {
      addToast('Please fix the highlighted coupon fields.', 'error');
      return;
    }

    createCoupon({
      code: couponCode.trim().toUpperCase(),
      type: couponType,
      value: Number(couponValue),
      minOrderAmount: Number(couponMinOrder),
      maxDiscount: couponType === 'percentage' ? Number(couponMaxDiscount) : undefined,
      expiryDate: couponExpiry,
      active: true,
      description:
        couponDesc ||
        `${couponValue}${couponType === 'percentage' ? '%' : '₹'} off on orders above ₹${couponMinOrder}`,
      usedCount: 0,
      usageLimit: 500,
    });
    setCouponCode('');
    setCouponDesc('');
    setCouponErrors({});
    setIsAddingCoupon(false);
  };

  const handleCreateGalleryItem = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const titleCheck = validateRequiredText(newGalTitle, 'Photo title', 2);
    if (!titleCheck.valid && titleCheck.error) errs.title = titleCheck.error;
    const urlCheck = validateRequiredText(newGalUrl, 'Image URL', 5);
    if (!urlCheck.valid && urlCheck.error) errs.url = urlCheck.error;

    setGalleryErrors(errs);
    if (Object.keys(errs).length > 0) {
      addToast('Photo title and image are required.', 'error');
      return;
    }

    addGalleryItem({
      title: newGalTitle.trim(),
      category: newGalCat,
      imageUrl: newGalUrl.trim(),
    });
    setNewGalTitle('');
    setNewGalUrl('');
    setGalleryErrors({});
    setIsAddingGallery(false);
  };

  const handleManualSync = async () => {
    setIsSyncingDb(true);
    try {
      await refreshFromSupabase();
    } finally {
      setIsSyncingDb(false);
    }
  };

  const handleExecuteReschedule = async () => {
    if (!rescheduleData) return;
    const ok = await rescheduleAppointment(
      rescheduleData.appointment.bookingId,
      rescheduleData.newDate,
      rescheduleData.newTime
    );
    if (ok) setRescheduleData(null);
  };

  const handleExecuteOrderStatusUpdate = () => {
    if (!statusUpdateModal) return;
    updateOrderStatus(
      statusUpdateModal.order.orderId,
      statusUpdateModal.newStatus,
      statusUpdateModal.note || `Status updated to ${statusUpdateModal.newStatus}`,
      statusUpdateModal.carrier,
      statusUpdateModal.trackingNumber
    );
    setStatusUpdateModal(null);
  };

  const sidebarItems: SidebarItem[] = [
    { id: 'overview', label: 'Overview', icon: <Layers className="w-4 h-4" /> },
    { id: 'customers', label: 'Customers', icon: <UserCheck className="w-4 h-4" />, badge: stats.customersCount },
    { id: 'vendorApplications', label: 'Shop Approvals', icon: <Users className="w-4 h-4" />, badge: stats.pendingApps },
    { id: 'shops', label: 'Local Shops', icon: <Store className="w-4 h-4" />, badge: shops.length },
    { id: 'products', label: 'Products & Stock', icon: <Sparkles className="w-4 h-4" />, badge: products.length },
    { id: 'categories', label: 'Categories', icon: <FolderTree className="w-4 h-4" />, badge: categories.length },
    { id: 'reviews', label: 'Reviews', icon: <Star className="w-4 h-4" />, badge: reviews.length },
    { id: 'reports', label: 'Reported Listings', icon: <Flag className="w-4 h-4" />, badge: stats.openReports },
    { id: 'orders', label: 'Orders', icon: <ShoppingBag className="w-4 h-4" />, badge: orders.length },
    { id: 'appointments', label: 'Appointments', icon: <Calendar className="w-4 h-4" />, badge: appointments.length },
    { id: 'coupons', label: 'Coupons', icon: <Percent className="w-4 h-4" />, badge: coupons.length },
    { id: 'gallery', label: 'Gallery Media', icon: <ImageIcon className="w-4 h-4" />, badge: gallery.length },
    { id: 'settings', label: 'Admin & Store Settings', icon: <SettingsIcon className="w-4 h-4" /> },
    { id: 'database', label: 'Supabase & SQL', icon: <Database className="w-4 h-4" /> },
  ];

  if (!adminUser) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-sm bg-obsidian-900 border border-ivory-100/10 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <StatusBadge label="Platform Administrator" tone="success" />
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-ivory-50">
            LocalBiz Marketplace Administration
          </h1>
          <p className="text-xs text-ivory-300/70">
            Signed in as <strong className="text-ivory-100">{adminUser.name}</strong> ({adminUser.email})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={() =>
              openConfirm(
                'Reset Demo Data',
                'Restore marketplace categories, shops, products, appointments, and sample reports to factory demonstration defaults?',
                resetToDefaults,
                'Reset Data'
              )
            }
          >
            Reset Demo
          </Button>
          <Button
            variant="danger"
            size="sm"
            leftIcon={<LogOut className="w-3.5 h-3.5" />}
            onClick={logoutAdmin}
          >
            Sign Out
          </Button>
        </div>
      </div>

      {/* Main Sidebar + Active Panel */}
      <div className="flex flex-col lg:flex-row gap-8">
        <DashboardSidebar
          title="Admin Navigation"
          subtitle={adminUser.name}
          items={sidebarItems}
          activeId={activeTab}
          onSelect={(id) => setActiveTab(id as AdminTab)}
        />

        <main className="flex-1 min-w-0 space-y-6">
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="p-4 bg-obsidian-900 border border-ivory-100/10 rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3">
                  <Database className="w-5 h-5 text-gold-400 shrink-0 mt-0.5 sm:mt-0" />
                  <div className="text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ivory-50">Supabase Cloud Sync</span>
                      <StatusBadge
                        label={supabaseStatus.connected ? 'Supabase Connected' : 'Offline / Setup Needed'}
                        tone={supabaseStatus.connected ? 'success' : 'warning'}
                      />
                    </div>
                    {(lastSyncError || supabaseStatus.error) && (
                      <p className="text-amber-300 mt-1 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{lastSyncError || supabaseStatus.error}</span>
                      </p>
                    )}
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="xs"
                  leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                  isLoading={isSyncingDb || isLoadingData}
                  onClick={handleManualSync}
                >
                  Sync Supabase
                </Button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-5 bg-obsidian-900 border border-ivory-100/10 rounded-sm">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-ivory-300/70">Customers</p>
                  <p className="font-heading text-3xl font-bold text-ivory-50 mt-1 tabular-nums">
                    {stats.customersCount}
                  </p>
                  <p className="text-xs text-ivory-300/60 mt-1">Registered buyers</p>
                </div>

                <div className="p-5 bg-obsidian-900 border border-ivory-100/10 rounded-sm">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-ivory-300/70">Local Shops</p>
                  <p className="font-heading text-3xl font-bold text-gold-400 mt-1 tabular-nums">
                    {stats.approvedShops}
                  </p>
                  <p className="text-xs text-emerald-400 mt-1 tabular-nums">
                    {stats.verifiedShops} verified • {stats.ownersCount} owners
                  </p>
                </div>

                <div className="p-5 bg-obsidian-900 border border-ivory-100/10 rounded-sm">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-ivory-300/70">Pending Approvals</p>
                  <p className="font-heading text-3xl font-bold text-amber-300 mt-1 tabular-nums">
                    {stats.pendingApps}
                  </p>
                  <p className="text-xs text-ivory-300/60 mt-1 tabular-nums">
                    {stats.openReports} open reports
                  </p>
                </div>

                <div className="p-5 bg-obsidian-900 border border-ivory-100/10 rounded-sm">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-ivory-300/70">Total Revenue</p>
                  <p className="font-heading text-2xl sm:text-3xl font-bold text-emerald-400 mt-1 tabular-nums">
                    ₹{stats.totalRevenue.toLocaleString('en-IN')}
                  </p>
                  <p className="text-xs text-ivory-300/60 mt-1 tabular-nums">
                    {stats.totalOrders} orders • {stats.activeProducts} products
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Orders */}
                <div className="p-5 bg-obsidian-900 border border-ivory-100/10 rounded-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading text-sm uppercase tracking-wider text-ivory-50">
                      Recent Customer Orders
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="text-xs text-gold-400 hover:underline cursor-pointer"
                    >
                      View All Orders
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {orders.slice(0, 4).map((ord) => (
                      <div
                        key={ord.orderId}
                        className="p-3 bg-obsidian-950 border border-ivory-100/10 rounded-sm flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-mono font-bold text-gold-400">{ord.orderId}</span>
                          <span className="text-ivory-300/70 ml-2">{ord.customerName}</span>
                          <p className="text-[11px] text-ivory-300/60 mt-0.5 tabular-nums">
                            ₹{ord.totalAmount.toLocaleString('en-IN')} ({ord.paymentMethod})
                          </p>
                        </div>
                        <StatusBadge label={ord.orderStatus} />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Open Reports & Vendor Queue */}
                <div className="p-5 bg-obsidian-900 border border-ivory-100/10 rounded-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading text-sm uppercase tracking-wider text-ivory-50">
                      Moderation &amp; Approval Queue
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('reports')}
                      className="text-xs text-gold-400 hover:underline cursor-pointer"
                    >
                      Open Reports ({stats.openReports})
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {reports.slice(0, 3).map((rep) => (
                      <div
                        key={rep.id}
                        className="p-3 bg-obsidian-950 border border-ivory-100/10 rounded-sm flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-ivory-100 block truncate">
                            {rep.targetName} ({rep.targetType})
                          </span>
                          <span className="text-[11px] text-ivory-300/70 truncate block">
                            {rep.reason}
                          </span>
                        </div>
                        <StatusBadge label={rep.status} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CUSTOMERS MANAGEMENT */}
          {activeTab === 'customers' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                    Registered Customers ({filteredCustomers.length})
                  </h2>
                  <p className="text-xs text-ivory-300/70">
                    Review customer profiles, order volume, and account standing.
                  </p>
                </div>
                <div className="w-full sm:w-72">
                  <Input
                    type="text"
                    leftIcon={<Search className="w-4 h-4" />}
                    placeholder="Search name, email, phone..."
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                  />
                </div>
              </div>

              {filteredCustomers.length === 0 ? (
                <EmptyState
                  icon={<UserCheck className="w-6 h-6" />}
                  title="No Customers Found"
                  description="No customer profiles matched your search."
                />
              ) : (
                <div className="bg-obsidian-900 border border-ivory-100/10 rounded-sm overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-obsidian-950/70 border-b border-ivory-100/10 text-[10px] uppercase tracking-[0.18em] text-ivory-300/75">
                        <th className="py-3.5 px-4">Customer</th>
                        <th className="py-3.5 px-4">Phone</th>
                        <th className="py-3.5 px-4">Orders</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ivory-100/5">
                      {filteredCustomers.map((cust) => {
                        const custOrdersCount = orders.filter(
                          (o) => o.email === cust.email || o.phone === cust.phone
                        ).length;
                        const suspended = cust.status === 'suspended';
                        return (
                          <tr key={cust.id} className="hover:bg-obsidian-950/40">
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-ivory-50">{cust.fullName}</p>
                              <p className="text-[11px] text-ivory-300/70">{cust.email}</p>
                            </td>
                            <td className="py-3.5 px-4 text-ivory-200 tabular-nums">{cust.phone}</td>
                            <td className="py-3.5 px-4 text-gold-400 font-semibold tabular-nums">
                              {custOrdersCount}
                            </td>
                            <td className="py-3.5 px-4">
                              <StatusBadge
                                label={suspended ? 'Suspended' : 'Active'}
                                tone={suspended ? 'danger' : 'success'}
                              />
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <Button
                                variant={suspended ? 'secondary' : 'danger'}
                                size="xs"
                                onClick={() =>
                                  openConfirm(
                                    suspended ? 'Restore Customer Account' : 'Suspend Customer Account',
                                    `${suspended ? 'Activate' : 'Suspend'} account access for ${cust.fullName}?`,
                                    () => toggleUserAccountStatus(cust.id),
                                    suspended ? 'Activate' : 'Suspend'
                                  )
                                }
                              >
                                {suspended ? 'Activate' : 'Suspend'}
                              </Button>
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

          {/* SHOP APPROVALS / VENDOR APPLICATIONS */}
          {activeTab === 'vendorApplications' && (
            <div className="space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-sm bg-obsidian-900 border border-ivory-100/10">
                <div className="w-full md:w-80">
                  <Input
                    type="text"
                    leftIcon={<Search className="w-4 h-4" />}
                    placeholder="Search shop, owner, phone, email..."
                    value={vendorSearch}
                    onChange={(e) => setVendorSearch(e.target.value)}
                  />
                </div>
                <div className="flex items-center gap-2 overflow-x-auto">
                  {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setVendorStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-sm text-xs font-semibold uppercase tracking-wider cursor-pointer transition-colors ${
                        vendorStatusFilter === st
                          ? 'bg-gold-500 text-obsidian-950'
                          : 'bg-obsidian-950 text-ivory-300 border border-ivory-100/10 hover:text-ivory-50'
                      }`}
                    >
                      {st} (
                      {st === 'all'
                        ? vendorApplications.length
                        : vendorApplications.filter((v) => v.status === st).length}
                      )
                    </button>
                  ))}
                </div>
              </div>

              {filteredApplications.length === 0 ? (
                <EmptyState
                  icon={<Users className="w-6 h-6" />}
                  title="No Applications Found"
                  description="Shop owner applications submitted via Seller Onboarding will appear here."
                />
              ) : (
                <div className="space-y-4">
                  {filteredApplications.map((app) => (
                    <div
                      key={app.applicationId}
                      className="p-5 rounded-sm bg-obsidian-900 border border-ivory-100/10 space-y-4"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-ivory-100/10 pb-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h3 className="font-heading text-lg font-bold text-ivory-50">
                              {app.shopName}
                            </h3>
                            <StatusBadge label={app.status} />
                          </div>
                          <p className="text-xs text-ivory-300/75 mt-1">
                            Owner: <strong className="text-ivory-100">{app.ownerName}</strong> • Submitted{' '}
                            {new Date(app.submittedAt).toLocaleDateString('en-IN')}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {app.status === 'pending' && (
                            <>
                              <Button
                                variant="primary"
                                size="xs"
                                leftIcon={<Check className="w-3.5 h-3.5" />}
                                onClick={() => approveVendorApplication(app.applicationId)}
                              >
                                Approve &amp; Publish
                              </Button>
                              <Button
                                variant="danger"
                                size="xs"
                                leftIcon={<X className="w-3.5 h-3.5" />}
                                onClick={() => {
                                  setRejectModalAppId(app.applicationId);
                                  setRejectReasonInput('');
                                }}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                          {app.status === 'approved' && (
                            <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Live on Marketplace</span>
                            </span>
                          )}
                          {app.status === 'rejected' && (
                            <span className="text-xs text-red-400">
                              Reason: {app.rejectionReason || 'Requirements not met'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        <div className="p-3 rounded-sm bg-obsidian-950 border border-ivory-100/10 space-y-1">
                          <span className="text-[10px] uppercase tracking-wider text-ivory-300/60 block">
                            Contact
                          </span>
                          <p className="text-ivory-100 tabular-nums">{app.phone}</p>
                          <p className="text-ivory-300/75">{app.email}</p>
                        </div>
                        <div className="p-3 rounded-sm bg-obsidian-950 border border-ivory-100/10 space-y-1">
                          <span className="text-[10px] uppercase tracking-wider text-ivory-300/60 block">
                            Location
                          </span>
                          <p className="text-ivory-100">{app.address}</p>
                          <p className="text-ivory-300/75">
                            {app.city} {app.pincode && `• ${app.pincode}`}
                          </p>
                        </div>
                        <div className="p-3 rounded-sm bg-obsidian-950 border border-ivory-100/10 space-y-1">
                          <span className="text-[10px] uppercase tracking-wider text-ivory-300/60 block">
                            Category &amp; Tax
                          </span>
                          <p className="text-ivory-100">
                            {app.category || app.categories?.join(', ') || 'General'}
                          </p>
                          {app.gstNumber && (
                            <p className="text-ivory-300/75 font-mono">GST: {app.gstNumber}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* LOCAL SHOPS DIRECTORY */}
          {activeTab === 'shops' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                    Local Shops Directory ({shops.length})
                  </h2>
                  <p className="text-xs text-ivory-300/70">
                    Feature storefronts on home page, verify badges, or suspend listings.
                  </p>
                </div>
                <div className="w-full sm:w-72">
                  <Input
                    type="text"
                    leftIcon={<Search className="w-4 h-4" />}
                    placeholder="Search shops, areas, categories..."
                    value={shopSearch}
                    onChange={(e) => setShopSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredShopsList.map((shop) => (
                  <div
                    key={shop.shopId}
                    className="p-5 rounded-sm bg-obsidian-900 border border-ivory-100/10 flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] uppercase tracking-[0.16em] text-gold-400 font-semibold truncate">
                          {shop.category || 'Local Store'}
                        </span>
                        <StatusBadge label={shop.status || 'approved'} />
                      </div>
                      <h3 className="font-heading text-base font-bold text-ivory-50 mt-2">
                        {shop.shopName}
                      </h3>
                      <p className="text-xs text-ivory-300/75 line-clamp-2 mt-1">
                        {shop.description}
                      </p>
                      <div className="flex items-center gap-3 text-xs text-ivory-300/80 mt-3 tabular-nums">
                        <span className="text-gold-400 font-semibold">★ {shop.rating}</span>
                        <span>{shop.reviewCount} reviews</span>
                        <span className="truncate">{shop.area || shop.city}</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-ivory-100/10 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant={shop.status === 'suspended' ? 'secondary' : 'danger'}
                          size="xs"
                          onClick={() =>
                            toggleShopStatus(
                              shop.shopId,
                              shop.status === 'approved' ? 'suspended' : 'approved'
                            )
                          }
                        >
                          {shop.status === 'suspended' ? 'Activate' : 'Suspend'}
                        </Button>
                        <Button
                          variant={shop.featured ? 'primary' : 'outline'}
                          size="xs"
                          onClick={() => toggleShopFeatured(shop.shopId)}
                        >
                          {shop.featured ? 'Featured' : 'Feature'}
                        </Button>
                      </div>
                      <a
                        href={`#/shop/${shop.shopId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-xs text-ivory-300 hover:text-gold-400 bg-obsidian-950 border border-ivory-100/10 rounded-sm transition-colors"
                      >
                        <span>Open Storefront</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PRODUCTS & STOCK */}
          {activeTab === 'products' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                    Catalog &amp; Availability ({filteredProductsList.length})
                  </h2>
                  <p className="text-xs text-ivory-300/70">
                    Manage product inventory, availability states, visibility, or add new items.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-56">
                    <Input
                      type="text"
                      leftIcon={<Search className="w-4 h-4" />}
                      placeholder="Search catalog..."
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                    />
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus className="w-4 h-4" />}
                    onClick={() => setIsAddingProduct(!isAddingProduct)}
                  >
                    {isAddingProduct ? 'Cancel' : 'Add Product'}
                  </Button>
                </div>
              </div>

              {isAddingProduct && (
                <form
                  noValidate
                  onSubmit={handleCreateProduct}
                  className="p-6 rounded-sm bg-obsidian-900 border border-gold-400/35 space-y-4"
                >
                  <h3 className="font-heading text-sm uppercase tracking-wider text-gold-400">
                    Add New Marketplace Product
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Input
                      label="Product Name *"
                      required
                      error={prodErrors.name}
                      value={newProdName}
                      onChange={(e) => {
                        setNewProdName(e.target.value);
                        if (prodErrors.name) setProdErrors((p) => ({ ...p, name: '' }));
                      }}
                    />
                    <div className="space-y-1.5">
                      <label className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                        Category *
                      </label>
                      <select
                        value={newProdCat}
                        onChange={(e) => setNewProdCat(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-obsidian-950 border border-ivory-100/15 rounded-sm text-sm text-ivory-50 outline-none"
                      >
                        {categoryOptions.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Input
                      label="Price (₹) *"
                      type="number"
                      min="1"
                      required
                      error={prodErrors.price}
                      value={newProdPrice}
                      onChange={(e) => {
                        setNewProdPrice(Number(e.target.value));
                        if (prodErrors.price) setProdErrors((p) => ({ ...p, price: '' }));
                      }}
                    />
                    <Input
                      label="Original Price (₹)"
                      type="number"
                      min="1"
                      error={prodErrors.originalPrice}
                      value={newProdOriginalPrice}
                      onChange={(e) => {
                        setNewProdOriginalPrice(Number(e.target.value));
                        if (prodErrors.originalPrice)
                          setProdErrors((p) => ({ ...p, originalPrice: '' }));
                      }}
                    />
                    <Input
                      label="Stock Units *"
                      type="number"
                      min="0"
                      required
                      error={prodErrors.stock}
                      value={newProdStock}
                      onChange={(e) => {
                        setNewProdStock(Number(e.target.value));
                        if (prodErrors.stock) setProdErrors((p) => ({ ...p, stock: '' }));
                      }}
                    />
                    <Input
                      label="Material / Specification"
                      value={newProdFabric}
                      onChange={(e) => setNewProdFabric(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                        Product Image *
                      </span>
                      <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-sm bg-obsidian-950 border border-gold-400/35 text-[11px] text-gold-400 cursor-pointer hover:bg-obsidian-800">
                        <Upload className="w-3 h-3" />
                        <span>Upload Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            handleAdminImageUpload(
                              e,
                              (url) => {
                                setNewProdImage(url);
                                setProdErrors((p) => ({ ...p, image: '' }));
                              },
                              'Product Image'
                            )
                          }
                          className="sr-only"
                        />
                      </label>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-20 rounded-sm overflow-hidden border border-ivory-100/15 bg-obsidian-950 shrink-0">
                        <ImageWithFallback
                          src={newProdImage}
                          alt="Product preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1">
                        <Input
                          type="url"
                          required
                          error={prodErrors.image}
                          value={newProdImage}
                          onChange={(e) => {
                            setNewProdImage(e.target.value);
                            if (prodErrors.image) setProdErrors((p) => ({ ...p, image: '' }));
                          }}
                          placeholder="https://images.unsplash.com/..."
                        />
                      </div>
                    </div>
                  </div>
                  <Textarea
                    label="Description"
                    rows={2}
                    value={newProdDesc}
                    onChange={(e) => setNewProdDesc(e.target.value)}
                  />
                  <div className="flex items-center justify-between pt-2">
                    <label className="flex items-center gap-2 text-xs text-ivory-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newProdFeatured}
                        onChange={(e) => setNewProdFeatured(e.target.checked)}
                        className="accent-gold-500"
                      />
                      <span>Feature on Home Page</span>
                    </label>
                    <Button type="submit" variant="primary" size="sm">
                      Publish Product
                    </Button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredProductsList.map((p) => {
                  const avail: ProductAvailability =
                    p.availability || (p.stock > 0 ? 'Available' : 'Out of Stock');
                  return (
                    <div
                      key={p.productId}
                      className="rounded-sm bg-obsidian-900 border border-ivory-100/10 p-4 flex flex-col justify-between space-y-4"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-16 h-20 rounded-sm overflow-hidden bg-obsidian-950 border border-ivory-100/10 shrink-0">
                          <ImageWithFallback
                            src={p.imageUrl}
                            alt={p.productName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1 text-xs">
                          <span className="text-[10px] uppercase tracking-wider text-gold-400 font-semibold block truncate">
                            {p.category}
                          </span>
                          <h3 className="font-heading text-sm font-bold text-ivory-50 truncate">
                            {p.productName}
                          </h3>
                          <p className="text-gold-400 font-bold tabular-nums">
                            ₹{p.price.toLocaleString('en-IN')}
                          </p>
                          {p.shopName && (
                            <p className="text-[11px] text-ivory-300/60 truncate">{p.shopName}</p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between p-2.5 rounded-sm bg-obsidian-950 border border-ivory-100/10">
                          <span className="text-ivory-300/70">Stock Units</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                updateProductStock(p.productId, Math.max(0, p.stock - 1))
                              }
                              className="w-6 h-6 rounded-sm bg-obsidian-900 border border-ivory-100/15 text-ivory-100 font-bold cursor-pointer"
                            >
                              -
                            </button>
                            <span className="font-mono font-bold text-ivory-50 min-w-[24px] text-center tabular-nums">
                              {p.stock}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateProductStock(p.productId, p.stock + 1)}
                              className="w-6 h-6 rounded-sm bg-obsidian-900 border border-ivory-100/15 text-ivory-100 font-bold cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        <select
                          value={avail}
                          onChange={(e) =>
                            updateProductAvailability(
                              p.productId,
                              e.target.value as ProductAvailability
                            )
                          }
                          aria-label={`Availability for ${p.productName}`}
                          className="w-full px-3 py-1.5 bg-obsidian-950 border border-ivory-100/15 rounded-sm text-xs text-ivory-100 outline-none"
                        >
                          {AVAILABILITY_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="pt-2 border-t border-ivory-100/10 flex items-center justify-between text-xs">
                        <Button
                          variant={p.active ? 'secondary' : 'ghost'}
                          size="xs"
                          onClick={() => toggleProductActive(p.productId)}
                        >
                          {p.active ? 'Visible' : 'Hidden'}
                        </Button>
                        <Button
                          variant="danger"
                          size="xs"
                          leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                          onClick={() =>
                            openConfirm(
                              'Delete Product',
                              `Permanently remove "${p.productName}" from the marketplace catalog?`,
                              () => deleteProduct(p.productId),
                              'Delete'
                            )
                          }
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* CATEGORIES CRUD */}
          {activeTab === 'categories' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                    Marketplace Categories ({categories.length})
                  </h2>
                  <p className="text-xs text-ivory-300/70">
                    Create, update, pause, or remove product &amp; storefront categories across LocalBiz.
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="w-4 h-4" />}
                  onClick={handleOpenCreateCategory}
                >
                  Create Category
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="rounded-sm bg-obsidian-900 border border-ivory-100/10 overflow-hidden flex flex-col justify-between"
                  >
                    <div className="aspect-[16/9] bg-obsidian-950 relative">
                      <ImageWithFallback
                        src={cat.imageUrl}
                        alt={cat.name}
                        fallbackType="category"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-3 right-3">
                        <StatusBadge
                          label={cat.active ? 'Active' : 'Hidden'}
                          tone={cat.active ? 'success' : 'neutral'}
                        />
                      </div>
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <h3 className="font-heading text-base font-bold text-ivory-50">
                          {cat.name}
                        </h3>
                        <p className="text-xs text-ivory-300/75 mt-1 line-clamp-2">
                          {cat.description}
                        </p>
                      </div>
                      <div className="pt-3 border-t border-ivory-100/10 flex items-center justify-between gap-2">
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => updateCategory(cat.id, { active: !cat.active })}
                        >
                          {cat.active ? 'Disable' : 'Enable'}
                        </Button>
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="xs"
                            leftIcon={<Edit3 className="w-3 h-3" />}
                            onClick={() => handleOpenEditCategory(cat)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="danger"
                            size="xs"
                            leftIcon={<Trash2 className="w-3 h-3" />}
                            onClick={() =>
                              openConfirm(
                                'Delete Category',
                                `Delete category "${cat.name}"? Existing products retain their label.`,
                                () => deleteCategory(cat.id),
                                'Delete'
                              )
                            }
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* REVIEWS MODERATION */}
          {activeTab === 'reviews' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                    Customer Reviews Moderation ({reviews.length})
                  </h2>
                  <p className="text-xs text-ivory-300/70">
                    Approve authentic feedback, flag inappropriate remarks, or remove entries.
                  </p>
                </div>
                <div className="w-full sm:w-72">
                  <Input
                    type="text"
                    leftIcon={<Search className="w-4 h-4" />}
                    placeholder="Search reviews..."
                    value={reviewSearch}
                    onChange={(e) => setReviewSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-3">
                {filteredReviewsList.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-sm bg-obsidian-900 border border-ivory-100/10 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-ivory-50">{rev.customerName}</span>
                        <span className="text-ivory-300/60">on</span>
                        <span className="font-semibold text-gold-400">{rev.shopName}</span>
                        <span className="text-gold-400 tabular-nums">({rev.rating}/5 ★)</span>
                        {rev.isDemo && <StatusBadge label="Sample Review" tone="neutral" />}
                      </div>
                      <p className="text-xs text-ivory-200 italic">"{rev.comment}"</p>
                      <p className="text-[10px] text-ivory-300/50">
                        {new Date(rev.createdAt).toLocaleString('en-IN')}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <StatusBadge label={rev.status} />
                      {rev.status !== 'approved' && (
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => moderateReview(rev.id, 'approved')}
                        >
                          Approve
                        </Button>
                      )}
                      {rev.status !== 'flagged' && (
                        <Button
                          variant="danger"
                          size="xs"
                          onClick={() => moderateReview(rev.id, 'flagged')}
                        >
                          Flag
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() =>
                          openConfirm(
                            'Delete Review',
                            'Permanently delete this review?',
                            () => deleteReview(rev.id),
                            'Delete'
                          )
                        }
                        className="text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* REPORTED SHOPS & PRODUCTS */}
          {activeTab === 'reports' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                    Reported Shops &amp; Products ({reports.length})
                  </h2>
                  <p className="text-xs text-ivory-300/70">
                    Review customer safety reports and update moderation resolutions.
                  </p>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto">
                  {(['all', 'open', 'reviewed', 'resolved', 'dismissed'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setReportFilter(st)}
                      className={`px-3 py-1.5 rounded-sm text-xs font-semibold uppercase tracking-wider cursor-pointer ${
                        reportFilter === st
                          ? 'bg-gold-500 text-obsidian-950'
                          : 'bg-obsidian-900 border border-ivory-100/10 text-ivory-300'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {filteredReportsList.length === 0 ? (
                <EmptyState
                  icon={<ShieldAlert className="w-6 h-6" />}
                  title="No Reports in Queue"
                  description="All flagged listings matching this filter have been addressed."
                />
              ) : (
                <div className="space-y-4">
                  {filteredReportsList.map((rep) => (
                    <div
                      key={rep.id}
                      className="p-5 rounded-sm bg-obsidian-900 border border-ivory-100/10 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs text-gold-400 font-bold">
                              {rep.id}
                            </span>
                            <StatusBadge
                              label={rep.targetType === 'shop' ? 'Shop Report' : 'Product Report'}
                              tone="info"
                            />
                            <StatusBadge label={rep.status} />
                          </div>
                          <h3 className="font-heading text-base font-bold text-ivory-50">
                            {rep.targetName}
                          </h3>
                          <p className="text-xs text-ivory-200">
                            Reason: <strong>{rep.reason}</strong>
                          </p>
                          <p className="text-xs text-ivory-300/75">{rep.details}</p>
                          <p className="text-[11px] text-ivory-300/60">
                            Reported by: {rep.reporterName}
                            {rep.reporterEmail && ` (${rep.reporterEmail})`} •{' '}
                            {new Date(rep.createdAt).toLocaleDateString('en-IN')}
                          </p>
                          {rep.adminNote && (
                            <p className="text-xs text-gold-300 mt-1">
                              Admin Note: {rep.adminNote}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Button
                            variant="secondary"
                            size="xs"
                            onClick={() =>
                              setReportNoteModal({
                                report: rep,
                                status: rep.status === 'open' ? 'resolved' : rep.status,
                                adminNote: rep.adminNote || '',
                              })
                            }
                          >
                            Review &amp; Resolve
                          </Button>
                          {rep.status !== 'dismissed' && (
                            <Button
                              variant="ghost"
                              size="xs"
                              onClick={() =>
                                updateReportStatus(rep.id, 'dismissed', 'No policy violation found')
                              }
                            >
                              Dismiss
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ORDERS (PRESERVED) */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-sm bg-obsidian-900 border border-ivory-100/10">
                <div className="w-full md:w-80">
                  <Input
                    type="text"
                    leftIcon={<Search className="w-4 h-4" />}
                    placeholder="Order ID, customer name, phone, PIN..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="bg-obsidian-950 border border-ivory-100/15 rounded-sm px-3.5 py-2.5 text-xs text-ivory-100 outline-none"
                >
                  <option value="all">All Statuses ({orders.length})</option>
                  {ALL_ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st} ({orders.filter((o) => o.orderStatus === st).length})
                    </option>
                  ))}
                </select>
              </div>

              {filteredOrders.length === 0 ? (
                <EmptyState
                  icon={<ShoppingBag className="w-6 h-6" />}
                  title="No Orders Found"
                  description="Adjust search or order status filters."
                />
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((order) => {
                    const isCodPending =
                      order.paymentMethod === 'COD' && order.paymentStatus === 'pending';
                    return (
                      <div
                        key={order.orderId}
                        className="p-5 rounded-sm bg-obsidian-900 border border-ivory-100/10 space-y-4"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-ivory-100/10">
                          <div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-mono text-sm font-bold text-gold-400">
                                {order.orderId}
                              </span>
                              <StatusBadge label={order.orderStatus} />
                              <span className="font-mono text-[11px] text-ivory-300/70">
                                {order.paymentMethod} • {order.paymentStatus.toUpperCase()}
                              </span>
                            </div>
                            <p className="text-xs text-ivory-300/75 mt-1">
                              {order.customerName} • {order.phone}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-heading text-base font-bold text-gold-400 tabular-nums mr-2">
                              ₹{order.totalAmount.toLocaleString('en-IN')}
                            </span>
                            <Button
                              variant="secondary"
                              size="xs"
                              leftIcon={<Truck className="w-3.5 h-3.5" />}
                              onClick={() =>
                                setStatusUpdateModal({
                                  order,
                                  newStatus: order.orderStatus,
                                  note: '',
                                  carrier: order.carrier || 'LocalBiz Express',
                                  trackingNumber:
                                    order.trackingNumber || `LB-LOG-${order.orderId.slice(-4)}`,
                                })
                              }
                            >
                              Update Stage
                            </Button>
                            <Button
                              variant="outline"
                              size="xs"
                              leftIcon={<Eye className="w-3.5 h-3.5" />}
                              onClick={() => setSelectedOrderForDetails(order)}
                            >
                              Details
                            </Button>
                            {isCodPending && (
                              <Button
                                variant="primary"
                                size="xs"
                                onClick={() =>
                                  openConfirm(
                                    'Mark COD Payment Collected',
                                    `Mark Cash on Delivery amount ₹${order.totalAmount.toLocaleString(
                                      'en-IN'
                                    )} as paid for order ${order.orderId}?`,
                                    () => updateOrderPaymentStatus(order.orderId, 'completed'),
                                    'Mark Paid'
                                  )
                                }
                              >
                                Mark Paid
                              </Button>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 text-xs">
                          {order.items.map((it, idx) => (
                            <div
                              key={idx}
                              className="flex items-center gap-2 p-2 rounded-sm bg-obsidian-950 border border-ivory-100/10"
                            >
                              <div className="w-8 h-10 rounded-sm overflow-hidden bg-obsidian-900 shrink-0">
                                <ImageWithFallback
                                  src={it.imageUrl}
                                  alt={it.productName}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div>
                                <p className="text-ivory-100 font-medium">{it.productName}</p>
                                <p className="text-[11px] text-ivory-300/60 tabular-nums">
                                  {it.size} • {it.color} × {it.quantity}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* APPOINTMENTS (PRESERVED) */}
          {activeTab === 'appointments' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-sm bg-obsidian-900 border border-ivory-100/10">
                <Input
                  type="text"
                  leftIcon={<Search className="w-4 h-4" />}
                  placeholder="Name, phone, or booking ID..."
                  value={appointmentSearch}
                  onChange={(e) => setAppointmentSearch(e.target.value)}
                />
                <select
                  value={appointmentStatusFilter}
                  onChange={(e) => setAppointmentStatusFilter(e.target.value)}
                  className="bg-obsidian-950 border border-ivory-100/15 rounded-sm px-3.5 py-2.5 text-xs text-ivory-100 outline-none"
                >
                  <option value="all">All Statuses ({appointments.length})</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="pending">Pending</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="completed">Completed</option>
                </select>
                <input
                  type="date"
                  value={appointmentDateFilter}
                  onChange={(e) => setAppointmentDateFilter(e.target.value)}
                  className="bg-obsidian-950 border border-ivory-100/15 rounded-sm px-3.5 py-2.5 text-xs text-ivory-100 outline-none"
                />
              </div>

              {filteredAppointments.length === 0 ? (
                <EmptyState
                  icon={<Calendar className="w-6 h-6" />}
                  title="No Appointments Found"
                  description="Adjust search or date filters."
                />
              ) : (
                <div className="space-y-3">
                  {filteredAppointments.map((app) => (
                    <div
                      key={app.bookingId}
                      className="p-5 rounded-sm bg-obsidian-900 border border-ivory-100/10 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-gold-400">
                            {app.bookingId}
                          </span>
                          <StatusBadge label={app.status} />
                          <span className="text-xs text-ivory-300/70">
                            ({app.shoppingCategory})
                          </span>
                        </div>
                        <h3 className="font-heading text-base font-bold text-ivory-50">
                          {app.customerName}
                        </h3>
                        <p className="text-xs text-ivory-300/75 tabular-nums flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-gold-400" />
                            <span>
                              {app.appointmentDate} at {app.appointmentTime}
                            </span>
                          </span>
                          <span>{app.visitorCount} Guests</span>
                          <span>{app.phone}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => setSelectedAppointmentForDetails(app)}
                        >
                          Details
                        </Button>
                        {app.status !== 'confirmed' && (
                          <Button
                            variant="primary"
                            size="xs"
                            onClick={() => updateAppointmentStatus(app.bookingId, 'confirmed')}
                          >
                            Confirm
                          </Button>
                        )}
                        {app.status !== 'cancelled' && (
                          <Button
                            variant="danger"
                            size="xs"
                            onClick={() =>
                              openConfirm(
                                'Cancel Appointment',
                                `Cancel store appointment ${app.bookingId} for ${app.customerName}?`,
                                () => updateAppointmentStatus(app.bookingId, 'cancelled'),
                                'Cancel Booking'
                              )
                            }
                          >
                            Cancel
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() =>
                            setRescheduleData({
                              appointment: app,
                              newDate: app.appointmentDate,
                              newTime: app.appointmentTime,
                            })
                          }
                        >
                          Reschedule
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* COUPONS */}
          {activeTab === 'coupons' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                  Promotional Coupons ({coupons.length})
                </h2>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="w-4 h-4" />}
                  onClick={() => setIsAddingCoupon(!isAddingCoupon)}
                >
                  {isAddingCoupon ? 'Cancel' : 'Create Coupon'}
                </Button>
              </div>

              {isAddingCoupon && (
                <form
                  noValidate
                  onSubmit={handleCreateCouponSubmit}
                  className="p-6 rounded-sm bg-obsidian-900 border border-gold-400/35 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Input
                      label="Coupon Code *"
                      required
                      error={couponErrors.code}
                      value={couponCode}
                      onChange={(e) => {
                        setCouponCode(e.target.value.toUpperCase());
                        if (couponErrors.code) setCouponErrors((p) => ({ ...p, code: '' }));
                      }}
                      placeholder="FESTIVE20"
                    />
                    <div className="space-y-1.5">
                      <label className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                        Discount Type
                      </label>
                      <select
                        value={couponType}
                        onChange={(e) => setCouponType(e.target.value as any)}
                        className="w-full px-3.5 py-2.5 bg-obsidian-950 border border-ivory-100/15 rounded-sm text-sm text-ivory-50 outline-none"
                      >
                        <option value="percentage">Percentage (%)</option>
                        <option value="fixed">Fixed Amount (₹)</option>
                      </select>
                    </div>
                    <Input
                      label={`Value (${couponType === 'percentage' ? '%' : '₹'}) *`}
                      type="number"
                      min="1"
                      required
                      error={couponErrors.value}
                      value={couponValue}
                      onChange={(e) => {
                        setCouponValue(Number(e.target.value));
                        if (couponErrors.value) setCouponErrors((p) => ({ ...p, value: '' }));
                      }}
                    />
                    <Input
                      label="Min Order (₹)"
                      type="number"
                      min="0"
                      error={couponErrors.minOrder}
                      value={couponMinOrder}
                      onChange={(e) => {
                        setCouponMinOrder(Number(e.target.value));
                        if (couponErrors.minOrder)
                          setCouponErrors((p) => ({ ...p, minOrder: '' }));
                      }}
                    />
                    <Input
                      label="Max Cap (₹)"
                      type="number"
                      min="0"
                      value={couponMaxDiscount}
                      onChange={(e) => setCouponMaxDiscount(Number(e.target.value))}
                    />
                    <Input
                      label="Expiry Date"
                      type="date"
                      value={couponExpiry}
                      onChange={(e) => setCouponExpiry(e.target.value)}
                    />
                  </div>
                  <Input
                    label="Description"
                    value={couponDesc}
                    onChange={(e) => setCouponDesc(e.target.value)}
                    placeholder="10% Off on orders above ₹1,999"
                  />
                  <div className="flex justify-end gap-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setIsAddingCoupon(false);
                        setCouponErrors({});
                      }}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" variant="primary" size="sm">
                      Save Coupon
                    </Button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {coupons.map((c) => (
                  <div
                    key={c.id}
                    className="p-5 rounded-sm bg-obsidian-900 border border-ivory-100/10 flex flex-col justify-between space-y-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-bold text-gold-400 px-2 py-0.5 bg-obsidian-950 border border-gold-400/35 rounded-sm">
                          {c.code}
                        </span>
                        <Button
                          variant={c.active ? 'secondary' : 'ghost'}
                          size="xs"
                          onClick={() => toggleCouponActive(c.id)}
                        >
                          {c.active ? 'Active' : 'Disabled'}
                        </Button>
                      </div>
                      <p className="text-xs text-ivory-100 font-medium mt-2">{c.description}</p>
                      <p className="text-[11px] text-ivory-300/65 mt-1 tabular-nums">
                        Min ₹{c.minOrderAmount} • Expires {c.expiryDate}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-ivory-100/10 text-xs">
                      <span className="text-[11px] text-ivory-300/60 tabular-nums">
                        Used {c.usedCount || 0} times
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          openConfirm(
                            'Delete Coupon',
                            `Delete promotional code ${c.code}?`,
                            () => deleteCoupon(c.id),
                            'Delete'
                          )
                        }
                        className="text-red-400 hover:text-red-300 cursor-pointer"
                        aria-label={`Delete coupon ${c.code}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* GALLERY */}
          {activeTab === 'gallery' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-xl text-ivory-50 uppercase tracking-wider">
                  Showcase Gallery ({gallery.length})
                </h2>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="w-4 h-4" />}
                  onClick={() => setIsAddingGallery(!isAddingGallery)}
                >
                  {isAddingGallery ? 'Cancel' : 'Add Photo'}
                </Button>
              </div>

              {isAddingGallery && (
                <form
                  noValidate
                  onSubmit={handleCreateGalleryItem}
                  className="p-5 rounded-sm bg-obsidian-900 border border-gold-400/35 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Photo Title *"
                      required
                      error={galleryErrors.title}
                      value={newGalTitle}
                      onChange={(e) => {
                        setNewGalTitle(e.target.value);
                        if (galleryErrors.title) setGalleryErrors((p) => ({ ...p, title: '' }));
                      }}
                    />
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                          Gallery Image *
                        </span>
                        <label className="inline-flex items-center gap-1 text-[11px] text-gold-400 cursor-pointer hover:underline">
                          <Upload className="w-3 h-3" />
                          <span>Upload Image</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              handleAdminImageUpload(
                                e,
                                (url) => {
                                  setNewGalUrl(url);
                                  setGalleryErrors((p) => ({ ...p, url: '' }));
                                },
                                'Gallery Photo'
                              )
                            }
                            className="sr-only"
                          />
                        </label>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-sm overflow-hidden border border-ivory-100/15 bg-obsidian-950 shrink-0">
                          <ImageWithFallback
                            src={newGalUrl}
                            alt="Gallery preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1">
                          <Input
                            type="url"
                            required
                            error={galleryErrors.url}
                            value={newGalUrl}
                            onChange={(e) => {
                              setNewGalUrl(e.target.value);
                              if (galleryErrors.url) setGalleryErrors((p) => ({ ...p, url: '' }));
                            }}
                            placeholder="https://..."
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end gap-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setIsAddingGallery(false);
                        setGalleryErrors({});
                      }}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" variant="primary" size="sm">
                      Save Photo
                    </Button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {gallery.map((g) => (
                  <div
                    key={g.imageId}
                    className="relative aspect-square rounded-sm overflow-hidden border border-ivory-100/10 group bg-obsidian-950"
                  >
                    <ImageWithFallback
                      src={g.imageUrl}
                      alt={g.title}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        openConfirm(
                          'Remove Gallery Photo',
                          `Remove "${g.title}" from gallery?`,
                          () => deleteGalleryItem(g.imageId),
                          'Remove'
                        )
                      }
                      aria-label={`Remove ${g.title}`}
                      className="absolute top-2 right-2 p-1.5 rounded-sm bg-obsidian-950/85 text-red-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ADMIN PROFILE & STORE SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <form
                noValidate
                onSubmit={handleSaveAdminProfile}
                className="p-6 rounded-sm bg-obsidian-900 border border-ivory-100/10 space-y-4"
              >
                <h2 className="font-heading text-lg font-bold text-ivory-50 uppercase tracking-wider">
                  Admin Account Profile
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Admin Name *"
                    required
                    error={adminProfileErrors.name}
                    value={adminProfileForm.name}
                    onChange={(e) => {
                      setAdminProfileForm({ ...adminProfileForm, name: e.target.value });
                      if (adminProfileErrors.name)
                        setAdminProfileErrors((p) => ({ ...p, name: '' }));
                    }}
                  />
                  <Input
                    label="Admin Email *"
                    type="email"
                    required
                    error={adminProfileErrors.email}
                    value={adminProfileForm.email}
                    onChange={(e) => {
                      setAdminProfileForm({ ...adminProfileForm, email: e.target.value });
                      if (adminProfileErrors.email)
                        setAdminProfileErrors((p) => ({ ...p, email: '' }));
                    }}
                  />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" variant="primary" size="sm">
                    Update Admin Profile
                  </Button>
                </div>
              </form>

              <form
                noValidate
                onSubmit={handleSaveSettings}
                className="p-6 rounded-sm bg-obsidian-900 border border-ivory-100/10 space-y-5"
              >
                <h2 className="font-heading text-lg font-bold text-ivory-50 uppercase tracking-wider">
                  Marketplace &amp; Hub Configuration
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Platform / Flagship Name"
                    error={storeFormErrors.businessName}
                    value={storeForm.businessName}
                    onChange={(e) => {
                      setStoreForm({ ...storeForm, businessName: e.target.value });
                      if (storeFormErrors.businessName)
                        setStoreFormErrors((p) => ({ ...p, businessName: '' }));
                    }}
                  />
                  <Input
                    label="Primary Support Phone"
                    error={storeFormErrors.phone}
                    value={storeForm.phone}
                    onChange={(e) => {
                      setStoreForm({ ...storeForm, phone: e.target.value });
                      if (storeFormErrors.phone)
                        setStoreFormErrors((p) => ({ ...p, phone: '' }));
                    }}
                  />
                  <Input
                    label="Free Delivery Threshold (₹)"
                    type="number"
                    error={storeFormErrors.freeShippingThreshold}
                    value={storeForm.freeShippingThreshold}
                    onChange={(e) => {
                      setStoreForm({
                        ...storeForm,
                        freeShippingThreshold: Number(e.target.value),
                      });
                      if (storeFormErrors.freeShippingThreshold)
                        setStoreFormErrors((p) => ({ ...p, freeShippingThreshold: '' }));
                    }}
                  />
                  <Input
                    label="Standard Delivery Fee (₹)"
                    type="number"
                    error={storeFormErrors.standardShippingFee}
                    value={storeForm.standardShippingFee}
                    onChange={(e) => {
                      setStoreForm({
                        ...storeForm,
                        standardShippingFee: Number(e.target.value),
                      });
                      if (storeFormErrors.standardShippingFee)
                        setStoreFormErrors((p) => ({ ...p, standardShippingFee: '' }));
                    }}
                  />
                </div>
                <Input
                  label="Physical Support Address"
                  value={storeForm.address}
                  onChange={(e) => setStoreForm({ ...storeForm, address: e.target.value })}
                />

                {/* Blocked Appointment Dates */}
                <div className="pt-3 border-t border-ivory-100/10 space-y-3">
                  <span className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                    Blocked Appointment Dates
                  </span>
                  <div className="flex flex-wrap gap-2 items-center">
                    <input
                      type="date"
                      value={newBlockedDate}
                      onChange={(e) => setNewBlockedDate(e.target.value)}
                      className="bg-obsidian-950 border border-ivory-100/15 rounded-sm px-3 py-2 text-xs text-ivory-100"
                    />
                    <Button variant="secondary" size="xs" onClick={handleAddBlockedDate}>
                      Block Date
                    </Button>
                  </div>
                  {storeForm.blockedDates.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {storeForm.blockedDates.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => handleRemoveBlockedDate(d)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-obsidian-950 border border-ivory-100/15 text-xs text-ivory-200 hover:border-red-400 cursor-pointer"
                        >
                          <span className="tabular-nums">{d}</span>
                          <X className="w-3 h-3 text-red-400" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <Button type="submit" variant="primary" size="sm">
                    Save Store Configuration
                  </Button>
                </div>
              </form>
            </div>
          )}

          {/* DATABASE / SUPABASE */}
          {activeTab === 'database' && (
            <div className="p-6 rounded-sm bg-obsidian-900 border border-ivory-100/10 space-y-5 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-lg font-bold text-ivory-50 flex items-center gap-2">
                    <Database className="w-5 h-5 text-gold-400" />
                    <span>Supabase PostgreSQL Marketplace Architecture</span>
                  </h2>
                  <p className="text-xs text-ivory-300/70 mt-0.5">
                    Tables: profiles, categories, shops, products, offers, reviews, enquiries, appointments, orders
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge
                    label={supabaseStatus.connected ? `Connected: ${SUPABASE_PROJECT_ID}` : 'Offline / Table Setup Needed'}
                    tone={supabaseStatus.connected ? 'success' : 'warning'}
                  />
                  <Button
                    variant="secondary"
                    size="xs"
                    leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                    isLoading={isSyncingDb || isLoadingData}
                    onClick={handleManualSync}
                  >
                    Sync Now
                  </Button>
                </div>
              </div>

              <div className="p-4 rounded-sm bg-obsidian-950 border border-ivory-100/10 space-y-2">
                <p className="text-ivory-300/80">
                  API Endpoint:{' '}
                  <code className="text-gold-400 font-mono">{SUPABASE_URL}</code>
                </p>
                <p className="text-ivory-300/65">
                  Marketplace state syncs directly with your Supabase instance and reports live table status.
                </p>
                {(lastSyncError || supabaseStatus.error) && (
                  <p className="text-amber-300 pt-1 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{lastSyncError || supabaseStatus.error}</span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                {[
                  { name: 'shops', ok: supabaseStatus.shopsTableExists },
                  { name: 'products', ok: supabaseStatus.productsTableExists },
                  { name: 'categories', ok: supabaseStatus.categoriesTableExists },
                  { name: 'orders', ok: supabaseStatus.ordersTableExists },
                  { name: 'appointments', ok: supabaseStatus.appointmentsTableExists },
                  { name: 'vendor_apps', ok: supabaseStatus.vendorAppsTableExists },
                  { name: 'enquiries', ok: supabaseStatus.enquiriesTableExists },
                  { name: 'reviews', ok: supabaseStatus.reviewsTableExists },
                  { name: 'offers', ok: supabaseStatus.offersTableExists },
                  { name: 'coupons', ok: supabaseStatus.couponsTableExists },
                  { name: 'favourites', ok: supabaseStatus.favouritesTableExists },
                ].map((tbl) => (
                  <div
                    key={tbl.name}
                    className="p-2.5 rounded-sm bg-obsidian-950 border border-ivory-100/10 flex items-center justify-between gap-2"
                  >
                    <span className="font-mono text-[11px] text-ivory-200">{tbl.name}</span>
                    <StatusBadge
                      label={tbl.ok ? 'Ready' : 'Check'}
                      tone={tbl.ok ? 'success' : 'warning'}
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-ivory-100">
                    Marketplace SQL Migration Script
                  </span>
                  <Button
                    variant="secondary"
                    size="xs"
                    leftIcon={<Copy className="w-3.5 h-3.5" />}
                    onClick={() => {
                      navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
                      setCopiedSql(true);
                      setTimeout(() => setCopiedSql(false), 2000);
                    }}
                  >
                    {copiedSql ? 'Copied SQL' : 'Copy SQL Migration'}
                  </Button>
                </div>
                <pre className="p-4 rounded-sm bg-obsidian-950 border border-ivory-100/10 font-mono text-[11px] text-ivory-200 overflow-x-auto max-h-80 leading-relaxed">
                  {SUPABASE_SCHEMA_SQL}
                </pre>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Category Modal */}
      <Modal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        title={editingCategory ? 'Edit Category' : 'Create Marketplace Category'}
      >
        <form noValidate onSubmit={handleSaveCategory} className="space-y-4">
          <Input
            label="Category Name *"
            required
            error={catErrors.name}
            value={categoryForm.name}
            onChange={(e) => {
              setCategoryForm({ ...categoryForm, name: e.target.value });
              if (catErrors.name) setCatErrors((p) => ({ ...p, name: '' }));
            }}
            placeholder="e.g. Organic Groceries"
          />
          <Textarea
            label="Short Description"
            rows={2}
            value={categoryForm.description}
            onChange={(e) =>
              setCategoryForm({ ...categoryForm, description: e.target.value })
            }
          />
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                Cover Image *
              </span>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-gold-400 cursor-pointer hover:underline">
                <Upload className="w-3 h-3" />
                <span>Upload File</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    handleAdminImageUpload(
                      e,
                      (url) => {
                        setCategoryForm((prev) => ({ ...prev, imageUrl: url }));
                        setCatErrors((p) => ({ ...p, imageUrl: '' }));
                      },
                      'Category Cover'
                    )
                  }
                  className="sr-only"
                />
              </label>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-20 h-14 rounded-sm overflow-hidden border border-ivory-100/15 bg-obsidian-950 shrink-0">
                <ImageWithFallback
                  src={categoryForm.imageUrl}
                  alt="Category preview"
                  fallbackType="category"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1">
                <Input
                  type="url"
                  error={catErrors.imageUrl}
                  value={categoryForm.imageUrl}
                  onChange={(e) => {
                    setCategoryForm({ ...categoryForm, imageUrl: e.target.value });
                    if (catErrors.imageUrl) setCatErrors((p) => ({ ...p, imageUrl: '' }));
                  }}
                />
              </div>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-ivory-200 cursor-pointer">
            <input
              type="checkbox"
              checked={categoryForm.active}
              onChange={(e) =>
                setCategoryForm({ ...categoryForm, active: e.target.checked })
              }
              className="accent-gold-500"
            />
            <span>Active on Public Marketplace</span>
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsCategoryModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              {editingCategory ? 'Update Category' : 'Save Category'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Report Review Modal */}
      <Modal
        isOpen={Boolean(reportNoteModal)}
        onClose={() => setReportNoteModal(null)}
        title="Moderate Report"
        subtitle={reportNoteModal?.report.targetName}
      >
        {reportNoteModal && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                Resolution Status
              </label>
              <select
                value={reportNoteModal.status}
                onChange={(e) =>
                  setReportNoteModal({
                    ...reportNoteModal,
                    status: e.target.value as MarketplaceReport['status'],
                  })
                }
                className="w-full px-3.5 py-2.5 bg-obsidian-950 border border-ivory-100/15 rounded-sm text-sm text-ivory-50 outline-none"
              >
                <option value="open">Open</option>
                <option value="reviewed">Under Review</option>
                <option value="resolved">Resolved</option>
                <option value="dismissed">Dismissed</option>
              </select>
            </div>
            <Textarea
              label="Moderator Note"
              rows={3}
              value={reportNoteModal.adminNote}
              onChange={(e) =>
                setReportNoteModal({ ...reportNoteModal, adminNote: e.target.value })
              }
              placeholder="Document action taken..."
            />
            <div className="flex justify-end gap-3">
              <Button variant="ghost" size="sm" onClick={() => setReportNoteModal(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  updateReportStatus(
                    reportNoteModal.report.id,
                    reportNoteModal.status,
                    reportNoteModal.adminNote
                  );
                  setReportNoteModal(null);
                }}
              >
                Save Resolution
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Reject Application Modal */}
      <Modal
        isOpen={Boolean(rejectModalAppId)}
        onClose={() => setRejectModalAppId(null)}
        title="Reject Shop Owner Application"
      >
        <div className="space-y-4">
          <Textarea
            label="Reason for Rejection"
            rows={3}
            value={rejectReasonInput}
            onChange={(e) => setRejectReasonInput(e.target.value)}
            placeholder="e.g. Missing GST or storefront verification details..."
          />
          <div className="flex justify-end gap-3">
            <Button variant="ghost" size="sm" onClick={() => setRejectModalAppId(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={async () => {
                if (rejectModalAppId) {
                  await rejectVendorApplication(rejectModalAppId, rejectReasonInput);
                }
                setRejectModalAppId(null);
              }}
            >
              Confirm Rejection
            </Button>
          </div>
        </div>
      </Modal>

      {/* Order Status Modal */}
      <Modal
        isOpen={Boolean(statusUpdateModal)}
        onClose={() => setStatusUpdateModal(null)}
        title={statusUpdateModal ? `Update Order • ${statusUpdateModal.order.orderId}` : ''}
      >
        {statusUpdateModal && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                Order Stage
              </label>
              <select
                value={statusUpdateModal.newStatus}
                onChange={(e) =>
                  setStatusUpdateModal({
                    ...statusUpdateModal,
                    newStatus: e.target.value as OrderStatus,
                  })
                }
                className="w-full px-3.5 py-2.5 bg-obsidian-950 border border-ivory-100/15 rounded-sm text-sm text-ivory-50 outline-none"
              >
                {ALL_ORDER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Courier Partner"
              value={statusUpdateModal.carrier}
              onChange={(e) =>
                setStatusUpdateModal({ ...statusUpdateModal, carrier: e.target.value })
              }
            />
            <Input
              label="Tracking Number"
              value={statusUpdateModal.trackingNumber}
              onChange={(e) =>
                setStatusUpdateModal({
                  ...statusUpdateModal,
                  trackingNumber: e.target.value,
                })
              }
            />
            <Input
              label="Status Note"
              value={statusUpdateModal.note}
              onChange={(e) =>
                setStatusUpdateModal({ ...statusUpdateModal, note: e.target.value })
              }
            />
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setStatusUpdateModal(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleExecuteOrderStatusUpdate}>
                Apply Stage
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Order Details Modal */}
      <Modal
        isOpen={Boolean(selectedOrderForDetails)}
        onClose={() => setSelectedOrderForDetails(null)}
        title={selectedOrderForDetails?.orderId}
        subtitle={selectedOrderForDetails?.customerName}
      >
        {selectedOrderForDetails && (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-sm bg-obsidian-950 border border-ivory-100/10 space-y-1">
              <p>
                <strong className="text-ivory-100">Phone:</strong> {selectedOrderForDetails.phone}
              </p>
              <p>
                <strong className="text-ivory-100">Email:</strong> {selectedOrderForDetails.email}
              </p>
              <p>
                <strong className="text-ivory-100">Address:</strong>{' '}
                {selectedOrderForDetails.shippingAddress.houseNumber},{' '}
                {selectedOrderForDetails.shippingAddress.street},{' '}
                {selectedOrderForDetails.shippingAddress.city} -{' '}
                {selectedOrderForDetails.shippingAddress.pinCode}
              </p>
            </div>
            <div className="space-y-2">
              {selectedOrderForDetails.items.map((it, idx) => (
                <div
                  key={idx}
                  className="flex justify-between p-2 bg-obsidian-950 rounded-sm tabular-nums"
                >
                  <span>
                    {it.productName} ({it.size}) × {it.quantity}
                  </span>
                  <span className="font-mono text-gold-400">
                    ₹{(it.price * it.quantity).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
            <div className="text-right font-bold text-sm text-gold-400 tabular-nums">
              Total: ₹{selectedOrderForDetails.totalAmount.toLocaleString('en-IN')}
            </div>
          </div>
        )}
      </Modal>

      {/* Appointment Details Modal */}
      <Modal
        isOpen={Boolean(selectedAppointmentForDetails)}
        onClose={() => setSelectedAppointmentForDetails(null)}
        title={selectedAppointmentForDetails?.bookingId}
        subtitle={selectedAppointmentForDetails?.customerName}
      >
        {selectedAppointmentForDetails && (
          <div className="space-y-2 text-xs text-ivory-200">
            <p>
              <strong>Date &amp; Time:</strong> {selectedAppointmentForDetails.appointmentDate} at{' '}
              {selectedAppointmentForDetails.appointmentTime}
            </p>
            <p>
              <strong>Category:</strong> {selectedAppointmentForDetails.shoppingCategory}
            </p>
            <p>
              <strong>Party Size:</strong> {selectedAppointmentForDetails.visitorCount} Guest(s)
            </p>
            <p>
              <strong>Phone:</strong> {selectedAppointmentForDetails.phone}
            </p>
            {selectedAppointmentForDetails.additionalRequirements && (
              <p>
                <strong>Notes:</strong> "{selectedAppointmentForDetails.additionalRequirements}"
              </p>
            )}
          </div>
        )}
      </Modal>

      {/* Reschedule Appointment Modal */}
      <Modal
        isOpen={Boolean(rescheduleData)}
        onClose={() => setRescheduleData(null)}
        title={
          rescheduleData
            ? `Reschedule ${rescheduleData.appointment.bookingId}`
            : 'Reschedule'
        }
      >
        {rescheduleData && (
          <div className="space-y-4">
            <Input
              label="New Date"
              type="date"
              min={todayYMD}
              value={rescheduleData.newDate}
              onChange={(e) =>
                setRescheduleData({ ...rescheduleData, newDate: e.target.value })
              }
            />
            <div className="space-y-1.5">
              <label className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                New Time Slot
              </label>
              <select
                value={rescheduleData.newTime}
                onChange={(e) =>
                  setRescheduleData({ ...rescheduleData, newTime: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-obsidian-950 border border-ivory-100/15 rounded-sm text-sm text-ivory-50 outline-none"
              >
                {[
                  '10:30 AM',
                  '11:30 AM',
                  '12:30 PM',
                  '03:00 PM',
                  '04:00 PM',
                  '05:00 PM',
                  '06:00 PM',
                  '07:00 PM',
                  '08:00 PM',
                  '09:00 PM',
                ].map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setRescheduleData(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleExecuteReschedule}>
                Save New Slot
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Reusable Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmState.isOpen}
        onClose={() => setConfirmState((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmState.onConfirm}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
      />
    </div>
  );
};
