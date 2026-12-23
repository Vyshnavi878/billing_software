import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';

// Layouts
import AdminLayout from './components/layout/AdminLayout';
import OwnerLayout from './components/layout/OwnerLayout';

// Centralized Role-Based Route Guards
import {
  RoleProtectedRoute,
  PublicOnlyRoute,
  CatchAllRedirect,
} from './components/auth/RoleRouteGuard';

// Existing & Business Owner Pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import EmailVerificationPage from './pages/EmailVerificationPage';
import MobileOtpVerificationPage from './pages/MobileOtpVerificationPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ChangePasswordPage from './pages/ChangePasswordPage';
import OnboardingPage from './pages/OnboardingPage';
import ContactSupportPage from './pages/ContactSupportPage';
import DashboardPage from './pages/DashboardPage';
import SubscriptionPage from './pages/SubscriptionPage';
import SubscriptionExpiredPage from './pages/SubscriptionExpiredPage';
import SubscriptionSuspendedPage from './pages/SubscriptionSuspendedPage';
import BillingPage from './pages/BillingPage';
import InvoicesPage from './pages/InvoicesPage';
import QuotationsPage from './pages/QuotationsPage';
import ProductsPage from './pages/ProductsPage';
import InventoryPage from './pages/InventoryPage';
import CustomersPage from './pages/CustomersPage';
import SuppliersPage from './pages/SuppliersPage';
import PurchasesPage from './pages/PurchasesPage';
import PaymentsPage from './pages/PaymentsPage';
import ExpensesPage from './pages/ExpensesPage';
import BankingPage from './pages/BankingPage';
import GSTPage from './pages/GSTPage';
import ReportsPage from './pages/ReportsPage';
import StaffPage from './pages/StaffPage';
import SettingsPage from './pages/SettingsPage';
import OwnerProfilePage from './pages/OwnerProfilePage';
import NotificationsPage from './pages/NotificationsPage';

import CreateInvoicePage from './pages/CreateInvoicePage';
import InvoicePreviewPage from './pages/InvoicePreviewPage';
import InvoiceSuccessPage from './pages/InvoiceSuccessPage';
import InvoiceDetailPage from './pages/InvoiceDetailPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CustomerDetailPage from './pages/CustomerDetailPage';

// Platform Admin Pages
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminMfaPage from './pages/admin/AdminMfaPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminBusinessesPage from './pages/admin/AdminBusinessesPage';
import AdminBusinessDetailPage from './pages/admin/AdminBusinessDetailPage';
import AdminPlansPage from './pages/admin/AdminPlansPage';
import AdminSubscriptionsPage from './pages/admin/AdminSubscriptionsPage';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage';
import AdminCouponsPage from './pages/admin/AdminCouponsPage';
import AdminSupportPage from './pages/admin/AdminSupportPage';
import AdminSystemNotificationsPage from './pages/admin/AdminSystemNotificationsPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';
import AdminProfilePage from './pages/admin/AdminProfilePage';

const AppRoutes: React.FC = () => (
  <Routes>
    {/* Store Owner / General Public Auth Routes */}
    <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
    <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
    <Route path="/verify-email" element={<EmailVerificationPage />} />
    <Route path="/verify-phone" element={<MobileOtpVerificationPage />} />
    <Route path="/verify-mobile" element={<Navigate to="/verify-phone" replace />} />
    <Route path="/forgot-password" element={<PublicOnlyRoute><ForgotPasswordPage /></PublicOnlyRoute>} />
    <Route path="/reset-password" element={<PublicOnlyRoute><ResetPasswordPage /></PublicOnlyRoute>} />
    <Route path="/change-password" element={<ChangePasswordPage />} />
    <Route path="/business-onboarding" element={<Navigate to="/onboarding" replace />} />
    <Route path="/mfa-verification" element={<Navigate to="/admin/mfa" replace />} />
    <Route path="/support" element={<ContactSupportPage />} />
    <Route path="/contact-support" element={<Navigate to="/support" replace />} />

    {/* Business Onboarding Wizard (Owner only) */}
    <Route
      path="/onboarding"
      element={
        <RoleProtectedRoute allowedRole="business_owner">
          <OnboardingPage />
        </RoleProtectedRoute>
      }
    />

    {/* Platform Admin Public Login & MFA */}
    <Route path="/admin/login" element={<PublicOnlyRoute><AdminLoginPage /></PublicOnlyRoute>} />
    <Route path="/admin/mfa" element={<AdminMfaPage />} />

    {/* Platform Admin Protected Routes (Admin only) */}
    <Route
      path="/admin"
      element={
        <RoleProtectedRoute allowedRole="platform_admin">
          <AdminLayout />
        </RoleProtectedRoute>
      }
    >
      <Route index element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="dashboard" element={<AdminDashboardPage />} />
      <Route path="businesses" element={<AdminBusinessesPage />} />
      <Route path="businesses/:id" element={<AdminBusinessDetailPage />} />
      <Route path="plans" element={<AdminPlansPage />} />
      <Route path="plans/create" element={<Navigate to="/admin/plans" replace />} />
      <Route path="plans/:id/edit" element={<Navigate to="/admin/plans" replace />} />
      <Route path="subscriptions" element={<AdminSubscriptionsPage />} />
      <Route path="subscriptions/:id" element={<Navigate to="/admin/subscriptions" replace />} />
      <Route path="payments" element={<AdminPaymentsPage />} />
      <Route path="payments/:id" element={<Navigate to="/admin/payments" replace />} />
      <Route path="users/*" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="coupons" element={<AdminCouponsPage />} />
      <Route path="support" element={<AdminSupportPage />} />
      <Route path="system-notifications" element={<AdminSystemNotificationsPage />} />
      <Route path="notifications/*" element={<Navigate to="/admin/system-notifications" replace />} />
      <Route path="reports" element={<AdminReportsPage />} />
      <Route path="settings" element={<AdminSettingsPage />} />
      <Route path="profile" element={<AdminProfilePage />} />
    </Route>

    {/* Business Owner Interface (Owner only) */}
    <Route
      path="/"
      element={
        <RoleProtectedRoute allowedRole="business_owner">
          <OwnerLayout />
        </RoleProtectedRoute>
      }
    >
      <Route index element={<DashboardPage />} />
      <Route path="subscription" element={<SubscriptionPage />} />
      <Route path="subscription/plans" element={<SubscriptionPage />} />
      <Route path="subscription/required" element={<SubscriptionExpiredPage />} />
      <Route path="subscription/expired" element={<SubscriptionExpiredPage />} />
      <Route path="subscription/suspended" element={<SubscriptionSuspendedPage />} />
      <Route path="billing" element={<BillingPage />} />
      <Route path="billing/create" element={<CreateInvoicePage />} />
      <Route path="billing/preview" element={<InvoicePreviewPage />} />
      <Route path="billing/preview/:id" element={<InvoicePreviewPage />} />
      <Route path="billing/success" element={<InvoiceSuccessPage />} />
      <Route path="invoices" element={<InvoicesPage />} />
      <Route path="invoices/:id" element={<InvoiceDetailPage />} />
      <Route path="invoices/:id/preview" element={<InvoicePreviewPage />} />
      <Route path="quotations" element={<QuotationsPage />} />
      <Route path="products" element={<ProductsPage />} />
      <Route path="inventory" element={<InventoryPage />} />
      <Route path="inventory/:id" element={<ProductDetailPage />} />
      <Route path="customers" element={<CustomersPage />} />
      <Route path="customers/:id" element={<CustomerDetailPage />} />
      <Route path="suppliers" element={<SuppliersPage />} />
      <Route path="purchases" element={<PurchasesPage />} />
      <Route path="payments" element={<PaymentsPage />} />
      <Route path="expenses" element={<ExpensesPage />} />
      <Route path="banking" element={<BankingPage />} />
      <Route path="gst" element={<GSTPage />} />
      <Route path="reports" element={<ReportsPage />} />
      <Route path="staff" element={<StaffPage />} />
      <Route path="settings" element={<SettingsPage />} />
      <Route path="profile" element={<OwnerProfilePage />} />
      <Route path="notifications" element={<NotificationsPage />} />
    </Route>

    {/* Spec /business/* path aliases redirecting to canonical Business Owner routes */}
    <Route path="/business" element={<Navigate to="/" replace />} />
    <Route path="/business/dashboard" element={<Navigate to="/" replace />} />
    <Route path="/business/billing" element={<Navigate to="/billing" replace />} />
    <Route path="/business/invoices" element={<Navigate to="/invoices" replace />} />
    <Route path="/business/invoices/:id" element={<Navigate to="/invoices" replace />} />
    <Route path="/business/quotations" element={<Navigate to="/quotations" replace />} />
    <Route path="/business/products" element={<Navigate to="/products" replace />} />
    <Route path="/business/inventory" element={<Navigate to="/inventory" replace />} />
    <Route path="/business/customers" element={<Navigate to="/customers" replace />} />
    <Route path="/business/suppliers" element={<Navigate to="/suppliers" replace />} />
    <Route path="/business/purchases" element={<Navigate to="/purchases" replace />} />
    <Route path="/business/payments" element={<Navigate to="/payments" replace />} />
    <Route path="/business/expenses" element={<Navigate to="/expenses" replace />} />
    <Route path="/business/banking" element={<Navigate to="/banking" replace />} />
    <Route path="/business/gst" element={<Navigate to="/gst" replace />} />
    <Route path="/business/reports" element={<Navigate to="/reports" replace />} />
    <Route path="/business/staff" element={<Navigate to="/staff" replace />} />
    <Route path="/business/notifications" element={<Navigate to="/notifications" replace />} />
    <Route path="/business/subscription" element={<Navigate to="/subscription" replace />} />
    <Route path="/business/settings" element={<Navigate to="/settings" replace />} />
    <Route path="/business/profile" element={<Navigate to="/profile" replace />} />

    {/* Catch all */}
    <Route path="*" element={<CatchAllRedirect />} />
  </Routes>
);

const App: React.FC = () => (
  <AppProvider>
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  </AppProvider>
);

export default App;
