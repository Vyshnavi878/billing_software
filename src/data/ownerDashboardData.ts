export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  gstin?: string;
  payableBalance: number;
  totalPurchased: number;
  status: 'active' | 'inactive';
}

export interface PurchaseBill {
  id: string;
  billNumber: string;
  supplierId: string;
  supplierName: string;
  date: string;
  dueDate: string;
  itemsCount: number;
  total: number;
  paid: number;
  balance: number;
  status: 'paid' | 'partial' | 'pending' | 'overdue';
}

export interface Quotation {
  id: string;
  quoteNumber: string;
  customerName: string;
  phone: string;
  date: string;
  validUntil: string;
  itemsCount: number;
  total: number;
  status: 'draft' | 'pending' | 'completed' | 'cancelled';
  statusLabel: 'Draft' | 'Sent' | 'Accepted' | 'Rejected';
}

export interface BankAccount {
  id: string;
  name: string;
  accountNumber: string;
  type: 'Bank' | 'Cash' | 'UPI Wallet';
  ifsc?: string;
  balance: number;
  lastUpdated: string;
  status: 'active' | 'inactive';
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'Store Manager' | 'Billing Cashier' | 'Inventory Clerk' | 'Accountant';
  joinedDate: string;
  salary: number;
  status: 'active' | 'inactive';
}

export const mockSuppliers: Supplier[] = [
  {
    id: 'sup-1',
    name: 'Bharat Electronics Distributors',
    contactPerson: 'Manoj Agarwal',
    phone: '+91 98451 22334',
    email: 'orders@bharatelec.in',
    city: 'Bengaluru',
    gstin: '29AABCB4567K1Z2',
    payableBalance: 42500,
    totalPurchased: 385000,
    status: 'active',
  },
  {
    id: 'sup-2',
    name: 'Karnataka Office Furniture Mart',
    contactPerson: 'Ramesh Shetty',
    phone: '+91 97400 88991',
    email: 'sales@kofmart.com',
    city: 'Mysuru',
    gstin: '29CCDKO9876M1Z5',
    payableBalance: 18900,
    totalPurchased: 214000,
    status: 'active',
  },
  {
    id: 'sup-3',
    name: 'Apex Paper & Stationery Co.',
    contactPerson: 'Neha Jain',
    phone: '+91 98802 44110',
    email: 'neha@apexpaper.in',
    city: 'Chennai',
    gstin: '33AAEAP2233N1Z8',
    payableBalance: 0,
    totalPurchased: 129500,
    status: 'active',
  },
  {
    id: 'sup-4',
    name: 'Shree Sai Electricals Wholesale',
    contactPerson: 'Deepak Kulkarni',
    phone: '+91 99001 77662',
    email: 'deepak@saielectricals.in',
    city: 'Pune',
    gstin: '27AADSS5544L1Z1',
    payableBalance: 14200,
    totalPurchased: 96400,
    status: 'active',
  },
];

export const mockPurchases: PurchaseBill[] = [
  {
    id: 'pur-1',
    billNumber: 'PO-2026-0142',
    supplierId: 'sup-1',
    supplierName: 'Bharat Electronics Distributors',
    date: '2026-12-21',
    dueDate: '2027-01-05',
    itemsCount: 12,
    total: 84500,
    paid: 42000,
    balance: 42500,
    status: 'partial',
  },
  {
    id: 'pur-2',
    billNumber: 'PO-2026-0139',
    supplierId: 'sup-2',
    supplierName: 'Karnataka Office Furniture Mart',
    date: '2026-12-18',
    dueDate: '2027-01-02',
    itemsCount: 6,
    total: 52900,
    paid: 34000,
    balance: 18900,
    status: 'pending',
  },
  {
    id: 'pur-3',
    billNumber: 'PO-2026-0136',
    supplierId: 'sup-3',
    supplierName: 'Apex Paper & Stationery Co.',
    date: '2026-12-14',
    dueDate: '2026-12-29',
    itemsCount: 40,
    total: 19600,
    paid: 19600,
    balance: 0,
    status: 'paid',
  },
  {
    id: 'pur-4',
    billNumber: 'PO-2026-0131',
    supplierId: 'sup-4',
    supplierName: 'Shree Sai Electricals Wholesale',
    date: '2026-11-28',
    dueDate: '2026-12-13',
    itemsCount: 24,
    total: 14200,
    paid: 0,
    balance: 14200,
    status: 'overdue',
  },
];

export const mockQuotations: Quotation[] = [
  {
    id: 'qt-1',
    quoteNumber: 'QT-2026-0048',
    customerName: 'Vikram Sundaram',
    phone: '+91 90123 45678',
    date: '2026-12-22',
    validUntil: '2027-01-06',
    itemsCount: 5,
    total: 68400,
    status: 'pending',
    statusLabel: 'Sent',
  },
  {
    id: 'qt-2',
    quoteNumber: 'QT-2026-0047',
    customerName: 'Priya Sharma',
    phone: '+91 99887 76655',
    date: '2026-12-19',
    validUntil: '2027-01-03',
    itemsCount: 3,
    total: 42150,
    status: 'completed',
    statusLabel: 'Accepted',
  },
  {
    id: 'qt-3',
    quoteNumber: 'QT-2026-0046',
    customerName: 'Rajesh Patel & Co',
    phone: '+91 98200 11223',
    date: '2026-12-15',
    validUntil: '2026-12-30',
    itemsCount: 8,
    total: 124500,
    status: 'draft',
    statusLabel: 'Draft',
  },
  {
    id: 'qt-4',
    quoteNumber: 'QT-2026-0044',
    customerName: 'Meera Nair',
    phone: '+91 94321 09876',
    date: '2026-12-10',
    validUntil: '2026-12-25',
    itemsCount: 2,
    total: 16800,
    status: 'cancelled',
    statusLabel: 'Rejected',
  },
];

export const mockBankAccounts: BankAccount[] = [
  {
    id: 'bank-1',
    name: 'ICICI Current Account',
    accountNumber: 'XXXX XXXX 1234',
    type: 'Bank',
    ifsc: 'ICIC0000021',
    balance: 482600,
    lastUpdated: 'Today, 12:10 PM',
    status: 'active',
  },
  {
    id: 'bank-2',
    name: 'HDFC Business Savings',
    accountNumber: 'XXXX XXXX 8890',
    type: 'Bank',
    ifsc: 'HDFC0000432',
    balance: 194500,
    lastUpdated: 'Yesterday',
    status: 'active',
  },
  {
    id: 'bank-3',
    name: 'Store Cash Drawer',
    accountNumber: 'Counter Register #1',
    type: 'Cash',
    balance: 38420,
    lastUpdated: 'Today, 11:30 AM',
    status: 'active',
  },
  {
    id: 'bank-4',
    name: 'UPI Merchant Settlement',
    accountNumber: 'kumar@icici',
    type: 'UPI Wallet',
    balance: 64180,
    lastUpdated: 'Today, 12:04 PM',
    status: 'active',
  },
];

export const mockStaffMembers: StaffMember[] = [
  {
    id: 'st-1',
    name: 'Karthik Reddy',
    email: 'karthik@kumarenterprises.in',
    phone: '+91 98452 11092',
    role: 'Store Manager',
    joinedDate: '2024-06-01',
    salary: 38000,
    status: 'active',
  },
  {
    id: 'st-2',
    name: 'Anjali Verma',
    email: 'anjali@kumarenterprises.in',
    phone: '+91 99004 33120',
    role: 'Billing Cashier',
    joinedDate: '2025-01-15',
    salary: 22000,
    status: 'active',
  },
  {
    id: 'st-3',
    name: 'Prakash Rao',
    email: 'prakash@kumarenterprises.in',
    phone: '+91 97411 66789',
    role: 'Inventory Clerk',
    joinedDate: '2025-04-10',
    salary: 19500,
    status: 'active',
  },
  {
    id: 'st-4',
    name: 'Nandini Iyer',
    email: 'nandini@kumarenterprises.in',
    phone: '+91 96112 90876',
    role: 'Accountant',
    joinedDate: '2024-11-20',
    salary: 34000,
    status: 'inactive',
  },
];

export const mockWeeklySalesData = [
  { day: 'Mon', sales: 32400, bills: 9 },
  { day: 'Tue', sales: 41800, bills: 12 },
  { day: 'Wed', sales: 28900, bills: 8 },
  { day: 'Thu', sales: 54200, bills: 15 },
  { day: 'Fri', sales: 61500, bills: 18 },
  { day: 'Sat', sales: 72800, bills: 22 },
  { day: 'Sun', sales: 39600, bills: 11 },
];

export const mockMonthlyRevenueSeries = [
  { month: 'Jul', revenue: 312000, expenses: 184000 },
  { month: 'Aug', revenue: 348000, expenses: 196000 },
  { month: 'Sep', revenue: 389000, expenses: 214000 },
  { month: 'Oct', revenue: 446000, expenses: 238000 },
  { month: 'Nov', revenue: 418000, expenses: 221000 },
  { month: 'Dec', revenue: 492000, expenses: 249000 },
];

export const mockPaymentModeDistribution = [
  { name: 'UPI', value: 48 },
  { name: 'Cash', value: 24 },
  { name: 'Bank Transfer', value: 18 },
  { name: 'Card', value: 10 },
];
