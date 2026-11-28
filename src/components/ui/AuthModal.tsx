import React, { useState } from 'react';
import { Phone, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function AuthModal() {
  const { isAuthModalOpen, setAuthModalOpen, setCustomer, pushToast, locale } = useApp();
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('01711000111');
  const [name, setName] = useState('Tasnim Rahman');
  const [otp, setOtp] = useState('');
  const [devPreviewCode, setDevPreviewCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isAuthModalOpen) return null;

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send OTP');
      setDevPreviewCode(data.devOtpPreview);
      setOtp(data.devOtpPreview);
      setStep('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code: otp, name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid OTP');
      setCustomer(data.customer);
      setAuthModalOpen(false);
      setStep('phone');
      pushToast(
        locale === 'bn' ? 'সফলভাবে সাইন-ইন সম্পন্ন হয়েছে' : `Welcome back, ${data.customer.name}`,
        'success'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Sign in">
      <div className="fixed inset-0 bg-[#1C2922]/50" onClick={() => setAuthModalOpen(false)} />
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#174D35]/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#174D35]">
            <ShieldCheck className="h-5 w-5" />
            <h2 className="font-display text-xl font-bold text-[#1C2922]">
              {locale === 'bn' ? 'মোবাইল ওটিপি লগইন' : 'Sign in with Phone OTP'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            aria-label="Close sign in dialog"
            className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[#EAF3E9]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-1.5 text-sm text-[#78837B]">
          {locale === 'bn'
            ? 'ক্যাশ অন ডেলিভারি ও অর্ডার ট্র্যাকিংয়ের জন্য আপনার বাংলাদেশি মোবাইল নম্বর যাচাই করুন।'
            : 'Verify your Bangladesh mobile number for Cash on Delivery and real-time order tracking.'}
        </p>

        {error && (
          <div className="mt-4 rounded-lg bg-[#FFDAD6] px-3.5 py-2.5 text-xs font-medium text-[#93000A]">
            {error}
          </div>
        )}

        {step === 'phone' ? (
          <form onSubmit={handleRequestOtp} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C2922] mb-1.5">
                {locale === 'bn' ? 'আপনার নাম' : 'Full Name'}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#C0C9C1] px-3.5 text-sm focus:border-[#174D35] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C2922] mb-1.5">
                {locale === 'bn' ? 'মোবাইল নম্বর' : 'Mobile Number'}
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#78837B]" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01711000111"
                  className="h-11 w-full rounded-lg border border-[#C0C9C1] pl-10 pr-3.5 text-sm tabular-nums focus:border-[#174D35] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] w-full rounded-lg bg-[#174D35] px-4 text-sm font-semibold text-white hover:bg-[#003521] disabled:opacity-50"
            >
              {loading ? 'Sending OTP...' : locale === 'bn' ? 'ওটিপি কোড পাঠান' : 'Send Verification Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
            {devPreviewCode && (
              <div className="rounded-lg bg-[#EAF3E9] px-3.5 py-2.5 text-xs text-[#174D35]">
                SMS Sandbox Code for <span className="font-semibold tabular-nums">{phone}</span>:{' '}
                <span className="font-bold tabular-nums">{devPreviewCode}</span>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-[#1C2922] mb-1.5">
                {locale === 'bn' ? '৪-সংখ্যার ওটিপি লিখুন' : 'Enter 4-digit OTP'}
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#C0C9C1] px-3.5 text-center font-display text-lg font-bold tracking-widest tabular-nums focus:border-[#174D35] focus:outline-none"
              />
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStep('phone')}
                className="min-h-[44px] flex-1 rounded-lg border border-[#C0C9C1] px-4 text-sm font-semibold text-[#1C2922]"
              >
                {locale === 'bn' ? 'পেছনে যান' : 'Back'}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="min-h-[44px] flex-1 rounded-lg bg-[#174D35] px-4 text-sm font-semibold text-white hover:bg-[#003521] disabled:opacity-50"
              >
                {loading ? 'Verifying...' : locale === 'bn' ? 'যাচাই করুন' : 'Verify & Sign In'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
