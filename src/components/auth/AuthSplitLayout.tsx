import React from 'react';
import {
  Zap, TrendingUp, Shield, BarChart3, CheckCircle2, ShieldCheck, KeyRound,
} from 'lucide-react';

export interface AuthFeatureItem {
  icon: React.ElementType;
  text: string;
}

export interface AuthSplitLayoutProps {
  variant?: 'owner' | 'admin';
  headline?: React.ReactNode;
  subheadline?: string;
  features?: AuthFeatureItem[];
  showStats?: boolean;
  maxWidthClass?: string;
  children: React.ReactNode;
}

const defaultOwnerFeatures: AuthFeatureItem[] = [
  { icon: TrendingUp, text: 'Real-time sales & revenue tracking' },
  { icon: Shield, text: 'Secure GST-compliant billing' },
  { icon: BarChart3, text: 'Comprehensive business reports' },
  { icon: CheckCircle2, text: 'One-click invoice generation' },
];

const defaultAdminFeatures: AuthFeatureItem[] = [
  { icon: ShieldCheck, text: 'Multi-tenant role-based access control' },
  { icon: KeyRound, text: 'Two-factor authenticator protection' },
  { icon: BarChart3, text: 'Platform revenue & subscription telemetry' },
  { icon: CheckCircle2, text: 'Full security audit & activity logging' },
];

export const AuthSplitLayout: React.FC<AuthSplitLayoutProps> = ({
  variant = 'owner',
  headline,
  subheadline,
  features,
  showStats = true,
  maxWidthClass = 'max-w-md',
  children,
}) => {
  const isAdmin = variant === 'admin';
  const resolvedFeatures = features || (isAdmin ? defaultAdminFeatures : defaultOwnerFeatures);

  return (
    <div className="min-h-screen flex bg-slate-50 font-sans">
      {/* Left panel - branding hero (matches existing LoginPage) */}
      <div className="hidden lg:flex lg:w-[50%] xl:w-[52%] bg-gradient-to-br from-slate-900 via-primary-950 to-indigo-950 relative overflow-hidden flex-col justify-between p-12 shrink-0">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-32 -left-32 w-96 h-96 bg-primary-600/20 rounded-full blur-3xl" />
          <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-indigo-600/20 rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-1/3 w-64 h-64 bg-violet-600/10 rounded-full blur-2xl" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:44px_44px]" />
        </div>

        {/* Logo */}
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary-400 to-indigo-500 flex items-center justify-center shadow-2xl shadow-primary-600/40">
              {isAdmin ? (
                <ShieldCheck className="w-6 h-6 text-white" />
              ) : (
                <Zap className="w-6 h-6 text-white" />
              )}
            </div>
            <div>
              <span className="text-2xl font-black text-white tracking-tight">Bill</span>
              <span className="text-2xl font-black text-primary-400 tracking-tight">Flow</span>
              <span className="ml-2 text-xs font-semibold text-slate-300 bg-white/10 px-2 py-0.5 rounded-full">
                {isAdmin ? 'ADMIN' : 'PRO'}
              </span>
            </div>
          </div>
        </div>

        {/* Hero content */}
        <div className="relative z-10 space-y-8">
          <div>
            <h2 className="text-4xl xl:text-5xl font-black text-white leading-tight">
              {headline ||
                (isAdmin ? (
                  <>
                    Platform security
                    <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-indigo-400">
                      first &amp; always
                    </span>
                  </>
                ) : (
                  <>
                    Manage your
                    <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-indigo-400">
                      business smarter
                    </span>
                  </>
                ))}
            </h2>
            <p className="mt-4 text-slate-400 text-lg leading-relaxed max-w-md">
              {subheadline ||
                (isAdmin
                  ? 'Protected access for BillFlow Cloud platform administrators and tenant operations.'
                  : 'Complete billing and business management solution built for Indian store owners.')}
            </p>
          </div>

          <div className="space-y-3">
            {resolvedFeatures.map((f, i) => {
              const Icon = f.icon;
              return (
                <div key={i} className="flex items-center gap-3 group">
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center group-hover:bg-primary-500/30 transition-colors duration-200">
                    <Icon className="w-4 h-4 text-primary-400" />
                  </div>
                  <span className="text-slate-300 text-sm font-medium">{f.text}</span>
                </div>
              );
            })}
          </div>

          {showStats && !isAdmin && (
            <div className="grid grid-cols-3 gap-4">
              {[
                { value: '₹2.4Cr+', label: 'Billed Monthly' },
                { value: '1,200+', label: 'Invoices/Day' },
                { value: '99.9%', label: 'Uptime' },
              ].map((stat, i) => (
                <div
                  key={i}
                  className="bg-white/5 border border-white/10 rounded-2xl p-3 text-center backdrop-blur-sm"
                >
                  <p className="text-xl font-black text-white">{stat.value}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{stat.label}</p>
                </div>
              ))}
            </div>
          )}

          {isAdmin && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Multi-factor authentication is enforced on all Super Admin sessions.</span>
            </div>
          )}
        </div>

        {/* Footer text */}
        <div className="relative z-10">
          <p className="text-slate-500 text-xs">© 2026 BillFlow Pro · All rights reserved</p>
        </div>
      </div>

      {/* Right panel - white form section */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-8 lg:p-12 overflow-y-auto">
        <div className={`w-full ${maxWidthClass} my-auto`}>
          {/* Mobile logo */}
          <div className="lg:hidden mb-7 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center shadow-lg">
              {isAdmin ? (
                <ShieldCheck className="w-5 h-5 text-white" />
              ) : (
                <Zap className="w-5 h-5 text-white" />
              )}
            </div>
            <div>
              <span className="text-xl font-black text-slate-900">Bill</span>
              <span className="text-xl font-black text-primary-600">Flow</span>
              <span className="ml-1.5 text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                {isAdmin ? 'ADMIN' : 'PRO'}
              </span>
            </div>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
};

export default AuthSplitLayout;
