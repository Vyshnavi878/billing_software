import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import MobileNav from './MobileNav';
import { useApp } from '../../context/AppContext';
import ToastNotification from '../ui/ToastNotification';

export const AdminLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { sidebarCollapsed, toast } = useApp();

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Desktop Platform Admin Sidebar */}
      <Sidebar role="platform_admin" />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out lg:pl-64 ${
          sidebarCollapsed ? 'lg:pl-[68px]' : 'lg:pl-64'
        }`}
      >
        {/* Header */}
        <Header role="platform_admin" />

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto pb-16 lg:pb-0">
          <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
            {children || <Outlet />}
          </div>
        </main>

        {/* Mobile Navigation */}
        <MobileNav role="platform_admin" />
      </div>

      {/* Global Toast */}
      <ToastNotification toast={toast} />
    </div>
  );
};

export default AdminLayout;
