export interface TicketAttachment {
  id: string;
  fileName: string;
  fileSize: string;
  fileType: string;
}

export interface TicketMessage {
  id: string;
  sender: string;
  role: 'merchant' | 'admin';
  text: string;
  timestamp: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  businessId?: string;
  businessName: string;
  ownerName: string;
  subject: string;
  category: 'Billing' | 'GST / Tax' | 'Subscription' | 'Technical' | 'Account' | 'General';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'active' | 'completed';
  statusLabel: string;
  createdAt: string;
  updatedAt: string;
  attachments?: TicketAttachment[];
  messages?: TicketMessage[];
}

export interface SubscriptionActivity {
  id: string;
  businessName: string;
  action:
    | 'Subscription Renewed'
    | 'Plan Changed'
    | 'Free Trial Started'
    | 'Payment Failed'
    | 'Free Trial Ended'
    | 'Account Suspended';
  details: string;
  plan?: string;
  amount?: number;
  timestamp: string;
  status: 'success' | 'warning' | 'failed';
}

export const mockSupportTickets: SupportTicket[] = [
  {
    id: 'tk-1',
    ticketNumber: 'TKT-2026-1482',
    businessId: 'BUS-0006',
    businessName: 'Zenith Gear Supplies',
    ownerName: 'Harshvardhan Rao',
    subject: 'Auto-debit declined on Visa card during renewal',
    category: 'Billing',
    priority: 'urgent',
    status: 'pending',
    statusLabel: 'Open',
    createdAt: 'Today, 10:18 AM',
    updatedAt: 'Today, 11:05 AM',
    attachments: [
      { id: 'att-1', fileName: 'payment-decline-screenshot.png', fileSize: '248 KB', fileType: 'image/png' },
    ],
    messages: [
      {
        id: 'm-101',
        sender: 'Harshvardhan Rao (Merchant)',
        role: 'merchant',
        text: 'Hi team, we need assistance regarding: Auto-debit declined on Visa card during renewal. Please advise on next steps.',
        timestamp: 'Today, 10:18 AM',
      },
      {
        id: 'm-102',
        sender: 'BillFlow Admin',
        role: 'admin',
        text: 'Thank you for reaching out to BillFlow Support. We are reviewing your account and will update you shortly.',
        timestamp: 'Today, 11:05 AM',
      },
    ],
  },
  {
    id: 'tk-2',
    ticketNumber: 'TKT-2026-1479',
    businessId: 'BUS-0001',
    businessName: 'Kumar Enterprises',
    ownerName: 'Rajesh Kumar',
    subject: 'Need help exporting GSTR-1 JSON for Q3 filing',
    category: 'GST / Tax',
    priority: 'medium',
    status: 'active',
    statusLabel: 'In Progress',
    createdAt: 'Yesterday, 04:20 PM',
    updatedAt: 'Today, 09:30 AM',
    attachments: [
      { id: 'att-2', fileName: 'gstr1-error-log.pdf', fileSize: '182 KB', fileType: 'application/pdf' },
    ],
    messages: [
      {
        id: 'm-201',
        sender: 'Rajesh Kumar (Merchant)',
        role: 'merchant',
        text: 'Our GSTR-1 JSON export is showing a GSTIN validation warning for one inter-state customer.',
        timestamp: 'Yesterday, 04:20 PM',
      },
      {
        id: 'm-202',
        sender: 'BillFlow Admin',
        role: 'admin',
        text: 'Checking the customer GSTIN state code format and will share the exact fix shortly.',
        timestamp: 'Today, 09:30 AM',
      },
    ],
  },
  {
    id: 'tk-3',
    ticketNumber: 'TKT-2026-1475',
    businessId: 'BUS-0004',
    businessName: 'GreenLeaf Organics',
    ownerName: 'Arjun Singhania',
    subject: 'Requesting 7-day trial extension to finish inventory import',
    category: 'Subscription',
    priority: 'medium',
    status: 'pending',
    statusLabel: 'Open',
    createdAt: 'Yesterday, 01:45 PM',
    updatedAt: 'Yesterday, 03:10 PM',
    messages: [
      {
        id: 'm-301',
        sender: 'Arjun Singhania (Merchant)',
        role: 'merchant',
        text: 'We are still importing our product catalog and would like a brief trial extension.',
        timestamp: 'Yesterday, 01:45 PM',
      },
    ],
  },
  {
    id: 'tk-4',
    ticketNumber: 'TKT-2026-1471',
    businessId: 'BUS-0005',
    businessName: 'Solis Health & Pharma',
    ownerName: 'Dr. Anita Roy',
    subject: 'Add 10 extra staff seats for branch billing counters',
    category: 'Account',
    priority: 'low',
    status: 'completed',
    statusLabel: 'Resolved',
    createdAt: '19 Dec 2026',
    updatedAt: '20 Dec 2026',
    messages: [
      {
        id: 'm-401',
        sender: 'Dr. Anita Roy (Merchant)',
        role: 'merchant',
        text: 'Please advise how we can add 10 additional billing counter logins for our new branches.',
        timestamp: '19 Dec 2026',
      },
      {
        id: 'm-402',
        sender: 'BillFlow Admin',
        role: 'admin',
        text: 'All paid plans include multi-user staff access. You can add them directly under Staff Management.',
        timestamp: '20 Dec 2026',
      },
    ],
  },
  {
    id: 'tk-5',
    ticketNumber: 'TKT-2026-1468',
    businessId: 'BUS-0002',
    businessName: 'Apex Logistics & Freight',
    ownerName: 'Vikram Malhotra',
    subject: 'Thermal printer alignment issue on 3-inch receipts',
    category: 'Technical',
    priority: 'high',
    status: 'active',
    statusLabel: 'In Progress',
    createdAt: '18 Dec 2026',
    updatedAt: '20 Dec 2026',
    attachments: [
      { id: 'att-3', fileName: 'thermal-receipt-photo.jpg', fileSize: '412 KB', fileType: 'image/jpeg' },
    ],
    messages: [
      {
        id: 'm-501',
        sender: 'Vikram Malhotra (Merchant)',
        role: 'merchant',
        text: 'The right margin on our 3-inch thermal receipts clips slightly when printing long item names.',
        timestamp: '18 Dec 2026',
      },
    ],
  },
];

export const mockSubscriptionActivities: SubscriptionActivity[] = [
  {
    id: 'act-1',
    businessName: 'Apex Logistics & Freight',
    action: 'Subscription Renewed',
    details: 'Yearly plan renewed successfully.',
    plan: 'Premium Plan (Yearly)',
    amount: 59990,
    timestamp: '22 minutes ago',
    status: 'success',
  },
  {
    id: 'act-2',
    businessName: 'Nova Retail Tech',
    action: 'Plan Changed',
    details: 'Changed from Basic Plan to Standard Plan.',
    amount: 2499,
    timestamp: '2 hours ago',
    status: 'success',
  },
  {
    id: 'act-3',
    businessName: 'Shree Ganesh Traders',
    action: 'Free Trial Started',
    details: '14-day free trial activated.',
    plan: 'Standard Plan',
    timestamp: '5 hours ago',
    status: 'warning',
  },
  {
    id: 'act-4',
    businessName: 'Zenith Gear Supplies',
    action: 'Payment Failed',
    details: 'Payment could not be completed.',
    amount: 999,
    timestamp: 'Yesterday, 06:12 AM',
    status: 'failed',
  },
  {
    id: 'act-5',
    businessName: 'Vanguard Hardware',
    action: 'Free Trial Ended',
    details: 'Trial ended without selecting a subscription plan.',
    timestamp: '2 days ago',
    status: 'warning',
  },
  {
    id: 'act-6',
    businessName: 'Deccan Mart & Foods',
    action: 'Account Suspended',
    details: 'Account paused due to pending verification and payment.',
    timestamp: '3 days ago',
    status: 'failed',
  },
];

export const mockPaymentOutcomeTrend = [
  { month: 'Oct 25', succeeded: 18, failed: 1 },
  { month: 'Nov 25', succeeded: 21, failed: 2 },
  { month: 'Dec 25', succeeded: 24, failed: 1 },
  { month: 'Jan 26', succeeded: 28, failed: 2 },
  { month: 'Feb 26', succeeded: 31, failed: 1 },
  { month: 'Mar 26', succeeded: 34, failed: 3 },
  { month: 'Apr 26', succeeded: 36, failed: 2 },
  { month: 'May 26', succeeded: 39, failed: 1 },
  { month: 'Jun 26', succeeded: 41, failed: 2 },
  { month: 'Jul 26', succeeded: 43, failed: 1 },
  { month: 'Aug 26', succeeded: 45, failed: 2 },
  { month: 'Sep 26', succeeded: 48, failed: 1 },
];

export const mockTrialVsPaidTrend = [
  { month: 'Oct 25', paid: 14, trial: 5 },
  { month: 'Nov 25', paid: 16, trial: 6 },
  { month: 'Dec 25', paid: 18, trial: 5 },
  { month: 'Jan 26', paid: 21, trial: 7 },
  { month: 'Feb 26', paid: 24, trial: 6 },
  { month: 'Mar 26', paid: 27, trial: 8 },
  { month: 'Apr 26', paid: 29, trial: 5 },
  { month: 'May 26', paid: 32, trial: 6 },
  { month: 'Jun 26', paid: 34, trial: 4 },
  { month: 'Jul 26', paid: 36, trial: 5 },
  { month: 'Aug 26', paid: 38, trial: 4 },
  { month: 'Sep 26', paid: 41, trial: 6 },
];
