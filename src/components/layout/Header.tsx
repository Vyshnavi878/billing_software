import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Menu, X, ShieldCheck, Store,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { UserRole } from '../../types';
import NotificationBell from '../notifications/NotificationBell';
import ProfilePopover from './ProfilePopover';
import SearchInput from '../ui/SearchInput';

const pageTitles: Record<string, { title: string; subtitle: string }> = {
  // Business Owner pages
  '/': { title: 'Dashboard', subtitle: 'Store performance and key metrics' },
  '/billing': { title: 'Billing & POS', subtitle: 'Create invoices & quick billing' },
  '/billing/create': { title: 'Create Invoice', subtitle: 'Issue new GST compliant tax invoice' },
  '/billing/preview': { title: 'Invoice Preview', subtitle: 'Verify invoice details before issue' },
  '/billing/success': { title: 'Invoice Issued', subtitle: 'Invoice generated successfully' },
  '/invoices': { title: 'Invoices', subtitle: 'Track and manage all issued invoices' },
  '/inventory': { title: 'Inventory', subtitle: 'Product catalog & stock movements' },
  '/customers': { title: 'Customers', subtitle: 'Customer ledger & contact database' },
  '/payments': { title: 'Payments', subtitle: 'Payment transactions and settlement' },
  '/expenses': { title: 'Expenses', subtitle: 'Track day-to-day business expenses' },
  '/gst': { title: 'GST Compliance', subtitle: 'GSTR-1, GSTR-3B tax calculations' },
  '/reports': { title: 'Business Reports', subtitle: 'Analytics and sales insights' },
  '/subscription': { title: 'Subscription & Plans', subtitle: 'Manage active plan, quota limits, and billing history' },
  '/subscription/expired': { title: 'Subscription Expired', subtitle: 'Renew your subscription to resume billing operations' },
  '/subscription/suspended': { title: 'Account Suspended', subtitle: 'Compliance review & account resolution desk' },
  '/settings': { title: 'Store Settings', subtitle: 'Business profile & preferences' },
  '/notifications': { title: 'Notifications', subtitle: 'Store alerts and system activity' },

  // Platform Admin pages
  '/admin': { title: 'Admin Dashboard', subtitle: 'Global SaaS metrics, MRR and system health' },
  '/admin/dashboard': { title: 'Admin Dashboard', subtitle: 'Global SaaS metrics, MRR and system health' },
  '/admin/businesses': { title: 'Registered Businesses', subtitle: 'Monitor, activate and manage business accounts' },
  '/admin/plans': { title: 'Subscription Plans', subtitle: 'Tiers, feature limits, pricing and archiving' },
  '/admin/subscriptions': { title: 'Subscriptions', subtitle: 'Track active, trial and past due subscriptions' },
  '/admin/payments': { title: 'Subscription Payments', subtitle: 'Platform recurring billing transactions & receipts' },
  '/admin/coupons': { title: 'Promotional Coupons', subtitle: 'Discount codes, usage limits and promotional offers' },
  '/admin/notifications': { title: 'Platform Alerts', subtitle: 'Failed charges, trial expiries and tenant updates' },
  '/admin/settings': { title: 'Platform Settings', subtitle: 'Global configurations, business profile and dunning' },
};

export const Header: React.FC = () => {
  const { toggleMobileMenu, mobileMenuOpen, currentTenant, store } = useApp();
  const [searchValue, setSearchValue] = useState('');

  const location = useLocation();

  // Determine active interface
  const activeRole: UserRole = location.pathname.startsWith('/admin')
    ? 'platform_admin'
    : 'business_owner';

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
        <ProfilePopover />
      </div>
    </header>
  );
};

export default Header;
