import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LockKeyhole, ArrowRight, ArrowLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  AuthSplitLayout,
  PasswordInput,
  PasswordStrengthMeter,
  AuthAlert,
  AuthSuccessState,
  getAuthenticatedRole,
  getDashboardPathForRole,
} from '../components/auth';
import { Button } from '../components/ui';

export const ChangePasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isAdminAuthenticated, currentRole, ownerSubscription, showToast } = useApp();

  const activeRole = getAuthenticatedRole(isAuthenticated, isAdminAuthenticated, currentRole);
  const backPath = activeRole ? getDashboardPathForRole(activeRole, ownerSubscription) : '/login';

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!currentPassword) {
      errs.currentPassword = 'Current password is required';
    }
    if (!newPassword) {
      errs.newPassword = 'New password is required';
    } else if (newPassword.length < 8) {
      errs.newPassword = 'New password must be at least 8 characters';
    } else if (newPassword === currentPassword) {
      errs.newPassword = 'New password must be different from your current password';
    }
    if (!confirmPassword) {
      errs.confirmPassword = 'Please confirm your new password';
    } else if (newPassword !== confirmPassword) {
      errs.confirmPassword = 'New passwords do not match';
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
      if (currentPassword === 'wrongpass') {
        setLoading(false);
        setErrors({ general: 'Current password is incorrect. Please try again.' });
        return;
      }
      setLoading(false);
      setCompleted(true);
      showToast('Password changed successfully!', 'success');
    }, 700);
  };

  return (
    <AuthSplitLayout
      variant={activeRole === 'platform_admin' ? 'admin' : 'owner'}
      headline={
        <>
          Keep your account
          <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-indigo-400">
            secure &amp; private
          </span>
        </>
      }
      subheadline="Update your password regularly to safeguard sensitive invoices, taxes, and customer data."
      showStats={false}
    >
      {!completed ? (
        <div>
          <div className="w-12 h-12 rounded-2xl bg-primary-50 border border-primary-100 text-primary-600 flex items-center justify-center mb-5">
            <LockKeyhole className="w-6 h-6" aria-hidden="true" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Change Password
          </h1>
          <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
            Enter your current password and choose a strong new password.
          </p>

          {errors.general && (
            <AuthAlert variant="error" className="mt-5">
              {errors.general}
            </AuthAlert>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <PasswordInput
              id="current-password"
              label="Current Password"
              required
              value={currentPassword}
              onChange={e => {
                setCurrentPassword(e.target.value);
                setErrors(prev => ({ ...prev, currentPassword: '', general: '' }));
              }}
              placeholder="Enter current password"
              autoComplete="current-password"
              disabled={loading}
              error={errors.currentPassword}
            />

            <PasswordInput
              id="new-password"
              label="New Password"
              required
              value={newPassword}
              onChange={e => {
                setNewPassword(e.target.value);
                setErrors(prev => ({ ...prev, newPassword: '', general: '' }));
              }}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              disabled={loading}
              error={errors.newPassword}
            />

            <PasswordInput
              id="confirm-new-password"
              label="Confirm New Password"
              required
              value={confirmPassword}
              onChange={e => {
                setConfirmPassword(e.target.value);
                setErrors(prev => ({ ...prev, confirmPassword: '', general: '' }));
              }}
              placeholder="Re-enter new password"
              autoComplete="new-password"
              disabled={loading}
              error={errors.confirmPassword}
            />

            <PasswordStrengthMeter password={newPassword} confirmPassword={confirmPassword} />

            <Button
              type="submit"
              size="lg"
              fullWidth
              isLoading={loading}
              loadingText="Saving changes..."
              rightIcon={ArrowRight}
              className="mt-2"
            >
              Change Password
            </Button>
          </form>
        </div>
      ) : (
        <AuthSuccessState
          title="Password Updated!"
          description="Your password has been changed successfully. Your active session remains secure."
          primaryAction={
            <Button
              size="lg"
              fullWidth
              rightIcon={ArrowRight}
              onClick={() => navigate(backPath, { replace: true })}
            >
              Return to Dashboard
            </Button>
          }
        />
      )}

      <div className="mt-7 pt-6 border-t border-slate-200/80 text-center">
        <button
          type="button"
          onClick={() => navigate(backPath)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-primary-600 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </button>
      </div>
    </AuthSplitLayout>
  );
};

export default ChangePasswordPage;
