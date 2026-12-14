import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { 
  Appointment, 
  AppointmentStatus, 
  ShoppingCategory, 
  Order, 
  Product, 
  ProductAvailability,
  Coupon, 
  CustomerAddress,
  Shop,
  VendorApplication,
  Enquiry,
  UserProfile,
  UserRole,
  MarketplaceCategory,
  MarketplaceReview,
  MarketplaceOffer
} from '../types';

export const SUPABASE_PROJECT_ID = 'qmkuwolsuamwswvmlgtu';

// Normalize URL in case user leaves out "co" or has trailing period
export function normalizeSupabaseUrl(rawUrl?: string): string {
  let url = (rawUrl || '').trim();
  if (!url) {
    return 'https://qmkuwolsuamwswvmlgtu.supabase.co';
  }
  if (url.endsWith('.supabase.')) {
    url = url + 'co';
  } else if (url.endsWith('.supabase')) {
    url = url + '.co';
  }
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = 'https://' + url;
  }
  return url;
}

export const DEFAULT_SUPABASE_URL = normalizeSupabaseUrl(
  import.meta.env.VITE_SUPABASE_URL || 'https://qmkuwolsuamwswvmlgtu.supabase.co'
);

export const DEFAULT_SUPABASE_KEY = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_KEY ||
  'sb_publishable_SDrhUjtH3PYcdfYPknbv5g_9cy62xv5'
).trim();

export const DEFAULT_STORAGE_BUCKET = (
  import.meta.env.VITE_SUPABASE_STORAGE_BUCKET || 'marketplace-media'
).trim();

// Reject service_role or sb_secret keys from ever being used or stored in frontend code
export function isForbiddenServiceKey(rawKey?: string): boolean {
  const key = (rawKey || '').trim();
  if (!key) return false;
  if (key.startsWith('sb_secret_') || key.toLowerCase().includes('service_role')) {
    return true;
  }
  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (payload?.role === 'service_role') {
        return true;
      }
    } catch {
      // Non-JWT publishable key or malformed token
    }
  }
  return false;
}

// Get active config with localStorage override support
export function getActiveSupabaseConfig(): { url: string; key: string } {
  try {
    const savedUrl = localStorage.getItem('fashtag_supabase_url');
    const savedKey = localStorage.getItem('fashtag_supabase_key');

    // Clear stale config from previously linked project if present
    const isStaleLegacyProject =
      Boolean(savedUrl && savedUrl.includes('mvfylikwablsuizposva')) ||
      Boolean(savedKey && savedKey.includes('LmW8rZkzyc5TwgsnkZu5qQ'));

    if (isStaleLegacyProject) {
      localStorage.removeItem('fashtag_supabase_url');
      localStorage.removeItem('fashtag_supabase_key');
    }

    const activeSavedUrl = isStaleLegacyProject ? null : savedUrl;
    const activeSavedKey = isStaleLegacyProject ? null : savedKey;
    const safeSavedKey = activeSavedKey && !isForbiddenServiceKey(activeSavedKey) ? activeSavedKey : null;
    if (activeSavedKey && !safeSavedKey) {
      localStorage.removeItem('fashtag_supabase_key');
    }

    return {
      url: normalizeSupabaseUrl(activeSavedUrl || DEFAULT_SUPABASE_URL),
      key: (safeSavedKey || DEFAULT_SUPABASE_KEY).trim(),
    };
  } catch {
    return {
      url: DEFAULT_SUPABASE_URL,
      key: DEFAULT_SUPABASE_KEY,
    };
  }
}

export function saveCustomSupabaseConfig(url: string, key: string) {
  const cleanUrl = normalizeSupabaseUrl(url);
  const cleanKey = key.trim();
  if (isForbiddenServiceKey(cleanKey)) {
    throw new Error('Secret or service_role keys must never be used in frontend code. Use a public anon/publishable key.');
  }
  localStorage.setItem('fashtag_supabase_url', cleanUrl);
  localStorage.setItem('fashtag_supabase_key', cleanKey);
  reinitSupabaseClient(cleanUrl, cleanKey);
}

export let supabase: SupabaseClient = createClient(
  getActiveSupabaseConfig().url,
  getActiveSupabaseConfig().key
);

export function reinitSupabaseClient(url: string, key: string) {
  const cleanKey = key.trim();
  if (isForbiddenServiceKey(cleanKey)) {
    throw new Error('Secret or service_role keys are not allowed in browser configuration.');
  }
  supabase = createClient(normalizeSupabaseUrl(url), cleanKey);
}

export const SUPABASE_URL = getActiveSupabaseConfig().url;
export const SUPABASE_ANON_KEY = getActiveSupabaseConfig().key;

// Upload an image file to Supabase Storage and return its public URL
export async function uploadImageToSupabaseStorage(
  file: File,
  folder = 'uploads'
): Promise<{ url: string | null; bucket?: string; error: string | null }> {
  try {
    if (!file.type.startsWith('image/')) {
      return { url: null, error: 'Please select a valid image file (JPG, PNG, or WEBP).' };
    }
    if (file.size > 5 * 1024 * 1024) {
      return { url: null, error: 'Image size must be 5 MB or smaller.' };
    }

    const extMatch = file.name.toLowerCase().match(/\.([a-z0-9]+)$/);
    const ext = extMatch ? extMatch[1] : 'jpg';
    const safeFolder = folder.replace(/[^a-z0-9/_-]/gi, '') || 'uploads';
    const filePath = `${safeFolder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const candidateBuckets = Array.from(new Set([DEFAULT_STORAGE_BUCKET, 'images', 'marketplace'].filter(Boolean)));

    let lastError = 'Storage bucket unavailable';
    for (const bucket of candidateBuckets) {
      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type,
        });

      if (!uploadError) {
        const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(filePath);
        if (publicData?.publicUrl) {
          return { url: publicData.publicUrl, bucket, error: null };
        }
      } else {
        lastError = uploadError.message;
        const missingBucket =
          uploadError.message.toLowerCase().includes('bucket') ||
          uploadError.message.toLowerCase().includes('not found');
        if (!missingBucket) {
          // Permission or policy error on this bucket; stop probing further buckets unless it's missing
          break;
        }
      }
    }

    return { url: null, error: lastError };
  } catch (err: any) {
    return { url: null, error: err?.message || 'Storage upload failed' };
  }
}

export const SUPABASE_SCHEMA_SQL = `-- ============================================================================
-- LOCALBIZ MARKETPLACE - Complete Supabase PostgreSQL Schema & Storage Setup
-- Project ID: qmkuwolsuamwswvmlgtu
-- Run this in your Supabase SQL Editor to enable automatic cloud persistence:
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Appointments Table
CREATE TABLE IF NOT EXISTS public.appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    visitor_count INTEGER DEFAULT 1,
    shopping_category TEXT NOT NULL,
    appointment_date DATE NOT NULL,
    appointment_time TEXT NOT NULL,
    status TEXT DEFAULT 'confirmed',
    additional_requirements TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Categories Table
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    icon_name TEXT,
    image_url TEXT,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Products Table
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id TEXT UNIQUE NOT NULL,
    shop_id TEXT DEFAULT 'shop-fashtag-btm',
    shop_name TEXT,
    product_name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    image_url TEXT NOT NULL,
    images JSONB DEFAULT '[]',
    price NUMERIC(10, 2) NOT NULL,
    original_price NUMERIC(10, 2),
    sizes JSONB DEFAULT '["M", "L"]',
    colors JSONB DEFAULT '[]',
    stock INTEGER DEFAULT 10,
    in_stock BOOLEAN DEFAULT true,
    active BOOLEAN DEFAULT true,
    featured BOOLEAN DEFAULT false,
    tags JSONB DEFAULT '[]',
    fabric TEXT,
    fit TEXT,
    gender TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Orders Table
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    shipping_address JSONB NOT NULL,
    items JSONB NOT NULL,
    subtotal NUMERIC(10, 2) NOT NULL,
    discount NUMERIC(10, 2) DEFAULT 0,
    delivery_charge NUMERIC(10, 2) DEFAULT 0,
    total_amount NUMERIC(10, 2) NOT NULL,
    payment_method TEXT NOT NULL,
    payment_status TEXT DEFAULT 'pending',
    order_status TEXT DEFAULT 'Order Placed',
    coupon_code TEXT,
    estimated_delivery DATE,
    tracking_number TEXT,
    carrier TEXT,
    timeline JSONB DEFAULT '[]',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Coupons Table
CREATE TABLE IF NOT EXISTS public.coupons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    type TEXT NOT NULL,
    value NUMERIC(10, 2) NOT NULL,
    min_order_amount NUMERIC(10, 2) DEFAULT 0,
    max_discount NUMERIC(10, 2),
    expiry_date DATE NOT NULL,
    active BOOLEAN DEFAULT true,
    description TEXT,
    is_voucher BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Profiles Table (Customer, Vendor, Admin)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'customer',
    avatar_url TEXT,
    shop_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Shops Table (Marketplace Vendors)
CREATE TABLE IF NOT EXISTS public.shops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id TEXT UNIQUE NOT NULL,
    vendor_id TEXT NOT NULL,
    shop_name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    logo_url TEXT NOT NULL,
    cover_image_url TEXT NOT NULL,
    address TEXT NOT NULL,
    city TEXT NOT NULL,
    area TEXT,
    state TEXT NOT NULL,
    pincode TEXT,
    phone TEXT NOT NULL,
    whatsapp_number TEXT NOT NULL,
    opening_hours TEXT NOT NULL,
    rating NUMERIC(3, 2) DEFAULT 5.0,
    review_count INTEGER DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending',
    featured BOOLEAN DEFAULT false,
    verified BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Vendor Applications Table
CREATE TABLE IF NOT EXISTS public.vendor_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id TEXT UNIQUE NOT NULL,
    vendor_id TEXT NOT NULL,
    owner_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    whatsapp_number TEXT NOT NULL,
    shop_name TEXT NOT NULL,
    category TEXT NOT NULL,
    city TEXT NOT NULL,
    area TEXT,
    state TEXT NOT NULL,
    pincode TEXT,
    address TEXT NOT NULL,
    description TEXT,
    logo_url TEXT,
    cover_image_url TEXT,
    opening_hours TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    rejection_reason TEXT,
    submitted_at TIMESTAMPTZ DEFAULT NOW(),
    reviewed_at TIMESTAMPTZ
);

-- 9. Enquiries Table (Customer Leads & Contact Messages)
CREATE TABLE IF NOT EXISTS public.enquiries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enquiry_id TEXT UNIQUE NOT NULL,
    shop_id TEXT NOT NULL,
    shop_name TEXT NOT NULL,
    product_id TEXT,
    product_name TEXT,
    product_price NUMERIC(10, 2),
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Reviews Table
CREATE TABLE IF NOT EXISTS public.reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id TEXT UNIQUE NOT NULL,
    shop_id TEXT NOT NULL,
    shop_name TEXT NOT NULL,
    customer_id TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'approved',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Offers & Promotions Table
CREATE TABLE IF NOT EXISTS public.offers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    offer_id TEXT UNIQUE NOT NULL,
    shop_id TEXT NOT NULL,
    shop_name TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    discount_text TEXT NOT NULL,
    banner_url TEXT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    active BOOLEAN DEFAULT true,
    code TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Favourites Table
CREATE TABLE IF NOT EXISTS public.favourites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id TEXT NOT NULL,
    item_type TEXT NOT NULL CHECK (item_type IN ('shop', 'product')),
    item_id TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(customer_id, item_type, item_id)
);

-- 13. Enable Row Level Security (RLS)
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favourites ENABLE ROW LEVEL SECURITY;

-- 14. Grant API Role Permissions (Required for Publishable / Anon Key Access)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- 15. Idempotent Marketplace Access Policies
DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY[
        'appointments', 'categories', 'products', 'orders', 'coupons',
        'profiles', 'shops', 'vendor_applications', 'enquiries',
        'reviews', 'offers', 'favourites'
    ]
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS "Allow marketplace access on %I" ON public.%I;', tbl, tbl);
        EXECUTE format('CREATE POLICY "Allow marketplace access on %I" ON public.%I FOR ALL USING (true) WITH CHECK (true);', tbl, tbl);
    END LOOP;
END $$;

-- 16. Public Storage Bucket for Shop & Product Media
INSERT INTO storage.buckets (id, name, public)
VALUES ('marketplace-media', 'marketplace-media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read marketplace media" ON storage.objects;
CREATE POLICY "Public read marketplace media"
ON storage.objects FOR SELECT
USING (bucket_id = 'marketplace-media');

DROP POLICY IF EXISTS "Public upload marketplace media" ON storage.objects;
CREATE POLICY "Public upload marketplace media"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'marketplace-media');
`;

// Helper: map Supabase row to Appointment
export function mapRowToAppointment(row: any): Appointment {
  return {
    bookingId: row.booking_id || row.bookingId || '',
    customerName: row.customer_name || row.customerName || '',
    phone: row.phone || '',
    email: row.email || undefined,
    visitorCount: Number(row.visitor_count || row.visitorCount || 1),
    shoppingCategory: (row.shopping_category || row.shoppingCategory || "Men's Fashion") as ShoppingCategory,
    appointmentDate: String(row.appointment_date || row.appointmentDate || ''),
    appointmentTime: row.appointment_time || row.appointmentTime || '',
    status: (row.status || 'confirmed') as AppointmentStatus,
    additionalRequirements: row.additional_requirements || row.additionalRequirements || undefined,
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
    notes: row.notes || undefined,
  };
}

// Fetch all appointments from Supabase
export async function fetchAppointmentsFromSupabase(): Promise<{ data: Appointment[] | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return { data: null, error: error.message };
    }

    const appointments = (data || []).map(mapRowToAppointment);
    return { data: appointments, error: null };
  } catch (err: any) {
    return { data: null, error: err.message || 'Failed to connect to Supabase' };
  }
}

// Save an appointment to Supabase
export async function saveAppointmentToSupabase(appointment: Appointment): Promise<{ success: boolean; error: string | null }> {
  try {
    const payload = {
      booking_id: appointment.bookingId,
      customer_name: appointment.customerName,
      phone: appointment.phone,
      email: appointment.email || null,
      visitor_count: appointment.visitorCount,
      shopping_category: appointment.shoppingCategory,
      appointment_date: appointment.appointmentDate,
      appointment_time: appointment.appointmentTime,
      status: appointment.status,
      additional_requirements: appointment.additionalRequirements || null,
      notes: appointment.notes || null,
      created_at: appointment.createdAt,
    };

    const { error } = await supabase.from('appointments').insert([payload]);

    if (error) {
      console.error('Supabase insert error:', error);
      return { success: false, error: error.message };
    }

    return { success: true, error: null };
  } catch (err: any) {
    console.error('Supabase exception:', err);
    return { success: false, error: err.message || 'Unexpected Supabase error' };
  }
}

// Update appointment status in Supabase
export async function updateAppointmentInSupabase(
  bookingId: string,
  updates: Partial<Appointment>
): Promise<{ success: boolean; error: string | null }> {
  try {
    const payload: Record<string, any> = {};
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.notes !== undefined) payload.notes = updates.notes;
    if (updates.appointmentDate !== undefined) payload.appointment_date = updates.appointmentDate;
    if (updates.appointmentTime !== undefined) payload.appointment_time = updates.appointmentTime;

    const { error } = await supabase
      .from('appointments')
      .update(payload)
      .eq('booking_id', bookingId);

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to update in Supabase' };
  }
}

// Map Supabase row to Order
export function mapRowToOrder(row: any): Order {
  return {
    orderId: row.order_id || row.orderId,
    customerName: row.customer_name || row.customerName,
    phone: row.phone,
    email: row.email,
    shippingAddress: typeof row.shipping_address === 'string' ? JSON.parse(row.shipping_address) : (row.shipping_address || {}),
    items: typeof row.items === 'string' ? JSON.parse(row.items) : (row.items || []),
    subtotal: Number(row.subtotal || 0),
    discount: Number(row.discount || 0),
    deliveryCharge: Number(row.delivery_charge || 0),
    totalAmount: Number(row.total_amount || 0),
    paymentMethod: row.payment_method || 'COD',
    paymentStatus: row.payment_status || 'pending',
    orderStatus: row.order_status || 'Order Placed',
    couponCode: row.coupon_code || undefined,
    createdAt: row.created_at || new Date().toISOString(),
    estimatedDelivery: row.estimated_delivery || new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
    trackingNumber: row.tracking_number || undefined,
    carrier: row.carrier || undefined,
    timeline: typeof row.timeline === 'string' ? JSON.parse(row.timeline) : (row.timeline || []),
    notes: row.notes || undefined,
  };
}

// Save Order to Supabase
export async function saveOrderToSupabase(order: Order): Promise<{ success: boolean; error: string | null }> {
  try {
    const payload = {
      order_id: order.orderId,
      customer_name: order.customerName,
      phone: order.phone,
      email: order.email,
      shipping_address: order.shippingAddress,
      items: order.items,
      subtotal: order.subtotal,
      discount: order.discount,
      delivery_charge: order.deliveryCharge,
      total_amount: order.totalAmount,
      payment_method: order.paymentMethod,
      payment_status: order.paymentStatus,
      order_status: order.orderStatus,
      coupon_code: order.couponCode || null,
      estimated_delivery: order.estimatedDelivery,
      tracking_number: order.trackingNumber || null,
      carrier: order.carrier || null,
      timeline: order.timeline,
      notes: order.notes || null,
      created_at: order.createdAt,
    };

    const { error } = await supabase.from('orders').insert([payload]);
    if (error) {
      console.warn('Supabase order insert note:', error.message);
      return { success: false, error: error.message };
    }
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to save order to Supabase' };
  }
}

// Fetch all orders from Supabase
export async function fetchOrdersFromSupabase(): Promise<{ data: Order[] | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return { data: null, error: error.message };
    }

    const orders = (data || []).map(mapRowToOrder);
    return { data: orders, error: null };
  } catch (err: any) {
    return { data: null, error: err.message || 'Failed to fetch orders' };
  }
}

// Update Order in Supabase
export async function updateOrderInSupabase(
  orderId: string,
  updates: Partial<Order>
): Promise<{ success: boolean; error: string | null }> {
  try {
    const payload: Record<string, any> = {};
    if (updates.orderStatus !== undefined) payload.order_status = updates.orderStatus;
    if (updates.paymentStatus !== undefined) payload.payment_status = updates.paymentStatus;
    if (updates.timeline !== undefined) payload.timeline = updates.timeline;
    if (updates.trackingNumber !== undefined) payload.tracking_number = updates.trackingNumber;
    if (updates.carrier !== undefined) payload.carrier = updates.carrier;
    if (updates.notes !== undefined) payload.notes = updates.notes;

    const { error } = await supabase.from('orders').update(payload).eq('order_id', orderId);
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

// Check connectivity & whether tables exist
export async function checkSupabaseStatus(): Promise<{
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
}> {
  try {
    const [
      apptCheck,
      orderCheck,
      shopCheck,
      prodCheck,
      appCheck,
      enqCheck,
      catCheck,
      revCheck,
      offerCheck,
      couponCheck,
      favCheck,
    ] = await Promise.all([
      supabase.from('appointments').select('id').limit(1),
      supabase.from('orders').select('id').limit(1),
      supabase.from('shops').select('id').limit(1),
      supabase.from('products').select('id').limit(1),
      supabase.from('vendor_applications').select('id').limit(1),
      supabase.from('enquiries').select('id').limit(1),
      supabase.from('categories').select('id').limit(1),
      supabase.from('reviews').select('id').limit(1),
      supabase.from('offers').select('id').limit(1),
      supabase.from('coupons').select('id').limit(1),
      supabase.from('favourites').select('id').limit(1),
    ]);

    const tableExists = (err: any) =>
      !err ||
      (!err.message.includes('does not exist') &&
        !err.message.includes('Could not find the table') &&
        err.code !== '42501' &&
        !err.message.toLowerCase().includes('permission denied'));

    const allChecks = [
      apptCheck,
      orderCheck,
      shopCheck,
      prodCheck,
      appCheck,
      enqCheck,
      catCheck,
      revCheck,
      offerCheck,
      couponCheck,
      favCheck,
    ];

    const permissionError = allChecks.find(
      (c) => c.error && (c.error.code === '42501' || c.error.message.toLowerCase().includes('permission denied'))
    )?.error;

    const networkFailed = Boolean(
      apptCheck.error &&
        (apptCheck.error.message.includes('Failed to fetch') ||
          apptCheck.error.code === 'PGRST301')
    );

    return {
      connected: !networkFailed,
      appointmentsTableExists: tableExists(apptCheck.error),
      ordersTableExists: tableExists(orderCheck.error),
      shopsTableExists: tableExists(shopCheck.error),
      productsTableExists: tableExists(prodCheck.error),
      vendorAppsTableExists: tableExists(appCheck.error),
      enquiriesTableExists: tableExists(enqCheck.error),
      categoriesTableExists: tableExists(catCheck.error),
      reviewsTableExists: tableExists(revCheck.error),
      offersTableExists: tableExists(offerCheck.error),
      couponsTableExists: tableExists(couponCheck.error),
      favouritesTableExists: tableExists(favCheck.error),
      error: networkFailed
        ? apptCheck.error?.message
        : permissionError
          ? 'Tables exist but lack anon/authenticated role privileges (42501). Run the GRANT statements in your Supabase SQL Editor.'
          : undefined,
    };
  } catch (err: any) {
    return {
      connected: false,
      appointmentsTableExists: false,
      ordersTableExists: false,
      error: err.message,
    };
  }
}

// -------------------------------------------------------------
// MARKETPLACE: SHOPS HELPERS
// -------------------------------------------------------------
export function mapRowToShop(row: any): Shop {
  return {
    shopId: row.shop_id || row.shopId || '',
    vendorId: row.vendor_id || row.vendorId || '',
    shopName: row.shop_name || row.shopName || '',
    slug: row.slug || '',
    category: row.category || "Men's Fashion",
    description: row.description || '',
    logoUrl: row.logo_url || row.logoUrl || '',
    coverImageUrl: row.cover_image_url || row.coverImageUrl || '',
    address: row.address || '',
    city: row.city || 'Bengaluru',
    state: row.state || 'Karnataka',
    phone: row.phone || '',
    whatsappNumber: row.whatsapp_number || row.whatsappNumber || '',
    openingHours: row.opening_hours || row.openingHours || '10:30 AM – 10:30 PM',
    rating: Number(row.rating || 5.0),
    reviewCount: Number(row.review_count || 0),
    status: row.status || 'approved',
    featured: Boolean(row.featured),
    verified: Boolean(row.verified ?? true),
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export async function fetchShopsFromSupabase(): Promise<{ data: Shop[] | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('shops')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message };
    return { data: (data || []).map(mapRowToShop), error: null };
  } catch (err: any) {
    return { data: null, error: err.message };
  }
}

export async function saveShopToSupabase(shop: Shop): Promise<{ success: boolean; error: string | null }> {
  try {
    const payload = {
      shop_id: shop.shopId,
      vendor_id: shop.vendorId,
      shop_name: shop.shopName,
      slug: shop.slug,
      category: shop.category,
      description: shop.description,
      logo_url: shop.logoUrl,
      cover_image_url: shop.coverImageUrl,
      address: shop.address,
      city: shop.city,
      state: shop.state,
      phone: shop.phone,
      whatsapp_number: shop.whatsappNumber,
      opening_hours: shop.openingHours,
      rating: shop.rating,
      review_count: shop.reviewCount,
      status: shop.status,
      featured: shop.featured,
      verified: shop.verified,
      created_at: shop.createdAt,
    };
    const { error } = await supabase.from('shops').upsert([payload], { onConflict: 'shop_id' });
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function updateShopInSupabase(shopId: string, updates: Partial<Shop>): Promise<{ success: boolean; error: string | null }> {
  try {
    const payload: Record<string, any> = {};
    if (updates.shopName !== undefined) payload.shop_name = updates.shopName;
    if (updates.category !== undefined) payload.category = updates.category;
    if (updates.description !== undefined) payload.description = updates.description;
    if (updates.logoUrl !== undefined) payload.logo_url = updates.logoUrl;
    if (updates.coverImageUrl !== undefined) payload.cover_image_url = updates.coverImageUrl;
    if (updates.address !== undefined) payload.address = updates.address;
    if (updates.city !== undefined) payload.city = updates.city;
    if (updates.state !== undefined) payload.state = updates.state;
    if (updates.phone !== undefined) payload.phone = updates.phone;
    if (updates.whatsappNumber !== undefined) payload.whatsapp_number = updates.whatsappNumber;
    if (updates.openingHours !== undefined) payload.opening_hours = updates.openingHours;
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.featured !== undefined) payload.featured = updates.featured;

    const { error } = await supabase.from('shops').update(payload).eq('shop_id', shopId);
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

// -------------------------------------------------------------
// MARKETPLACE: VENDOR APPLICATIONS HELPERS
// -------------------------------------------------------------
export function mapRowToVendorApplication(row: any): VendorApplication {
  return {
    applicationId: row.application_id || row.applicationId || '',
    vendorId: row.vendor_id || row.vendorId || '',
    ownerName: row.owner_name || row.ownerName || '',
    email: row.email || '',
    phone: row.phone || '',
    whatsappNumber: row.whatsapp_number || row.whatsappNumber || '',
    shopName: row.shop_name || row.shopName || '',
    category: row.category || "Men's Fashion",
    city: row.city || 'Bengaluru',
    state: row.state || 'Karnataka',
    address: row.address || '',
    description: row.description || '',
    logoUrl: row.logo_url || row.logoUrl,
    coverImageUrl: row.cover_image_url || row.coverImageUrl,
    openingHours: row.opening_hours || row.openingHours,
    status: row.status || 'pending',
    rejectionReason: row.rejection_reason || row.rejectionReason,
    submittedAt: row.submitted_at || row.submittedAt || new Date().toISOString(),
    reviewedAt: row.reviewed_at || row.reviewedAt,
  };
}

export async function fetchVendorApplicationsFromSupabase(): Promise<{ data: VendorApplication[] | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('vendor_applications')
      .select('*')
      .order('submitted_at', { ascending: false });

    if (error) return { data: null, error: error.message };
    return { data: (data || []).map(mapRowToVendorApplication), error: null };
  } catch (err: any) {
    return { data: null, error: err.message };
  }
}

export async function saveVendorApplicationToSupabase(app: VendorApplication): Promise<{ success: boolean; error: string | null }> {
  try {
    const payload = {
      application_id: app.applicationId,
      vendor_id: app.vendorId,
      owner_name: app.ownerName,
      email: app.email,
      phone: app.phone,
      whatsapp_number: app.whatsappNumber,
      shop_name: app.shopName,
      category: app.category,
      city: app.city,
      state: app.state,
      address: app.address,
      description: app.description,
      logo_url: app.logoUrl || null,
      cover_image_url: app.coverImageUrl || null,
      opening_hours: app.openingHours || null,
      status: app.status,
      rejection_reason: app.rejectionReason || null,
      submitted_at: app.submittedAt,
      reviewed_at: app.reviewedAt || null,
    };
    const { error } = await supabase.from('vendor_applications').upsert([payload], { onConflict: 'application_id' });
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function updateVendorApplicationInSupabase(
  appId: string, 
  status: 'pending' | 'approved' | 'rejected', 
  rejectionReason?: string
): Promise<{ success: boolean; error: string | null }> {
  try {
    const { error } = await supabase
      .from('vendor_applications')
      .update({
        status,
        rejection_reason: rejectionReason || null,
        reviewed_at: new Date().toISOString()
      })
      .eq('application_id', appId);

    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

// -------------------------------------------------------------
// MARKETPLACE: ENQUIRIES HELPERS
// -------------------------------------------------------------
export function mapRowToEnquiry(row: any): Enquiry {
  return {
    enquiryId: row.enquiry_id || row.enquiryId || '',
    shopId: row.shop_id || row.shopId || '',
    shopName: row.shop_name || row.shopName || '',
    productId: row.product_id || row.productId || undefined,
    productName: row.product_name || row.productName || undefined,
    productPrice: row.product_price ? Number(row.product_price) : undefined,
    customerName: row.customer_name || row.customerName || '',
    customerPhone: row.customer_phone || row.customerPhone || '',
    customerEmail: row.customer_email || row.customerEmail || undefined,
    message: row.message || '',
    status: row.status || 'new',
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
  };
}

export async function fetchEnquiriesFromSupabase(): Promise<{ data: Enquiry[] | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('enquiries')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message };
    return { data: (data || []).map(mapRowToEnquiry), error: null };
  } catch (err: any) {
    return { data: null, error: err.message };
  }
}

export async function saveEnquiryToSupabase(enquiry: Enquiry): Promise<{ success: boolean; error: string | null }> {
  try {
    const payload = {
      enquiry_id: enquiry.enquiryId,
      shop_id: enquiry.shopId,
      shop_name: enquiry.shopName,
      product_id: enquiry.productId || null,
      product_name: enquiry.productName || null,
      product_price: enquiry.productPrice || null,
      customer_name: enquiry.customerName,
      customer_phone: enquiry.customerPhone,
      customer_email: enquiry.customerEmail || null,
      message: enquiry.message,
      status: enquiry.status,
      created_at: enquiry.createdAt,
    };
    const { error } = await supabase.from('enquiries').insert([payload]);
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function updateEnquiryStatusInSupabase(
  enquiryId: string, 
  status: 'new' | 'contacted' | 'resolved'
): Promise<{ success: boolean; error: string | null }> {
  try {
    const { error } = await supabase
      .from('enquiries')
      .update({ status })
      .eq('enquiry_id', enquiryId);

    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

// -------------------------------------------------------------
// MARKETPLACE: PRODUCTS HELPERS
// -------------------------------------------------------------
export function mapRowToProduct(row: any): Product {
  const stockVal = Number(row.stock ?? 10);
  const inStockFlag = row.in_stock !== undefined ? Boolean(row.in_stock) : stockVal > 0;
  const availability: ProductAvailability =
    row.availability ||
    (inStockFlag && stockVal > 0 ? 'Available' : 'Out of Stock');

  return {
    productId: row.product_id || row.productId || '',
    productName: row.product_name || row.productName || '',
    category: row.category || "Men's Fashion",
    description: row.description || '',
    imageUrl: row.image_url || row.imageUrl || '',
    images: Array.isArray(row.images) ? row.images : undefined,
    price: Number(row.price || 0),
    originalPrice: row.original_price ? Number(row.original_price) : undefined,
    sizes: Array.isArray(row.sizes) && row.sizes.length > 0 ? row.sizes : ['Free Size'],
    colors: Array.isArray(row.colors) ? row.colors : [{ name: 'Standard', hex: '#111111' }],
    stock: stockVal,
    availability,
    active: row.active !== undefined ? Boolean(row.active) : true,
    featured: Boolean(row.featured),
    tags: Array.isArray(row.tags) ? row.tags : undefined,
    fabric: row.fabric || undefined,
    fit: row.fit || undefined,
    gender: row.gender || undefined,
    shopId: row.shop_id || row.shopId || undefined,
    shopName: row.shop_name || row.shopName || undefined,
  };
}

export async function fetchProductsFromSupabase(): Promise<{ data: Product[] | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message };
    return { data: (data || []).map(mapRowToProduct), error: null };
  } catch (err: any) {
    return { data: null, error: err.message };
  }
}

export async function saveProductToSupabase(product: Product): Promise<{ success: boolean; error: string | null }> {
  try {
    const payload = {
      product_id: product.productId,
      shop_id: product.shopId || 'shop-fashtag-btm',
      shop_name: product.shopName || null,
      product_name: product.productName,
      category: String(product.category),
      description: product.description || '',
      image_url: product.imageUrl,
      images: product.images || [product.imageUrl],
      price: product.price,
      original_price: product.originalPrice || null,
      stock: product.stock,
      in_stock: product.availability ? product.availability === 'Available' && product.stock > 0 : product.stock > 0,
      active: product.active !== false,
      featured: Boolean(product.featured),
      tags: product.tags || [],
      sizes: product.sizes || ['Free Size'],
      colors: product.colors || [],
      fabric: product.fabric || null,
      fit: product.fit || null,
      gender: product.gender || null,
    };

    const { error } = await supabase.from('products').upsert([payload], { onConflict: 'product_id' });
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function updateProductInSupabase(
  productId: string,
  updates: Partial<Product>
): Promise<{ success: boolean; error: string | null }> {
  try {
    const payload: Record<string, any> = {};
    if (updates.productName !== undefined) payload.product_name = updates.productName;
    if (updates.category !== undefined) payload.category = String(updates.category);
    if (updates.description !== undefined) payload.description = updates.description;
    if (updates.imageUrl !== undefined) payload.image_url = updates.imageUrl;
    if (updates.price !== undefined) payload.price = updates.price;
    if (updates.originalPrice !== undefined) payload.original_price = updates.originalPrice;
    if (updates.stock !== undefined) {
      payload.stock = updates.stock;
      payload.in_stock = updates.stock > 0;
    }
    if (updates.availability !== undefined) {
      payload.in_stock = updates.availability === 'Available';
    }
    if (updates.active !== undefined) payload.active = updates.active;
    if (updates.featured !== undefined) payload.featured = updates.featured;
    if (updates.sizes !== undefined) payload.sizes = updates.sizes;
    if (updates.fabric !== undefined) payload.fabric = updates.fabric;
    if (updates.fit !== undefined) payload.fit = updates.fit;
    if (updates.gender !== undefined) payload.gender = updates.gender;

    const { error } = await supabase.from('products').update(payload).eq('product_id', productId);
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deleteProductFromSupabase(productId: string): Promise<{ success: boolean; error: string | null }> {
  try {
    const { error } = await supabase.from('products').delete().eq('product_id', productId);
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

// -------------------------------------------------------------
// MARKETPLACE: CATEGORIES HELPERS
// -------------------------------------------------------------
export function mapRowToCategory(row: any): MarketplaceCategory {
  return {
    id: String(row.id || row.slug || ''),
    name: row.name || '',
    slug: row.slug || '',
    description: row.description || '',
    imageUrl: row.image_url || row.imageUrl || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80',
    active: row.active !== undefined ? Boolean(row.active) : true,
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export async function fetchCategoriesFromSupabase(): Promise<{ data: MarketplaceCategory[] | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('display_order', { ascending: true });
    if (error) return { data: null, error: error.message };
    return { data: (data || []).map(mapRowToCategory), error: null };
  } catch (err: any) {
    return { data: null, error: err.message };
  }
}

export async function saveCategoryToSupabase(cat: MarketplaceCategory): Promise<{ success: boolean; error: string | null }> {
  try {
    const payload = {
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      image_url: cat.imageUrl,
    };
    const { error } = await supabase.from('categories').upsert([payload], { onConflict: 'slug' });
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deleteCategoryFromSupabase(slug: string): Promise<{ success: boolean; error: string | null }> {
  try {
    const { error } = await supabase.from('categories').delete().eq('slug', slug);
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

// -------------------------------------------------------------
// MARKETPLACE: REVIEWS HELPERS
// -------------------------------------------------------------
export function mapRowToReview(row: any): MarketplaceReview {
  return {
    id: row.review_id || row.id || '',
    shopId: row.shop_id || '',
    shopName: row.shop_name || '',
    customerId: row.customer_id || undefined,
    customerName: row.customer_name || '',
    rating: Number(row.rating || 5),
    comment: row.comment || '',
    status: row.status || 'approved',
    createdAt: row.created_at || new Date().toISOString(),
    isDemo: false,
  };
}

export async function fetchReviewsFromSupabase(): Promise<{ data: MarketplaceReview[] | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return { data: null, error: error.message };
    return { data: (data || []).map(mapRowToReview), error: null };
  } catch (err: any) {
    return { data: null, error: err.message };
  }
}

export async function saveReviewToSupabase(review: MarketplaceReview): Promise<{ success: boolean; error: string | null }> {
  try {
    const payload = {
      review_id: review.id,
      shop_id: review.shopId,
      shop_name: review.shopName,
      customer_id: review.customerId || 'guest',
      customer_name: review.customerName,
      rating: review.rating,
      comment: review.comment,
      status: review.status,
      created_at: review.createdAt,
    };
    const { error } = await supabase.from('reviews').upsert([payload], { onConflict: 'review_id' });
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function updateReviewInSupabase(
  reviewId: string,
  updates: Partial<MarketplaceReview>
): Promise<{ success: boolean; error: string | null }> {
  try {
    const payload: Record<string, any> = {};
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.rating !== undefined) payload.rating = updates.rating;
    if (updates.comment !== undefined) payload.comment = updates.comment;
    const { error } = await supabase.from('reviews').update(payload).eq('review_id', reviewId);
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deleteReviewFromSupabase(reviewId: string): Promise<{ success: boolean; error: string | null }> {
  try {
    const { error } = await supabase.from('reviews').delete().eq('review_id', reviewId);
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

// -------------------------------------------------------------
// MARKETPLACE: OFFERS HELPERS
// -------------------------------------------------------------
export function mapRowToOffer(row: any): MarketplaceOffer {
  return {
    id: row.offer_id || row.id || '',
    shopId: row.shop_id || undefined,
    shopName: row.shop_name || undefined,
    title: row.title || '',
    description: row.description || '',
    discountText: row.discount_text || undefined,
    discountValue: row.discount_text || undefined,
    bannerUrl: row.banner_url || undefined,
    startDate: row.start_date || undefined,
    endDate: row.end_date || undefined,
    active: row.active !== undefined ? Boolean(row.active) : true,
    isActive: row.active !== undefined ? Boolean(row.active) : true,
    code: row.code || undefined,
    promoCode: row.code || undefined,
  };
}

export async function fetchOffersFromSupabase(): Promise<{ data: MarketplaceOffer[] | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('offers')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return { data: null, error: error.message };
    return { data: (data || []).map(mapRowToOffer), error: null };
  } catch (err: any) {
    return { data: null, error: err.message };
  }
}

export async function saveOfferToSupabase(offer: MarketplaceOffer): Promise<{ success: boolean; error: string | null }> {
  try {
    const today = new Date().toISOString().split('T')[0];
    const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
    const payload = {
      offer_id: offer.id,
      shop_id: offer.shopId || 'shop-fashtag-btm',
      shop_name: offer.shopName || 'Local Shop',
      title: offer.title,
      description: offer.description || '',
      discount_text: offer.discountText || offer.discountValue || 'OFFER',
      start_date: offer.startDate || today,
      end_date: offer.endDate || nextMonth,
      active: offer.isActive !== false && offer.active !== false,
      code: offer.promoCode || offer.code || null,
    };
    const { error } = await supabase.from('offers').upsert([payload], { onConflict: 'offer_id' });
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function updateOfferInSupabase(
  offerId: string,
  active: boolean
): Promise<{ success: boolean; error: string | null }> {
  try {
    const { error } = await supabase.from('offers').update({ active }).eq('offer_id', offerId);
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deleteOfferFromSupabase(offerId: string): Promise<{ success: boolean; error: string | null }> {
  try {
    const { error } = await supabase.from('offers').delete().eq('offer_id', offerId);
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

// -------------------------------------------------------------
// MARKETPLACE: PROFILES & FAVOURITES HELPERS
// -------------------------------------------------------------
export function mapRowToProfile(row: any): UserProfile {
  return {
    id: row.user_id || row.id || '',
    email: row.email || '',
    fullName: row.full_name || '',
    phone: row.phone || '',
    role: (row.role || 'customer') as UserRole,
    avatarUrl: row.avatar_url || undefined,
    shopId: row.shop_id || undefined,
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export async function fetchProfilesFromSupabase(): Promise<{ data: UserProfile[] | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return { data: null, error: error.message };
    return { data: (data || []).map(mapRowToProfile), error: null };
  } catch (err: any) {
    return { data: null, error: err.message };
  }
}

export async function saveProfileToSupabase(profile: UserProfile): Promise<{ success: boolean; error: string | null }> {
  try {
    const payload = {
      user_id: profile.id,
      email: profile.email,
      full_name: profile.fullName,
      phone: profile.phone,
      role: profile.role,
      avatar_url: profile.avatarUrl || null,
      shop_id: profile.shopId || null,
    };
    const { error } = await supabase.from('profiles').upsert([payload], { onConflict: 'email' });
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function syncFavouriteInSupabase(
  customerId: string,
  itemType: 'shop' | 'product',
  itemId: string,
  action: 'add' | 'remove'
): Promise<{ success: boolean; error: string | null }> {
  try {
    if (action === 'add') {
      const { error } = await supabase.from('favourites').upsert(
        [{ customer_id: customerId, item_type: itemType, item_id: itemId }],
        { onConflict: 'customer_id,item_type,item_id' }
      );
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase
        .from('favourites')
        .delete()
        .eq('customer_id', customerId)
        .eq('item_type', itemType)
        .eq('item_id', itemId);
      if (error) return { success: false, error: error.message };
    }
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function fetchFavouritesFromSupabase(
  customerId: string
): Promise<{ shops: string[]; products: string[]; error: string | null }> {
  try {
    if (!customerId) return { shops: [], products: [], error: null };
    const { data, error } = await supabase
      .from('favourites')
      .select('item_type, item_id')
      .eq('customer_id', customerId);

    if (error) return { shops: [], products: [], error: error.message };

    const shops: string[] = [];
    const products: string[] = [];
    (data || []).forEach((row: any) => {
      if (row.item_type === 'shop' && row.item_id) shops.push(row.item_id);
      if (row.item_type === 'product' && row.item_id) products.push(row.item_id);
    });
    return { shops, products, error: null };
  } catch (err: any) {
    return { shops: [], products: [], error: err.message };
  }
}

// -------------------------------------------------------------
// MARKETPLACE: COUPONS HELPERS
// -------------------------------------------------------------
export function mapRowToCoupon(row: any): Coupon {
  return {
    id: String(row.id || row.code || ''),
    code: String(row.code || '').toUpperCase(),
    type: row.type === 'fixed' ? 'fixed' : 'percentage',
    value: Number(row.value || 0),
    minOrderAmount: Number(row.min_order_amount ?? row.minOrderAmount ?? 0),
    maxDiscount: row.max_discount != null ? Number(row.max_discount) : undefined,
    expiryDate: String(row.expiry_date || row.expiryDate || ''),
    active: row.active !== undefined ? Boolean(row.active) : true,
    description: row.description || '',
    isVoucher: Boolean(row.is_voucher ?? row.isVoucher),
  };
}

export async function fetchCouponsFromSupabase(): Promise<{ data: Coupon[] | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('coupons')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return { data: null, error: error.message };
    return { data: (data || []).map(mapRowToCoupon), error: null };
  } catch (err: any) {
    return { data: null, error: err.message };
  }
}

export async function saveCouponToSupabase(coupon: Coupon): Promise<{ success: boolean; error: string | null }> {
  try {
    const payload = {
      code: coupon.code.toUpperCase().trim(),
      type: coupon.type,
      value: coupon.value,
      min_order_amount: coupon.minOrderAmount,
      max_discount: coupon.maxDiscount ?? null,
      expiry_date: coupon.expiryDate,
      active: coupon.active,
      description: coupon.description || '',
      is_voucher: Boolean(coupon.isVoucher),
    };
    const { error } = await supabase.from('coupons').upsert([payload], { onConflict: 'code' });
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function updateCouponInSupabase(
  code: string,
  active: boolean
): Promise<{ success: boolean; error: string | null }> {
  try {
    const { error } = await supabase
      .from('coupons')
      .update({ active })
      .eq('code', code.toUpperCase().trim());
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deleteCouponFromSupabase(code: string): Promise<{ success: boolean; error: string | null }> {
  try {
    const { error } = await supabase
      .from('coupons')
      .delete()
      .eq('code', code.toUpperCase().trim());
    if (error) return { success: false, error: error.message };
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}


