import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Lock } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import {
  validateRequiredText,
  validateEmail,
  validatePhone,
  validatePassword,
} from '../utils/marketplaceHelpers';

export const CustomerRegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { registerCustomer } = useStore();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    email?: string;
    phone?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const nameCheck = validateRequiredText(fullName, 'Full Name', 2);
    const emailCheck = validateEmail(email);
    const phoneCheck = validatePhone(phone);
    const passCheck = validatePassword(password);
    const confirmCheck = validatePassword(password, confirmPassword);

    const nextErrors = {
      fullName: nameCheck.error,
      email: emailCheck.error,
      phone: phoneCheck.error,
      password: passCheck.error,
      confirmPassword:
        passCheck.valid && !confirmCheck.valid ? confirmCheck.error : undefined,
    };

    if (
      nextErrors.fullName ||
      nextErrors.email ||
      nextErrors.phone ||
      nextErrors.password ||
      nextErrors.confirmPassword
    ) {
      setFieldErrors(nextErrors);
      setError('Please fix the highlighted fields before continuing.');
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    const res = await registerCustomer({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
    });
    setIsSubmitting(false);

    if (res.success) {
      navigate('/account');
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian-950 text-ivory-100 flex flex-col justify-center py-14 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <p className="text-[11px] uppercase tracking-[0.25em] text-gold-400 font-semibold mb-2">
          LocalBiz Customer Membership
        </p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-ivory-50">
          Create Customer Account
        </h1>
        <p className="mt-2 text-xs text-ivory-300/75">
          Save neighbourhood shops, track orders, manage store visits, and share verified reviews.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-obsidian-900 border border-ivory-100/10 rounded-sm p-6 sm:p-8 shadow-2xl space-y-6">
          {error && (
            <div className="p-3 rounded-sm bg-red-950/60 border border-red-500/40 text-red-300 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Full Name *"
              type="text"
              required
              leftIcon={<User className="w-4 h-4" />}
              value={fullName}
              error={fieldErrors.fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: undefined }));
              }}
              placeholder="e.g. Rahul Sharma"
            />

            <Input
              label="Email Address *"
              type="email"
              required
              leftIcon={<Mail className="w-4 h-4" />}
              value={email}
              error={fieldErrors.email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder="e.g. rahul@example.com"
            />

            <Input
              label="Mobile Number *"
              type="tel"
              required
              leftIcon={<Phone className="w-4 h-4" />}
              value={phone}
              error={fieldErrors.phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
              }}
              placeholder="e.g. +91 98450 12345"
            />

            <Input
              label="Password *"
              type="password"
              required
              leftIcon={<Lock className="w-4 h-4" />}
              value={password}
              error={fieldErrors.password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
              }}
              placeholder="At least 6 characters"
            />

            <Input
              label="Confirm Password *"
              type="password"
              required
              leftIcon={<Lock className="w-4 h-4" />}
              value={confirmPassword}
              error={fieldErrors.confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((p) => ({ ...p, confirmPassword: undefined }));
                }
              }}
              placeholder="Re-enter password"
            />

            <Button type="submit" variant="primary" isLoading={isSubmitting} className="w-full mt-2">
              {isSubmitting ? 'Creating Account...' : 'Complete Registration'}
            </Button>
          </form>

          <div className="pt-4 border-t border-ivory-100/10 text-center text-xs text-ivory-300/75 space-y-1.5">
            <div>
              Already have an account?{' '}
              <Link to="/login" className="text-gold-400 font-semibold hover:underline">
                Sign In
              </Link>
            </div>
            <div>
              Looking to list a local store?{' '}
              <Link to="/vendor/register" className="text-gold-400 font-semibold hover:underline">
                Shop Owner Registration
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
