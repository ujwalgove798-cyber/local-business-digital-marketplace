import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Heart,
  Calendar,
  Truck,
  RotateCcw,
  ShieldCheck,
  ArrowLeft,
  Ruler,
  Share2,
  MessageCircle,
  Send,
  Flag,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { ProductSize } from '../types';
import { ImageWithFallback } from '../components/common/ImageWithFallback';
import { StatusBadge } from '../components/common/StatusBadge';
import { StarRating } from '../components/common/StarRating';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';
import { Button } from '../components/common/Button';
import { Input, Textarea } from '../components/common/Input';
import { ReportModal } from '../components/marketplace/ReportModal';
import {
  buildWhatsAppUrl,
  buildProductWhatsAppMessage,
  validateRequiredText,
  validatePhone,
  validateEmail,
} from '../utils/marketplaceHelpers';

export const ProductDetailPage: React.FC = () => {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const {
    products,
    shops,
    userProfile,
    addToCart,
    toggleWishlist,
    isInWishlist,
    addToast,
    submitEnquiry,
    recordProductView,
    trackShopWhatsAppClick,
  } = useStore();

  const product = products.find((p) => p.productId === productId);

  const [selectedImage, setSelectedImage] = useState<string>(product?.imageUrl || '');
  const [selectedSize, setSelectedSize] = useState<ProductSize>(product?.sizes[0] || 'Free Size');
  const [selectedColor, setSelectedColor] = useState<string>(
    product?.colors[0]?.name || 'Standard'
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [showSizeGuide, setShowSizeGuide] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [isEnquiryModalOpen, setIsEnquiryModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [enquiryForm, setEnquiryForm] = useState({
    name: userProfile?.fullName || '',
    phone: userProfile?.phone || '',
    email: userProfile?.email || '',
    message: '',
  });
  const [enquiryErrors, setEnquiryErrors] = useState<{
    name?: string;
    phone?: string;
    email?: string;
    message?: string;
  }>({});
  const [isSubmittingEnquiry, setIsSubmittingEnquiry] = useState(false);

  const trackedRef = useRef<string | null>(null);

  useEffect(() => {
    if (product) {
      setSelectedImage(product.imageUrl);
      setSelectedSize(product.sizes[0] || 'Free Size');
      setSelectedColor(product.colors[0]?.name || 'Standard');
      setQuantity(1);
      if (trackedRef.current !== product.productId) {
        trackedRef.current = product.productId;
        recordProductView(product.productId);
      }
    }
  }, [product, recordProductView]);

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20">
        <EmptyState
          icon={<ShoppingBag className="w-6 h-6" />}
          title="Product Not Found"
          description="The item you requested may have been removed or is no longer listed."
          actionLabel="Browse Products"
          onAction={() => navigate('/collections')}
        />
      </div>
    );
  }

  const shop = shops.find((s) => s.shopId === product.shopId) || shops[0];
  const availability =
    product.availability || (product.stock <= 0 ? 'Out of Stock' : 'Available');
  const isAvailable = availability === 'Available' && product.stock > 0;

  const sellerShopName = shop?.shopName || product.shopName || 'Verified Local Store';
  const sellerWhatsAppUrl = buildWhatsAppUrl(
    shop?.whatsappNumber || shop?.whatsapp,
    buildProductWhatsAppMessage(product.productName, sellerShopName, product.price)
  );

  const imagesList =
    product.images && product.images.length > 0 ? product.images : [product.imageUrl];
  const inWishlist = isInWishlist(product.productId);

  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(
          ((product.originalPrice - product.price) / product.originalPrice) * 100
        )
      : null;

  const handleAddToCart = () => {
    if (!isAvailable) return;
    addToCart(product, selectedSize, selectedColor, quantity);
  };

  const handleBuyNow = () => {
    if (!isAvailable) return;
    if (addToCart(product, selectedSize, selectedColor, quantity)) {
      navigate('/checkout');
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    addToast('Product link copied to clipboard', 'info');
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nameCheck = validateRequiredText(enquiryForm.name, 'Your Full Name', 2);
    const phoneCheck = validatePhone(enquiryForm.phone);
    const emailCheck = enquiryForm.email.trim()
      ? validateEmail(enquiryForm.email)
      : { valid: true };
    const msgCheck = validateRequiredText(enquiryForm.message, 'Message', 5);

    if (!nameCheck.valid || !phoneCheck.valid || !emailCheck.valid || !msgCheck.valid) {
      setEnquiryErrors({
        name: nameCheck.error,
        phone: phoneCheck.error,
        email: emailCheck.error,
        message: msgCheck.error,
      });
      return;
    }

    setEnquiryErrors({});
    setIsSubmittingEnquiry(true);
    const res = await submitEnquiry({
      shopId: shop.shopId,
      shopName: shop.shopName,
      productId: product.productId,
      productName: product.productName,
      productPrice: product.price,
      customerName: enquiryForm.name.trim(),
      customerPhone: enquiryForm.phone.trim(),
      customerEmail: enquiryForm.email.trim() || undefined,
      message: `[Variant: ${selectedSize}, ${selectedColor}] ${enquiryForm.message.trim()}`,
    });
    setIsSubmittingEnquiry(false);
    if (res.success) {
      setIsEnquiryModalOpen(false);
      setEnquiryForm((prev) => ({ ...prev, message: '' }));
    }
  };

  const relatedProducts = products
    .filter(
      (p) =>
        p.active !== false &&
        p.category === product.category &&
        p.productId !== product.productId
    )
    .slice(0, 3);

  const hasRating =
    typeof product.rating === 'number' &&
    product.rating > 0 &&
    (product.reviewCount ?? 0) > 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between text-xs text-ivory-300/75 pb-4 border-b border-ivory-100/10">
        <Link
          to="/collections"
          className="inline-flex items-center gap-1.5 hover:text-gold-400 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Products</span>
        </Link>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 hover:text-gold-400 transition-colors cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{copiedLink ? 'Copied' : 'Share'}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="inline-flex items-center gap-1.5 hover:text-red-400 transition-colors cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Report</span>
          </button>
        </div>
      </div>

      {/* Product Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-start">
        {/* Gallery */}
        <div className="space-y-4">
          <div className="relative aspect-[4/5] rounded-sm overflow-hidden bg-obsidian-950 border border-ivory-100/15">
            <ImageWithFallback
              src={selectedImage}
              alt={product.productName}
              fallbackType="product"
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => toggleWishlist(product.productId)}
              className={`absolute top-4 right-4 p-2.5 rounded-sm border backdrop-blur-sm transition-colors cursor-pointer ${
                inWishlist
                  ? 'bg-red-500 border-red-400 text-white'
                  : 'bg-obsidian-950/75 border-ivory-100/15 text-ivory-200 hover:text-red-400'
              }`}
              aria-label={inWishlist ? 'Remove from Wishlist' : 'Save to Wishlist'}
            >
              <Heart className={`w-4 h-4 ${inWishlist ? 'fill-current' : ''}`} />
            </button>
          </div>

          {imagesList.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {imagesList.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={`w-20 h-24 rounded-sm overflow-hidden border transition-all shrink-0 cursor-pointer ${
                    selectedImage === img
                      ? 'border-gold-400'
                      : 'border-ivory-100/10 opacity-65 hover:opacity-100'
                  }`}
                >
                  <ImageWithFallback
                    src={img}
                    alt={`${product.productName} view ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info & Purchase Column */}
        <div className="space-y-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[11px] uppercase tracking-[0.18em] text-gold-400 font-semibold">
                {product.category}
                {product.gender && product.gender !== 'All' ? ` · ${product.gender}` : ''}
              </span>
              <StatusBadge label={availability} />
            </div>

            <h1 className="font-heading text-2xl sm:text-4xl font-bold text-ivory-50 leading-tight">
              {product.productName}
            </h1>

            {hasRating && (
              <div className="pt-1">
                <StarRating
                  rating={product.rating!}
                  showNumeric
                  reviewCount={product.reviewCount}
                />
              </div>
            )}
          </div>

          {/* Pricing Box */}
          <div className="p-4 rounded-sm bg-obsidian-900 border border-ivory-100/15 flex items-center justify-between gap-4">
            <div className="flex items-baseline gap-3 tabular-nums">
              <span className="font-heading text-3xl font-bold text-ivory-50">
                ₹{product.price.toLocaleString('en-IN')}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-sm line-through text-ivory-300/45">
                  ₹{product.originalPrice.toLocaleString('en-IN')}
                </span>
              )}
              {discountPercent && (
                <span className="text-xs font-semibold text-emerald-400">
                  {discountPercent}% Off
                </span>
              )}
            </div>
            <span className="text-[11px] text-ivory-300/65">Inclusive of GST</span>
          </div>

          {/* Color Options */}
          {product.colors && product.colors.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs uppercase tracking-wider text-ivory-300/80">
                Variant / Color: <strong className="text-ivory-50">{selectedColor}</strong>
              </p>
              <div className="flex items-center gap-2.5">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    className={`p-1 rounded-sm border transition-all cursor-pointer ${
                      selectedColor === c.name
                        ? 'border-gold-400'
                        : 'border-ivory-100/15'
                    }`}
                    title={c.name}
                  >
                    <span
                      className="block w-6 h-6 rounded-sm"
                      style={{ backgroundColor: c.hex }}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Size Selector */}
          {product.sizes && product.sizes.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="uppercase tracking-wider text-ivory-300/80">
                  Size / Option: <strong className="text-ivory-50">{selectedSize}</strong>
                </span>
                {product.sizes[0] !== 'Free Size' && (
                  <button
                    type="button"
                    onClick={() => setShowSizeGuide(true)}
                    className="text-gold-400 hover:underline inline-flex items-center gap-1 font-medium cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>Size Guide</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={`px-4 py-2 rounded-sm text-xs font-semibold border transition-colors cursor-pointer ${
                      selectedSize === s
                        ? 'bg-gold-500 text-obsidian-950 border-gold-400'
                        : 'bg-obsidian-900 border-ivory-100/15 text-ivory-200 hover:border-gold-400/50'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity */}
          <div className="flex items-center gap-4 text-xs">
            <span className="uppercase tracking-wider text-ivory-300/80">Quantity:</span>
            <div className="flex items-center border border-ivory-100/15 rounded-sm bg-obsidian-900">
              <button
                type="button"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="px-3 py-1.5 text-sm text-ivory-200 hover:text-ivory-50 cursor-pointer"
              >
                -
              </button>
              <span className="px-3 font-semibold text-ivory-50 tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity(Math.min(Math.max(1, product.stock), quantity + 1))}
                className="px-3 py-1.5 text-sm text-ivory-200 hover:text-ivory-50 cursor-pointer"
              >
                +
              </button>
            </div>
            <span className="text-ivory-300/70 tabular-nums">
              {isAvailable ? `${product.stock} available` : availability}
            </span>
          </div>

          {/* Purchase Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <Button
              variant="outline"
              size="lg"
              disabled={!isAvailable}
              leftIcon={<ShoppingBag className="w-4 h-4" />}
              onClick={handleAddToCart}
            >
              {t('common.addToCart', 'Add to Cart')}
            </Button>

            <Button
              variant="primary"
              size="lg"
              disabled={!isAvailable}
              onClick={handleBuyNow}
            >
              {isAvailable ? t('common.buyNow', 'Buy Now') : availability}
            </Button>
          </div>

          {/* Direct WhatsApp Inquiry */}
          <a
            href={sellerWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => shop && trackShopWhatsAppClick(shop.shopId)}
            className="w-full py-3 px-5 rounded-sm bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{t('common.chatWhatsApp', 'Ask Seller on WhatsApp')}</span>
          </a>

          {/* Seller Storefront Card */}
          {shop && (
            <div className="p-4 sm:p-5 rounded-sm bg-obsidian-900 border border-ivory-100/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-sm border border-gold-400/40 overflow-hidden bg-obsidian-950 shrink-0">
                  <ImageWithFallback
                    src={shop.logoUrl}
                    alt={shop.shopName}
                    fallbackType="shop"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <p className="text-[10px] text-ivory-300/65 uppercase tracking-wider">
                    Sold by Local Store
                  </p>
                  <Link
                    to={`/shop/${shop.shopId}`}
                    className="font-heading text-sm font-bold text-ivory-50 hover:text-gold-400 transition-colors"
                  >
                    {shop.shopName}
                  </Link>
                  <p className="text-xs text-ivory-300/75 mt-0.5">{shop.city}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="secondary"
                  size="xs"
                  leftIcon={<Send className="w-3 h-3" />}
                  onClick={() => setIsEnquiryModalOpen(true)}
                >
                  Enquire
                </Button>
                <Link
                  to={`/shop/${shop.shopId}`}
                  className="px-3 py-1.5 rounded-sm border border-gold-400/40 text-gold-400 hover:bg-gold-500/10 text-[11px] uppercase tracking-wider font-medium"
                >
                  Visit Shop
                </Link>
              </div>
            </div>
          )}

          {/* Guarantees */}
          <div className="grid grid-cols-3 gap-3 pt-2 text-center text-[11px] text-ivory-300/75">
            <div className="p-3 rounded-sm bg-obsidian-900 border border-ivory-100/10 space-y-1">
              <Truck className="w-4 h-4 text-gold-400 mx-auto" />
              <span className="block font-semibold text-ivory-100">Fast Local Dispatch</span>
              <span className="text-[10px] block">Same-day pickup</span>
            </div>
            <div className="p-3 rounded-sm bg-obsidian-900 border border-ivory-100/10 space-y-1">
              <RotateCcw className="w-4 h-4 text-gold-400 mx-auto" />
              <span className="block font-semibold text-ivory-100">Store Exchange</span>
              <span className="text-[10px] block">Easy local support</span>
            </div>
            <div className="p-3 rounded-sm bg-obsidian-900 border border-ivory-100/10 space-y-1">
              <ShieldCheck className="w-4 h-4 text-gold-400 mx-auto" />
              <span className="block font-semibold text-ivory-100">Verified Seller</span>
              <span className="text-[10px] block">Zero middleman</span>
            </div>
          </div>

          {/* Product Details */}
          <div className="space-y-3 pt-3 border-t border-ivory-100/10 text-xs leading-relaxed text-ivory-300/85">
            <h2 className="font-heading text-sm font-bold text-ivory-50 uppercase tracking-wider">
              Product Details
            </h2>
            <p>{product.description}</p>
            {product.fabric && (
              <p>
                <strong className="text-ivory-100">Material / Specification: </strong>
                {product.fabric}
              </p>
            )}
            {product.fit && (
              <p>
                <strong className="text-ivory-100">Fit: </strong>
                {product.fit}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="pt-10 border-t border-ivory-100/10 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-2xl font-bold text-ivory-50">
              More in {product.category}
            </h2>
            <Link
              to={`/collections?category=${encodeURIComponent(product.category)}`}
              className="text-xs text-gold-400 hover:underline uppercase tracking-wider font-semibold"
            >
              View All
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {relatedProducts.map((rel) => (
              <Link
                key={rel.productId}
                to={`/product/${rel.productId}`}
                className="group p-4 rounded-sm bg-obsidian-900 border border-ivory-100/10 hover:border-gold-400/40 transition-colors flex flex-col justify-between"
              >
                <div className="aspect-[4/5] rounded-sm overflow-hidden bg-obsidian-950 mb-3">
                  <ImageWithFallback
                    src={rel.imageUrl}
                    alt={rel.productName}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-gold-400">
                    {rel.category}
                  </p>
                  <h3 className="font-heading text-sm font-semibold text-ivory-50 line-clamp-1 mt-0.5">
                    {rel.productName}
                  </h3>
                  <p className="mt-1.5 font-bold text-ivory-100 text-sm tabular-nums">
                    ₹{rel.price.toLocaleString('en-IN')}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Size Guide Modal */}
      <Modal
        isOpen={showSizeGuide}
        onClose={() => setShowSizeGuide(false)}
        title="Standard Sizing Chart"
        subtitle="Measurements are listed in inches."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-obsidian-950 text-gold-400 uppercase text-[10px]">
              <tr>
                <th className="p-3">Size</th>
                <th className="p-3">Chest</th>
                <th className="p-3">Waist</th>
                <th className="p-3">Length</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-100/10 text-ivory-200">
              {[
                ['XS', '36"', '30"', '27"'],
                ['S', '38"', '32"', '28"'],
                ['M', '40"', '34"', '29"'],
                ['L', '42"', '36"', '30"'],
                ['XL', '44"', '38"', '31"'],
                ['XXL', '46"', '40"', '31.5"'],
              ].map(([sz, chest, waist, len]) => (
                <tr key={sz}>
                  <td className="p-3 font-semibold text-ivory-50">{sz}</td>
                  <td className="p-3">{chest}</td>
                  <td className="p-3">{waist}</td>
                  <td className="p-3">{len}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-5 flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => setShowSizeGuide(false)}>
            Close
          </Button>
        </div>
      </Modal>

      {/* Enquiry Modal */}
      <Modal
        isOpen={isEnquiryModalOpen}
        onClose={() => setIsEnquiryModalOpen(false)}
        title={`Enquire about ${product.productName}`}
        subtitle={`Direct message to ${sellerShopName}`}
      >
        <form onSubmit={handleEnquirySubmit} noValidate className="space-y-4">
          <Input
            label="Your Full Name *"
            required
            value={enquiryForm.name}
            error={enquiryErrors.name}
            onChange={(e) => {
              setEnquiryForm({ ...enquiryForm, name: e.target.value });
              if (enquiryErrors.name) setEnquiryErrors((p) => ({ ...p, name: undefined }));
            }}
            placeholder="e.g. Rahul Sharma"
          />
          <Input
            label="Mobile / WhatsApp Number *"
            type="tel"
            required
            value={enquiryForm.phone}
            error={enquiryErrors.phone}
            onChange={(e) => {
              setEnquiryForm({ ...enquiryForm, phone: e.target.value });
              if (enquiryErrors.phone) setEnquiryErrors((p) => ({ ...p, phone: undefined }));
            }}
            placeholder="+91 98450 12345"
          />
          <Input
            label="Email (Optional)"
            type="email"
            value={enquiryForm.email}
            error={enquiryErrors.email}
            onChange={(e) => {
              setEnquiryForm({ ...enquiryForm, email: e.target.value });
              if (enquiryErrors.email) setEnquiryErrors((p) => ({ ...p, email: undefined }));
            }}
          />
          <Textarea
            label="Message or Question *"
            rows={3}
            required
            value={enquiryForm.message}
            error={enquiryErrors.message}
            onChange={(e) => {
              setEnquiryForm({ ...enquiryForm, message: e.target.value });
              if (enquiryErrors.message) setEnquiryErrors((p) => ({ ...p, message: undefined }));
            }}
            placeholder="Ask about availability, delivery, or custom options..."
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-ivory-100/10">
            <Button variant="ghost" size="sm" onClick={() => setIsEnquiryModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isSubmittingEnquiry}>
              {isSubmittingEnquiry ? 'Sending...' : 'Send Enquiry'}
            </Button>
          </div>
        </form>
      </Modal>

      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        targetType="product"
        targetId={product.productId}
        targetName={product.productName}
        shopId={shop?.shopId}
        shopName={sellerShopName}
      />
    </div>
  );
};
