import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { ShieldCheck, Lock, Mail, ArrowRight, ArrowLeft, KeyRound } from 'lucide-react';
import { validateEmail, validatePassword } from '../utils/marketplaceHelpers';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { loginAdmin, loginWithDemoRole, adminUser } = useStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If already logged in, redirect to /admin
  React.useEffect(() => {
    if (adminUser) {
      navigate('/admin');
    }
  }, [adminUser, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const emailCheck = validateEmail(email);
    const passCheck = validatePassword(password);
    if (!emailCheck.valid || !passCheck.valid) {
      setError(emailCheck.error || passCheck.error || 'Enter a valid admin email and password.');
      return;
    }

    setIsSubmitting(true);
    const success = await loginAdmin(email, password);
    setIsSubmitting(false);

    if (success) {
      navigate('/admin');
    } else {
      setError('Invalid Supabase admin credentials or account lacks admin permissions.');
    }
  };

  const handleDemoAdminPreview = () => {
    loginWithDemoRole('admin');
    navigate('/admin');
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-[#11131c] border border-[#26293a] rounded-3xl p-8 sm:p-10 shadow-2xl space-y-8">
        <div className="text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#1c1f2e] border border-[#d4af37]/40 text-[#d4af37] flex items-center justify-center mx-auto shadow-[0_0_20px_rgba(212,175,55,0.25)]">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <span className="text-[10px] uppercase font-bold tracking-[0.25em] text-[#d4af37] block">
            Marketplace Administration
          </span>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#fcf9f2]">
            LocalBiz Admin Portal
          </h1>
          <p className="text-xs text-[#958e80]">
            Sign in with your Supabase administrator account to manage vendors, products, orders, and platform settings.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold uppercase tracking-wider text-[#d2cbbe] flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>Admin Email</span>
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@localbiz.in"
              className="w-full bg-[#171926] border border-[#2b2f42] rounded-xl px-4 py-3 text-sm text-[#f5f2eb] focus:outline-none focus:border-[#d4af37]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold uppercase tracking-wider text-[#d2cbbe] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>Password</span>
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full bg-[#171926] border border-[#2b2f42] rounded-xl px-4 py-3 text-sm text-[#f5f2eb] focus:outline-none focus:border-[#d4af37]"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#d4af37] to-[#ba932a] text-black font-bold text-xs uppercase tracking-wider shadow-lg hover:shadow-[0_0_20px_rgba(212,175,55,0.4)] transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            <span>{isSubmitting ? 'Verifying...' : 'Log In to Dashboard'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Demo Preview Option (no hardcoded credentials) */}
        <div className="p-4 rounded-xl bg-[#171a26] border border-[#2a2e42] text-[11px] text-[#9a9282] space-y-2.5">
          <div className="flex items-center justify-between text-[#d4af37] font-semibold">
            <span className="flex items-center gap-1">
              <KeyRound className="w-3.5 h-3.5" />
              <span>Quick Admin Preview</span>
            </span>
          </div>
          <p className="leading-relaxed">
            Want to explore the marketplace admin dashboard without an authenticated Supabase admin user?
          </p>
          <button
            type="button"
            onClick={handleDemoAdminPreview}
            className="w-full py-2 px-3 rounded-lg bg-[#222638] hover:bg-[#2c3148] text-white font-semibold transition-colors cursor-pointer"
          >
            Enter Demo Admin Preview
          </button>
        </div>

        <div className="text-center pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#8e8778] hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Marketplace Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
