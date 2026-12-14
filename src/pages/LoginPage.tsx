import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Store,
  ShieldCheck,
  ArrowRight,
  Lock,
  Mail,
  CheckCircle2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { UserRole } from '../types';
import { Modal } from '../components/common/Modal';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { validateEmail, validatePassword } from '../utils/marketplaceHelpers';
import { supabase } from '../lib/supabase';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { loginUser, loginWithDemoRole, addToast } = useStore();

  const [selectedRole, setSelectedRole] = useState<UserRole>('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    resetEmail?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Forgot password modal state
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [resetError, setResetError] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const emailCheck = validateEmail(email);
    const passCheck = validatePassword(password);
    if (!emailCheck.valid || !passCheck.valid) {
      setFieldErrors({
        email: emailCheck.error,
        password: passCheck.error,
      });
      setError(emailCheck.error || passCheck.error || 'Please verify your credentials.');
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    const res = await loginUser(email.trim(), selectedRole, password);
    setIsSubmitting(false);

    if (res.success && res.user) {
      if (res.user.role === 'admin') navigate('/admin');
      else if (res.user.role === 'vendor') navigate('/vendor/dashboard');
      else navigate('/account');
    } else if (res.message) {
      setError(res.message);
    }
  };

  const handleDemoLogin = (role: UserRole, targetShopId?: string) => {
    loginWithDemoRole(role, targetShopId);
    if (role === 'admin') navigate('/admin');
    else if (role === 'vendor') navigate('/vendor/dashboard');
    else navigate('/account');
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    const emailCheck = validateEmail(resetEmail);
    if (!emailCheck.valid) {
      setFieldErrors((prev) => ({ ...prev, resetEmail: emailCheck.error }));
      return;
    }
    setFieldErrors((prev) => ({ ...prev, resetEmail: undefined }));
    setIsResetting(true);
    try {
      const { error: supaError } = await supabase.auth.resetPasswordForEmail(
        resetEmail.trim(),
        { redirectTo: window.location.origin + '/#/login' }
      );
      if (supaError) {
        setResetError(
          `Could not send recovery email (${supaError.message}). Local demo profiles can sign in directly using Quick Access Profiles.`
        );
      } else {
        setResetSent(true);
        addToast(`Password reset email sent to ${resetEmail.trim()}.`, 'success');
      }
    } catch (err: any) {
      setResetError(
        err?.message || 'Unable to reach password recovery service right now.'
      );
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian-950 text-ivory-100 flex flex-col justify-center py-14 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <p className="text-[11px] uppercase tracking-[0.25em] text-gold-400 font-semibold mb-2">
          LocalBiz Marketplace Access
        </p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-ivory-50">
          Sign In to Your Account
        </h1>
        <p className="mt-2 text-xs text-ivory-300/75">
          Access customer orders, saved local shops, vendor storefronts, or platform controls.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-obsidian-900 border border-ivory-100/10 rounded-sm p-6 sm:p-8 shadow-2xl space-y-6">
          {/* Role Selection Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-obsidian-950 rounded-sm border border-ivory-100/10">
            <button
              type="button"
              onClick={() => setSelectedRole('customer')}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-sm transition-colors cursor-pointer ${
                selectedRole === 'customer'
                  ? 'bg-gold-500 text-obsidian-950 font-bold'
                  : 'text-ivory-300 hover:text-ivory-50'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Customer</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedRole('vendor')}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-sm transition-colors cursor-pointer ${
                selectedRole === 'vendor'
                  ? 'bg-gold-500 text-obsidian-950 font-bold'
                  : 'text-ivory-300 hover:text-ivory-50'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Shop Owner</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedRole('admin')}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-sm transition-colors cursor-pointer ${
                selectedRole === 'admin'
                  ? 'bg-gold-500 text-obsidian-950 font-bold'
                  : 'text-ivory-300 hover:text-ivory-50'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          </div>

          {/* Quick Demo Login Presets */}
          <div className="p-3.5 rounded-sm bg-obsidian-950/70 border border-ivory-100/10 space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-400 block">
              Quick Access Profiles
            </span>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => handleDemoLogin('customer')}
                className="w-full text-left px-3 py-2 rounded-sm bg-obsidian-900 hover:bg-obsidian-800 border border-ivory-100/10 text-xs font-medium text-ivory-200 hover:text-gold-400 flex items-center justify-between transition-colors cursor-pointer"
              >
                <span>Demo Customer (Rahul Sharma)</span>
                <ArrowRight className="w-3.5 h-3.5 text-gold-400" />
              </button>

              <button
                type="button"
                onClick={() => handleDemoLogin('vendor', 'shop-fashtag-btm')}
                className="w-full text-left px-3 py-2 rounded-sm bg-obsidian-900 hover:bg-obsidian-800 border border-ivory-100/10 text-xs font-medium text-ivory-200 hover:text-gold-400 flex items-center justify-between transition-colors cursor-pointer"
              >
                <span>Shop Owner: FashTag Flagship BTM</span>
                <ArrowRight className="w-3.5 h-3.5 text-gold-400" />
              </button>

              <button
                type="button"
                onClick={() => handleDemoLogin('vendor', 'shop-silk-weaves')}
                className="w-full text-left px-3 py-2 rounded-sm bg-obsidian-900 hover:bg-obsidian-800 border border-ivory-100/10 text-xs font-medium text-ivory-200 hover:text-gold-400 flex items-center justify-between transition-colors cursor-pointer"
              >
                <span>Shop Owner: Silk &amp; Weaves Indiranagar</span>
                <ArrowRight className="w-3.5 h-3.5 text-gold-400" />
              </button>

              <button
                type="button"
                onClick={() => handleDemoLogin('admin')}
                className="w-full text-left px-3 py-2 rounded-sm bg-obsidian-900 hover:bg-obsidian-800 border border-ivory-100/10 text-xs font-medium text-ivory-200 hover:text-gold-400 flex items-center justify-between transition-colors cursor-pointer"
              >
                <span>Marketplace Super Admin Console</span>
                <ArrowRight className="w-3.5 h-3.5 text-gold-400" />
              </button>
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-ivory-100/10" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-2.5 bg-obsidian-900 text-ivory-300/60">Or sign in with Supabase account</span>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-sm bg-red-950/60 border border-red-500/40 text-red-300 text-xs">
              {error}
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              required
              leftIcon={<Mail className="w-4 h-4" />}
              value={email}
              error={fieldErrors.email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder={
                selectedRole === 'customer'
                  ? 'customer@example.com'
                  : selectedRole === 'vendor'
                  ? 'owner@localbiz.in'
                  : 'admin@localbiz.in'
              }
            />

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setResetSent(false);
                    setResetError('');
                    setFieldErrors((p) => ({ ...p, resetEmail: undefined }));
                    setIsResetModalOpen(true);
                  }}
                  className="text-[11px] text-gold-400 hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
              <Input
                type="password"
                required
                leftIcon={<Lock className="w-4 h-4" />}
                value={password}
                error={fieldErrors.password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                }}
                placeholder="Enter password (min 6 chars)"
              />
            </div>

            <Button type="submit" variant="primary" isLoading={isSubmitting} className="w-full">
              {isSubmitting
                ? 'Signing In...'
                : `Sign In as ${selectedRole === 'vendor' ? 'Shop Owner' : selectedRole}`}
            </Button>
          </form>

          {/* Footers for Registration */}
          <div className="pt-4 border-t border-ivory-100/10 space-y-2 text-center text-xs text-ivory-300/75">
            <div>
              New customer on LocalBiz?{' '}
              <Link to="/register" className="text-gold-400 font-semibold hover:underline">
                Create Customer Account
              </Link>
            </div>
            <div>
              Own a local shop or retail store?{' '}
              <Link to="/vendor/register" className="text-gold-400 font-semibold hover:underline">
                Register Your Business
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Password Reset Modal */}
      <Modal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        title="Reset Account Password"
        subtitle="Enter your registered account email to request password recovery."
        maxWidthClass="max-w-md"
      >
        {resetSent ? (
          <div className="text-center py-4 space-y-4">
            <div className="w-12 h-12 rounded-sm bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="text-sm text-ivory-200 leading-relaxed">
              Password recovery email sent to{' '}
              <span className="text-gold-400 font-semibold">{resetEmail}</span>.
            </p>
            <Button variant="primary" size="sm" onClick={() => setIsResetModalOpen(false)}>
              Back to Sign In
            </Button>
          </div>
        ) : (
          <form onSubmit={handleResetPassword} noValidate className="space-y-4">
            {resetError && (
              <div className="p-3 rounded-sm bg-red-950/60 border border-red-500/40 text-red-300 text-xs leading-relaxed">
                {resetError}
              </div>
            )}
            <Input
              label="Registered Email *"
              type="email"
              required
              leftIcon={<Mail className="w-4 h-4" />}
              value={resetEmail}
              error={fieldErrors.resetEmail}
              onChange={(e) => {
                setResetEmail(e.target.value);
                if (fieldErrors.resetEmail) {
                  setFieldErrors((p) => ({ ...p, resetEmail: undefined }));
                }
              }}
              placeholder="name@example.com"
            />
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setIsResetModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" isLoading={isResetting}>
                {isResetting ? 'Sending...' : 'Send Recovery Link'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
