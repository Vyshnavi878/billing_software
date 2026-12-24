import React, { createContext, useContext, useState, useCallback } from 'react';
import type {
  Owner, Store, Invoice, Product, Customer, Payment, Expense,
  StockMovement, InvoiceSettings, PaymentMethodConfig, GSTSettings, Notification,
  UserRole, Tenant, TenantPlan, SubscriptionPlan, TenantSubscription, AuditLog, TenantStatus,
  AdminSubscriptionPayment, AdminCoupon, AdminNotification, AdminPlatformSettings,
  OwnerSubscriptionState, OwnerSubscriptionDetails,
} from '../types';
import {
  mockOwner, mockStore, mockInvoices, mockProducts, mockCustomers,
  mockPayments, mockExpenses, mockStockMovements, mockNotifications,
  mockTenants, mockSubscriptionPlans, mockTenantSubscriptions, mockAuditLogs,
  mockAdminSubscriptionPayments, mockAdminCoupons, mockAdminNotifications, mockAdminPlatformSettings,
} from '../data/mockData';
import type { DemoAccount } from '../data/demoAuthAccounts';
import { generateNextBusinessId } from '../utils/businessId';
import { generateNextTransactionId } from '../utils/transactionId';

export interface ToastNotification {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

export interface AdminRegisterBusinessInput {
  businessName: string;
  businessType: string;
  businessPhone: string;
  businessEmail?: string;
  city: string;
  address?: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  plan: TenantPlan;
  planId: string;
  planName: string;
  durationLabel: string;
  durationMonths: number;
  price: number;
  startDate: string;
  endDate: string;
  enableFreeTrial: boolean;
}

export interface AdminRegisterBusinessResult {
  success: boolean;
  error?: string;
  tenant?: Tenant;
  activationLink?: string;
}

interface AppContextType {
  // Multi-tenant & Role
  currentRole: UserRole;
  staffSubRole: 'owner' | 'cashier' | null;
  setRole: (role: UserRole) => void;
  completeDemoLogin: (account: DemoAccount) => void;
  tenants: Tenant[];
  currentTenant: Tenant;
  setCurrentTenant: (tenant: Tenant) => void;
  updateTenantStatus: (id: string, status: TenantStatus) => void;
  registerAdminBusiness: (input: AdminRegisterBusinessInput) => Promise<AdminRegisterBusinessResult>;
  subscriptionPlans: SubscriptionPlan[];
  addSubscriptionPlan: (plan: Omit<SubscriptionPlan, 'id'>) => void;
  updateSubscriptionPlan: (plan: SubscriptionPlan) => void;
  archiveSubscriptionPlan: (id: string) => void;
  tenantSubscriptions: TenantSubscription[];
  updateTenantSubscription: (id: string, patch: Partial<TenantSubscription>) => void;
  cancelTenantSubscription: (
    id: string,
    options: { mode: 'immediate' | 'period_end'; reason?: string }
  ) => void;
  auditLogs: AuditLog[];
  addAuditLog: (entry: Omit<AuditLog, 'id' | 'timestamp'>) => void;

  // Platform Admin specific
  isAdminAuthenticated: boolean;
  adminLogin: (email: string, password: string) => Promise<boolean>;
  adminLogout: () => void;
  adminSubscriptionPayments: AdminSubscriptionPayment[];
  adminCoupons: AdminCoupon[];
  addCoupon: (coupon: Omit<AdminCoupon, 'id' | 'usedCount'>) => void;
  updateCoupon: (coupon: AdminCoupon) => void;
  toggleCouponStatus: (id: string) => void;
  adminNotifications: AdminNotification[];
  unreadAdminNotificationsCount: number;
  markAdminNotificationRead: (id: string) => void;
  markAdminNotificationUnread: (id: string) => void;
  markAllAdminNotificationsRead: () => void;
  deleteAdminNotification: (id: string) => void;
  deleteAdminNotificationsBulk: (ids: string[]) => void;
  adminSettings: AdminPlatformSettings;
  updateAdminSettings: (data: Partial<AdminPlatformSettings>) => void;

  // Business Owner Subscription Access States
  ownerSubscription: OwnerSubscriptionDetails;
  setOwnerSubscriptionState: (state: OwnerSubscriptionState, customDays?: number) => void;
  setOwnerSubscriptionDetails: (details: Partial<OwnerSubscriptionDetails>) => void;
  setReadOnlyAllowed: (allowed: boolean) => void;
  renewOwnerSubscription: (planId?: string, cycle?: 'monthly' | 'yearly') => void;
  cancelOwnerSubscription: () => void;
  registerBusiness: (data: {
    businessName: string;
    ownerName: string;
    email: string;
    phone?: string;
    businessType?: string;
  }) => void;
  processMockPayment: (params: {
    planId: string;
    cycle: 'monthly' | 'yearly';
    simulateOutcome: 'success' | 'failure' | 'cancelled';
    paymentMethod?: 'upi' | 'card' | 'net_banking';
  }) => Promise<{ success: boolean; reference?: string; message?: string }>;

  owner: Owner;
  store: Store;
  isAuthenticated: boolean;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  invoices: Invoice[];
  products: Product[];
  customers: Customer[];
  payments: Payment[];
  expenses: Expense[];
  expenseCategories: string[];
  stockMovements: StockMovement[];
  invoiceSettings: InvoiceSettings;
  paymentMethods: PaymentMethodConfig[];
  gstSettings: GSTSettings;
  toast: ToastNotification | null;
  notifications: Notification[];
  unreadNotificationsCount: number;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  deleteNotification: (id: string) => void;
  clearAllNotifications: () => void;
  addPayment: (payment: Omit<Payment, 'id'>) => Payment;
  deletePayment: (id: string) => void;
  addExpense: (expense: Omit<Expense, 'id'>) => Expense;
  updateExpense: (expense: Expense) => void;
  deleteExpense: (id: string) => void;
  addExpenseCategory: (category: string) => void;
  updateStore: (data: Partial<Store>) => void;
  updateOwner: (data: Partial<Owner>) => void;
  updateInvoiceSettings: (data: Partial<InvoiceSettings>) => void;
  updatePaymentMethods: (methods: PaymentMethodConfig[]) => void;
  updateGstSettings: (data: Partial<GSTSettings>) => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  addInvoice: (invoice: Invoice) => void;
  updateInvoice: (invoice: Invoice) => void;
  getInvoice: (idOrNumber: string) => Invoice | undefined;
  recordPayment: (invoiceId: string, payment: { amount: number; method: any; date?: string; reference?: string; notes?: string }) => void;
  cancelInvoice: (invoiceId: string, reason: string) => void;
  createSalesReturn: (invoiceId: string, returnData: { items: any[]; refundMethod: any; reason: string }) => any;
  addProduct: (product: Omit<Product, 'id'>) => Product;
  updateProduct: (product: Product) => void;
  deleteProduct: (id: string) => void;
  adjustStock: (productId: string, adjustment: { type: 'increase' | 'decrease'; quantity: number; reason: string; notes?: string }) => void;
  addCustomer: (custData: Omit<Customer, 'id' | 'totalOrders' | 'totalSpent' | 'lastPurchase'>) => Customer;
  updateCustomer: (customer: Customer) => void;
  deleteCustomer: (id: string) => void;
  getCustomer: (id: string) => Customer | undefined;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  toggleSidebar: () => void;
  toggleMobileMenu: () => void;
  closeMobileMenu: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const DEMO_ADMIN_EMAILS = ['admin@billflow.demo', 'admin@billflow.in', 'superadmin@billflow.in'];

const isDemoAdminEmail = (email: string): boolean => {
  return DEMO_ADMIN_EMAILS.includes(email.trim().toLowerCase());
};

const getInitialAuthState = (): {
  isAuthenticated: boolean;
  isAdminAuthenticated: boolean;
  currentRole: UserRole;
} => {
  const savedRole = localStorage.getItem('billing_active_role') as UserRole | null;
  const savedOwnerAuth = localStorage.getItem('billing_auth') === 'true';
  const savedAdminAuth = localStorage.getItem('billing_admin_auth') === 'true';

  if (savedAdminAuth && (!savedOwnerAuth || savedRole === 'platform_admin')) {
    return {
      isAuthenticated: false,
      isAdminAuthenticated: true,
      currentRole: 'platform_admin',
    };
  }

  if (savedOwnerAuth) {
    return {
      isAuthenticated: true,
      isAdminAuthenticated: false,
      currentRole: 'business_owner',
    };
  }

  return {
    isAuthenticated: false,
    isAdminAuthenticated: false,
    currentRole: 'business_owner',
  };
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialAuth = getInitialAuthState();

  // Multi-tenant & Role state
  const [currentRole, setCurrentRoleState] = useState<UserRole>(initialAuth.currentRole);
  const [staffSubRole, setStaffSubRole] = useState<'owner' | 'cashier' | null>(() => {
    const saved = localStorage.getItem('billing_staff_subrole');
    return saved === 'cashier' || saved === 'owner' ? saved : null;
  });

  const [tenants, setTenants] = useState<Tenant[]>(mockTenants);
  const [currentTenant, setCurrentTenantState] = useState<Tenant>(() => mockTenants[0]);
  const [subscriptionPlans, setSubscriptionPlans] = useState<SubscriptionPlan[]>(mockSubscriptionPlans);
  const [tenantSubscriptions, setTenantSubscriptions] = useState<TenantSubscription[]>(mockTenantSubscriptions);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(mockAuditLogs);

  // Platform Admin Auth & States
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(initialAuth.isAdminAuthenticated);
  const [adminSubscriptionPayments, setAdminSubscriptionPayments] = useState<AdminSubscriptionPayment[]>(mockAdminSubscriptionPayments);
  const [adminCoupons, setAdminCoupons] = useState<AdminCoupon[]>(mockAdminCoupons);
  const [adminNotifications, setAdminNotifications] = useState<AdminNotification[]>(mockAdminNotifications);
  const [adminSettings, setAdminSettings] = useState<AdminPlatformSettings>(mockAdminPlatformSettings);

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(initialAuth.isAuthenticated);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [invoices, setInvoices] = useState<Invoice[]>(mockInvoices);
  const [products, setProducts] = useState<Product[]>(mockProducts);
  const [customers, setCustomers] = useState<Customer[]>(mockCustomers);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>(mockStockMovements);
  const [payments, setPayments] = useState<Payment[]>(mockPayments);
  const [expenses, setExpenses] = useState<Expense[]>(mockExpenses);
  const [expenseCategories, setExpenseCategories] = useState<string[]>([
    'Rent',
    'Salaries',
    'Electricity',
    'Transport',
    'Marketing',
    'Maintenance',
    'Stationery',
    'Internet',
    'Tea & Refreshments',
    'Other',
  ]);

  // Settings states
  const [store, setStore] = useState<Store>(mockStore);
  const [owner, setOwner] = useState<Owner>(mockOwner);
  const [invoiceSettings, setInvoiceSettings] = useState<InvoiceSettings>({
    prefix: 'INV-2026-',
    nextNumber: 90,
    showLogo: true,
    termsAndConditions: '1. Goods once sold will not be taken back or exchanged.\n2. Payment is due within 15 days from the date of invoice.\n3. All disputes are subject to local jurisdiction.',
    footerText: 'Thank you for choosing Kumar Enterprises!',
    accentColor: '#4f46e5',
  });
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodConfig[]>([
    { id: 'upi', name: 'UPI / QR', enabled: true, isDefault: true, details: 'kumar@icici' },
    { id: 'cash', name: 'Cash', enabled: true, isDefault: false, details: 'Counter Cash' },
    { id: 'card', name: 'Card Swipe', enabled: true, isDefault: false, details: 'POS Terminal' },
    { id: 'bank_transfer', name: 'Bank Transfer (NEFT/RTGS)', enabled: true, isDefault: false, details: 'ICICI Bank A/C: 002105001234, IFSC: ICIC0000021' },
    { id: 'other', name: 'Other', enabled: true, isDefault: false, details: 'Cheque / Draft' },
  ]);
  const [gstSettings, setGstSettings] = useState<GSTSettings>({
    gstin: '29AABCK1234L1Z5',
    businessState: 'Karnataka',
    stateCode: '29',
    defaultGstRate: 18,
    taxScheme: 'regular',
    enableRCM: false,
    eWayBillThreshold: 50000,
  });
  const [notifications, setNotifications] = useState<Notification[]>(mockNotifications);
  const [toast, setToast] = useState<ToastNotification | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' | 'warning' = 'success') => {
    const id = `toast-${Date.now()}`;
    setToast({ id, message, type });
    setTimeout(() => {
      setToast(prev => (prev?.id === id ? null : prev));
    }, 3000);
  }, []);

  // Centralized Days Remaining Calculation Helper
  const calculateDaysRemaining = (dateStr?: string): number => {
    if (!dateStr) return 0;
    const target = new Date(dateStr);
    const now = new Date();
    target.setHours(23, 59, 59, 999);
    now.setHours(0, 0, 0, 0);
    const diffTime = target.getTime() - now.getTime();
    return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  };

  // Business Owner Subscription State & Demo Access Restrictor
  const [ownerSubscription, setOwnerSubscription] = useState<OwnerSubscriptionDetails>(() => {
    const savedDetailsStr = localStorage.getItem('billing_mock_sub_details');
    if (savedDetailsStr) {
      try {
        const parsed = JSON.parse(savedDetailsStr) as OwnerSubscriptionDetails;
        const daysRem = calculateDaysRemaining(parsed.trialExpiryDate || parsed.expiryDate);
        let state = parsed.state;
        if (parsed.isTrial && !parsed.hasPaidSubscription && daysRem <= 0) {
          state = 'trial_expired';
        }
        return {
          ...parsed,
          state,
          trialDaysRemaining: daysRem,
        };
      } catch (e) {
        // Fall back to default
      }
    }

    const saved = localStorage.getItem('billing_mock_sub_state') as OwnerSubscriptionState | null;
    const validStates: OwnerSubscriptionState[] = [
      'active', 'trial', 'trial_expired', 'expiring_soon', 'grace_period', 'expired_restricted', 'cancelled', 'suspended'
    ];
    const state: OwnerSubscriptionState = saved && validStates.includes(saved) ? saved : 'active';
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const trialExp = new Date(now.getTime() + 8 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const activeExp = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    return {
      planId: 'plan-growth',
      planName: 'Growth Plan',
      state,
      billingCycle: 'monthly',
      amount: 2499,
      startDate: '2024-03-15',
      expiryDate: state === 'trial' ? trialExp : state === 'trial_expired' ? '2026-10-05' : state === 'expiring_soon' ? '2026-10-18' : state === 'grace_period' ? '2026-10-11' : state === 'expired_restricted' ? '2026-10-05' : activeExp,
      trialStartDate: '2026-10-01',
      trialExpiryDate: state === 'trial_expired' ? '2026-10-05' : trialExp,
      trialDaysRemaining: state === 'trial' ? 8 : 0,
      isTrial: state === 'trial' || state === 'trial_expired',
      hasPaidSubscription: state === 'active' || state === 'expiring_soon' || state === 'grace_period' || state === 'expired_restricted',
      gracePeriodDaysRemaining: 4,
      paidThroughDate: activeExp,
      suspensionReason: 'Payment authorization required / compliance verification pending',
      readOnlyAllowed: true,
    };
  });

  const setOwnerSubscriptionState = useCallback((state: OwnerSubscriptionState, customDays?: number) => {
    localStorage.setItem('billing_mock_sub_state', state);
    setOwnerSubscription(prev => {
      const now = new Date();
      const todayStr = now.toISOString().split('T')[0];
      let expiryDate = prev.expiryDate;
      let trialStartDate = prev.trialStartDate || todayStr;
      let trialExpiryDate = prev.trialExpiryDate || prev.expiryDate;
      let trialDaysRemaining = prev.trialDaysRemaining ?? 0;
      let gracePeriodDaysRemaining = prev.gracePeriodDaysRemaining;
      let paidThroughDate = prev.paidThroughDate;
      let isTrial = prev.isTrial;
      let hasPaidSubscription = prev.hasPaidSubscription;

      if (state === 'active') {
        expiryDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        paidThroughDate = expiryDate;
        hasPaidSubscription = true;
        isTrial = false;
        trialDaysRemaining = 0;
      } else if (state === 'trial') {
        const days = customDays !== undefined ? customDays : 8;
        trialDaysRemaining = days;
        isTrial = true;
        hasPaidSubscription = false;
        const tExp = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
        trialExpiryDate = tExp.toISOString().split('T')[0];
        expiryDate = trialExpiryDate;
      } else if (state === 'trial_expired') {
        trialDaysRemaining = 0;
        isTrial = true;
        hasPaidSubscription = false;
        const tExp = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);
        trialExpiryDate = tExp.toISOString().split('T')[0];
        expiryDate = trialExpiryDate;
      } else if (state === 'expiring_soon') {
        expiryDate = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        hasPaidSubscription = true;
        isTrial = false;
      } else if (state === 'grace_period') {
        gracePeriodDaysRemaining = 4;
        expiryDate = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        hasPaidSubscription = true;
        isTrial = false;
      } else if (state === 'expired_restricted') {
        expiryDate = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        hasPaidSubscription = true;
        isTrial = false;
      } else if (state === 'cancelled') {
        paidThroughDate = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      }

      const updated: OwnerSubscriptionDetails = {
        ...prev,
        state,
        expiryDate,
        trialStartDate,
        trialExpiryDate,
        trialDaysRemaining,
        isTrial,
        hasPaidSubscription,
        gracePeriodDaysRemaining,
        paidThroughDate,
      };
      localStorage.setItem('billing_mock_sub_details', JSON.stringify(updated));
      return updated;
    });
    showToast(`Subscription state changed to ${state.replace('_', ' ').toUpperCase()}`, 'info');
  }, [showToast]);

  const setOwnerSubscriptionDetails = useCallback((details: Partial<OwnerSubscriptionDetails>) => {
    setOwnerSubscription(prev => {
      const updated = { ...prev, ...details };
      localStorage.setItem('billing_mock_sub_details', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const setReadOnlyAllowed = useCallback((allowed: boolean) => {
    setOwnerSubscription(prev => {
      const updated = { ...prev, readOnlyAllowed: allowed };
      localStorage.setItem('billing_mock_sub_details', JSON.stringify(updated));
      return updated;
    });
    showToast(`Read-only records mode ${allowed ? 'enabled' : 'disabled'}`, 'info');
  }, [showToast]);

  const renewOwnerSubscription = useCallback((planId?: string, cycle?: 'monthly' | 'yearly') => {
    const targetPlan = subscriptionPlans.find(p => p.id === planId) || subscriptionPlans[1];
    const now = new Date();
    const paidThrough = new Date(now.getTime() + ((cycle || 'monthly') === 'yearly' ? 365 : 30) * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    let wasSuspended = false;

    setOwnerSubscription(prev => {
      // Payment success must never automatically unsuspend a manually suspended account
      if (prev.state === 'suspended') {
        wasSuspended = true;
        const updated: OwnerSubscriptionDetails = {
          ...prev,
          state: 'suspended',
          planId: targetPlan.id,
          planName: targetPlan.name,
          billingCycle: cycle || prev.billingCycle,
          amount: (cycle || prev.billingCycle) === 'yearly' ? targetPlan.priceYearly : targetPlan.priceMonthly,
          expiryDate: paidThrough,
          paidThroughDate: paidThrough,
          isTrial: false,
          hasPaidSubscription: true,
          trialDaysRemaining: 0,
        };
        localStorage.setItem('billing_mock_sub_state', 'suspended');
        localStorage.setItem('billing_mock_sub_details', JSON.stringify(updated));
        return updated;
      }

      const updated: OwnerSubscriptionDetails = {
        ...prev,
        state: 'active',
        planId: targetPlan.id,
        planName: targetPlan.name,
        billingCycle: cycle || prev.billingCycle,
        amount: (cycle || prev.billingCycle) === 'yearly' ? targetPlan.priceYearly : targetPlan.priceMonthly,
        expiryDate: paidThrough,
        paidThroughDate: paidThrough,
        isTrial: false,
        hasPaidSubscription: true,
        trialDaysRemaining: 0,
      };
      localStorage.setItem('billing_mock_sub_state', 'active');
      localStorage.setItem('billing_mock_sub_details', JSON.stringify(updated));
      return updated;
    });
    if (wasSuspended) {
      showToast('Payment recorded, but your account remains manually suspended. Contact support to restore access.', 'warning');
    } else {
      showToast('Subscription renewed successfully! All features active.', 'success');
    }
  }, [subscriptionPlans, showToast]);

  const cancelOwnerSubscription = useCallback(() => {
    setOwnerSubscription(prev => {
      const updated: OwnerSubscriptionDetails = {
        ...prev,
        state: 'cancelled',
        paidThroughDate: prev.paidThroughDate || '2026-11-15',
      };
      localStorage.setItem('billing_mock_sub_state', 'cancelled');
      localStorage.setItem('billing_mock_sub_details', JSON.stringify(updated));
      return updated;
    });
    showToast('Subscription cancelled. Active until paid-through date.', 'info');
  }, [showToast]);

  // Register Business with 14-day Free Trial
  const registerBusiness = useCallback((data: {
    businessName: string;
    ownerName: string;
    email: string;
    phone?: string;
    businessType?: string;
  }) => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const trialExpiry = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    const trialExpiryStr = trialExpiry.toISOString().split('T')[0];

    const newSub: OwnerSubscriptionDetails = {
      planId: 'plan-trial',
      planName: '14-Day Free Trial',
      state: 'trial',
      billingCycle: 'monthly',
      amount: 0,
      startDate: todayStr,
      expiryDate: trialExpiryStr,
      trialStartDate: todayStr,
      trialExpiryDate: trialExpiryStr,
      trialDaysRemaining: 14,
      isTrial: true,
      hasPaidSubscription: false,
      paidThroughDate: trialExpiryStr,
      readOnlyAllowed: true,
    };

    setOwnerSubscription(newSub);
    localStorage.setItem('billing_mock_sub_state', 'trial');
    localStorage.setItem('billing_mock_sub_details', JSON.stringify(newSub));
    localStorage.setItem('billing_business_registered', 'true');
    localStorage.setItem('billing_auth', 'true');
    localStorage.setItem('billing_admin_auth', 'false');
    localStorage.setItem('billing_active_role', 'business_owner');
    setIsAuthenticated(true);
    setIsAdminAuthenticated(false);
    setCurrentRoleState('business_owner');

    setOwner(prev => ({
      ...prev,
      name: data.ownerName,
      email: data.email,
      phone: data.phone || prev.phone,
    }));

    setStore(prev => ({
      ...prev,
      name: data.businessName,
    }));

    const newTenantId = generateNextBusinessId(tenants.map(t => t.id));
    const newTenant: Tenant = {
      id: newTenantId,
      name: data.businessName,
      slug: data.businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      domain: `${data.businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.billflow.in`,
      plan: 'growth',
      status: 'trial',
      ownerName: data.ownerName,
      ownerEmail: data.email,
      ownerPhone: data.phone || '+91 98765 00000',
      mrr: 2499,
      currency: 'INR',
      customerCount: 0,
      invoiceCount: 0,
      createdAt: todayStr,
      renewalDate: trialExpiryStr,
      trialStartDate: todayStr,
      trialExpiryDate: trialExpiryStr,
      trialDaysRemaining: 14,
      paymentStatus: 'trial',
      location: 'Bengaluru, Karnataka',
    };

    setTenants(prev => [newTenant, ...prev.filter(t => t.id !== newTenantId)]);
    setCurrentTenantState(newTenant);
    showToast('14-Day Free Trial assigned automatically! No payment required.', 'success');
  }, [tenants, showToast]);

  // Process Mock Checkout Payment (Success, Failure, Cancelled)
  const processMockPayment = useCallback(async (params: {
    planId: string;
    cycle: 'monthly' | 'yearly';
    simulateOutcome: 'success' | 'failure' | 'cancelled';
    paymentMethod?: 'upi' | 'card' | 'net_banking';
  }): Promise<{ success: boolean; reference?: string; message?: string }> => {
    const targetPlan = subscriptionPlans.find(p => p.id === params.planId) || subscriptionPlans[1];
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const ref = `SUB-PAY-${Math.floor(100000 + Math.random() * 900000)}`;
    const finalPrice = params.cycle === 'yearly' ? targetPlan.priceYearly : targetPlan.priceMonthly;

    if (params.simulateOutcome === 'success') {
      const renewalDays = params.cycle === 'yearly' ? 365 : 30;
      const paidThrough = new Date(now.getTime() + renewalDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      const updatedSub: OwnerSubscriptionDetails = {
        ...ownerSubscription,
        planId: targetPlan.id,
        planName: targetPlan.name,
        state: 'active',
        billingCycle: params.cycle,
        amount: finalPrice,
        startDate: todayStr,
        expiryDate: paidThrough,
        paidThroughDate: paidThrough,
        isTrial: false,
        hasPaidSubscription: true,
        trialDaysRemaining: 0,
      };

      setOwnerSubscription(updatedSub);
      localStorage.setItem('billing_mock_sub_state', 'active');
      localStorage.setItem('billing_mock_sub_details', JSON.stringify(updatedSub));

      const newPayment: AdminSubscriptionPayment = {
        id: generateNextTransactionId(adminSubscriptionPayments.map(p => p.id)),
        reference: ref,
        tenantId: currentTenant.id,
        tenantName: currentTenant.name,
        planId: targetPlan.id,
        planName: targetPlan.name,
        amount: finalPrice,
        date: todayStr,
        method: params.paymentMethod || 'upi',
        status: 'succeeded',
        billingCycle: params.cycle,
      };

      setAdminSubscriptionPayments(prev => [newPayment, ...prev]);

      setAdminNotifications(prev => [
        {
          id: `an-${Date.now()}`,
          type: 'system',
          title: 'Payment Received',
          message: `Received ₹${finalPrice.toLocaleString('en-IN')} from ${currentTenant.name} for ${targetPlan.name}.`,
          timestamp: 'Just now',
          read: false,
          severity: 'success',
          actionLink: '/admin/payments',
          targetBusiness: currentTenant.name,
        },
        ...prev,
      ]);

      setTenants(prev => prev.map(t => t.id === currentTenant.id ? {
        ...t,
        status: 'active',
        plan: (targetPlan.id.replace('plan-', '') as any) || 'growth',
        paymentStatus: 'paid',
        renewalDate: paidThrough,
        trialDaysRemaining: 0,
      } : t));

      showToast(`Subscription activated: ${targetPlan.name} plan is now active!`, 'success');
      return { success: true, reference: ref, message: 'Subscription successfully activated.' };
    } else if (params.simulateOutcome === 'failure') {
      const failedPayment: AdminSubscriptionPayment = {
        id: generateNextTransactionId(adminSubscriptionPayments.map(p => p.id)),
        reference: ref,
        tenantId: currentTenant.id,
        tenantName: currentTenant.name,
        planId: targetPlan.id,
        planName: targetPlan.name,
        amount: finalPrice,
        date: todayStr,
        method: params.paymentMethod || 'card',
        status: 'failed',
        billingCycle: params.cycle,
        failureReason: 'Sandbox payment declined by issuer: insufficient authorization',
      };

      setAdminSubscriptionPayments(prev => [failedPayment, ...prev]);
      setAdminNotifications(prev => [
        {
          id: `an-${Date.now()}`,
          type: 'payment_failed',
          title: 'Recurring Payment Failed',
          message: `Payment of ₹${finalPrice.toLocaleString('en-IN')} for ${currentTenant.name} failed.`,
          timestamp: 'Just now',
          read: false,
          severity: 'error',
          actionLink: '/admin/payments',
          targetBusiness: currentTenant.name,
        },
        ...prev,
      ]);
      showToast('Payment declined: Simulated payment failure. Subscription was not activated.', 'error');
      return {
        success: false,
        reference: ref,
        message: 'Transaction declined in payment simulator. Subscription was not activated.',
      };
    } else {
      showToast('Payment cancelled by user. Subscription remains unactivated.', 'info');
      return {
        success: false,
        reference: ref,
        message: 'Payment was cancelled. Subscription remains unactivated.',
      };
    }
  }, [subscriptionPlans, ownerSubscription, currentTenant, adminSubscriptionPayments, showToast]);

  const setRole = useCallback((newRole: UserRole) => {
    setCurrentRoleState(newRole);
    localStorage.setItem('billing_active_role', newRole);
    const roleLabels: Record<UserRole, string> = {
      platform_admin: 'Platform Admin',
      business_owner: 'Business Owner',
    };
    showToast(`Switched active view to ${roleLabels[newRole]}`, 'info');
  }, [showToast]);

  const setCurrentTenant = useCallback((t: Tenant) => {
    setCurrentTenantState(t);
    setStore(prev => ({
      ...prev,
      id: t.id,
      name: t.name,
      gstin: t.gstin || prev.gstin,
    }));
    showToast(`Switched active tenant to ${t.name}`, 'info');
  }, [showToast]);

  const updateTenantStatus = useCallback((id: string, status: TenantStatus) => {
    const target = tenants.find(t => t.id === id);
    setTenants(prev => prev.map(t => (t.id === id ? { ...t, status } : t)));
    if (status === 'suspended' && target) {
      setAdminNotifications(prev => [
        {
          id: `an-${Date.now()}`,
          type: 'system',
          title: 'Account Suspended',
          message: `${target.name} has been suspended by Admin.`,
          timestamp: 'Just now',
          read: false,
          severity: 'warning',
          actionLink: `/admin/businesses/${id}`,
          targetBusiness: target.name,
        },
        ...prev,
      ]);
    }
    showToast(`Tenant status updated to ${status}`);
  }, [tenants, showToast]);

  const registerAdminBusiness = useCallback(async (
    input: AdminRegisterBusinessInput
  ): Promise<AdminRegisterBusinessResult> => {
    await new Promise(resolve => setTimeout(resolve, 600));

    const cleanBusinessName = input.businessName.trim();
    const cleanOwnerEmail = input.ownerEmail.trim().toLowerCase();

    const duplicateBusiness = tenants.some(
      t => t.name.trim().toLowerCase() === cleanBusinessName.toLowerCase()
    );
    if (duplicateBusiness) {
      return {
        success: false,
        error: `A business named "${cleanBusinessName}" is already registered.`,
      };
    }

    const duplicateOwner = tenants.some(
      t => t.ownerEmail.trim().toLowerCase() === cleanOwnerEmail
    );
    if (duplicateOwner) {
      return {
        success: false,
        error: `An owner account with email "${input.ownerEmail.trim()}" already exists.`,
      };
    }

    const now = new Date();
    const todayStr = input.startDate || now.toISOString().split('T')[0];
    const expiryDate =
      input.endDate ||
      (input.enableFreeTrial
        ? new Date(now.getTime() + 14 * 86400000).toISOString().split('T')[0]
        : (() => {
            const d = new Date(todayStr + 'T00:00:00');
            d.setMonth(d.getMonth() + (input.durationMonths || 1));
            return d.toISOString().split('T')[0];
          })());
    const slug = cleanBusinessName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'store';
    const tenantId = generateNextBusinessId(tenants.map(t => t.id));
    const resolvedPlanName = input.enableFreeTrial ? '14-Day Free Trial' : input.planName;
    const resolvedDurationLabel = input.enableFreeTrial ? '14 Days' : input.durationLabel;
    const resolvedPrice = input.enableFreeTrial ? 0 : input.price;
    const mrr = input.enableFreeTrial
      ? 0
      : Math.round(input.price / Math.max(1, input.durationMonths || 1));
    const billingInterval: 'monthly' | 'yearly' =
      !input.enableFreeTrial && (input.durationMonths || 1) >= 12 ? 'yearly' : 'monthly';

    const newTenant: Tenant = {
      id: tenantId,
      name: cleanBusinessName,
      slug,
      domain: `${slug}.billflow.in`,
      plan: input.plan,
      status: input.enableFreeTrial ? 'trial' : 'active',
      ownerName: input.ownerName.trim(),
      ownerEmail: input.ownerEmail.trim(),
      ownerPhone: input.ownerPhone.trim(),
      mrr,
      currency: 'INR',
      customerCount: 0,
      invoiceCount: 0,
      createdAt: todayStr,
      renewalDate: expiryDate,
      trialStartDate: input.enableFreeTrial ? todayStr : undefined,
      trialExpiryDate: input.enableFreeTrial ? expiryDate : undefined,
      trialDaysRemaining: input.enableFreeTrial ? 14 : 0,
      paymentStatus: input.enableFreeTrial ? 'trial' : 'paid',
      location: input.city.trim(),
    };

    const newSubscription: TenantSubscription = {
      id: `sub-${Date.now()}`,
      tenantId,
      tenantName: cleanBusinessName,
      planId: input.enableFreeTrial ? 'plan-trial' : input.planId,
      planName: input.enableFreeTrial
        ? '14-Day Free Trial'
        : `${resolvedPlanName} (${resolvedDurationLabel})`,
      amount: resolvedPrice,
      interval: billingInterval,
      durationLabel: resolvedDurationLabel,
      durationMonths: input.enableFreeTrial ? 0 : input.durationMonths,
      status: input.enableFreeTrial ? 'trial' : 'active',
      startDate: todayStr,
      renewalDate: expiryDate,
      expiryDate,
      autoRenew: !input.enableFreeTrial,
    };

    const token =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now()}${Math.random().toString(36).slice(2, 12)}`;
    const activationLink = `${window.location.origin}/reset-password?invite=${token}`;

    setTenants(prev => [newTenant, ...prev]);
    setTenantSubscriptions(prev => [newSubscription, ...prev]);
    setAdminNotifications(prev => [
      {
        id: `an-${Date.now()}`,
        type: 'new_business',
        title: 'New Business Registered',
        message: input.enableFreeTrial
          ? `${cleanBusinessName} registered with a 14-Day Free Trial.`
          : `${cleanBusinessName} registered on ${resolvedPlanName} (${resolvedDurationLabel}).`,
        timestamp: 'Just now',
        read: false,
        severity: 'info',
        actionLink: `/admin/businesses/${tenantId}`,
        targetBusiness: cleanBusinessName,
      },
      ...prev,
    ]);
    setAuditLogs(prev => [
      {
        id: `audit-${Date.now()}`,
        tenantId,
        tenantName: cleanBusinessName,
        actor: 'Super Admin',
        role: 'platform_admin',
        action: 'Business Registered',
        details: input.enableFreeTrial
          ? `Registered ${cleanBusinessName} (${input.businessType}) with 14-Day Free Trial (${todayStr} to ${expiryDate}). Owner invite link generated.`
          : `Registered ${cleanBusinessName} (${input.businessType}) on ${resolvedPlanName} – ${resolvedDurationLabel} – ₹${resolvedPrice.toLocaleString('en-IN')} (${todayStr} to ${expiryDate}). Owner invite link generated.`,
        ipAddress: '10.0.0.1',
        timestamp: now.toISOString().replace('T', ' ').slice(0, 19),
        status: 'success',
      },
      ...prev,
    ]);

    showToast(
      `Business "${cleanBusinessName}" registered! Owner activation invite generated.`,
      'success'
    );

    return { success: true, tenant: newTenant, activationLink };
  }, [tenants, showToast]);

  const addAuditLog = useCallback((entry: Omit<AuditLog, 'id' | 'timestamp'>) => {
    const newLog: AuditLog = {
      ...entry,
      id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };
    setAuditLogs(prev => [newLog, ...prev]);
  }, []);

  const updateTenantSubscription = useCallback((id: string, patch: Partial<TenantSubscription>) => {
    setTenantSubscriptions(prev => prev.map(s => (s.id === id ? { ...s, ...patch } : s)));
  }, []);

  const cancelTenantSubscription = useCallback((
    id: string,
    options: { mode: 'immediate' | 'period_end'; reason?: string }
  ) => {
    const target = tenantSubscriptions.find(s => s.id === id);
    if (!target) return;

    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayIso = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    const cleanReason = options.reason?.trim() || undefined;
    const periodEndDate = target.expiryDate || target.renewalDate;

    setTenantSubscriptions(prev =>
      prev.map(s => {
        if (s.id !== id) return s;
        return {
          ...s,
          autoRenew: false,
          cancellationMode: options.mode,
          cancelledAt: todayIso,
          cancellationReason: cleanReason,
          status: options.mode === 'immediate' ? 'cancelled' : s.status,
        };
      })
    );

    if (options.mode === 'immediate') {
      setTenants(prev =>
        prev.map(t => (t.id === target.tenantId ? { ...t, status: 'cancelled' } : t))
      );
    }

    if (currentTenant.id === target.tenantId) {
      setOwnerSubscription(prev => {
        const updated: OwnerSubscriptionDetails = {
          ...prev,
          state: 'cancelled',
          paidThroughDate: options.mode === 'immediate' ? yesterdayIso : (periodEndDate || prev.paidThroughDate),
          expiryDate: options.mode === 'immediate' ? yesterdayIso : (periodEndDate || prev.expiryDate),
        };
        localStorage.setItem('billing_mock_sub_state', 'cancelled');
        localStorage.setItem('billing_mock_sub_details', JSON.stringify(updated));
        return updated;
      });
    }

    addAuditLog({
      tenantId: target.tenantId,
      tenantName: target.tenantName,
      actor: 'Super Admin',
      role: 'platform_admin',
      action:
        options.mode === 'immediate'
          ? 'Subscription Cancelled Immediately'
          : 'Subscription Cancelled at Period End',
      details:
        options.mode === 'immediate'
          ? `Cancelled ${target.planName} immediately on ${todayIso}.${cleanReason ? ` Reason: ${cleanReason}` : ''}`
          : `Scheduled cancellation of ${target.planName} at end of paid period (${periodEndDate}).${cleanReason ? ` Reason: ${cleanReason}` : ''}`,
      ipAddress: '10.0.0.1',
      status: 'warning',
    });

    setAdminNotifications(prev => [
      {
        id: `an-${Date.now()}`,
        type: 'subscription_cancelled',
        title: 'Subscription Cancelled',
        message:
          options.mode === 'immediate'
            ? `${target.tenantName} subscription was cancelled immediately.`
            : `${target.tenantName} scheduled to cancel on ${periodEndDate}.`,
        timestamp: 'Just now',
        read: false,
        severity: 'warning',
        actionLink: '/admin/subscriptions',
        targetBusiness: target.tenantName,
      },
      ...prev,
    ]);

    showToast(
      options.mode === 'immediate'
        ? `${target.tenantName} subscription cancelled immediately.`
        : `${target.tenantName} will stay active until ${periodEndDate}, then cancel.`,
      'info'
    );
  }, [tenantSubscriptions, currentTenant.id, addAuditLog, showToast]);

  // Platform Admin Handlers
  const adminLogin = useCallback(async (email: string, password: string): Promise<boolean> => {
    await new Promise(r => setTimeout(r, 600));
    if (isDemoAdminEmail(email) && password.length >= 5) {
      localStorage.setItem('billing_admin_auth', 'true');
      localStorage.setItem('billing_auth', 'false');
      localStorage.setItem('billing_active_role', 'platform_admin');
      setIsAdminAuthenticated(true);
      setIsAuthenticated(false);
      setCurrentRoleState('platform_admin');
      setMobileMenuOpen(false);
      return true;
    }
    return false;
  }, []);

  const adminLogout = useCallback(() => {
    localStorage.setItem('billing_admin_auth', 'false');
    localStorage.setItem('billing_auth', 'false');
    localStorage.removeItem('billing_active_role');
    localStorage.removeItem('billing_staff_subrole');
    sessionStorage.removeItem('billing_pending_admin_mfa');
    setIsAdminAuthenticated(false);
    setIsAuthenticated(false);
    setCurrentRoleState('business_owner');
    setStaffSubRole(null);
    setMobileMenuOpen(false);
  }, []);

  const addSubscriptionPlan = useCallback((newPlanData: Omit<SubscriptionPlan, 'id'>) => {
    const plan: SubscriptionPlan = {
      ...newPlanData,
      id: `plan-${Date.now()}`,
      status: 'active',
    };
    setSubscriptionPlans(prev => [...prev, plan]);
    showToast(`Plan "${plan.name}" created successfully`);
  }, [showToast]);

  const updateSubscriptionPlan = useCallback((updated: SubscriptionPlan) => {
    setSubscriptionPlans(prev => prev.map(p => (p.id === updated.id ? updated : p)));
    showToast(`Plan "${updated.name}" updated`);
  }, [showToast]);

  const archiveSubscriptionPlan = useCallback((id: string) => {
    setSubscriptionPlans(prev =>
      prev.map(p => (p.id === id ? { ...p, status: 'archived' } : p))
    );
    showToast('Subscription plan archived');
  }, [showToast]);

  const addCoupon = useCallback((couponData: Omit<AdminCoupon, 'id' | 'usedCount'>) => {
    const newCoupon: AdminCoupon = {
      ...couponData,
      id: `cp-${Date.now()}`,
      usedCount: 0,
      status: couponData.status || 'active',
    };
    setAdminCoupons(prev => [newCoupon, ...prev]);
    showToast(`Coupon "${newCoupon.code}" created`, 'success');
  }, [showToast]);

  const updateCoupon = useCallback((updated: AdminCoupon) => {
    setAdminCoupons(prev => prev.map(c => (c.id === updated.id ? updated : c)));
    showToast(`Coupon "${updated.code}" updated`, 'success');
  }, [showToast]);

  const toggleCouponStatus = useCallback((id: string) => {
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const target = adminCoupons.find(c => c.id === id);
    if (!target) return;

    if (target.status !== 'active') {
      if (target.validUntil && target.validUntil < todayIso) {
        showToast('Expired coupons cannot be reactivated. Extend the validity date first.', 'error');
        return;
      }
      if (target.usageLimit !== null && target.usedCount >= target.usageLimit) {
        showToast('Exhausted coupons cannot be reactivated. Increase the usage limit first.', 'error');
        return;
      }
    }

    const next = target.status === 'active' ? 'inactive' : 'active';
    setAdminCoupons(prev => prev.map(c => (c.id === id ? { ...c, status: next } : c)));
    showToast(`Coupon "${target.code}" marked as ${next}.`, 'info');
  }, [adminCoupons, showToast]);

  const unreadAdminNotificationsCount = adminNotifications.filter(n => !n.read).length;

  const markAdminNotificationRead = useCallback((id: string) => {
    setAdminNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAdminNotificationUnread = useCallback((id: string) => {
    setAdminNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: false } : n)));
  }, []);

  const markAllAdminNotificationsRead = useCallback(() => {
    setAdminNotifications(prev => prev.map(n => ({ ...n, read: true })));
    showToast('All system notifications marked as read', 'info');
  }, [showToast]);

  const deleteAdminNotification = useCallback((id: string) => {
    setAdminNotifications(prev => prev.filter(n => n.id !== id));
    showToast('Notification deleted');
  }, [showToast]);

  const deleteAdminNotificationsBulk = useCallback((ids: string[]) => {
    if (!ids.length) return;
    const idSet = new Set(ids);
    setAdminNotifications(prev => prev.filter(n => !idSet.has(n.id)));
    showToast(
      `Deleted ${ids.length} ${ids.length === 1 ? 'notification' : 'notifications'}.`,
      'info'
    );
  }, [showToast]);

  const updateAdminSettings = useCallback((data: Partial<AdminPlatformSettings>) => {
    setAdminSettings(prev => ({ ...prev, ...data }));
    showToast('Platform settings saved');
  }, [showToast]);

  const unreadNotificationsCount = notifications.filter(n => !n.read).length;

  const markNotificationAsRead = useCallback((id: string) => {
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsAsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    showToast('All notifications marked as read', 'info');
  }, [showToast]);

  const deleteNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
    showToast('Notification deleted', 'info');
  }, [showToast]);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
    showToast('All notifications cleared', 'info');
  }, [showToast]);

  const updateStore = useCallback((data: Partial<Store>) => {
    setStore(prev => ({ ...prev, ...data }));
    showToast('Business profile updated successfully');
  }, [showToast]);

  const updateOwner = useCallback((data: Partial<Owner>) => {
    setOwner(prev => ({ ...prev, ...data }));
    showToast('Account details saved');
  }, [showToast]);

  const updateInvoiceSettings = useCallback((data: Partial<InvoiceSettings>) => {
    setInvoiceSettings(prev => ({ ...prev, ...data }));
    showToast('Invoice preferences updated');
  }, [showToast]);

  const updatePaymentMethods = useCallback((methods: PaymentMethodConfig[]) => {
    setPaymentMethods(methods);
    showToast('Payment methods updated');
  }, [showToast]);

  const updateGstSettings = useCallback((data: Partial<GSTSettings>) => {
    setGstSettings(prev => ({ ...prev, ...data }));
    showToast('GST configuration saved');
  }, [showToast]);

  const addProduct = useCallback((prodData: Omit<Product, 'id'>) => {
    const stock = Number(prodData.stock) || 0;
    const minStock = Number(prodData.minStock) || 5;
    const status: Product['status'] = stock === 0 ? 'out_of_stock' : stock <= minStock ? 'low_stock' : 'in_stock';
    const newProduct: Product = {
      ...prodData,
      id: `p-${Date.now()}`,
      stock,
      minStock,
      status,
    };
    setProducts(prev => [newProduct, ...prev]);

    if (stock > 0) {
      setStockMovements(prev => [
        {
          id: `sm-${Date.now()}`,
          productId: newProduct.id,
          productName: newProduct.name,
          type: 'initial',
          quantity: stock,
          previousStock: 0,
          newStock: stock,
          date: new Date().toISOString().slice(0, 10),
          reason: 'Initial opening stock entered',
        },
        ...prev,
      ]);
    }
    return newProduct;
  }, []);

  const updateProduct = useCallback((updated: Product) => {
    const stock = Number(updated.stock) || 0;
    const minStock = Number(updated.minStock) || 5;
    const status: Product['status'] = stock === 0 ? 'out_of_stock' : stock <= minStock ? 'low_stock' : 'in_stock';
    setProducts(prev => prev.map(p => (p.id === updated.id ? { ...updated, stock, minStock, status } : p)));
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
  }, []);

  const adjustStock = useCallback((productId: string, adjustment: { type: 'increase' | 'decrease'; quantity: number; reason: string; notes?: string }) => {
    let affectedProduct: Product | undefined;
    setProducts(prev => prev.map(p => {
      if (p.id !== productId) return p;
      affectedProduct = p;
      const change = Number(adjustment.quantity) || 0;
      const newStock = adjustment.type === 'increase' ? p.stock + change : Math.max(0, p.stock - change);
      const status: Product['status'] = newStock === 0 ? 'out_of_stock' : newStock <= p.minStock ? 'low_stock' : 'in_stock';
      return {
        ...p,
        stock: newStock,
        status,
      };
    }));

    if (affectedProduct) {
      const prod = affectedProduct as Product;
      const change = Number(adjustment.quantity) || 0;
      const newStock = adjustment.type === 'increase' ? prod.stock + change : Math.max(0, prod.stock - change);
      setStockMovements(prev => [
        {
          id: `sm-${Date.now()}`,
          productId,
          productName: prod.name,
          type: adjustment.type,
          quantity: change,
          previousStock: prod.stock,
          newStock,
          date: new Date().toISOString().slice(0, 10),
          reason: adjustment.reason,
          notes: adjustment.notes,
        },
        ...prev,
      ]);
    }
  }, []);

  const addCustomer = useCallback((custData: Omit<Customer, 'id' | 'totalOrders' | 'totalSpent' | 'lastPurchase'>) => {
    const newCust: Customer = {
      ...custData,
      id: `c-${Date.now()}`,
      totalOrders: 0,
      totalSpent: 0,
      lastPurchase: new Date().toISOString().slice(0, 10),
      status: custData.status || 'active',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setCustomers(prev => [newCust, ...prev]);
    showToast(`Customer "${newCust.name}" added successfully`);
    return newCust;
  }, [showToast]);

  const updateCustomer = useCallback((updated: Customer) => {
    setCustomers(prev => prev.map(c => (c.id === updated.id ? updated : c)));
    showToast(`Customer "${updated.name}" updated`);
  }, [showToast]);

  const deleteCustomer = useCallback((id: string) => {
    setCustomers(prev => prev.filter(c => c.id !== id));
    showToast('Customer record removed');
  }, [showToast]);

  const getCustomer = useCallback((id: string) => {
    return customers.find(c => c.id === id);
  }, [customers]);

  const addPayment = useCallback((paymentData: Omit<Payment, 'id'>) => {
    const newPay: Payment = {
      ...paymentData,
      id: `pay-${Date.now()}`,
    };
    setPayments(prev => [newPay, ...prev]);

    // Update target invoice if provided
    setInvoices(prev => prev.map(inv => {
      if (inv.id !== paymentData.invoiceId && inv.invoiceNumber !== paymentData.invoiceNumber) return inv;
      const newPaid = inv.paid + paymentData.amount;
      const newBalance = Math.max(0, inv.total - newPaid);
      const newStatus = newBalance === 0 ? 'paid' : 'partial';
      const record = {
        id: `pr-${Date.now()}`,
        amount: paymentData.amount,
        method: paymentData.method as any,
        date: paymentData.date,
        reference: paymentData.reference,
        notes: paymentData.notes,
      };
      return {
        ...inv,
        paid: newPaid,
        balance: newBalance,
        status: newStatus,
        paymentRecords: [record, ...(inv.paymentRecords || [])],
      };
    }));

    showToast(`Payment of ₹${paymentData.amount.toLocaleString('en-IN')} recorded`);
    return newPay;
  }, [showToast]);

  const deletePayment = useCallback((id: string) => {
    setPayments(prev => prev.filter(p => p.id !== id));
    showToast('Payment transaction removed');
  }, [showToast]);

  const addExpense = useCallback((expData: Omit<Expense, 'id'>) => {
    const newExp: Expense = {
      ...expData,
      id: `exp-${Date.now()}`,
      status: expData.status || 'recorded',
    };
    setExpenses(prev => [newExp, ...prev]);
    showToast(`Expense "${newExp.title}" added`);
    return newExp;
  }, [showToast]);

  const updateExpense = useCallback((updated: Expense) => {
    setExpenses(prev => prev.map(e => (e.id === updated.id ? updated : e)));
    showToast(`Expense "${updated.title}" updated`);
  }, [showToast]);

  const deleteExpense = useCallback((id: string) => {
    setExpenses(prev => prev.filter(e => e.id !== id));
    showToast('Expense record deleted');
  }, [showToast]);

  const addExpenseCategory = useCallback((cat: string) => {
    if (!cat.trim()) return;
    setExpenseCategories(prev => (prev.includes(cat.trim()) ? prev : [...prev, cat.trim()]));
    showToast(`Category "${cat.trim()}" added`);
  }, [showToast]);

  const addInvoice = useCallback((newInv: Invoice) => {
    setInvoices(prev => [newInv, ...prev.filter(i => i.id !== newInv.id && i.invoiceNumber !== newInv.invoiceNumber)]);
  }, []);

  const updateInvoice = useCallback((updated: Invoice) => {
    setInvoices(prev => prev.map(i => (i.id === updated.id || i.invoiceNumber === updated.invoiceNumber ? updated : i)));
  }, []);

  const getInvoice = useCallback((idOrNumber: string) => {
    return invoices.find(i => i.id === idOrNumber || i.invoiceNumber === idOrNumber);
  }, [invoices]);

  const recordPayment = useCallback((invoiceId: string, payment: { amount: number; method: any; date?: string; reference?: string; notes?: string }) => {
    let matchedInv: Invoice | undefined;
    setInvoices(prev => prev.map(inv => {
      if (inv.id !== invoiceId && inv.invoiceNumber !== invoiceId) return inv;
      matchedInv = inv;
      const newPaid = inv.paid + payment.amount;
      const newBalance = Math.max(0, inv.total - newPaid);
      const newStatus = newBalance === 0 ? 'paid' : 'partial';
      const newPaymentRecord = {
        id: `pr-${Date.now()}`,
        amount: payment.amount,
        method: payment.method,
        date: payment.date || new Date().toISOString().slice(0, 10),
        reference: payment.reference,
        notes: payment.notes,
      };

      return {
        ...inv,
        paid: newPaid,
        balance: newBalance,
        status: newStatus,
        paymentMethod: payment.method ? String(payment.method).toUpperCase() : inv.paymentMethod,
        paymentRecords: [newPaymentRecord, ...(inv.paymentRecords || [])],
      };
    }));

    if (matchedInv) {
      const inv = matchedInv as Invoice;
      const payRecord: Payment = {
        id: `pay-${Date.now()}`,
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        customerName: inv.customerName,
        customerId: inv.customerId,
        amount: payment.amount,
        method: (payment.method || 'cash') as any,
        date: payment.date || new Date().toISOString().slice(0, 10),
        reference: payment.reference,
        notes: payment.notes,
        status: 'completed',
      };
      setPayments(prev => [payRecord, ...prev]);
    }
  }, []);

  const cancelInvoice = useCallback((invoiceId: string, reason: string) => {
    setInvoices(prev => prev.map(inv => {
      if (inv.id !== invoiceId && inv.invoiceNumber !== invoiceId) return inv;
      return {
        ...inv,
        status: 'cancelled',
        cancelledAt: new Date().toISOString().slice(0, 10),
        cancelledReason: reason,
      };
    }));
  }, []);

  const createSalesReturn = useCallback((invoiceId: string, returnData: { items: any[]; refundMethod: any; reason: string }) => {
    let createdReturn: any = null;
    setInvoices(prev => prev.map(inv => {
      if (inv.id !== invoiceId && inv.invoiceNumber !== invoiceId) return inv;

      const totalRefund = returnData.items.reduce((s, i) => s + (Number(i.refundAmount) || 0), 0);
      createdReturn = {
        id: `sr-${Date.now()}`,
        creditNoteNumber: `CN-2026-${String(Math.floor(1000 + Math.random() * 9000))}`,
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        customerName: inv.customerName,
        date: new Date().toISOString().slice(0, 10),
        items: returnData.items,
        totalRefund,
        refundMethod: returnData.refundMethod,
        reason: returnData.reason,
        status: 'completed',
      };

      return {
        ...inv,
        salesReturns: [createdReturn, ...(inv.salesReturns || [])],
      };
    }));
    return createdReturn;
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    if (email.trim() && !isDemoAdminEmail(email) && password.length >= 6) {
      localStorage.setItem('billing_auth', 'true');
      localStorage.setItem('billing_admin_auth', 'false');
      localStorage.setItem('billing_active_role', 'business_owner');
      setIsAuthenticated(true);
      setIsAdminAuthenticated(false);
      setCurrentRoleState('business_owner');
      setMobileMenuOpen(false);
      return true;
    }
    return false;
  }, []);

  const completeDemoLogin = useCallback((account: DemoAccount) => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    if (account.role === 'admin') {
      localStorage.setItem('billing_admin_auth', 'true');
      localStorage.setItem('billing_auth', 'false');
      localStorage.setItem('billing_active_role', 'platform_admin');
      localStorage.removeItem('billing_staff_subrole');
      setIsAdminAuthenticated(true);
      setIsAuthenticated(false);
      setCurrentRoleState('platform_admin');
      setStaffSubRole(null);
      setMobileMenuOpen(false);
      return;
    }

    const subRole: 'owner' = 'owner';
    localStorage.setItem('billing_auth', 'true');
    localStorage.setItem('billing_admin_auth', 'false');
    localStorage.setItem('billing_active_role', 'business_owner');
    localStorage.setItem('billing_staff_subrole', subRole);
    setIsAuthenticated(true);
    setIsAdminAuthenticated(false);
    setCurrentRoleState('business_owner');
    setStaffSubRole(subRole);
    setMobileMenuOpen(false);

    // Sync unique owner identity and business tenant (never persists passwords)
    setOwner(prev => ({
      ...prev,
      name: account.displayName,
      email: account.email,
      role: 'Store Owner',
    }));
    setStore(prev => ({
      ...prev,
      name: account.businessName,
    }));

    const mappedTenantStatus: TenantStatus =
      account.subscriptionState === 'suspended'
        ? 'suspended'
        : account.subscriptionState === 'trial_expired' || account.subscriptionState === 'expired_restricted'
        ? 'expired'
        : account.subscriptionState === 'trial'
        ? 'trial'
        : 'active';

    setCurrentTenantState(prev => ({
      ...prev,
      id: account.tenantId,
      name: account.businessName,
      ownerName: account.displayName,
      ownerEmail: account.email,
      status: mappedTenantStatus,
    }));

    // Sync unique subscription lifecycle record for this demo account
    const isTrial = account.subscriptionState === 'trial' || account.subscriptionState === 'trial_expired';
    const days = account.trialDaysRemaining ?? (account.subscriptionState === 'trial' ? 14 : 0);
    const trialStartStr =
      account.subscriptionState === 'trial'
        ? new Date(now.getTime() - (14 - days) * 86400000).toISOString().split('T')[0]
        : account.subscriptionState === 'trial_expired'
        ? new Date(now.getTime() - 16 * 86400000).toISOString().split('T')[0]
        : todayStr;
    const expiryDate =
      account.subscriptionState === 'trial'
        ? new Date(now.getTime() + days * 86400000).toISOString().split('T')[0]
        : account.subscriptionState === 'trial_expired'
        ? new Date(now.getTime() - 2 * 86400000).toISOString().split('T')[0]
        : account.subscriptionState === 'expired_restricted'
        ? new Date(now.getTime() - 3 * 86400000).toISOString().split('T')[0]
        : account.subscriptionState === 'suspended'
        ? new Date(now.getTime() + 18 * 86400000).toISOString().split('T')[0]
        : new Date(now.getTime() + 90 * 86400000).toISOString().split('T')[0];

    const planAmount =
      account.planId === 'standard_3m'
        ? 2799
        : account.planId === 'basic_1m'
        ? 999
        : 0;

    const nextSub: OwnerSubscriptionDetails = {
      ...ownerSubscription,
      state: account.subscriptionState,
      planId: account.planId || ownerSubscription.planId,
      planName: account.planName || ownerSubscription.planName,
      amount: planAmount,
      expiryDate,
      trialStartDate: trialStartStr,
      trialExpiryDate: expiryDate,
      trialDaysRemaining: days,
      isTrial,
      hasPaidSubscription: !isTrial,
      paidThroughDate: expiryDate,
      suspensionReason: account.suspensionReason,
      readOnlyAllowed: account.subscriptionState === 'active' || account.subscriptionState === 'trial',
    };
    setOwnerSubscription(nextSub);
    localStorage.setItem('billing_mock_sub_state', account.subscriptionState);
    localStorage.setItem('billing_mock_sub_details', JSON.stringify(nextSub));
  }, [ownerSubscription]);

  const logout = useCallback(() => {
    localStorage.setItem('billing_auth', 'false');
    localStorage.setItem('billing_admin_auth', 'false');
    localStorage.removeItem('billing_active_role');
    localStorage.removeItem('billing_staff_subrole');
    sessionStorage.removeItem('billing_pending_admin_mfa');
    setIsAuthenticated(false);
    setIsAdminAuthenticated(false);
    setCurrentRoleState('business_owner');
    setStaffSubRole(null);
    setMobileMenuOpen(false);
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed(prev => !prev);
  }, []);

  const toggleMobileMenu = useCallback(() => {
    setMobileMenuOpen(prev => !prev);
  }, []);

  const closeMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  return (
    <AppContext.Provider value={{
      currentRole,
      staffSubRole,
      setRole,
      completeDemoLogin,
      tenants,
      currentTenant,
      setCurrentTenant,
      updateTenantStatus,
      registerAdminBusiness,
      subscriptionPlans,
      addSubscriptionPlan,
      updateSubscriptionPlan,
      archiveSubscriptionPlan,
      tenantSubscriptions,
      updateTenantSubscription,
      cancelTenantSubscription,
      auditLogs,
      addAuditLog,

      // Platform Admin Specific
      isAdminAuthenticated,
      adminLogin,
      adminLogout,
      adminSubscriptionPayments,
      adminCoupons,
      addCoupon,
      updateCoupon,
      toggleCouponStatus,
      adminNotifications,
      unreadAdminNotificationsCount,
      markAdminNotificationRead,
      markAdminNotificationUnread,
      markAllAdminNotificationsRead,
      deleteAdminNotification,
      deleteAdminNotificationsBulk,
      adminSettings,
      updateAdminSettings,

      // Business Owner Subscription Access States
      ownerSubscription,
      setOwnerSubscriptionState,
      setOwnerSubscriptionDetails,
      setReadOnlyAllowed,
      renewOwnerSubscription,
      cancelOwnerSubscription,
      registerBusiness,
      processMockPayment,

      owner,
      store,
      isAuthenticated,
      sidebarCollapsed,
      mobileMenuOpen,
      invoices,
      products,
      customers,
      payments,
      expenses,
      expenseCategories,
      stockMovements,
      invoiceSettings,
      paymentMethods,
      gstSettings,
      toast,
      notifications,
      unreadNotificationsCount,
      markNotificationAsRead,
      markAllNotificationsAsRead,
      deleteNotification,
      clearAllNotifications,
      addPayment,
      deletePayment,
      addExpense,
      updateExpense,
      deleteExpense,
      addExpenseCategory,
      updateStore,
      updateOwner,
      updateInvoiceSettings,
      updatePaymentMethods,
      updateGstSettings,
      showToast,
      addInvoice,
      updateInvoice,
      getInvoice,
      recordPayment,
      cancelInvoice,
      createSalesReturn,
      addProduct,
      updateProduct,
      deleteProduct,
      adjustStock,
      addCustomer,
      updateCustomer,
      deleteCustomer,
      getCustomer,
      login,
      logout,
      toggleSidebar,
      toggleMobileMenu,
      closeMobileMenu,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = (): AppContextType => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};
