import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Receipt, FileText, Package, Users,
  CreditCard, TrendingDown, Calculator, BarChart3, Settings,
  ChevronLeft, Zap, ShieldCheck, Building2, User, Tag, Sparkles,
  UserCog, LifeBuoy, Bell, FileCheck, ShoppingBag, Truck, ShoppingCart,
  Landmark,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { UserRole } from '../../types';
import LogoutButton from './LogoutButton';

interface NavItemDef {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  exact?: boolean;
}

const ownerMainMenu: NavItemDef[] = [
  { id: 'dashboard', label: 'Dashboard', path: '/', icon: LayoutDashboard, exact: true },
  { id: 'billing', label: 'Sales & Billing', path: '/billing', icon: Receipt },
  { id: 'quotations', label: 'Quotations', path: '/quotations', icon: FileCheck },
  { id: 'products', label: 'Products & Services', path: '/products', icon: ShoppingBag },
  { id: 'inventory', label: 'Inventory Management', path: '/inventory', icon: Package },
  { id: 'customers', label: 'Customers', path: '/customers', icon: Users },
  { id: 'suppliers', label: 'Suppliers', path: '/suppliers', icon: Truck },
  { id: 'purchases', label: 'Purchase Management', path: '/purchases', icon: ShoppingCart },
  { id: 'payments', label: 'Payments & Transactions', path: '/payments', icon: CreditCard },
];

const ownerFinanceMenu: NavItemDef[] = [
  { id: 'expenses', label: 'Expenses', path: '/expenses', icon: TrendingDown },
  { id: 'banking', label: 'Banking & Cash', path: '/banking', icon: Landmark },
  { id: 'gst', label: 'GST & Tax', path: '/gst', icon: Calculator },
  { id: 'reports', label: 'Reports & Analytics', path: '/reports', icon: BarChart3 },
];

const ownerSettingsMenu: NavItemDef[] = [
  { id: 'staff', label: 'Staff Management', path: '/staff', icon: UserCog },
  { id: 'notifications', label: 'Notifications', path: '/notifications', icon: Bell },
  { id: 'subscription', label: 'Subscription & Plans', path: '/subscription', icon: Sparkles },
  { id: 'settings', label: 'Business Settings', path: '/settings', icon: Settings },
  { id: 'profile', label: 'My Profile', path: '/profile', icon: User },
];

const adminMenu: NavItemDef[] = [
  { id: 'admin-dashboard', label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
  { id: 'admin-businesses', label: 'Business Management', path: '/admin/businesses', icon: Building2 },
  { id: 'admin-plans', label: 'Subscription Plans', path: '/admin/plans', icon: Package },
  { id: 'admin-subscriptions', label: 'Subscriptions', path: '/admin/subscriptions', icon: CreditCard },
  { id: 'admin-payments', label: 'Payments & Transactions', path: '/admin/payments', icon: Receipt },
  { id: 'admin-coupons', label: 'Coupons & Offers', path: '/admin/coupons', icon: Tag },
  { id: 'admin-support', label: 'Support & Complaints', path: '/admin/support', icon: LifeBuoy },
  { id: 'admin-reports', label: 'Reports & Analytics', path: '/admin/reports', icon: BarChart3 },
  { id: 'admin-settings', label: 'Platform Settings', path: '/admin/settings', icon: Settings },
];

export interface SidebarProps {
  role?: UserRole;
}

export const Sidebar: React.FC<SidebarProps> = ({ role }) => {
  const { store, sidebarCollapsed, toggleSidebar, currentRole, staffSubRole } = useApp();
  const location = useLocation();

  const isCashier = staffSubRole === 'cashier' && activeRoleCheck();

  function activeRoleCheck() {
    const resolved =
      role ||
      (location.pathname.startsWith('/admin')
        ? 'platform_admin'
        : currentRole || 'business_owner');
    return resolved === 'business_owner';
  }

  const cashierAllowedIds = new Set([
    'dashboard', 'billing', 'customers', 'payments', 'notifications', 'profile',
  ]);

  const activeRole: UserRole =
    role ||
    (location.pathname.startsWith('/admin')
      ? 'platform_admin'
      : currentRole || 'business_owner');

  const getBranding = () => {
    switch (activeRole) {
      case 'platform_admin':
        return {
          title: 'BillFlow Cloud',
          subtitle: 'Platform Admin',
          iconBg: 'from-purple-600 to-indigo-700',
          icon: ShieldCheck,
          badge: 'SUPER ADMIN',
        };
      case 'business_owner':
      default:
        return {
          title: store.name,
          subtitle: isCashier ? 'Cashier View' : 'BillFlow Pro',
          iconBg: isCashier ? 'from-emerald-500 to-teal-600' : 'from-primary-500 to-indigo-600',
          icon: Zap,
          badge: isCashier ? 'CASHIER' : 'STORE OWNER',
        };
    }
  };

  const branding = getBranding();
  const BrandIcon = branding.icon;

  return (
    <aside
      className={`hidden lg:flex flex-col h-screen bg-slate-900 fixed left-0 top-0 z-30 transition-all duration-300 ease-in-out border-r border-slate-800
        ${sidebarCollapsed ? 'w-[68px]' : 'w-64'}`}
    >
      {/* Brand Header */}
      <div
        className={`flex items-center border-b border-white/10 flex-shrink-0 transition-all duration-300 ${
          sidebarCollapsed ? 'px-3 py-4 justify-center' : 'px-5 py-4 gap-3'
        }`}
      >
        <div
          className={`flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br ${branding.iconBg} flex items-center justify-center shadow-lg shadow-black/20`}
        >
          <BrandIcon className="w-5 h-5 text-white" />
        </div>
        {!sidebarCollapsed && (
          <div className="min-w-0 flex-1">
            <h1 className="text-sm font-bold text-white truncate leading-tight">{branding.title}</h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">
                {branding.subtitle}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Role Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto scrollbar-thin space-y-0.5">
        {activeRole === 'platform_admin' && (
          <>
            {!sidebarCollapsed && (
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2 mb-2">
                Platform Admin
              </p>
            )}
            {adminMenu.map(item => (
              <SidebarNavItem
                key={item.id}
                item={item}
                collapsed={sidebarCollapsed}
                active={
                  item.exact
                    ? location.pathname === item.path
                    : location.pathname.startsWith(item.path)
                }
              />
            ))}
          </>
        )}

        {activeRole === 'business_owner' && (
          <>
            {!sidebarCollapsed && (
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2 mb-2">
                Main Menu
              </p>
            )}
            {ownerMainMenu
              .filter(item => !isCashier || cashierAllowedIds.has(item.id))
              .map(item => (
              <SidebarNavItem
                key={item.id}
                item={item}
                collapsed={sidebarCollapsed}
                active={
                  item.exact
                    ? location.pathname === item.path
                    : location.pathname.startsWith(item.path)
                }
              />
            ))}

            {!isCashier && (
              <>
                {!sidebarCollapsed && (
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2 mb-2 mt-4">
                    Finance & Reports
                  </p>
                )}
                {sidebarCollapsed && <div className="h-px bg-white/10 my-2" />}
                {ownerFinanceMenu.map(item => (
                  <SidebarNavItem
                    key={item.id}
                    item={item}
                    collapsed={sidebarCollapsed}
                    active={location.pathname.startsWith(item.path)}
                  />
                ))}
              </>
            )}

            {!sidebarCollapsed && (
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2 mb-2 mt-4">
                {isCashier ? 'Account' : 'Management'}
              </p>
            )}
            {sidebarCollapsed && <div className="h-px bg-white/10 my-2" />}
            {ownerSettingsMenu
              .filter(item => !isCashier || cashierAllowedIds.has(item.id))
              .map(item => (
              <SidebarNavItem
                key={item.id}
                item={item}
                collapsed={sidebarCollapsed}
                active={location.pathname.startsWith(item.path)}
              />
            ))}
          </>
        )}
      </nav>

      {/* Logout */}
      <div className="border-t border-white/10 p-3 flex-shrink-0">
        <LogoutButton collapsed={sidebarCollapsed} />
      </div>

      {/* Collapse Toggle */}
      <button
        onClick={toggleSidebar}
        className="absolute -right-3.5 top-[72px] w-7 h-7 bg-slate-900 border-2 border-slate-700 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-500 transition-all duration-200 shadow-lg cursor-pointer"
        aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <ChevronLeft
          className={`w-3.5 h-3.5 transition-transform duration-300 ${
            sidebarCollapsed ? 'rotate-180' : ''
          }`}
        />
      </button>
    </aside>
  );
};

interface SidebarNavItemProps {
  item: NavItemDef;
  collapsed: boolean;
  active: boolean;
}

const SidebarNavItem: React.FC<SidebarNavItemProps> = ({ item, collapsed, active }) => {
  const Icon = item.icon;

  return (
    <NavLink
      to={item.path}
      title={collapsed ? item.label : undefined}
      className={`nav-item relative group ${active ? 'nav-item-active' : 'nav-item-inactive'} ${
        collapsed ? 'justify-center px-0 w-full' : ''
      }`}
    >
      <Icon
        className={`w-5 h-5 flex-shrink-0 ${
          active ? 'text-white' : 'text-slate-400 group-hover:text-white'
        }`}
      />
      {!collapsed && <span className="truncate">{item.label}</span>}

      {/* Active Indicator Bar */}
      {active && collapsed && (
        <span className="absolute right-1 top-1/2 -translate-y-1/2 w-1 h-4 bg-primary-400 rounded-full" />
      )}

      {/* Tooltip for Collapsed State */}
      {collapsed && (
        <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 bg-slate-800 text-white text-xs font-medium px-2.5 py-1.5 rounded-lg shadow-xl border border-slate-700 whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 pointer-events-none z-50">
          {item.label}
          <div className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-slate-800" />
        </div>
      )}
    </NavLink>
  );
};

export default Sidebar;
