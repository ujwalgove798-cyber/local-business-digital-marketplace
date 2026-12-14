import { Product, ProductSize, Shop } from '../types';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateEmail(email: string): ValidationResult {
  const clean = email.trim();
  if (!clean) {
    return { valid: false, error: 'Email address is required.' };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(clean)) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  return { valid: true };
}

export function validatePhone(phone: string): ValidationResult & { cleaned: string } {
  const digits = phone.replace(/\D/g, '');
  if (!digits) {
    return { valid: false, cleaned: '', error: 'Mobile number is required.' };
  }
  if (digits.length < 10 || digits.length > 15) {
    return {
      valid: false,
      cleaned: digits,
      error: 'Enter a valid 10 to 15 digit phone number.',
    };
  }
  return { valid: true, cleaned: digits };
}

export function validatePincode(pincode: string, required = false): ValidationResult {
  const clean = pincode.trim();
  if (!clean) {
    return required
      ? { valid: false, error: 'PIN code is required.' }
      : { valid: true };
  }
  if (!/^\d{6}$/.test(clean)) {
    return { valid: false, error: 'PIN code must be a valid 6-digit number.' };
  }
  return { valid: true };
}

export function validatePassword(
  password: string,
  confirmPassword?: string
): ValidationResult {
  if (!password) {
    return { valid: false, error: 'Password is required.' };
  }
  if (password.length < 6) {
    return { valid: false, error: 'Password must be at least 6 characters long.' };
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return { valid: false, error: 'Passwords do not match.' };
  }
  return { valid: true };
}

export function validateRequiredText(
  value: string,
  fieldLabel: string,
  minLength = 2
): ValidationResult {
  const clean = value.trim();
  if (!clean) {
    return { valid: false, error: `${fieldLabel} is required.` };
  }
  if (clean.length < minLength) {
    return {
      valid: false,
      error: `${fieldLabel} must be at least ${minLength} characters.`,
    };
  }
  return { valid: true };
}

export function validateImageFile(file: File, maxSizeMb = 2): ValidationResult {
  if (!file.type.startsWith('image/')) {
    return { valid: false, error: 'Please select a valid image file (PNG, JPG, WEBP).' };
  }
  const maxBytes = maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return { valid: false, error: `Image size must be smaller than ${maxSizeMb} MB.` };
  }
  return { valid: true };
}

export function readImageFileAsDataUrl(file: File, maxSizeMb = 2): Promise<string> {
  return new Promise((resolve, reject) => {
    const check = validateImageFile(file, maxSizeMb);
    if (!check.valid) {
      reject(new Error(check.error || 'Invalid image file.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to load image preview.'));
    reader.readAsDataURL(file);
  });
}

export function formatWhatsAppNumber(rawNumber?: string, fallback = '919739841266'): string {
  const digits = (rawNumber || '').replace(/\D/g, '');
  if (!digits) return fallback;
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildWhatsAppUrl(rawNumber: string | undefined, message: string): string {
  const phone = formatWhatsAppNumber(rawNumber);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function buildProductWhatsAppMessage(
  productName: string,
  shopName: string,
  price: number
): string {
  return `Hello, I found your product on the Local Business Digital Marketplace.\n\nProduct: ${productName}\nShop: ${shopName}\nPrice: ₹${price.toLocaleString('en-IN')}\n\nIs this item currently available?`;
}

export function buildShopWhatsAppMessage(shopName: string): string {
  return `Hello ${shopName}, I found your storefront on the Local Business Digital Marketplace. I would like to inquire about your products and store availability.`;
}

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const earthRadiusKm = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return earthRadiusKm * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export type StrictGender = 'All' | 'Men' | 'Women' | 'Kids';

export function inferProductGender(product: Product): StrictGender {
  if (product.gender) {
    const g = product.gender.trim().toLowerCase();
    if (g === 'men') return 'Men';
    if (g === 'women') return 'Women';
    if (g === 'kids') return 'Kids';
  }
  const cat = (product.category || '').toLowerCase();
  if (cat.includes('women')) return 'Women';
  if (cat.includes('men') && !cat.includes('women')) return 'Men';
  if (cat.includes('kid')) return 'Kids';
  return 'All';
}

export interface ShopFilterOptions {
  searchQuery: string;
  selectedCategory: string;
  selectedLocation: string;
  sortBy: 'rating' | 'reviews' | 'name' | 'nearest';
  userCoords: { lat: number; lng: number } | null;
}

export function filterAndSortShops(shops: Shop[], options: ShopFilterOptions): Shop[] {
  const { searchQuery, selectedCategory, selectedLocation, sortBy, userCoords } = options;
  const q = searchQuery.trim().toLowerCase();

  return shops
    .filter((shop) => shop.status === 'approved')
    .filter((shop) => {
      const matchesSearch =
        !q ||
        shop.shopName.toLowerCase().includes(q) ||
        shop.description.toLowerCase().includes(q) ||
        shop.city.toLowerCase().includes(q) ||
        (shop.area || '').toLowerCase().includes(q) ||
        (shop.pincode || '').toLowerCase().includes(q) ||
        shop.category.toLowerCase().includes(q);

      const matchesCategory =
        selectedCategory === 'All Categories' ||
        shop.category.toLowerCase().includes(selectedCategory.toLowerCase().split(' ')[0]);

      const matchesLocation =
        selectedLocation === 'All Locations' ||
        selectedLocation === 'All Bengaluru' ||
        shop.city.toLowerCase().includes(selectedLocation.toLowerCase()) ||
        (shop.area || '').toLowerCase().includes(selectedLocation.toLowerCase());

      return matchesSearch && matchesCategory && matchesLocation;
    })
    .sort((a, b) => {
      if (sortBy === 'nearest' && userCoords) {
        const da =
          typeof a.latitude === 'number' && typeof a.longitude === 'number'
            ? calculateDistanceKm(userCoords.lat, userCoords.lng, a.latitude, a.longitude)
            : 9999;
        const db =
          typeof b.latitude === 'number' && typeof b.longitude === 'number'
            ? calculateDistanceKm(userCoords.lat, userCoords.lng, b.latitude, b.longitude)
            : 9999;
        return da - db;
      }
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'reviews') return b.reviewCount - a.reviewCount;
      return a.shopName.localeCompare(b.shopName);
    });
}

export interface ProductFilterOptions {
  primaryGender: StrictGender;
  selectedCategory: string;
  availabilityFilter: 'all' | 'available';
  selectedLocation: string;
  selectedSizes: ProductSize[];
  minPrice: number;
  maxPrice: number;
  searchTerm: string;
  sortBy: 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'popular';
}

export function filterAndSortProducts(
  products: Product[],
  shops: Shop[],
  options: ProductFilterOptions
): Product[] {
  const {
    primaryGender,
    selectedCategory,
    availabilityFilter,
    selectedLocation,
    selectedSizes,
    minPrice,
    maxPrice,
    searchTerm,
    sortBy,
  } = options;

  return products
    .filter((p) => p.active !== false)
    .filter((p) => {
      if (primaryGender !== 'All' && inferProductGender(p) !== primaryGender) {
        return false;
      }

      if (selectedCategory !== 'All Categories') {
        const catLower = selectedCategory.toLowerCase();
        const pCatLower = p.category.toLowerCase();
        const token = catLower.split(' ')[0];
        const matchesCat =
          pCatLower === catLower ||
          pCatLower.includes(token) ||
          (p.subCategory && p.subCategory.toLowerCase().includes(token));
        if (!matchesCat) return false;
      }

      if (availabilityFilter === 'available') {
        const avail = p.availability || (p.stock <= 0 ? 'Out of Stock' : 'Available');
        if (avail !== 'Available' || p.stock <= 0) return false;
      }

      if (selectedLocation !== 'All Locations') {
        const shop = shops.find((s) => s.shopId === p.shopId);
        const cityStr = `${p.city || ''} ${shop?.city || ''} ${shop?.area || ''}`.toLowerCase();
        if (!cityStr.includes(selectedLocation.toLowerCase())) return false;
      }

      if (selectedSizes.length > 0 && !selectedSizes.some((sz) => p.sizes.includes(sz))) {
        return false;
      }

      if (p.price < minPrice || p.price > maxPrice) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        const shopName =
          p.shopName || shops.find((s) => s.shopId === p.shopId)?.shopName || '';
        const matchesSearch =
          p.productName.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          shopName.toLowerCase().includes(q) ||
          (p.tags && p.tags.some((t) => t.toLowerCase().includes(q)));
        if (!matchesSearch) return false;
      }

      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
      if (sortBy === 'popular') return (b.viewsCount || 0) - (a.viewsCount || 0);
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
    });
}
