import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Smartphone, ArrowRight, ArrowLeft, Edit3, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  AuthSplitLayout,
  OtpInput,
  ResendTimer,
  AuthAlert,
  AuthSuccessState,
} from '../components/auth';
import { Button } from '../components/ui';

interface PendingRegistration {
  fullName?: string;
  email?: string;
  phone?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
}

const loadPending = (): PendingRegistration => {
  try {
    const raw = sessionStorage.getItem('billing_pending_registration');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

export const MobileOtpVerificationPage: React.FC = () => {
  const navigate = useNavigate();
  const { registerBusiness, showToast } = useApp();

  const initial = loadPending();
  const [phone, setPhone] = useState(initial.phone || '+91 98765 43210');
  const [editingPhone, setEditingPhone] = useState(false);
  const [draftPhone, setDraftPhone] = useState(phone);
  const [phoneError, setPhoneError] = useState('');

  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);

  const handleSavePhone = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftPhone.trim();
    if (!trimmed || !/^\+?[\d\s-]{10,}$/.test(trimmed)) {
      setPhoneError('Enter a valid 10-digit mobile number');
      return;
    }
    setPhone(trimmed);
    setEditingPhone(false);
    setPhoneError('');
    setOtp('');
    setOtpError('');
    const updated = { ...loadPending(), phone: trimmed };
    sessionStorage.setItem('billing_pending_registration', JSON.stringify(updated));
    showToast(`New 6-digit OTP sent to ${trimmed}`, 'info');
  };

  const handleResend = () => {
    setOtp('');
    setOtpError('');
    showToast(`New 6-digit OTP sent to ${phone}`, 'info');
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setOtpError('Please enter all 6 digits of the OTP');
      return;
    }
    if (otp === '000000') {
      setOtpError('Incorrect OTP code. Please check the message and try again.');
      return;
    }

    setOtpError('');
    setLoading(true);
    setTimeout(() => {
      const pending = loadPending();
      const updated = { ...pending, phone, phoneVerified: true };
      sessionStorage.setItem('billing_pending_registration', JSON.stringify(updated));

      // Initialize owner session with 14-day free trial (mock frontend flow)
      registerBusiness({
        businessName: 'My New Store',
        ownerName: pending.fullName || 'Store Owner',
        email: pending.email || 'owner@yourstore.in',
        phone,
      });

      setLoading(false);
      setVerified(true);
      showToast('Mobile number verified successfully!', 'success');
    }, 700);
  };

  return (
    <AuthSplitLayout
      headline={
        <>
          Quick &amp; secure
          <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-indigo-400">
            OTP verification
          </span>
        </>
      }
      subheadline="Confirming your mobile number enables payment alerts, WhatsApp invoices, and secure recovery."
      showStats={false}
    >
      {!verified ? (
        <div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mb-5">
            <Smartphone className="w-6 h-6" aria-hidden="true" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Verify mobile number
          </h1>
          <p className="mt-2 text-sm text-slate-500 leading-relaxed">
            Enter the 6-digit OTP sent to{' '}
            <span className="font-bold text-slate-900 font-mono">{phone}</span>.
          </p>

          {editingPhone && (
            <form onSubmit={handleSavePhone} className="mt-5 p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3" noValidate>
              <div>
                <label htmlFor="change-phone-input" className="block text-xs font-bold text-slate-700 mb-1.5">
                  New Mobile Number
                </label>
                <input
                  id="change-phone-input"
                  type="tel"
                  value={draftPhone}
                  onChange={e => {
                    setDraftPhone(e.target.value);
                    setPhoneError('');
                  }}
                  placeholder="+91 98765 43210"
                  className={`input-base py-2.5 ${phoneError ? 'input-error' : ''}`}
                />
                {phoneError && (
                  <p role="alert" className="text-xs text-rose-600 mt-1 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> {phoneError}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 justify-end">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setEditingPhone(false);
                    setDraftPhone(phone);
                    setPhoneError('');
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  Send New OTP
                </Button>
              </div>
            </form>
          )}

          <AuthAlert variant="info" className="mt-5">
            Enter any 6-digit code to simulate success (use <span className="font-mono font-bold">000000</span> to test invalid OTP error state).
          </AuthAlert>

          <form onSubmit={handleVerify} className="mt-6 space-y-5" noValidate>
            <OtpInput
              value={otp}
              onChange={val => {
                setOtp(val);
                setOtpError('');
              }}
              error={otpError}
              disabled={loading}
              label="6-digit mobile OTP"
            />

            <Button
              type="submit"
              size="lg"
              fullWidth
              isLoading={loading}
              loadingText="Verifying OTP..."
              rightIcon={ArrowRight}
            >
              Verify OTP
            </Button>

            <ResendTimer
              initialSeconds={30}
              label="Resend OTP"
              onResend={handleResend}
              disabled={loading}
            />

            {!editingPhone && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setDraftPhone(phone);
                    setEditingPhone(true);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-primary-600 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Change mobile number</span>
                </button>
              </div>
            )}
          </form>
        </div>
      ) : (
        <AuthSuccessState
          title="Verification Complete!"
          description="Your email and mobile number are verified, and your 14-day free trial is active. Let's finish setting up your business profile."
          primaryAction={
            <Button
              size="lg"
              fullWidth
              rightIcon={ArrowRight}
              onClick={() => navigate('/onboarding', { replace: true })}
            >
              Continue to Business Onboarding
            </Button>
          }
        />
      )}

      <div className="mt-7 pt-6 border-t border-slate-200/80 text-center">
        <Link
          to="/verify-email"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-primary-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Email Verification</span>
        </Link>
      </div>
    </AuthSplitLayout>
  );
};

export default MobileOtpVerificationPage;
