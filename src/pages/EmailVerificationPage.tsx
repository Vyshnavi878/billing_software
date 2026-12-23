import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, ArrowRight, ArrowLeft, Edit3, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  AuthSplitLayout,
  AuthAlert,
  AuthSuccessState,
  ResendTimer,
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

export const EmailVerificationPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useApp();

  const initial = loadPending();
  const [email, setEmail] = useState(initial.email || 'owner@yourstore.in');
  const [editingEmail, setEditingEmail] = useState(false);
  const [draftEmail, setDraftEmail] = useState(email);
  const [emailError, setEmailError] = useState('');
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);

  const handleSaveEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftEmail.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Enter a valid email address');
      return;
    }
    setEmail(trimmed);
    setEditingEmail(false);
    setEmailError('');
    const updated = { ...loadPending(), email: trimmed };
    sessionStorage.setItem('billing_pending_registration', JSON.stringify(updated));
    showToast(`Verification email sent to ${trimmed}`, 'info');
  };

  const handleResend = () => {
    showToast(`Verification link resent to ${email}`, 'info');
  };

  const handleVerifyEmail = () => {
    setLoading(true);
    setTimeout(() => {
      const updated = { ...loadPending(), email, emailVerified: true };
      sessionStorage.setItem('billing_pending_registration', JSON.stringify(updated));
      setLoading(false);
      setVerified(true);
      showToast('Email address verified successfully!', 'success');
    }, 650);
  };

  return (
    <AuthSplitLayout
      headline={
        <>
          Verify your
          <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-indigo-400">
            email address
          </span>
        </>
      }
      subheadline="We keep your store account safe by confirming your contact email before you start billing."
      showStats={false}
    >
      {!verified ? (
        <div>
          <div className="w-12 h-12 rounded-2xl bg-primary-50 border border-primary-100 text-primary-600 flex items-center justify-center mb-5">
            <Mail className="w-6 h-6" aria-hidden="true" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Check your inbox
          </h1>
          <p className="mt-2 text-sm text-slate-500 leading-relaxed">
            We've sent a verification link to{' '}
            <span className="font-bold text-slate-900 break-all">{email}</span>.
            Click the link in the email to activate your account.
          </p>

          {editingEmail && (
            <form onSubmit={handleSaveEmail} className="mt-5 p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3" noValidate>
              <div>
                <label htmlFor="change-email-input" className="block text-xs font-bold text-slate-700 mb-1.5">
                  New Email Address
                </label>
                <input
                  id="change-email-input"
                  type="email"
                  value={draftEmail}
                  onChange={e => {
                    setDraftEmail(e.target.value);
                    setEmailError('');
                  }}
                  placeholder="name@company.com"
                  className={`input-base py-2.5 ${emailError ? 'input-error' : ''}`}
                />
                {emailError && (
                  <p role="alert" className="text-xs text-rose-600 mt-1 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> {emailError}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 justify-end">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setEditingEmail(false);
                    setDraftEmail(email);
                    setEmailError('');
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  Update &amp; Resend
                </Button>
              </div>
            </form>
          )}

          <AuthAlert variant="info" className="mt-5">
            This is a simulated frontend flow. Click <strong>Verify Email &amp; Continue</strong> below to complete verification.
          </AuthAlert>

          <div className="mt-6 space-y-4">
            <Button
              size="lg"
              fullWidth
              isLoading={loading}
              loadingText="Confirming verification..."
              rightIcon={ArrowRight}
              onClick={handleVerifyEmail}
            >
              Verify Email &amp; Continue
            </Button>

            <ResendTimer
              initialSeconds={30}
              label="Resend verification email"
              onResend={handleResend}
              disabled={loading}
            />

            {!editingEmail && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setDraftEmail(email);
                    setEditingEmail(true);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-primary-600 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Change email address</span>
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <AuthSuccessState
          title="Email Verified!"
          description={
            <>
              Your email <span className="font-semibold text-slate-800">{email}</span> has been confirmed. Next, verify your mobile number with a 6-digit OTP.
            </>
          }
          primaryAction={
            <Button
              size="lg"
              fullWidth
              rightIcon={ArrowRight}
              onClick={() => navigate('/verify-phone')}
            >
              Continue to Mobile OTP
            </Button>
          }
        />
      )}

      <div className="mt-7 pt-6 border-t border-slate-200/80 text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-primary-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </AuthSplitLayout>
  );
};

export default EmailVerificationPage;
