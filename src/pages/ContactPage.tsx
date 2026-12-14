import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import {
  MapPin,
  Phone,
  Clock,
  MessageCircle,
  Send,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { Input, Textarea } from '../components/common/Input';
import { Button } from '../components/common/Button';
import {
  validateRequiredText,
  validatePhone,
  buildWhatsAppUrl,
} from '../utils/marketplaceHelpers';

export const ContactPage: React.FC = () => {
  const { settings, submitEnquiry } = useStore();
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formSubject, setFormSubject] = useState('Marketplace Support');
  const [formMessage, setFormMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    phone?: string;
    message?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nameCheck = validateRequiredText(formName, 'Your Name', 2);
    const phoneCheck = validatePhone(formPhone);
    const msgCheck = validateRequiredText(formMessage, 'Message', 5);

    if (!nameCheck.valid || !phoneCheck.valid || !msgCheck.valid) {
      setFieldErrors({
        name: nameCheck.error,
        phone: phoneCheck.error,
        message: msgCheck.error,
      });
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    const res = await submitEnquiry({
      shopId: 'shop-fashtag-btm',
      shopName: 'LocalBiz Marketplace Support Desk',
      customerName: formName.trim(),
      customerPhone: formPhone.trim(),
      message: `[${formSubject}] ${formMessage.trim()}`,
    });
    setIsSubmitting(false);

    if (res.success) {
      setSubmitted(true);
    }
  };

  const whatsappHref = buildWhatsAppUrl(
    settings.whatsapp,
    `Hello LocalBiz Support! My name is ${formName || 'Guest'} (${formPhone || ''}). Subject: ${formSubject}. ${formMessage}`
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14">
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <p className="text-[11px] uppercase tracking-[0.25em] text-gold-400 font-semibold">
          Get in Touch
        </p>
        <h1 className="font-heading text-3xl sm:text-5xl font-bold tracking-tight text-ivory-50">
          Contact LocalBiz Marketplace
        </h1>
        <p className="text-sm sm:text-base text-ivory-300/80 leading-relaxed">
          Questions about local shop onboarding, customer orders, or visiting a flagship showroom? Reach our team directly below.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Contact Info */}
        <div className="space-y-5">
          <div className="p-6 rounded-sm bg-obsidian-900 border border-ivory-100/10 space-y-3">
            <div className="flex items-center gap-3 text-gold-400">
              <MapPin className="w-5 h-5 shrink-0" />
              <h3 className="font-heading text-base font-bold text-ivory-50 uppercase tracking-wider">
                Marketplace Hub Address
              </h3>
            </div>
            <p className="text-sm text-ivory-200 leading-relaxed pl-8">{settings.address}</p>
            <div className="pl-8 pt-1">
              <a
                href={settings.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-gold-400 font-semibold hover:underline"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="p-6 rounded-sm bg-obsidian-900 border border-ivory-100/10 space-y-4">
            <div className="flex items-center gap-3 text-gold-400">
              <Phone className="w-5 h-5 shrink-0" />
              <h3 className="font-heading text-base font-bold text-ivory-50 uppercase tracking-wider">
                Phone &amp; WhatsApp Desk
              </h3>
            </div>

            <div className="pl-8 space-y-3">
              <div>
                <span className="text-xs text-ivory-300/70 block">Customer &amp; Seller Support:</span>
                <a
                  href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                  className="text-lg font-bold text-ivory-50 hover:text-gold-400 transition-colors block mt-0.5 tabular-nums"
                >
                  {settings.phone}
                </a>
              </div>

              <div className="pt-1">
                <a
                  href={buildWhatsAppUrl(settings.whatsapp, 'Hello LocalBiz, I have an enquiry')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 text-xs font-semibold hover:bg-emerald-500/25 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Chat on WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-sm bg-obsidian-900 border border-ivory-100/10 space-y-3">
            <div className="flex items-center gap-3 text-gold-400">
              <Clock className="w-5 h-5 shrink-0" />
              <h3 className="font-heading text-base font-bold text-ivory-50 uppercase tracking-wider">
                Operating Hours
              </h3>
            </div>

            <div className="pl-8 space-y-2 text-xs text-ivory-300/80">
              <div className="flex justify-between py-1 border-b border-ivory-100/10">
                <span>Monday – Thursday</span>
                <span className="text-ivory-100 font-medium tabular-nums">10:30 AM – 10:30 PM</span>
              </div>
              <div className="p-2.5 rounded-sm bg-gold-500/10 border border-gold-400/25 text-gold-300">
                <div className="flex justify-between font-semibold">
                  <span>Friday</span>
                  <span className="tabular-nums">10:30 AM – 10:30 PM</span>
                </div>
                <div className="text-[11px] text-ivory-300/70 mt-0.5">
                  Midday Break: 1:00 PM – 3:00 PM
                </div>
              </div>
              <div className="flex justify-between py-1 border-b border-ivory-100/10">
                <span>Saturday &amp; Sunday</span>
                <span className="text-ivory-100 font-medium tabular-nums">10:30 AM – 10:30 PM</span>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="p-6 sm:p-8 rounded-sm bg-obsidian-900 border border-ivory-100/10 shadow-xl">
          <div className="space-y-5">
            <div>
              <p className="text-[11px] uppercase font-semibold tracking-[0.2em] text-gold-400">
                Direct Message
              </p>
              <h2 className="font-heading text-2xl font-bold text-ivory-50 mt-1">
                Send a Message
              </h2>
              <p className="text-xs text-ivory-300/70 mt-1">
                Your enquiry is saved directly to the marketplace dashboard for prompt follow-up.
              </p>
            </div>

            {submitted ? (
              <div className="py-10 text-center space-y-4 bg-obsidian-950 rounded-sm p-6 border border-ivory-100/10">
                <CheckCircle2 className="w-11 h-11 text-emerald-400 mx-auto" />
                <h3 className="font-heading text-xl text-ivory-50">Message Received</h3>
                <p className="text-xs text-ivory-300/75 max-w-sm mx-auto leading-relaxed">
                  Thank you for contacting LocalBiz. You can also continue the conversation immediately on WhatsApp below.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 text-xs font-semibold hover:bg-emerald-500/25"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Continue on WhatsApp</span>
                  </a>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSubmitted(false);
                      setFormMessage('');
                    }}
                  >
                    Send Another Message
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <Input
                  label="Your Name *"
                  type="text"
                  required
                  placeholder="e.g. Ramesh V"
                  value={formName}
                  error={fieldErrors.name}
                  onChange={(e) => {
                    setFormName(e.target.value);
                    if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
                  }}
                />

                <Input
                  label="Mobile Number *"
                  type="tel"
                  required
                  placeholder="e.g. +91 97398 41266"
                  value={formPhone}
                  error={fieldErrors.phone}
                  onChange={(e) => {
                    setFormPhone(e.target.value);
                    if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
                  }}
                />

                <div className="space-y-1.5">
                  <label className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                    Enquiry Subject
                  </label>
                  <select
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                    className="w-full bg-obsidian-950 border border-ivory-100/15 focus:border-gold-400 rounded-sm px-3.5 py-2.5 text-sm text-ivory-50 outline-none cursor-pointer"
                  >
                    <option value="Marketplace Support">Order or Product Enquiry</option>
                    <option value="Shop Onboarding">Local Business Onboarding</option>
                    <option value="Store Visit">In-Store Appointment Request</option>
                    <option value="Feedback">Feedback or Report</option>
                  </select>
                </div>

                <Textarea
                  label="Message *"
                  rows={4}
                  required
                  placeholder="Tell us how we can help..."
                  value={formMessage}
                  error={fieldErrors.message}
                  onChange={(e) => {
                    setFormMessage(e.target.value);
                    if (fieldErrors.message) setFieldErrors((p) => ({ ...p, message: undefined }));
                  }}
                />

                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isSubmitting}
                  leftIcon={<Send className="w-4 h-4" />}
                  className="w-full"
                >
                  {isSubmitting ? 'Sending...' : 'Send Message'}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Embedded Map */}
      <div className="rounded-sm overflow-hidden border border-ivory-100/10 bg-obsidian-900">
        <div className="p-4 bg-obsidian-950 border-b border-ivory-100/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-gold-400">
            <MapPin className="w-4 h-4" />
            <span className="font-semibold text-ivory-50">Bengaluru Marketplace Support Hub</span>
          </div>
          <span className="text-ivory-300/70">BTM 1st Stage • Bengaluru</span>
        </div>
        <div className="h-[380px] w-full">
          <iframe
            title="LocalBiz Bengaluru Location Map"
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.8286230626354!2d77.6083049!3d12.9187317!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bae151cdb12579b%3A0x7d391fecf62c64f7!2sBTM%201st%20Stage%2C%20Bengaluru%2C%20Karnataka!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin"
            width="100%"
            height="100%"
            style={{ border: 0, filter: 'invert(90%) hue-rotate(180deg)' }}
            allowFullScreen={false}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </div>
  );
};
