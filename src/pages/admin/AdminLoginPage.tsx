import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Mail, ArrowRight, ArrowLeft, AlertCircle } from 'lucide-react';
import { AuthSplitLayout, PasswordInput, AuthAlert } from '../../components/auth';
import { Button } from '../../components/ui';
import { authenticateUser } from '../../services/mockAuthService';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setError('Please enter your administrator email and password.');
      return;
    }

    setLoading(true);
    try {
      const result = await authenticateUser(normalizedEmail, password);
      if (!result.success || !result.account || result.account.role !== 'super_admin') {
        setError(result.error || 'Invalid administrator credentials. Please verify and try again.');
        return;
      }

      // Store only non-sensitive metadata (NEVER passwords)
      sessionStorage.setItem(
        'billing_pending_admin_mfa',
        JSON.stringify({ email: result.account.email, role: result.account.role })
      );
      navigate('/admin/mfa', { replace: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout variant="admin">
      <div className="mb-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 border border-primary-100 text-primary-700 text-xs font-bold mb-3">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Platform Administration</span>
        </div>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Super Admin Sign In</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Authorized personnel only. MFA verification is required next.
        </p>
      </div>

      {error && (
        <AuthAlert variant="error" className="mb-5">
          {error}
        </AuthAlert>
      )}

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div>
          <label htmlFor="admin-email" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Admin Email Address
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" aria-hidden="true" />
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={e => {
                setEmail(e.target.value);
                setError(null);
              }}
              placeholder="admin@company.com"
              autoComplete="email"
              disabled={loading}
              className="input-base pl-10"
            />
          </div>
          {!email && error && (
            <p role="alert" className="mt-1 text-xs text-rose-600 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> Email is required
            </p>
          )}
        </div>

        <PasswordInput
          id="admin-password"
          label="Security Password"
          value={password}
          onChange={e => {
            setPassword(e.target.value);
            setError(null);
          }}
          placeholder="Enter your password"
          autoComplete="current-password"
          disabled={loading}
        />

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            role="checkbox"
            aria-checked={rememberMe}
            id="admin-remember-me"
            onClick={() => setRememberMe(r => !r)}
            className={`w-5 h-5 rounded flex items-center justify-center border-2 transition-all duration-200 flex-shrink-0 cursor-pointer
              ${rememberMe ? 'bg-primary-600 border-primary-600' : 'border-slate-300 bg-white hover:border-primary-400'}`}
          >
            {rememberMe && (
              <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>
          <label
            htmlFor="admin-remember-me"
            className="text-sm text-slate-600 cursor-pointer select-none"
            onClick={() => setRememberMe(r => !r)}
          >
            Keep this session active on this device
          </label>
        </div>

        <Button
          type="submit"
          size="lg"
          fullWidth
          isLoading={loading}
          loadingText="Verifying credentials..."
          rightIcon={ArrowRight}
        >
          Continue to MFA Verification
        </Button>
      </form>

      <div className="mt-7 pt-6 border-t border-slate-200/80 text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-primary-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Business Owner Login</span>
        </Link>
      </div>
    </AuthSplitLayout>
  );
};

export default AdminLoginPage;
