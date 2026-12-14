import React from 'react';
import { Link } from 'react-router-dom';
import {
  Phone,
  MapPin,
  MessageCircle,
  ArrowUpRight,
  ShieldCheck,
  Store,
  CreditCard,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export const Footer: React.FC = () => {
  const { settings } = useStore();

  return (
    <footer className="bg-[#07080b] border-t border-ivory-100/10 text-ivory-300/80 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-sm border border-gold-400/50 flex items-center justify-center bg-obsidian-900">
                <Store className="w-4 h-4 text-gold-400" />
              </div>
              <div>
                <span className="font-heading text-lg font-bold tracking-[0.14em] text-ivory-50 block">
                  LOCALBIZ
                </span>
                <span className="block text-[9px] uppercase tracking-[0.2em] text-gold-400 font-medium">
                  Digital Marketplace
                </span>
              </div>
            </Link>

            <p className="text-xs sm:text-sm leading-relaxed text-ivory-300/75">
              Empowering local neighborhood shops through digital visibility, live product showcases, and direct customer connections with zero platform commission.
            </p>

            <a
              href={`https://wa.me/${settings.whatsapp}?text=Hello%20LocalBiz%20Marketplace,%20I%20would%20like%20assistance.`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-sm bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-xs font-medium hover:bg-emerald-900/60 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Marketplace WhatsApp Support</span>
            </a>
          </div>

          {/* Marketplace Discovery */}
          <div>
            <h4 className="font-heading text-xs text-ivory-50 tracking-[0.18em] uppercase mb-4">
              Marketplace
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              <li>
                <Link to="/shops" className="hover:text-gold-400 transition-colors">
                  Browse Local Shops
                </Link>
              </li>
              <li>
                <Link to="/categories" className="hover:text-gold-400 transition-colors">
                  All Categories
                </Link>
              </li>
              <li>
                <Link to="/collections" className="hover:text-gold-400 transition-colors">
                  Explore Products
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-gold-400 transition-colors">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/recently-viewed" className="hover:text-gold-400 transition-colors">
                  Recently Viewed
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer & Vendor Portals */}
          <div>
            <h4 className="font-heading text-xs text-ivory-50 tracking-[0.18em] uppercase mb-4">
              Accounts & Support
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              <li>
                <Link
                  to="/vendor/register"
                  className="text-gold-400 hover:text-gold-300 transition-colors inline-flex items-center gap-1 font-medium"
                >
                  <span>Register Your Shop Free</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-gold-400 transition-colors">
                  Customer Dashboard
                </Link>
              </li>
              <li>
                <Link to="/track-order" className="hover:text-gold-400 transition-colors">
                  Track Order Status
                </Link>
              </li>
              <li>
                <Link to="/book" className="hover:text-gold-400 transition-colors">
                  Book In-Store Visit
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-gold-400 transition-colors">
                  About LocalBiz
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-gold-400 transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Hub Information */}
          <div>
            <h4 className="font-heading text-xs text-ivory-50 tracking-[0.18em] uppercase mb-4">
              Marketplace Hub
            </h4>
            <div className="space-y-3 text-xs leading-relaxed">
              <p className="flex items-start gap-2 text-ivory-300/80">
                <MapPin className="w-4 h-4 text-gold-400 shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </p>

              <a
                href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-2 text-ivory-100 hover:text-gold-400 font-medium transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-gold-400" />
                <span>{settings.phone}</span>
              </a>

              <div className="flex items-center gap-2 text-[11px] text-ivory-300/65 pt-1">
                <CreditCard className="w-3.5 h-3.5 text-gold-400" />
                <span>UPI QR · Cards · Cash on Delivery</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="pt-6 border-t border-ivory-100/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ivory-300/60">
          <p>
            © {new Date().getFullYear()} LOCALBIZ — Local Business Digital Marketplace. All rights reserved.
          </p>

          <div className="flex items-center gap-4 flex-wrap">
            <Link to="/privacy" className="hover:text-gold-400 transition-colors">
              Privacy Policy
            </Link>
            <span>·</span>
            <Link to="/terms" className="hover:text-gold-400 transition-colors">
              Terms of Service
            </Link>
            <span>·</span>
            <Link
              to="/admin"
              className="hover:text-gold-400 inline-flex items-center gap-1 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Console</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
