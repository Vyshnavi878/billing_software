import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { ArrowRight, ArrowLeft, KeySquare } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  AuthSplitLayout,
  PasswordInput,
  PasswordStrengthMeter,
  AuthSuccessState,
} from '../components/auth';
import { Button } from '../components/ui';

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useApp();

  const contact = (location.state as { contact?: string } | null)?.contact;

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!password) {
      errs.password = 'New password is required';
    } else if (password.length < 8) {
      errs.password = 'Password must be at least 8 characters';
    }
    if (!confirmPassword) {
      errs.confirmPassword = 'Please confirm your new password';
    } else if (password !== confirmPassword) {
      errs.confirmPassword = 'Passwords do not match';
    }
    return errs;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setErrors({});
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setCompleted(true);
      showToast('Password updated successfully! You can now sign in.', 'success');
    }, 700);
  };

  return (
    <AuthSplitLayout
      headline={
        <>
          Set a strong
          <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-indigo-400">
            new password
          </span>
        </>
      }
      subheadline="Protect your invoices, payments, and GST compliance records with a secure password."
      showStats={false}
    >
      {!completed ? (
        <div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mb-5">
            <KeySquare className="w-6 h-6" aria-hidden="true" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Reset Password
          </h1>
          <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
            {contact ? (
              <>
                Choose a new password for <span className="font-semibold text-slate-800">{contact}</span>.
              </>
            ) : (
              "Choose a strong new password to protect your store's billing data."
            )}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <PasswordInput
              id="reset-password"
              label="New Password"
              required
              value={password}
              onChange={e => {
                setPassword(e.target.value);
                setErrors(prev => ({ ...prev, password: '' }));
              }}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              disabled={loading}
              error={errors.password}
            />

            <PasswordInput
              id="reset-confirm-password"
              label="Confirm Password"
              required
              value={confirmPassword}
              onChange={e => {
                setConfirmPassword(e.target.value);
                setErrors(prev => ({ ...prev, confirmPassword: '' }));
              }}
              placeholder="Re-enter new password"
              autoComplete="new-password"
              disabled={loading}
              error={errors.confirmPassword}
            />

            <PasswordStrengthMeter password={password} confirmPassword={confirmPassword} />

            <Button
              type="submit"
              size="lg"
              fullWidth
              isLoading={loading}
              loadingText="Updating password..."
              rightIcon={ArrowRight}
              className="mt-2"
            >
              Update Password
            </Button>
          </form>
        </div>
      ) : (
        <AuthSuccessState
          title="Password Reset Successfully!"
          description="Your password has been updated. You can now sign in to your BillFlow Pro account using your new password."
          primaryAction={
            <Button
              size="lg"
              fullWidth
              rightIcon={ArrowRight}
              onClick={() => navigate('/login', { replace: true })}
            >
              Sign In Now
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

export default ResetPasswordPage;
