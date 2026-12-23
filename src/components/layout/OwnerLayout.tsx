import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import MobileNav from './MobileNav';
import { useApp } from '../../context/AppContext';
import ToastNotification from '../ui/ToastNotification';
import SubscriptionStatusBanner from '../subscription/SubscriptionStatusBanner';
import SubscriptionAccessGuard from '../subscription/SubscriptionAccessGuard';

export const OwnerLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { sidebarCollapsed, toast } = useApp();

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Desktop Business Owner Sidebar */}
      <Sidebar role="business_owner" />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out lg:pl-64 ${
          sidebarCollapsed ? 'lg:pl-[68px]' : 'lg:pl-64'
        }`}
      >
        {/* Header */}
        <Header role="business_owner" />

        {/* Global Subscription Status Banner */}
        <SubscriptionStatusBanner />

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto pb-16 lg:pb-0">
          <div className="p-4 lg:p-6 max-w-7xl mx-auto">
            <SubscriptionAccessGuard>
              {children || <Outlet />}
            </SubscriptionAccessGuard>
          </div>
        </main>

        {/* Mobile Navigation */}
        <MobileNav role="business_owner" />
      </div>

      {/* Global Toast */}
      <ToastNotification toast={toast} />
    </div>
  );
};

export default OwnerLayout;
