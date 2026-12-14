import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Store,
  User,
  Image as ImageIcon,
  ShieldCheck,
  CheckCircle2,
  Upload,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Input, Textarea } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { ImageWithFallback } from '../components/common/ImageWithFallback';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  validateRequiredText,
  validateEmail,
  validatePhone,
  validatePincode,
  readImageFileAsDataUrl,
} from '../utils/marketplaceHelpers';
import { uploadImageToSupabaseStorage } from '../lib/supabase';

const PRESET_LOGOS = [
  { label: 'Apparel & Couture', url: 'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=400&q=80' },
  { label: 'Organic & Fresh', url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80' },
  { label: 'Electronics & Tech', url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=400&q=80' },
  { label: 'Bakery & Artisan', url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80' },
];

const PRESET_COVERS = [
  { label: 'Boutique Floor', url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80' },
  { label: 'Modern Market', url: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=1200&q=80' },
  { label: 'Audio & Tech Showroom', url: 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=1200&q=80' },
  { label: 'Artisan Storefront', url: 'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?auto=format&fit=crop&w=1200&q=80' },
];

export const VendorRegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { registerVendorApplication, categories, addToast } = useStore();

  const categoryOptions = useMemo(() => {
    const activeNames = categories.filter((c) => c.active).map((c) => c.name);
    return activeNames.length > 0
      ? activeNames
      : ['Fashion & Apparel', 'Groceries & Organic', 'Electronics & Gadgets', 'Home & Living', 'Bakery & Gourmet', 'Jewelry & Accessories'];
  }, [categories]);

  const [ownerName, setOwnerName] = useState('');
  const [shopName, setShopName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState('BTM Layout');
  const [city, setCity] = useState('Bengaluru');
  const [state, setState] = useState('Karnataka');
  const [pincode, setPincode] = useState('560029');
  const [gstNumber, setGstNumber] = useState('');
  const [category, setCategory] = useState(categoryOptions[0] || 'Fashion & Apparel');
  const [description, setDescription] = useState('');
  const [openingHours, setOpeningHours] = useState('10:00 AM – 9:30 PM (Mon–Sun)');
  const [logoUrl, setLogoUrl] = useState(PRESET_LOGOS[0].url);
  const [coverImageUrl, setCoverImageUrl] = useState(PRESET_COVERS[0].url);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [submittedAppId, setSubmittedAppId] = useState<string | null>(null);

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void,
    label: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const storageRes = await uploadImageToSupabaseStorage(file, 'shops');
      if (storageRes.url) {
        setter(storageRes.url);
        addToast(`${label} uploaded to Supabase Storage.`, 'success');
        return;
      }
      const dataUrl = await readImageFileAsDataUrl(file, 2);
      setter(dataUrl);
      addToast(`${label} loaded for preview (local fallback).`, 'info');
    } catch (err: any) {
      addToast(err?.message || 'Unable to read image file.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const ownerCheck = validateRequiredText(ownerName, 'Owner Name', 2);
    const emailCheck = validateEmail(email);
    const phoneCheck = validatePhone(phone);
    const waCheck = validatePhone(whatsappNumber);
    const shopCheck = validateRequiredText(shopName, 'Shop Name', 2);
    const addrCheck = validateRequiredText(address, 'Store Address', 5);
    const areaCheck = validateRequiredText(area, 'Neighbourhood / Area', 2);
    const cityCheck = validateRequiredText(city, 'City', 2);
    const stateCheck = validateRequiredText(state, 'State', 2);
    const pinCheck = validatePincode(pincode, false);
    const descCheck = validateRequiredText(description, 'Store Description', 10);

    const nextErrors: Record<string, string | undefined> = {
      ownerName: ownerCheck.error,
      email: emailCheck.error,
      phone: phoneCheck.error,
      whatsappNumber: waCheck.error,
      shopName: shopCheck.error,
      address: addrCheck.error,
      area: areaCheck.error,
      city: cityCheck.error,
      state: stateCheck.error,
      pincode: pinCheck.error,
      description: descCheck.error,
    };

    if (Object.values(nextErrors).some(Boolean)) {
      setFieldErrors(nextErrors);
      setError('Please fix the highlighted fields in your business registration.');
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    const res = await registerVendorApplication({
      ownerName: ownerName.trim(),
      shopName: shopName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      whatsappNumber: whatsappNumber.trim(),
      address: address.trim(),
      city: `${area.trim()}, ${city.trim()}`,
      state: state.trim(),
      pincode: pincode.trim() || undefined,
      gstNumber: gstNumber.trim() || undefined,
      category,
      categories: [category],
      description: description.trim(),
      businessDescription: description.trim(),
      openingHours: openingHours.trim(),
      logoUrl,
      coverImageUrl,
    });
    setIsSubmitting(false);

    if (res.success) {
      setSubmittedAppId(res.applicationId);
    } else {
      setError(res.message);
    }
  };

  if (submittedAppId) {
    return (
      <div className="min-h-screen bg-obsidian-950 text-ivory-100 flex flex-col justify-center py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-xl mx-auto bg-obsidian-900 border border-gold-400/35 rounded-sm p-8 sm:p-10 shadow-2xl text-center space-y-6">
          <div className="w-16 h-16 rounded-sm bg-gold-500/15 border border-gold-400/40 flex items-center justify-center mx-auto text-gold-400">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <StatusBadge label="Pending Admin Verification" tone="warning" />

          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-ivory-50">
            Business Application Submitted
          </h2>

          <div className="p-4 rounded-sm bg-obsidian-950 border border-ivory-100/10 text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-ivory-300/70">Application ID</span>
              <strong className="text-gold-400 font-mono">{submittedAppId}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-ivory-300/70">Business Name</span>
              <span className="text-ivory-50 font-semibold">{shopName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ivory-300/70">Category</span>
              <span className="text-ivory-200">{category}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ivory-300/70">Neighbourhood</span>
              <span className="text-ivory-200">
                {area}, {city} {pincode && `— ${pincode}`}
              </span>
            </div>
          </div>

          <p className="text-xs text-ivory-300/75 leading-relaxed">
            Our marketplace administrator will verify your store details shortly. Once approved, your storefront will go live on LocalBiz and you can manage products, offers, and customer WhatsApp enquiries directly from your Shop Owner Dashboard.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Button variant="primary" onClick={() => navigate('/vendor/dashboard')} className="w-full sm:w-auto">
              Open Shop Owner Dashboard
            </Button>
            <Link to="/shops" className="w-full sm:w-auto">
              <Button variant="secondary" className="w-full">
                Browse Approved Shops
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-obsidian-950 text-ivory-100 py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="text-center space-y-2.5">
          <p className="text-[11px] uppercase tracking-[0.25em] text-gold-400 font-semibold">
            LocalBiz Seller Onboarding
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-ivory-50">
            Register Your Local Business
          </h1>
          <p className="text-sm text-ivory-300/75 max-w-xl mx-auto leading-relaxed">
            Bring your neighbourhood shop online—whether you sell apparel, organic groceries, electronics, home decor, jewelry, or bakery goods.
          </p>
        </div>

        <div className="bg-obsidian-900 border border-ivory-100/10 rounded-sm p-6 sm:p-10 shadow-2xl space-y-8">
          {error && (
            <div className="p-3.5 rounded-sm bg-red-950/60 border border-red-500/40 text-red-300 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-8">
            {/* Section 1: Owner Details */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-ivory-100/10 pb-2.5">
                <User className="w-4 h-4 text-gold-400" />
                <h2 className="font-heading text-base font-bold text-ivory-50 uppercase tracking-wider">
                  1. Owner &amp; Contact Information
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Owner Full Name *"
                  type="text"
                  required
                  value={ownerName}
                  error={fieldErrors.ownerName}
                  onChange={(e) => {
                    setOwnerName(e.target.value);
                    if (fieldErrors.ownerName) setFieldErrors((p) => ({ ...p, ownerName: undefined }));
                  }}
                  placeholder="e.g. Anita Deshmukh"
                />
                <Input
                  label="Business Email *"
                  type="email"
                  required
                  value={email}
                  error={fieldErrors.email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="e.g. anita@myshop.in"
                />
                <Input
                  label="Primary Phone *"
                  type="tel"
                  required
                  value={phone}
                  error={fieldErrors.phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
                  }}
                  placeholder="e.g. +91 98860 33445"
                />
                <Input
                  label="WhatsApp Enquiry Number *"
                  type="tel"
                  required
                  value={whatsappNumber}
                  error={fieldErrors.whatsappNumber}
                  onChange={(e) => {
                    setWhatsappNumber(e.target.value);
                    if (fieldErrors.whatsappNumber) {
                      setFieldErrors((p) => ({ ...p, whatsappNumber: undefined }));
                    }
                  }}
                  placeholder="e.g. 919886033445"
                  helperText="Buyer enquiries and WhatsApp chats route here."
                />
              </div>
            </div>

            {/* Section 2: Shop Details */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-ivory-100/10 pb-2.5">
                <Store className="w-4 h-4 text-gold-400" />
                <h2 className="font-heading text-base font-bold text-ivory-50 uppercase tracking-wider">
                  2. Storefront Details &amp; Location
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <Input
                    label="Shop / Store Name *"
                    type="text"
                    required
                    value={shopName}
                    error={fieldErrors.shopName}
                    onChange={(e) => {
                      setShopName(e.target.value);
                      if (fieldErrors.shopName) setFieldErrors((p) => ({ ...p, shopName: undefined }));
                    }}
                    placeholder="e.g. Indiranagar Organic Pantry"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                    Primary Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-obsidian-950 border border-ivory-100/15 focus:border-gold-400 rounded-sm text-sm text-ivory-50 outline-none cursor-pointer"
                  >
                    {categoryOptions.map((c) => (
                      <option key={c} value={c} className="bg-obsidian-950 text-ivory-50">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <Input
                  label="Opening Hours *"
                  type="text"
                  required
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  placeholder="e.g. 10:00 AM – 9:30 PM"
                />

                <div className="sm:col-span-2">
                  <Input
                    label="Full Physical Store Address *"
                    type="text"
                    required
                    value={address}
                    error={fieldErrors.address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      if (fieldErrors.address) setFieldErrors((p) => ({ ...p, address: undefined }));
                    }}
                    placeholder="Building number, street, landmark"
                  />
                </div>

                <Input
                  label="Neighbourhood / Area *"
                  type="text"
                  required
                  value={area}
                  error={fieldErrors.area}
                  onChange={(e) => {
                    setArea(e.target.value);
                    if (fieldErrors.area) setFieldErrors((p) => ({ ...p, area: undefined }));
                  }}
                  placeholder="e.g. Indiranagar, Koramangala, BTM Layout"
                />

                <Input
                  label="City *"
                  type="text"
                  required
                  value={city}
                  error={fieldErrors.city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    if (fieldErrors.city) setFieldErrors((p) => ({ ...p, city: undefined }));
                  }}
                  placeholder="Bengaluru"
                />

                <Input
                  label="State *"
                  type="text"
                  required
                  value={state}
                  error={fieldErrors.state}
                  onChange={(e) => {
                    setState(e.target.value);
                    if (fieldErrors.state) setFieldErrors((p) => ({ ...p, state: undefined }));
                  }}
                  placeholder="Karnataka"
                />

                <Input
                  label="PIN Code"
                  type="text"
                  value={pincode}
                  error={fieldErrors.pincode}
                  onChange={(e) => {
                    setPincode(e.target.value);
                    if (fieldErrors.pincode) setFieldErrors((p) => ({ ...p, pincode: undefined }));
                  }}
                  placeholder="560029"
                />

                <div className="sm:col-span-2">
                  <Input
                    label="GSTIN (Optional)"
                    type="text"
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value)}
                    placeholder="29ABCDE1234F1Z5"
                  />
                </div>

                <div className="sm:col-span-2">
                  <Textarea
                    label="About Your Store *"
                    rows={3}
                    required
                    value={description}
                    error={fieldErrors.description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      if (fieldErrors.description) {
                        setFieldErrors((p) => ({ ...p, description: undefined }));
                      }
                    }}
                    placeholder="Describe what your store specializes in, key products, and neighbourhood service..."
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Storefront Imagery & Upload */}
            <div className="space-y-5">
              <div className="flex items-center gap-2 border-b border-ivory-100/10 pb-2.5">
                <ImageIcon className="w-4 h-4 text-gold-400" />
                <h2 className="font-heading text-base font-bold text-ivory-50 uppercase tracking-wider">
                  3. Storefront Logo &amp; Cover Banner
                </h2>
              </div>

              {/* Logo Selection & Upload */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                    Store Logo
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-obsidian-950 border border-gold-400/35 text-[11px] text-gold-400 hover:bg-obsidian-800 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Logo File</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, setLogoUrl, 'Shop Logo')}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {PRESET_LOGOS.map((item) => (
                    <button
                      key={item.url}
                      type="button"
                      onClick={() => setLogoUrl(item.url)}
                      className={`relative aspect-square rounded-sm overflow-hidden border transition-all bg-obsidian-950 cursor-pointer ${
                        logoUrl === item.url
                          ? 'border-gold-400 ring-1 ring-gold-400'
                          : 'border-ivory-100/10 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <ImageWithFallback src={item.url} alt={item.label} fallbackType="shop" className="w-full h-full object-cover" />
                      <span className="absolute bottom-0 inset-x-0 text-[10px] text-center bg-black/80 py-1 text-ivory-100 truncate px-1">
                        {item.label}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-sm overflow-hidden border border-gold-400/30 bg-obsidian-950 shrink-0">
                    <ImageWithFallback src={logoUrl} alt="Logo preview" fallbackType="shop" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1">
                    <Input
                      type="url"
                      value={logoUrl}
                      onChange={(e) => setLogoUrl(e.target.value)}
                      placeholder="Or paste custom logo image URL..."
                    />
                  </div>
                </div>
              </div>

              {/* Cover Banner Selection & Upload */}
              <div className="space-y-3 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                    Storefront Cover Photo
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-obsidian-950 border border-gold-400/35 text-[11px] text-gold-400 hover:bg-obsidian-800 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Cover Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, setCoverImageUrl, 'Cover Banner')}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {PRESET_COVERS.map((item) => (
                    <button
                      key={item.url}
                      type="button"
                      onClick={() => setCoverImageUrl(item.url)}
                      className={`relative aspect-video rounded-sm overflow-hidden border transition-all bg-obsidian-950 cursor-pointer ${
                        coverImageUrl === item.url
                          ? 'border-gold-400 ring-1 ring-gold-400'
                          : 'border-ivory-100/10 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <ImageWithFallback src={item.url} alt={item.label} fallbackType="shop" className="w-full h-full object-cover" />
                      <span className="absolute bottom-0 inset-x-0 text-[10px] text-center bg-black/80 py-1 text-ivory-100 truncate px-1">
                        {item.label}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="aspect-[21/6] rounded-sm overflow-hidden border border-ivory-100/15 bg-obsidian-950">
                  <ImageWithFallback src={coverImageUrl} alt="Cover preview" fallbackType="shop" className="w-full h-full object-cover" />
                </div>
                <Input
                  type="url"
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder="Or paste custom cover banner URL..."
                />
              </div>
            </div>

            <div className="p-4 rounded-sm bg-obsidian-950 border border-ivory-100/10 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-gold-400 shrink-0 mt-0.5" />
              <div className="text-xs text-ivory-300/80 leading-relaxed">
                <strong className="text-ivory-100 block font-semibold mb-0.5">
                  Verification &amp; Quality Policy
                </strong>
                Submitting this application registers a pending storefront. Once verified by the marketplace admin, your shop appears in public neighbourhood listings and you can manage products and customer enquiries immediately.
              </div>
            </div>

            <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting} className="w-full">
              {isSubmitting ? 'Submitting Application...' : 'Submit Shop Owner Application'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};
