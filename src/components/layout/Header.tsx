import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Menu, X, ShieldCheck, Store, Sparkles, CheckCircle2, Clock,
  AlertTriangle, AlertCircle, ShieldAlert,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { UserRole } from '../../types';
import NotificationBell from '../notifications/NotificationBell';
import ProfilePopover from './ProfilePopover';
import SearchInput from '../ui/SearchInput';

const pageTitles: Record<string, { title: string; subtitle: string }> = {
  // Business Owner pages
  '/': { title: 'Dashboard', subtitle: 'Store performance and key metrics' },
  '/billing': { title: 'Sales & Billing', subtitle: 'Create invoices & quick billing' },
  '/billing/create': { title: 'Create Invoice', subtitle: 'Issue new GST compliant tax invoice' },
  '/billing/preview': { title: 'Invoice Preview', subtitle: 'Verify invoice details before issue' },
  '/billing/success': { title: 'Invoice Issued', subtitle: 'Invoice generated successfully' },
  '/invoices': { title: 'Invoices', subtitle: 'Track and manage all issued invoices' },
  '/quotations': { title: 'Quotations', subtitle: 'Create estimates and convert to invoices' },
  '/products': { title: 'Products & Services', subtitle: 'Manage your catalog, pricing and HSN/GST' },
  '/inventory': { title: 'Inventory Management', subtitle: 'Product catalog & stock movements' },
  '/customers': { title: 'Customers', subtitle: 'Customer ledger & contact database' },
  '/suppliers': { title: 'Suppliers', subtitle: 'Vendor directory and payable balances' },
  '/purchases': { title: 'Purchase Management', subtitle: 'Purchase bills, stock-in and payables' },
  '/payments': { title: 'Payments & Transactions', subtitle: 'Payment transactions and settlement' },
  '/expenses': { title: 'Expenses', subtitle: 'Track day-to-day business expenses' },
  '/banking': { title: 'Banking & Cash', subtitle: 'Bank accounts, cash drawer and UPI settlements' },
  '/gst': { title: 'GST & Tax', subtitle: 'GSTR-1, GSTR-3B tax calculations' },
  '/reports': { title: 'Reports & Analytics', subtitle: 'Analytics and sales insights' },
  '/staff': { title: 'Staff Management', subtitle: 'Employees, roles and store access' },
  '/subscription': { title: 'Subscription & Plans', subtitle: 'Manage active plan, quota limits, and billing history' },
  '/subscription/required': { title: 'Subscription Required', subtitle: 'Choose a plan to resume billing operations' },
  '/subscription/expired': { title: 'Subscription Expired', subtitle: 'Renew your subscription to resume billing operations' },
  '/subscription/suspended': { title: 'Account Suspended', subtitle: 'Compliance review & account resolution desk' },
  '/settings': { title: 'Business Settings', subtitle: 'Business profile & preferences' },
  '/profile': { title: 'My Profile', subtitle: 'Owner account details and security' },
  '/notifications': { title: 'Notifications', subtitle: 'Store alerts and system activity' },

  // Platform Admin pages
  '/admin': { title: 'Admin Dashboard', subtitle: 'Global SaaS metrics, MRR and system health' },
  '/admin/dashboard': { title: 'Admin Dashboard', subtitle: 'Global SaaS metrics, MRR and system health' },
  '/admin/businesses': { title: 'Business Management', subtitle: 'Monitor, activate and manage business accounts' },
  '/admin/plans': { title: 'Subscription Plans', subtitle: 'Tiers, feature limits, pricing and archiving' },
  '/admin/subscriptions': { title: 'Subscriptions', subtitle: 'Track active, trial and expired subscriptions' },
  '/admin/payments': { title: 'Payments & Transactions', subtitle: 'Platform recurring billing transactions & receipts' },
  '/admin/coupons': { title: 'Coupons & Offers', subtitle: 'Discount codes, usage limits and promotional offers' },
  '/admin/support': { title: 'Support & Complaints', subtitle: 'Merchant tickets, escalations and resolutions' },
  '/admin/system-notifications': { title: 'System Notifications', subtitle: 'View and manage all platform notifications and system alerts' },
  '/admin/reports': { title: 'Reports & Analytics', subtitle: 'Revenue trends, conversion funnels and churn insights' },
  '/admin/settings': { title: 'Platform Settings', subtitle: 'Global configurations, business profile and dunning' },
  '/admin/profile': { title: 'My Profile', subtitle: 'Administrator account details and security settings' },
};

export interface HeaderProps {
  role?: UserRole;
}

export const Header: React.FC<HeaderProps> = ({ role }) => {
  const { toggleMobileMenu, mobileMenuOpen, currentTenant, store, ownerSubscription } = useApp();
  const [searchValue, setSearchValue] = useState('');

  const location = useLocation();
  const navigate = useNavigate();

  // Determine active interface
  const activeRole: UserRole =
    role ||
    (location.pathname.startsWith('/admin')
      ? 'platform_admin'
      : 'business_owner');

  // Find matching title
  const pageInfo = pageTitles[location.pathname] || {
    title: location.pathname.startsWith('/admin') ? 'Platform Admin' : 'BillFlow',
    subtitle: '',
  };

  const getInterfaceBadge = () => {
    if (activeRole === 'platform_admin') {
      return {
        label: 'Platform Admin',
        icon: ShieldCheck,
        badgeStyle: 'bg-purple-50 text-purple-700 border-purple-200',
      };
    }
    return {
      label: currentTenant?.name || store.name || 'Kumar Enterprises',
      icon: Store,
      badgeStyle: 'bg-primary-50 text-primary-700 border-primary-200',
    };
  };

  const badge = getInterfaceBadge();
  const BadgeIcon = badge.icon;

  const getSubscriptionPill = () => {
    const { state, trialDaysRemaining = 0, gracePeriodDaysRemaining = 4, expiryDate } = ownerSubscription;
    if (state === 'suspended') {
      return { label: 'Suspended', icon: ShieldAlert, cls: 'bg-red-50 text-red-700 border-red-200', path: '/subscription/suspended' };
    }
    if (state === 'trial_expired' || (state === 'trial' && trialDaysRemaining <= 0)) {
      return { label: 'Trial Expired', icon: AlertCircle, cls: 'bg-rose-50 text-rose-700 border-rose-200', path: '/subscription/required' };
    }
    if (state === 'expired_restricted') {
      return { label: 'Paid Expired', icon: AlertCircle, cls: 'bg-rose-50 text-rose-700 border-rose-200', path: '/subscription/required' };
    }
    if (state === 'grace_period') {
      return { label: `Grace Period · ${gracePeriodDaysRemaining}d left`, icon: AlertTriangle, cls: 'bg-orange-50 text-orange-700 border-orange-200', path: '/subscription' };
    }
    if (state === 'trial') {
      return { label: `Trial Active · ${trialDaysRemaining}d left`, icon: Sparkles, cls: 'bg-amber-50 text-amber-700 border-amber-200', path: '/subscription' };
    }
    return {
      label: `Active Paid${expiryDate ? ` · Exp ${expiryDate}` : ''}`,
      icon: CheckCircle2,
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      path: '/subscription',
    };
  };

  const subPill = activeRole === 'business_owner' ? getSubscriptionPill() : null;
  const SubIcon = subPill?.icon || Clock;

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between gap-3 px-4 lg:px-6 sticky top-0 z-20 shadow-2xs">
      {/* Left side: Hamburger + Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={toggleMobileMenu}
          className="lg:hidden shrink-0 w-9 h-9 flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        <div className="shrink-0 min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight truncate">
            {pageInfo.title}
          </h2>
          <p className="text-xs text-slate-500 leading-tight hidden sm:block truncate">
            {pageInfo.subtitle}
          </p>
        </div>
      </div>

      {/* Center / Right controls */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Subscription Status Indicator (Business Owner only) */}
        {subPill && (
          <button
            type="button"
            onClick={() => navigate(subPill.path)}
            className={`hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold rounded-xl border shadow-sm transition-opacity hover:opacity-85 cursor-pointer ${subPill.cls}`}
            title="View subscription status"
          >
            <SubIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">{subPill.label}</span>
          </button>
        )}

        {/* Context / Business Badge */}
        <div
          className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-xl border shadow-2xs select-none ${badge.badgeStyle}`}
        >
          <BadgeIcon className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate max-w-[120px] sm:max-w-[180px]">
            {badge.label}
          </span>
        </div>

        {/* Search Bar (desktop) */}
        <div className="hidden md:block w-52 lg:w-64">
          <SearchInput
            value={searchValue}
            onChange={setSearchValue}
            placeholder={
              activeRole === 'platform_admin'
                ? 'Search businesses, payments...'
                : 'Search invoices, customers...'
            }
          />
        </div>

        {/* Notifications & Profile */}
        <NotificationBell />
        <ProfilePopover role={activeRole} />
      </div>
    </header>
  );
};

export default Header;
