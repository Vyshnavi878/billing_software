import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';

// Layouts
import AppShell from './components/layout/AppShell';
import AdminLayout from './components/layout/AdminLayout';
import OwnerLayout from './components/layout/OwnerLayout';

// Existing & Business Owner Pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import OnboardingPage from './pages/OnboardingPage';
import ContactSupportPage from './pages/ContactSupportPage';
import DashboardPage from './pages/DashboardPage';
import SubscriptionPage from './pages/SubscriptionPage';
import SubscriptionExpiredPage from './pages/SubscriptionExpiredPage';
import SubscriptionSuspendedPage from './pages/SubscriptionSuspendedPage';
import BillingPage from './pages/BillingPage';
import InvoicesPage from './pages/InvoicesPage';
import InventoryPage from './pages/InventoryPage';
import CustomersPage from './pages/CustomersPage';
import PaymentsPage from './pages/PaymentsPage';
import ExpensesPage from './pages/ExpensesPage';
import GSTPage from './pages/GSTPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';
import NotificationsPage from './pages/NotificationsPage';

import CreateInvoicePage from './pages/CreateInvoicePage';
import InvoicePreviewPage from './pages/InvoicePreviewPage';
import InvoiceSuccessPage from './pages/InvoiceSuccessPage';
import InvoiceDetailPage from './pages/InvoiceDetailPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CustomerDetailPage from './pages/CustomerDetailPage';

// Platform Admin Pages
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminBusinessesPage from './pages/admin/AdminBusinessesPage';
import AdminBusinessDetailPage from './pages/admin/AdminBusinessDetailPage';
import AdminPlansPage from './pages/admin/AdminPlansPage';
import AdminSubscriptionsPage from './pages/admin/AdminSubscriptionsPage';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage';
import AdminCouponsPage from './pages/admin/AdminCouponsPage';
import AdminNotificationsPage from './pages/admin/AdminNotificationsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

// Standard Protected Route Guard (for Store Owner)
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useApp();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
};

// Store Owner Public Route Guard
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useApp();
  return isAuthenticated ? <Navigate to="/" replace /> : <>{children}</>;
};

// Platform Admin Protected Route Guard (Separate security scope)
const AdminProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdminAuthenticated } = useApp();
  return isAdminAuthenticated ? <>{children}</> : <Navigate to="/admin/login" replace />;
};

// Platform Admin Public Route Guard
const AdminPublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdminAuthenticated } = useApp();
  return isAdminAuthenticated ? <Navigate to="/admin/dashboard" replace /> : <>{children}</>;
};

const AppRoutes: React.FC = () => (
  <Routes>
    {/* Store Owner / General Public Auth Routes */}
    <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
    <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
    <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />
    <Route path="/reset-password" element={<PublicRoute><ResetPasswordPage /></PublicRoute>} />
    <Route path="/support" element={<ContactSupportPage />} />
    <Route path="/contact-support" element={<Navigate to="/support" replace />} />

    {/* Business Onboarding Wizard */}
    <Route path="/onboarding" element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} />

    {/* Platform Admin Public Login */}
    <Route path="/admin/login" element={<AdminPublicRoute><AdminLoginPage /></AdminPublicRoute>} />

    {/* Platform Admin Protected Routes (Separate Interface) */}
    <Route path="/admin" element={<AdminProtectedRoute><AdminLayout /></AdminProtectedRoute>}>
      <Route index element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="dashboard" element={<AdminDashboardPage />} />
      <Route path="businesses" element={<AdminBusinessesPage />} />
      <Route path="businesses/:id" element={<AdminBusinessDetailPage />} />
      <Route path="plans" element={<AdminPlansPage />} />
      <Route path="subscriptions" element={<AdminSubscriptionsPage />} />
      <Route path="payments" element={<AdminPaymentsPage />} />
      <Route path="coupons" element={<AdminCouponsPage />} />
      <Route path="notifications" element={<AdminNotificationsPage />} />
      <Route path="settings" element={<AdminSettingsPage />} />
    </Route>

    {/* Business Owner Interface (Default / Existing Screens Preserved) */}
    <Route path="/" element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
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
      <Route path="inventory" element={<InventoryPage />} />
      <Route path="inventory/:id" element={<ProductDetailPage />} />
      <Route path="customers" element={<CustomersPage />} />
      <Route path="customers/:id" element={<CustomerDetailPage />} />
      <Route path="payments" element={<PaymentsPage />} />
      <Route path="expenses" element={<ExpensesPage />} />
      <Route path="gst" element={<GSTPage />} />
      <Route path="reports" element={<ReportsPage />} />
      <Route path="settings" element={<SettingsPage />} />
      <Route path="notifications" element={<NotificationsPage />} />
    </Route>

    {/* Catch all */}
    <Route path="*" element={<Navigate to="/" replace />} />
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
