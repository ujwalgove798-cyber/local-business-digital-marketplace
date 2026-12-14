import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import {
  MapPin,
  Phone,
  ShieldCheck,
  Heart,
  Award,
  Calendar,
  CheckCircle2,
  ArrowRight,
  Store,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { ImageWithFallback } from '../components/common/ImageWithFallback';

export const AboutPage: React.FC = () => {
  const { settings, shops, products } = useStore();
  const approvedShopsCount = shops.filter((s) => s.status === 'approved').length;
  const activeProductsCount = products.filter((p) => p.active).length;

  const values = [
    {
      icon: Store,
      title: 'Neighbourhood First',
      desc: 'We connect nearby shoppers directly with independent store owners across BTM Layout, Indiranagar, Koramangala, Jayanagar, and HSR Layout.',
    },
    {
      icon: Award,
      title: 'Verified Local Sellers',
      desc: 'Every storefront on LocalBiz goes through owner and location verification before going live so buyers shop with confidence.',
    },
    {
      icon: Heart,
      title: 'Direct Shop Connections',
      desc: 'Order online, reserve store appointments, or speak directly with shop owners over WhatsApp with zero middleman friction.',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
      {/* Header & Visual */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-5">
          <p className="text-[11px] uppercase tracking-[0.25em] text-gold-400 font-semibold">
            Empowering Local Vendors
          </p>

          <h1 className="font-heading text-3xl sm:text-5xl font-bold tracking-tight text-ivory-50 leading-tight">
            Connecting Neighbourhood Commerce Across Bengaluru.
          </h1>

          <p className="text-base text-ivory-200/85 leading-relaxed">
            <strong className="text-ivory-50">LocalBiz Digital Marketplace</strong> empowers independent retail shops—from flagship apparel boutiques to organic groceries, electronics, bakeries, and artisan homeware—with modern digital visibility.
          </p>

          <p className="text-sm text-ivory-300/75 leading-relaxed">
            Shoppers can explore curated local storefronts, compare products across categories, schedule in-store visits, and place direct orders with trusted businesses in their neighbourhood.
          </p>

          <div className="grid grid-cols-3 gap-4 pt-2 border-y border-ivory-100/10 py-4">
            <div>
              <p className="font-heading text-2xl font-bold text-gold-400 tabular-nums">
                {approvedShopsCount}
              </p>
              <p className="text-[11px] uppercase tracking-wider text-ivory-300/70">Local Shops</p>
            </div>
            <div>
              <p className="font-heading text-2xl font-bold text-ivory-50 tabular-nums">
                {activeProductsCount}
              </p>
              <p className="text-[11px] uppercase tracking-wider text-ivory-300/70">Active Products</p>
            </div>
            <div>
              <p className="font-heading text-2xl font-bold text-emerald-400 tabular-nums">5+</p>
              <p className="text-[11px] uppercase tracking-wider text-ivory-300/70">Districts</p>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap gap-3">
            <Link to="/shops">
              <Button variant="primary" leftIcon={<Store className="w-4 h-4" />}>
                Explore Local Shops
              </Button>
            </Link>
            <Link to="/vendor/register">
              <Button variant="outline" leftIcon={<Calendar className="w-4 h-4" />}>
                List Your Business
              </Button>
            </Link>
          </div>
        </div>

        <div className="relative rounded-sm overflow-hidden aspect-[4/4.2] border border-ivory-100/15 shadow-2xl bg-obsidian-900">
          <ImageWithFallback
            src="https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=1000&q=80"
            alt="LocalBiz Partner Storefront in Bengaluru"
            fallbackType="shop"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950 via-transparent to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 p-4 rounded-sm bg-obsidian-950/90 border border-ivory-100/15">
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-400 block">
              Featured Flagship Partner
            </span>
            <p className="text-xs text-ivory-200 mt-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-gold-400 shrink-0" />
              <span>{settings.address}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Pillars */}
      <div className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-[11px] font-semibold tracking-[0.25em] text-gold-400 uppercase">
            Platform Principles
          </p>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-ivory-50">
            Why Shoppers &amp; Store Owners Choose LocalBiz
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {values.map((v, i) => {
            const Icon = v.icon;
            return (
              <div
                key={i}
                className="p-6 rounded-sm bg-obsidian-900 border border-ivory-100/10 space-y-3 hover:border-gold-400/35 transition-colors"
              >
                <div className="w-11 h-11 rounded-sm bg-obsidian-950 border border-gold-400/25 text-gold-400 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-heading text-lg font-bold text-ivory-50">{v.title}</h3>
                <p className="text-xs text-ivory-300/75 leading-relaxed">{v.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Flagship Hub & Support Desk */}
      <div className="p-7 sm:p-10 rounded-sm bg-obsidian-900 border border-ivory-100/10 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-400 uppercase">
            BTM Layout Hub
          </p>
          <h3 className="font-heading text-2xl font-bold text-ivory-50">
            Flagship Showcase &amp; Merchant Support
          </h3>
          <p className="text-xs sm:text-sm text-ivory-300/80 leading-relaxed">
            Our South Bengaluru merchant desk supports onboarding vendors and walk-in shoppers near Bannerghatta Road, JP Nagar, and BTM 1st Stage.
          </p>
          <div className="space-y-2 pt-1 text-xs text-ivory-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-gold-400 shrink-0" />
              <span>Book fitting or consultation appointments online</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-gold-400 shrink-0" />
              <span>Same-city dispatch &amp; store pickup options</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-gold-400 shrink-0" />
              <span>Verified seller directory and transparent moderation</span>
            </div>
          </div>
        </div>

        <div className="p-6 rounded-sm bg-obsidian-950 border border-ivory-100/10 space-y-4 text-xs">
          <h4 className="font-heading text-sm text-ivory-50 tracking-wider uppercase border-b border-ivory-100/10 pb-3">
            Support Desk Hours
          </h4>
          <div className="space-y-2.5 text-ivory-300/80">
            <div className="flex justify-between">
              <span>Monday – Thursday</span>
              <span className="text-ivory-100 font-semibold tabular-nums">10:30 AM – 10:30 PM</span>
            </div>
            <div className="p-2.5 rounded-sm bg-gold-500/10 border border-gold-400/25 text-gold-300">
              <div className="flex justify-between font-semibold">
                <span>Friday</span>
                <span className="tabular-nums">10:30 AM – 10:30 PM</span>
              </div>
              <div className="text-[11px] text-ivory-300/70 mt-0.5">
                Break: 1:00 PM – 3:00 PM
              </div>
            </div>
            <div className="flex justify-between">
              <span>Saturday &amp; Sunday</span>
              <span className="text-ivory-100 font-semibold tabular-nums">10:30 AM – 10:30 PM</span>
            </div>
          </div>

          <div className="pt-4 border-t border-ivory-100/10 flex items-center justify-between">
            <a
              href={`tel:${settings.phone.replace(/\s+/g, '')}`}
              className="text-gold-400 font-semibold flex items-center gap-1.5 hover:underline tabular-nums"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{settings.phone}</span>
            </a>
            <a
              href={settings.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-ivory-300 hover:text-ivory-50 flex items-center gap-1"
            >
              <span>Directions</span>
              <ArrowRight className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
