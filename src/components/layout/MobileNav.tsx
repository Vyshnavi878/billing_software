import React, { useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Receipt, FileText, Package, Users,
  CreditCard, TrendingDown, Calculator, BarChart3, Settings,
  X, Zap, ShieldCheck, Building2, User, Tag, Sparkles,
  UserCog, LifeBuoy, Bell, FileCheck, ShoppingBag, Truck, ShoppingCart,
  Landmark,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { UserRole } from '../../types';
import LogoutButton from './LogoutButton';

interface MobileNavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  exact?: boolean;
}

// Business Owner items
const ownerBottomItems: MobileNavItem[] = [
  { id: 'dashboard', label: 'Dashboard', path: '/', icon: LayoutDashboard, exact: true },
  { id: 'billing', label: 'Billing', path: '/billing', icon: Receipt },
  { id: 'customers', label: 'Customers', path: '/customers', icon: Users },
  { id: 'inventory', label: 'Inventory', path: '/inventory', icon: Package },
];

const ownerDrawerItems: MobileNavItem[] = [
  { id: 'dashboard', label: 'Dashboard', path: '/', icon: LayoutDashboard, exact: true },
  { id: 'billing', label: 'Sales & Billing', path: '/billing', icon: Receipt },
  { id: 'quotations', label: 'Quotations', path: '/quotations', icon: FileCheck },
  { id: 'products', label: 'Products & Services', path: '/products', icon: ShoppingBag },
  { id: 'inventory', label: 'Inventory Management', path: '/inventory', icon: Package },
  { id: 'customers', label: 'Customers', path: '/customers', icon: Users },
  { id: 'suppliers', label: 'Suppliers', path: '/suppliers', icon: Truck },
  { id: 'purchases', label: 'Purchase Management', path: '/purchases', icon: ShoppingCart },
  { id: 'payments', label: 'Payments & Transactions', path: '/payments', icon: CreditCard },
  { id: 'expenses', label: 'Expenses', path: '/expenses', icon: TrendingDown },
  { id: 'banking', label: 'Banking & Cash', path: '/banking', icon: Landmark },
  { id: 'gst', label: 'GST & Tax', path: '/gst', icon: Calculator },
  { id: 'reports', label: 'Reports & Analytics', path: '/reports', icon: BarChart3 },
  { id: 'staff', label: 'Staff Management', path: '/staff', icon: UserCog },
  { id: 'notifications', label: 'Notifications', path: '/notifications', icon: Bell },
  { id: 'subscription', label: 'Subscription & Plans', path: '/subscription', icon: Sparkles },
  { id: 'settings', label: 'Business Settings', path: '/settings', icon: Settings },
  { id: 'profile', label: 'My Profile', path: '/profile', icon: User },
];

// Platform Admin items
const adminBottomItems: MobileNavItem[] = [
  { id: 'admin-dash', label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
  { id: 'admin-biz', label: 'Businesses', path: '/admin/businesses', icon: Building2 },
  { id: 'admin-plans', label: 'Plans', path: '/admin/plans', icon: Package },
  { id: 'admin-subs', label: 'Subs', path: '/admin/subscriptions', icon: CreditCard },
  { id: 'admin-payments', label: 'Payments', path: '/admin/payments', icon: Receipt },
];

const adminDrawerItems: MobileNavItem[] = [
  { id: 'admin-dash', label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
  { id: 'admin-biz', label: 'Business Management', path: '/admin/businesses', icon: Building2 },
  { id: 'admin-plans', label: 'Subscription Plans', path: '/admin/plans', icon: Package },
  { id: 'admin-subs', label: 'Subscriptions', path: '/admin/subscriptions', icon: CreditCard },
  { id: 'admin-payments', label: 'Payments & Transactions', path: '/admin/payments', icon: Receipt },
  { id: 'admin-coupons', label: 'Coupons & Offers', path: '/admin/coupons', icon: Tag },
  { id: 'admin-support', label: 'Support & Complaints', path: '/admin/support', icon: LifeBuoy },
  { id: 'admin-reports', label: 'Reports & Analytics', path: '/admin/reports', icon: BarChart3 },
  { id: 'admin-settings', label: 'Platform Settings', path: '/admin/settings', icon: Settings },
];

export interface MobileNavProps {
  role?: UserRole;
}

export const MobileNav: React.FC<MobileNavProps> = ({ role }) => {
  const { mobileMenuOpen, closeMobileMenu, store, currentRole, staffSubRole } = useApp();
  const location = useLocation();
  const cashierAllowedIds = new Set([
    'dashboard', 'billing', 'customers', 'payments', 'notifications', 'profile',
  ]);

  const activeRole: UserRole =
    role ||
    (location.pathname.startsWith('/admin')
      ? 'platform_admin'
      : currentRole || 'business_owner');

  // Close drawer on route change
  useEffect(() => {
    closeMobileMenu();
  }, [location.pathname, closeMobileMenu]);

  // Prevent body scroll when drawer open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const getNavItems = () => {
    if (activeRole === 'platform_admin') return adminBottomItems;
    return ownerBottomItems;
  };

  const getDrawerItems = () => {
    if (activeRole === 'platform_admin') return adminDrawerItems;
    if (staffSubRole === 'cashier') {
      return ownerDrawerItems.filter(item => cashierAllowedIds.has(item.id));
    }
    return ownerDrawerItems;
  };

  const currentBottomItems = getNavItems();
  const currentDrawerItems = getDrawerItems();

  return (
    <>
      {/* Bottom tab bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 shadow-2xl shadow-slate-900/10">
        <div className="flex items-center justify-around h-16 px-1">
          {currentBottomItems.map(item => {
            const Icon = item.icon;
            const isActive = item.exact
              ? location.pathname === item.path
              : location.pathname.startsWith(item.path);

            return (
              <NavLink
                key={item.id}
                to={item.path}
                className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1.5 rounded-xl min-w-0 flex-1 transition-all duration-200 ${
                  isActive ? 'text-primary-600' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <div
                  className={`p-1 rounded-lg transition-all duration-200 ${
                    isActive ? 'bg-primary-50' : ''
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-primary-600' : ''}`} />
                </div>
                <span
                  className={`text-[10px] font-semibold truncate ${
                    isActive ? 'text-primary-600' : ''
                  }`}
                >
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Full menu drawer overlay */}
      {mobileMenuOpen && (
        <div className="lg:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 animate-fade-in"
            onClick={closeMobileMenu}
          />

          {/* Drawer */}
          <div className="fixed left-0 top-0 bottom-0 w-[280px] bg-slate-900 z-50 flex flex-col animate-slide-in-left shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center shadow-lg">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className="text-sm font-bold text-white truncate max-w-[150px]">
                    {activeRole === 'platform_admin'
                      ? 'BillFlow Cloud'
                      : store.name}
                  </h1>
                  <p className="text-xs text-slate-400 capitalize">
                    {activeRole.replace('_', ' ')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeMobileMenu}
                className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation links */}
            <nav className="flex-1 px-3 py-4 overflow-y-auto scrollbar-thin space-y-0.5">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2 mb-2">
                Navigation
              </p>
              {currentDrawerItems.map(item => {
                const Icon = item.icon;
                const isActive = item.exact
                  ? location.pathname === item.path
                  : location.pathname.startsWith(item.path);

                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    className={`nav-item ${isActive ? 'nav-item-active' : 'nav-item-inactive'}`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            {/* Standalone Logout */}
            <div className="border-t border-white/10 p-3 shrink-0">
              <LogoutButton isMobile />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default MobileNav;
