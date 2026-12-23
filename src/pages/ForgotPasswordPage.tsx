import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, ArrowRight, ArrowLeft, AlertCircle, KeyRound, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  AuthSplitLayout,
  OtpInput,
  ResendTimer,
  AuthAlert,
} from '../components/auth';
import { Button } from '../components/ui';

type RecoveryStep = 'request' | 'verify';

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useApp();

  const [step, setStep] = useState<RecoveryStep>('request');
  const [contact, setContact] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isEmail = contact.includes('@');

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = contact.trim();
    if (!trimmed) {
      setError('Registered email or mobile number is required');
      return;
    }
    if (!/^[\w.+-]+@[\w-]+\.[a-z]{2,}$/i.test(trimmed) && !/^\+?[\d\s-]{10,}$/.test(trimmed)) {
      setError('Please enter a valid email address or 10-digit mobile number');
      return;
    }

    setError('');
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setStep('verify');
      showToast(
        isEmail ? `Reset link & code sent to ${trimmed}` : `6-digit OTP sent to ${trimmed}`,
        'info'
      );
    }, 700);
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setError('Please enter the complete 6-digit verification code');
      return;
    }
    if (otp === '000000') {
      setError('Invalid verification code. Please check and try again.');
      return;
    }

    setError('');
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      navigate('/reset-password', { state: { contact: contact.trim(), verified: true } });
    }, 650);
  };

  const handleResend = () => {
    setOtp('');
    setError('');
    showToast(`New verification code sent to ${contact.trim()}`, 'info');
  };

  return (
    <AuthSplitLayout
      headline={
        <>
          Recover your
          <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-indigo-400">
            account safely
          </span>
        </>
      }
      subheadline="Encrypted account recovery protects your store's billing, customer, and GST records."
      showStats={false}
    >
      {step === 'request' ? (
        <div>
          <div className="w-12 h-12 rounded-2xl bg-primary-50 border border-primary-100 text-primary-600 flex items-center justify-center mb-5">
            <KeyRound className="w-6 h-6" aria-hidden="true" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Forgot password?
          </h1>
          <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
            Enter your registered email address or mobile number and we'll send you a reset link or 6-digit OTP.
          </p>

          <form onSubmit={handleSend} className="mt-7 space-y-5" noValidate>
            <div>
              <label htmlFor="forgot-contact" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Email or Mobile Number
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" aria-hidden="true" />
                <input
                  id="forgot-contact"
                  type="text"
                  value={contact}
                  onChange={e => {
                    setContact(e.target.value);
                    setError('');
                  }}
                  placeholder="name@store.com or +91 98765 43210"
                  disabled={loading}
                  aria-invalid={!!error || undefined}
                  className={`input-base pl-10 ${error ? 'input-error' : ''}`}
                />
              </div>
              {error && (
                <p role="alert" className="text-xs text-rose-600 mt-1.5 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> {error}
                </p>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              fullWidth
              isLoading={loading}
              loadingText="Sending verification..."
              rightIcon={ArrowRight}
            >
              Send Reset Link / OTP
            </Button>
          </form>
        </div>
      ) : (
        <div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mb-5">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Verify your identity
          </h1>
          <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
            Enter the 6-digit verification code sent to{' '}
            <span className="font-bold text-slate-800">{contact}</span>.
          </p>

          <AuthAlert variant="info" className="mt-5">
            Enter any 6-digit code to simulate verification (use <span className="font-mono font-bold">000000</span> to preview an invalid code error).
          </AuthAlert>

          <form onSubmit={handleVerify} className="mt-6 space-y-5" noValidate>
            <OtpInput
              value={otp}
              onChange={val => {
                setOtp(val);
                setError('');
              }}
              error={error}
              disabled={loading}
              label="Password reset verification code"
            />

            <Button
              type="submit"
              size="lg"
              fullWidth
              isLoading={loading}
              loadingText="Verifying code..."
              rightIcon={ArrowRight}
            >
              Verify &amp; Continue
            </Button>

            <ResendTimer initialSeconds={30} label="Resend code" onResend={handleResend} disabled={loading} />

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setStep('request');
                  setOtp('');
                  setError('');
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
              >
                Use a different email or mobile number
              </button>
            </div>
          </form>
        </div>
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

export default ForgotPasswordPage;
