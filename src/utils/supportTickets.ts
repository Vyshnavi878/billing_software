import type { SupportTicket } from '../data/adminDashboardData';

export const SUPPORT_TICKETS_STORAGE_KEY = 'billflow_support_tickets';

export interface SupportContactConfig {
  email: string;
  phone: string;
  operatingDays: string;
  operatingHours: string;
  responseSla: string;
  regionNote: string;
}

export const DEFAULT_SUPPORT_CONTACT: SupportContactConfig = {
  email: 'support@billflow.in',
  phone: '+91 1800 200 4567',
  operatingDays: 'Monday – Saturday',
  operatingHours: '9:00 AM – 7:00 PM IST',
  responseSla: 'Response within 2 business hours',
  regionNote: 'Toll-free across India',
};

export const SUPPORT_CATEGORIES = [
  { value: '', label: 'Select an issue category...' },
  { value: 'Login & Account Issues', label: 'Login & Account Issues' },
  { value: 'Subscription & Billing', label: 'Subscription & Billing' },
  { value: 'Payment Issues', label: 'Payment Issues' },
  { value: 'GST & Invoice Issues', label: 'GST & Invoice Issues' },
  { value: 'Inventory Issues', label: 'Inventory Issues' },
  { value: 'Reports & Analytics', label: 'Reports & Analytics' },
  { value: 'Technical Issues', label: 'Technical Issues' },
  { value: 'Feature Request', label: 'Feature Request' },
  { value: 'Other', label: 'Other' },
] as const;

export const SUPPORT_STATUSES = [
  'Open',
  'In Progress',
  'Waiting for Customer',
  'Resolved',
  'Closed',
] as const;

export type SupportTicketStatusLabel = (typeof SUPPORT_STATUSES)[number];

export interface PersistedSupportTicket extends SupportTicket {
  requesterName?: string;
  requesterEmail?: string;
  ownerId?: string;
  isPublicSubmission?: boolean;
}

export function loadPersistedSupportTickets(): PersistedSupportTicket[] {
  try {
    const raw = localStorage.getItem(SUPPORT_TICKETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePersistedSupportTickets(tickets: PersistedSupportTicket[]): void {
  try {
    localStorage.setItem(SUPPORT_TICKETS_STORAGE_KEY, JSON.stringify(tickets));
  } catch {
    // ignore storage quota errors
  }
}

export function generateUniqueTicketNumber(existing: SupportTicket[]): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  let attempt = 0;
  while (attempt < 50) {
    const suffix = String(Math.floor(1000 + Math.random() * 9000));
    const candidate = `TKT-${datePart}-${suffix}`;
    if (!existing.some(t => t.ticketNumber === candidate)) {
      return candidate;
    }
    attempt += 1;
  }
  return `TKT-${datePart}-${Date.now().toString().slice(-4)}`;
}
