// Types for the billing application

export interface Owner {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  role: string;
}

export interface Store {
  id: string;
  name: string;
  tagline: string;
  address: string;
  city: string;
  state: string;
  gstin: string;
  phone: string;
  email: string;
  logo?: string;
  pincode?: string;
}

export interface Customer {
  id: string;
  businessId?: string;
  tenantId?: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state?: string;
  gstin?: string;
  totalOrders: number;
  totalSpent: number;
  lastPurchase: string;
  status: 'active' | 'inactive';
  avatar?: string;
  notes?: string;
  createdAt?: string;
}

export interface Product {
  id: string;
  businessId?: string;
  tenantId?: string;
  name: string;
  sku: string;
  barcode?: string;
  category: string;
  brand?: string;
  itemType?: 'product' | 'service';
  serviceCode?: string;
  taxInclusive?: boolean;
  isActive?: boolean;
  price: number;
  mrp?: number;
  costPrice: number;
  stock: number;
  minStock: number;
  unit: string;
  hsnCode: string;
  gstRate: number;
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
  description?: string;
  openingStock?: number;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  type: 'increase' | 'decrease' | 'sale' | 'return' | 'initial';
  quantity: number;
  previousStock: number;
  newStock: number;
  date: string;
  reason: string;
  notes?: string;
  reference?: string;
}

export interface InvoiceItem {
  productId: string;
  productName: string;
  name?: string;
  quantity: number;
  unit: string;
  price: number;
  rate?: number;
  discount: number;
  gstRate: number;
  total: number;
  hsnCode?: string;
}

export interface SalesReturnItem {
  productId: string;
  productName: string;
  quantity: number;
  unit: string;
  price: number;
  gstRate: number;
  refundAmount: number;
  reason: string;
}

export interface SalesReturn {
  id: string;
  creditNoteNumber: string;
  invoiceId: string;
  invoiceNumber: string;
  customerName: string;
  date: string;
  items: SalesReturnItem[];
  totalRefund: number;
  refundMethod: 'cash' | 'upi' | 'store_credit' | 'bank_transfer';
  reason: string;
  status: 'completed' | 'pending';
}

export interface InvoicePaymentRecord {
  id: string;
  amount: number;
  method: 'cash' | 'upi' | 'card' | 'bank_transfer' | 'cheque';
  date: string;
  reference?: string;
  notes?: string;
}

export interface Invoice {
  id: string;
  businessId?: string;
  tenantId?: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerGstin?: string;
  customerAddress?: string;
  customerEmail?: string;
  date: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotal: number;
  discount: number;
  gst: number;
  total: number;
  paid: number;
  balance: number;
  status: 'paid' | 'partial' | 'pending' | 'overdue' | 'draft' | 'cancelled';
  paymentMethod?: string;
  notes?: string;
  cancelledAt?: string;
  cancelledReason?: string;
  paymentRecords?: InvoicePaymentRecord[];
  salesReturns?: SalesReturn[];
}

export interface Payment {
  id: string;
  businessId?: string;
  tenantId?: string;
  invoiceId: string;
  invoiceNumber: string;
  customerName: string;
  customerId?: string;
  amount: number;
  method: 'cash' | 'upi' | 'card' | 'bank_transfer' | 'cheque' | 'other';
  date: string;
  reference?: string;
  notes?: string;
  status: 'completed' | 'pending' | 'failed';
}

export interface Expense {
  id: string;
  businessId?: string;
  tenantId?: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  paymentMethod: 'cash' | 'upi' | 'card' | 'bank_transfer' | 'other';
  notes?: string;
  vendor?: string;
  description?: string;
  receipt?: string;
  status?: 'recorded' | 'pending';
}

export type NotificationCategory = 'payments' | 'inventory' | 'billing' | 'expenses' | 'gst';
export type NotificationType = 'invoice' | 'payment' | 'stock' | 'reminder' | 'gst' | 'expense' | 'billing';

export interface Notification {
  id: string;
  type: NotificationType;
  category: NotificationCategory;
  title: string;
  message: string;
  time: string;
  read: boolean;
  targetPath?: string;
  actionLabel?: string;
}

export interface DashboardStats {
  todaySales: number;
  todaySalesChange: number;
  totalCustomers: number;
  customersChange: number;
  pendingInvoices: number;
  pendingAmount: number;
  gstPayable: number;
  gstPeriod: string;
  totalExpenses: number;
  expensesChange: number;
  totalRevenue: number;
  revenueChange: number;
}

export interface RevenueData {
  day: string;
  revenue: number;
  expenses: number;
}

export type NavItem = {
  id: string;
  label: string;
  path: string;
  icon: string;
  badge?: number;
};

export interface InvoiceSettings {
  prefix: string;
  nextNumber: number;
  showLogo: boolean;
  termsAndConditions: string;
  footerText: string;
  accentColor: string;
}

export interface PaymentMethodConfig {
  id: string;
  name: string;
  enabled: boolean;
  isDefault: boolean;
  details?: string;
  icon?: string;
}

export interface GSTSettings {
  gstin: string;
  businessState: string;
  stateCode: string;
  defaultGstRate: number;
  taxScheme: 'regular' | 'composition';
  enableRCM: boolean;
  eWayBillThreshold: number;
  priceInclusiveTax?: boolean;
}

export interface GSTInvoiceReportRow {
  invoiceId: string;
  invoiceNumber: string;
  date: string;
  customerId: string;
  customerName: string;
  customerGstin?: string;
  placeOfSupply: string;
  supplyType: 'intra' | 'inter';
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
  invoiceTotal: number;
  status: string;
}

export interface GSTRateBreakdown {
  rate: number;
  rateLabel: string;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
}

// ─── Multi-tenant SaaS Types ──────────────────────────────────────────────────

export type UserRole = 'platform_admin' | 'business_owner';

export type TenantPlan = 'starter' | 'growth' | 'enterprise';
export type TenantStatus = 'active' | 'trial' | 'expired' | 'past_due' | 'cancelled' | 'suspended';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  domain: string;
  plan: TenantPlan;
  status: TenantStatus;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  mrr: number;
  currency: string;
  customerCount: number;
  invoiceCount: number;
  createdAt: string;
  renewalDate: string;
  trialStartDate?: string;
  trialExpiryDate?: string;
  trialDaysRemaining?: number;
  paymentStatus?: 'paid' | 'pending' | 'trial' | 'failed' | 'overdue';
  logo?: string;
  location: string;
  gstin?: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  tag: string;
  /** Fixed-duration model fields (e.g. "1 Month", "3 Months", "1 Year", "3 Years") */
  durationLabel?: string;
  durationMonths?: number;
  price?: number;
  /** Legacy fields kept populated for backwards compatibility with existing screens */
  priceMonthly: number;
  priceYearly: number;
  popular?: boolean;
  description: string;
  features: string[];
  maxInvoices: number | 'Unlimited';
  maxProducts: number | 'Unlimited';
  maxUsers: number;
  status?: 'active' | 'archived' | 'inactive';
}

export type SubscriptionStatus =
  | 'active'
  | 'trial'
  | 'past_due'
  | 'expired'
  | 'cancelled'
  | 'suspended';

export type OwnerSubscriptionState =
  | 'active'
  | 'trial'
  | 'trial_expired'
  | 'expiring_soon'
  | 'grace_period'
  | 'expired_restricted'
  | 'cancelled'
  | 'suspended';

export interface OwnerSubscriptionDetails {
  planId: string;
  planName: string;
  state: OwnerSubscriptionState;
  billingCycle: 'monthly' | 'yearly';
  amount: number;
  startDate: string;
  expiryDate: string;
  trialStartDate?: string;
  trialExpiryDate?: string;
  trialDaysRemaining?: number;
  isTrial?: boolean;
  hasPaidSubscription?: boolean;
  gracePeriodDaysRemaining?: number;
  paidThroughDate?: string;
  suspensionReason?: string;
  readOnlyAllowed: boolean;
}

export interface TenantSubscription {
  id: string;
  tenantId: string;
  tenantName: string;
  planId: string;
  planName: string;
  amount: number;
  interval: 'monthly' | 'yearly';
  durationLabel?: string;
  durationMonths?: number;
  status: SubscriptionStatus;
  startDate: string;
  renewalDate: string;
  expiryDate?: string;
  autoRenew: boolean;
  cancellationMode?: 'immediate' | 'period_end';
  cancelledAt?: string;
  cancellationReason?: string;
}

export interface AdminSubscriptionPayment {
  id: string;
  reference: string;
  tenantId: string;
  tenantName: string;
  planId: string;
  planName: string;
  amount: number;
  date: string;
  method: 'card' | 'upi' | 'net_banking' | 'wire';
  status: 'succeeded' | 'failed' | 'pending' | 'refunded';
  billingCycle: 'monthly' | 'yearly';
  invoiceUrl?: string;
  failureReason?: string;
}

export interface AdminCoupon {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  maxDiscountAmount?: number;
  minPurchaseAmount?: number;
  validFrom: string;
  validUntil: string;
  usageLimit: number | null;
  usagePerBusiness?: number;
  usedCount: number;
  applicablePlans: string[];
  status: 'active' | 'inactive' | 'expired' | 'exhausted';
  description?: string;
  legacyPlansNote?: string;
}

export interface AdminNotification {
  id: string;
  type: 'payment_failed' | 'trial_expiring' | 'new_business' | 'subscription_cancelled' | 'system';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  severity: 'info' | 'warning' | 'error' | 'success';
  actionLink?: string;
  targetBusiness?: string;
}

export interface AdminPlatformSettings {
  platformName: string;
  supportEmail: string;
  contactPhone: string;
  companyLegalName: string;
  gstin: string;
  address: string;
  city: string;
  state: string;
  defaultCurrency: string;
  trialDays: number;
  dunningGracePeriodDays: number;
  maintenanceMode: boolean;
  paymentGatewayLive: boolean;
  allowNewSignups: boolean;
}

export interface AuditLog {
  id: string;
  tenantId?: string;
  tenantName?: string;
  actor: string;
  role: string;
  action: string;
  details: string;
  ipAddress: string;
  timestamp: string;
  status: 'success' | 'warning' | 'failed';
}

