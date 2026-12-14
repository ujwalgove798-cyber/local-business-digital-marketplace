import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Store,
  MapPin,
  Clock,
  Phone,
  MessageCircle,
  Search,
  Calendar,
  CheckCircle2,
  ArrowLeft,
  ShoppingBag,
  Send,
  Tag,
  MessageSquarePlus,
  Heart,
  Flag,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/product/ProductCard';
import { ImageWithFallback } from '../components/common/ImageWithFallback';
import { StarRating } from '../components/common/StarRating';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';
import { Button } from '../components/common/Button';
import { Input, Textarea } from '../components/common/Input';
import { ReportModal } from '../components/marketplace/ReportModal';
import {
  buildWhatsAppUrl,
  buildShopWhatsAppMessage,
  validateRequiredText,
  validatePhone,
  validateEmail,
} from '../utils/marketplaceHelpers';

export const ShopDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    getShopById,
    products,
    submitEnquiry,
    offers,
    reviews,
    addReview,
    userProfile,
    isShopFavorited,
    toggleFavoriteShop,
    recordShopView,
    trackShopWhatsAppClick,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');

  const [isEnquiryModalOpen, setIsEnquiryModalOpen] = useState(false);
  const [enquiryForm, setEnquiryForm] = useState({
    customerName: userProfile?.fullName || '',
    customerPhone: userProfile?.phone || '',
    customerEmail: userProfile?.email || '',
    message: '',
  });
  const [enquiryErrors, setEnquiryErrors] = useState<{
    customerName?: string;
    customerPhone?: string;
    customerEmail?: string;
    message?: string;
  }>({});
  const [isSubmittingEnquiry, setIsSubmittingEnquiry] = useState(false);

  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    customerName: userProfile?.fullName || userProfile?.name || '',
    comment: '',
  });
  const [reviewErrors, setReviewErrors] = useState<{
    customerName?: string;
    comment?: string;
  }>({});
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const shop = useMemo(() => getShopById(id || ''), [id, getShopById]);
  const trackedRef = useRef<string | null>(null);

  useEffect(() => {
    if (shop && trackedRef.current !== shop.shopId) {
      trackedRef.current = shop.shopId;
      recordShopView(shop.shopId);
    }
  }, [shop, recordShopView]);

  const shopProducts = useMemo(() => {
    if (!shop) return [];
    return products.filter((p) => p.shopId === shop.shopId && p.active !== false);
  }, [shop, products]);

  const filteredProducts = useMemo(() => {
    return shopProducts
      .filter((product) => {
        const q = searchQuery.trim().toLowerCase();
        const matchesSearch =
          !q ||
          product.productName.toLowerCase().includes(q) ||
          product.description.toLowerCase().includes(q) ||
          (product.tags && product.tags.some((t) => t.toLowerCase().includes(q)));

        const matchesCat =
          selectedCategory === 'All' || product.category === selectedCategory;

        return matchesSearch && matchesCat;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
        return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
      });
  }, [shopProducts, searchQuery, selectedCategory, sortBy]);

  const shopCategories = useMemo(() => {
    const set = new Set<string>();
    shopProducts.forEach((p) => set.add(p.category));
    return ['All', ...Array.from(set)];
  }, [shopProducts]);

  const shopOffers = useMemo(() => {
    if (!shop) return [];
    return offers.filter(
      (o) => (o.shopId === shop.shopId || !o.shopId) && o.active !== false && o.isActive !== false
    );
  }, [shop, offers]);

  const shopReviews = useMemo(() => {
    if (!shop) return [];
    return reviews.filter((r) => r.shopId === shop.shopId && r.status === 'approved');
  }, [shop, reviews]);

  if (!shop) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20">
        <EmptyState
          icon={<Store className="w-6 h-6" />}
          title="Shop Not Found"
          description="The requested storefront could not be found or is currently awaiting verification."
          actionLabel="Back to Local Shops"
          onAction={() => navigate('/shops')}
        />
      </div>
    );
  }

  const favorited = isShopFavorited(shop.shopId);
  const generalWhatsAppUrl = buildWhatsAppUrl(
    shop.whatsappNumber || shop.whatsapp || shop.phone,
    buildShopWhatsAppMessage(shop.shopName)
  );

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nameCheck = validateRequiredText(enquiryForm.customerName, 'Your Full Name', 2);
    const phoneCheck = validatePhone(enquiryForm.customerPhone);
    const emailCheck = enquiryForm.customerEmail.trim()
      ? validateEmail(enquiryForm.customerEmail)
      : { valid: true };
    const msgCheck = validateRequiredText(enquiryForm.message, 'Message', 5);

    if (!nameCheck.valid || !phoneCheck.valid || !emailCheck.valid || !msgCheck.valid) {
      setEnquiryErrors({
        customerName: nameCheck.error,
        customerPhone: phoneCheck.error,
        customerEmail: emailCheck.error,
        message: msgCheck.error,
      });
      return;
    }

    setEnquiryErrors({});
    setIsSubmittingEnquiry(true);
    const res = await submitEnquiry({
      shopId: shop.shopId,
      shopName: shop.shopName,
      customerName: enquiryForm.customerName.trim(),
      customerPhone: enquiryForm.customerPhone.trim(),
      customerEmail: enquiryForm.customerEmail.trim(),
      message: enquiryForm.message.trim(),
      channel: 'website_form',
    });
    setIsSubmittingEnquiry(false);
    if (res.success) {
      setIsEnquiryModalOpen(false);
      setEnquiryForm((prev) => ({ ...prev, message: '' }));
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nameCheck = validateRequiredText(reviewForm.customerName, 'Your Name', 2);
    const commentCheck = validateRequiredText(reviewForm.comment, 'Review Comment', 8);

    if (!nameCheck.valid || !commentCheck.valid) {
      setReviewErrors({
        customerName: nameCheck.error,
        comment: commentCheck.error,
      });
      return;
    }

    setReviewErrors({});
    setIsSubmittingReview(true);
    const res = await addReview({
      shopId: shop.shopId,
      shopName: shop.shopName,
      customerId: userProfile?.id,
      customerName: reviewForm.customerName.trim(),
      rating: reviewForm.rating,
      comment: reviewForm.comment.trim(),
      verifiedPurchase: true,
      isDemo: false,
    });
    setIsSubmittingReview(false);
    if (res.success) {
      setIsReviewModalOpen(false);
      setReviewForm({
        rating: 5,
        customerName: userProfile?.fullName || userProfile?.name || '',
        comment: '',
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0c10] text-ivory-100 pb-20">
      {/* Breadcrumb Bar */}
      <div className="bg-obsidian-950 border-b border-ivory-100/10 py-3 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-xs">
          <Link
            to="/shops"
            className="inline-flex items-center gap-1.5 text-ivory-300 hover:text-gold-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Local Shops</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="inline-flex items-center gap-1.5 text-ivory-300/70 hover:text-red-400 transition-colors cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Report Shop</span>
          </button>
        </div>
      </div>

      {/* Cover Banner */}
      <div className="relative h-56 sm:h-72 md:h-80 w-full overflow-hidden bg-obsidian-950">
        <ImageWithFallback
          src={shop.coverImageUrl || shop.bannerUrl}
          alt={shop.shopName}
          fallbackType="shop"
          className="w-full h-full object-cover brightness-[0.65]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0c10] via-transparent to-black/30" />
      </div>

      {/* Storefront Header Card */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 relative z-10">
        <div className="bg-obsidian-900 border border-ivory-100/15 rounded-sm p-6 sm:p-8 shadow-2xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4 sm:gap-5">
              <div className="w-20 h-20 rounded-sm overflow-hidden border border-gold-400/50 shrink-0 bg-obsidian-950">
                <ImageWithFallback
                  src={shop.logoUrl}
                  alt={shop.shopName}
                  fallbackType="shop"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-heading text-2xl sm:text-3xl font-bold text-ivory-50">
                    {shop.shopName}
                  </h1>
                  {shop.verified && <StatusBadge label="Verified" tone="success" />}
                </div>

                <p className="text-xs uppercase tracking-[0.16em] text-gold-400">
                  {shop.category}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ivory-300/80">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-gold-400 shrink-0" />
                    <span>
                      {shop.address}, {shop.city}
                      {shop.pincode ? ` (${shop.pincode})` : ''}
                    </span>
                  </span>
                  {shop.reviewCount > 0 && (
                    <StarRating
                      rating={shop.rating}
                      showNumeric
                      reviewCount={shop.reviewCount}
                    />
                  )}
                </div>

                <p className="inline-flex items-center gap-1.5 text-xs text-ivory-300/75">
                  <Clock className="w-3.5 h-3.5 text-gold-400 shrink-0" />
                  <span>{shop.openingHours || '10:00 AM – 9:30 PM'}</span>
                </p>
              </div>
            </div>

            {/* Action Controls */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={generalWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackShopWhatsAppClick(shop.shopId)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold uppercase tracking-wider transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>

              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Send className="w-3.5 h-3.5" />}
                onClick={() => setIsEnquiryModalOpen(true)}
              >
                Enquire
              </Button>

              <a
                href={`tel:${shop.phone.replace(/\s+/g, '')}`}
                className="p-2.5 rounded-sm bg-obsidian-950 border border-ivory-100/15 hover:border-gold-400/50 text-gold-400 transition-colors"
                title={`Call ${shop.shopName}`}
                aria-label="Call Shop"
              >
                <Phone className="w-4 h-4" />
              </a>

              <button
                type="button"
                onClick={() => toggleFavoriteShop(shop.shopId)}
                className={`p-2.5 rounded-sm border transition-colors cursor-pointer ${
                  favorited
                    ? 'bg-red-500 border-red-400 text-white'
                    : 'bg-obsidian-950 border-ivory-100/15 text-ivory-200 hover:text-red-400 hover:border-red-400/40'
                }`}
                title={favorited ? 'Remove from favourite shops' : 'Save to favourite shops'}
                aria-label="Toggle favourite shop"
              >
                <Heart className={`w-4 h-4 ${favorited ? 'fill-current' : ''}`} />
              </button>

              {shop.shopId === 'shop-fashtag-btm' && (
                <Link
                  to="/book"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm bg-gold-500 hover:bg-gold-400 text-obsidian-950 font-semibold text-xs uppercase tracking-wider transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Book Visit</span>
                </Link>
              )}
            </div>
          </div>

          <p className="mt-6 pt-5 border-t border-ivory-100/10 text-sm text-ivory-300/85 leading-relaxed max-w-4xl">
            {shop.description}
          </p>
        </div>
      </div>

      {/* Active Offers */}
      {shopOffers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
          <div className="p-5 rounded-sm bg-obsidian-900 border border-gold-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Tag className="w-5 h-5 text-gold-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] uppercase tracking-wider text-gold-400 font-semibold">
                  Active Store Offer · {shopOffers[0].discountText || shopOffers[0].discountValue || 'Promotion'}
                </p>
                <h2 className="text-sm font-semibold text-ivory-50 mt-0.5">{shopOffers[0].title}</h2>
                <p className="text-xs text-ivory-300/75 mt-0.5">{shopOffers[0].description}</p>
              </div>
            </div>
            {(shopOffers[0].code || shopOffers[0].promoCode) && (
              <span className="font-mono text-xs text-gold-400 bg-obsidian-950 border border-ivory-100/15 px-3 py-1.5 rounded-sm shrink-0">
                Code: {shopOffers[0].code || shopOffers[0].promoCode}
              </span>
            )}
          </div>
        </section>
      )}

      {/* Shop Catalog */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-ivory-100/10">
          <div>
            <h2 className="text-xl font-heading font-bold text-ivory-50 flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-gold-400" />
              <span>Store Catalog ({filteredProducts.length})</span>
            </h2>
            <p className="text-xs text-ivory-300/70 mt-1">
              Check real-time availability or contact {shop.shopName} directly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-gold-400/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search in this store..."
                className="bg-obsidian-900 border border-ivory-100/15 focus:border-gold-400 text-xs text-ivory-50 pl-9 pr-4 py-2 rounded-sm outline-none w-52 sm:w-60"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort store products"
              className="bg-obsidian-900 border border-ivory-100/15 focus:border-gold-400 rounded-sm px-3 py-2 text-xs text-ivory-100 outline-none cursor-pointer"
            >
              <option value="featured" className="bg-obsidian-950">Featured</option>
              <option value="price-asc" className="bg-obsidian-950">Price: Low to High</option>
              <option value="price-desc" className="bg-obsidian-950">Price: High to Low</option>
              <option value="rating" className="bg-obsidian-950">Top Rated</option>
            </select>

            {shopCategories.length > 2 && (
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {shopCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-sm text-xs border transition-colors cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-gold-500 text-obsidian-950 border-gold-400 font-semibold'
                        : 'bg-obsidian-900 text-ivory-200 border-ivory-100/10 hover:border-gold-400/40'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="w-5 h-5" />}
            title="No Matching Store Items"
            description="Try clearing your search filter or message the store owner directly to enquire about custom stock."
            actionLabel="Reset Store Filter"
            onAction={() => {
              setSearchQuery('');
              setSelectedCategory('All');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.productId} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Customer Reviews */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14 pt-10 border-t border-ivory-100/10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-heading font-bold text-ivory-50">
              Customer Reviews ({shopReviews.length})
            </h2>
            <p className="text-xs text-ivory-300/70 mt-1">
              Community ratings and verified storefront experiences.
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            leftIcon={<MessageSquarePlus className="w-4 h-4" />}
            onClick={() => setIsReviewModalOpen(true)}
          >
            Write a Review
          </Button>
        </div>

        {shopReviews.length === 0 ? (
          <EmptyState
            title="No Reviews Yet"
            description={`Be the first customer to review ${shop.shopName}.`}
            actionLabel="Write a Review"
            onAction={() => setIsReviewModalOpen(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {shopReviews.map((rev) => (
              <div
                key={rev.id}
                className="p-5 rounded-sm bg-obsidian-900 border border-ivory-100/10 flex flex-col justify-between gap-3"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <StarRating rating={rev.rating} />
                    <span className="text-[11px] text-ivory-300/55 tabular-nums">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-ivory-200/85 leading-relaxed">
                    "{rev.comment}"
                  </p>
                </div>

                <div className="pt-3 border-t border-ivory-100/10 flex items-center justify-between text-xs">
                  <span className="font-semibold text-ivory-50">{rev.customerName}</span>
                  <span className="text-[10px] uppercase tracking-wider text-ivory-300/60 flex items-center gap-1">
                    {rev.isDemo ? (
                      'Sample Review'
                    ) : (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        <span>Customer Review</span>
                      </>
                    )}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Review Modal */}
      <Modal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        title={`Review ${shop.shopName}`}
        subtitle="Share honest feedback about product quality, pricing, and service."
      >
        <form onSubmit={handleReviewSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
              Rating
            </label>
            <div className="flex items-center gap-3">
              <StarRating
                rating={reviewForm.rating}
                size="md"
                interactive
                onChange={(r) => setReviewForm({ ...reviewForm, rating: r })}
              />
              <span className="text-xs font-semibold text-gold-400 tabular-nums">
                {reviewForm.rating} / 5
              </span>
            </div>
          </div>

          <Input
            label="Your Name *"
            required
            value={reviewForm.customerName}
            error={reviewErrors.customerName}
            onChange={(e) => {
              setReviewForm({ ...reviewForm, customerName: e.target.value });
              if (reviewErrors.customerName) {
                setReviewErrors((p) => ({ ...p, customerName: undefined }));
              }
            }}
            placeholder="e.g. Rahul Sharma"
          />

          <Textarea
            label="Your Experience *"
            rows={3}
            required
            value={reviewForm.comment}
            error={reviewErrors.comment}
            onChange={(e) => {
              setReviewForm({ ...reviewForm, comment: e.target.value });
              if (reviewErrors.comment) {
                setReviewErrors((p) => ({ ...p, comment: undefined }));
              }
            }}
            placeholder="Describe quality, availability, and customer service..."
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-ivory-100/10">
            <Button variant="ghost" size="sm" onClick={() => setIsReviewModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isSubmittingReview}>
              {isSubmittingReview ? 'Submitting...' : 'Post Review'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Enquiry Modal */}
      <Modal
        isOpen={isEnquiryModalOpen}
        onClose={() => setIsEnquiryModalOpen(false)}
        title={`Enquire with ${shop.shopName}`}
        subtitle="Your message goes directly to the shop owner's dashboard."
      >
        <form onSubmit={handleEnquirySubmit} noValidate className="space-y-4">
          <Input
            label="Your Full Name *"
            required
            value={enquiryForm.customerName}
            error={enquiryErrors.customerName}
            onChange={(e) => {
              setEnquiryForm({ ...enquiryForm, customerName: e.target.value });
              if (enquiryErrors.customerName) {
                setEnquiryErrors((p) => ({ ...p, customerName: undefined }));
              }
            }}
            placeholder="e.g. Rahul Sharma"
          />
          <Input
            label="Phone / WhatsApp Number *"
            type="tel"
            required
            value={enquiryForm.customerPhone}
            error={enquiryErrors.customerPhone}
            onChange={(e) => {
              setEnquiryForm({ ...enquiryForm, customerPhone: e.target.value });
              if (enquiryErrors.customerPhone) {
                setEnquiryErrors((p) => ({ ...p, customerPhone: undefined }));
              }
            }}
            placeholder="+91 98450 12345"
          />
          <Input
            label="Email (Optional)"
            type="email"
            value={enquiryForm.customerEmail}
            error={enquiryErrors.customerEmail}
            onChange={(e) => {
              setEnquiryForm({ ...enquiryForm, customerEmail: e.target.value });
              if (enquiryErrors.customerEmail) {
                setEnquiryErrors((p) => ({ ...p, customerEmail: undefined }));
              }
            }}
            placeholder="rahul@example.com"
          />
          <Textarea
            label="Message or Requirements *"
            rows={3}
            required
            value={enquiryForm.message}
            error={enquiryErrors.message}
            onChange={(e) => {
              setEnquiryForm({ ...enquiryForm, message: e.target.value });
              if (enquiryErrors.message) {
                setEnquiryErrors((p) => ({ ...p, message: undefined }));
              }
            }}
            placeholder="Ask about availability, bulk pricing, or store pickup..."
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
        targetType="shop"
        targetId={shop.shopId}
        targetName={shop.shopName}
        shopId={shop.shopId}
        shopName={shop.shopName}
      />
    </div>
  );
};
