import React, { useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Zap, ArrowLeft, Mail, Phone, Clock, Send,
  CheckCircle2, AlertCircle, Headphones, User,
  FileText, ShieldCheck, HelpCircle, MessageSquare,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  DEFAULT_SUPPORT_CONTACT,
  SUPPORT_CATEGORIES,
  loadPersistedSupportTickets,
  savePersistedSupportTickets,
  generateUniqueTicketNumber,
  type PersistedSupportTicket,
} from '../utils/supportTickets';
import { mockSupportTickets } from '../data/adminDashboardData';
import { formatBusinessId } from '../utils/businessId';

interface SupportFormState {
  name: string;
  email: string;
  category: string;
  subject: string;
  message: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  category?: string;
  subject?: string;
  message?: string;
}

const getStatusPillClass = (statusLabel: string) => {
  switch (statusLabel) {
    case 'Open':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'In Progress':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Waiting for Customer':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'Resolved':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Closed':
      return 'bg-slate-100 text-slate-600 border-slate-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
};

export const ContactSupportPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast, isAuthenticated, owner, currentTenant, adminSettings } = useApp();

  // Configurable support contact settings (falls back to platform defaults)
  const supportContact = useMemo(
    () => ({
      email: adminSettings?.supportEmail || DEFAULT_SUPPORT_CONTACT.email,
      phone: adminSettings?.contactPhone || DEFAULT_SUPPORT_CONTACT.phone,
      operatingDays: DEFAULT_SUPPORT_CONTACT.operatingDays,
      operatingHours: DEFAULT_SUPPORT_CONTACT.operatingHours,
      responseSla: DEFAULT_SUPPORT_CONTACT.responseSla,
      regionNote: DEFAULT_SUPPORT_CONTACT.regionNote,
    }),
    [adminSettings]
  );

  const [formData, setFormData] = useState<SupportFormState>({
    name: isAuthenticated ? owner.name : '',
    email: isAuthenticated ? owner.email : '',
    category: '',
    subject: '',
    message: '',
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [persistedTickets, setPersistedTickets] = useState<PersistedSupportTicket[]>(() =>
    loadPersistedSupportTickets()
  );
  const [submittedData, setSubmittedData] = useState<{
    ticketId: string;
    submittedAt: string;
    status: string;
    details: SupportFormState;
  } | null>(null);

  // Tenant-isolated support tickets visible to the logged-in Owner only
  const myTickets = useMemo(() => {
    if (!isAuthenticated || !currentTenant?.id) return [];
    const currentBusId = formatBusinessId(currentTenant.id);
    return persistedTickets.filter(
      t => t.businessId === currentTenant.id || t.businessId === currentBusId
    );
  }, [isAuthenticated, currentTenant, persistedTickets]);

  const validate = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Full name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Work email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.category) {
      newErrors.category = 'Please select an issue category';
    }

    if (!formData.subject.trim()) {
      newErrors.subject = 'Subject is required';
    } else if (formData.subject.trim().length < 4) {
      newErrors.subject = 'Subject must be at least 4 characters';
    }

    if (!formData.message.trim()) {
      newErrors.message = 'Please describe your inquiry or issue';
    } else if (formData.message.trim().length < 10) {
      newErrors.message = 'Message must be at least 10 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      showToast('Please fix the highlighted errors before submitting', 'error');
      return;
    }

    setLoading(true);

    setTimeout(() => {
      const existing = [...persistedTickets, ...mockSupportTickets];
      const ticketNumber = generateUniqueTicketNumber(existing);
      const now = new Date();
      const createdAt = now.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });

      const mapToAdminCategory = (
        selected: string
      ): 'Billing' | 'GST / Tax' | 'Subscription' | 'Technical' | 'Account' | 'General' => {
        if (selected === 'Login & Account Issues') return 'Account';
        if (selected === 'Subscription & Billing') return 'Subscription';
        if (selected === 'Payment Issues') return 'Billing';
        if (selected === 'GST & Invoice Issues') return 'GST / Tax';
        if (selected === 'Technical Issues' || selected === 'Inventory Issues') return 'Technical';
        return 'General';
      };

      const newTicket: PersistedSupportTicket = {
        id: `sup-live-${Date.now()}`,
        ticketNumber,
        businessId: isAuthenticated && currentTenant?.id ? formatBusinessId(currentTenant.id) : 'PUBLIC',
        businessName: isAuthenticated && currentTenant?.name ? currentTenant.name : formData.name.trim(),
        ownerName: formData.name.trim(),
        subject: formData.subject.trim(),
        category: mapToAdminCategory(formData.category),
        priority: 'medium',
        status: 'pending',
        statusLabel: 'Open',
        createdAt,
        updatedAt: createdAt,
        requesterName: formData.name.trim(),
        requesterEmail: formData.email.trim().toLowerCase(),
        isPublicSubmission: !isAuthenticated,
        messages: [
          {
            id: `msg-${Date.now()}`,
            sender: formData.name.trim(),
            role: 'merchant',
            text: `[Category: ${formData.category}]\n\n${formData.message.trim()}`,
            timestamp: createdAt,
          },
        ],
      };

      const nextList = [newTicket, ...persistedTickets];
      savePersistedSupportTickets(nextList);
      setPersistedTickets(nextList);

      setSubmittedData({
        ticketId: ticketNumber,
        submittedAt: createdAt,
        status: 'Open',
        details: { ...formData },
      });
      setLoading(false);
      showToast(`Support ticket ${ticketNumber} created`, 'success');
    }, 500);
  };

  const handleReset = () => {
    setFormData({
      name: isAuthenticated ? owner.name : '',
      email: isAuthenticated ? owner.email : '',
      category: '',
      subject: '',
      message: '',
    });
    setErrors({});
    setSubmittedData(null);
  };

  const backPath = isAuthenticated ? '/' : '/login';
  const backLabel = isAuthenticated ? 'Back to Dashboard' : 'Back to Login';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between relative overflow-hidden py-8 px-4 sm:px-6 lg:px-8">
      {/* Background decoration */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-primary-600/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl" />
      </div>

      <div className="max-w-5xl w-full mx-auto relative z-10 my-auto space-y-8">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between">
          <Link
            to={backPath}
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-primary-600 transition-colors bg-white px-3.5 py-2 rounded-xl border border-slate-200/80 shadow-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLabel}</span>
          </Link>

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center shadow-md shadow-primary-500/20">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="text-xl font-black text-slate-900 tracking-tight">
              Bill<span className="text-primary-600">Flow</span>
            </span>
          </div>
        </div>

        {/* Main Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Context, Information & Configurable Contact Channels */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
              <div className="absolute -right-12 -bottom-12 w-48 h-48 bg-primary-500/20 rounded-full blur-2xl" />

              <div className="relative z-10 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-primary-300 text-xs font-semibold backdrop-blur-xs">
                  <Headphones className="w-3.5 h-3.5" />
                  <span>Customer Care &amp; Technical Help</span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
                  Contact Support
                </h1>

                <p className="text-slate-300 text-sm leading-relaxed">
                  Have questions about your billing account, subscription plans, or need technical assistance? Submit a ticket and our support team will assist you.
                </p>

                <div className="pt-4 border-t border-white/10 space-y-3.5">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Mail className="w-4 h-4 text-primary-400" />
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Email Support</div>
                      <div className="text-sm font-semibold text-white font-mono">{supportContact.email}</div>
                      <div className="text-[11px] text-slate-400">{supportContact.responseSla}</div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Phone className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Toll-Free Helpline</div>
                      <div className="text-sm font-semibold text-white font-mono">{supportContact.phone}</div>
                      <div className="text-[11px] text-slate-400">{supportContact.regionNote}</div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Clock className="w-4 h-4 text-amber-400" />
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Business Operating Hours</div>
                      <div className="text-sm font-medium text-white">{supportContact.operatingDays}</div>
                      <div className="text-[11px] text-slate-400">{supportContact.operatingHours}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Guidance Box */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <ShieldCheck className="w-4 h-4 text-primary-600" />
                <span>Quick Resolution Guidance</span>
              </div>
              <ul className="text-xs text-slate-600 space-y-2 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-1.5 shrink-0" />
                  <span><strong>Subscription &amp; Billing:</strong> Include your Business ID when inquiring about renewals or payment references.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-1.5 shrink-0" />
                  <span><strong>GST &amp; Invoices:</strong> Invoice numbering and tax preferences can be updated directly from Store Settings.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Column: Support Form or Confirmation State */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xl p-6 sm:p-8">
              {!submittedData ? (
                <>
                  <div className="mb-6">
                    <h2 className="text-lg font-black text-slate-900 tracking-tight">
                      Send Us a Message
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      Fill out the details below to create a tracked support ticket.
                    </p>
                  </div>

                  {isAuthenticated && currentTenant && (
                    <div className="mb-5 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 flex items-center justify-between gap-2">
                      <span>
                        Business: <strong className="text-slate-900">{currentTenant.name}</strong>
                      </span>
                      <span className="font-mono font-bold text-primary-600">
                        {formatBusinessId(currentTenant.id)}
                      </span>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                    {/* Name & Email Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Full Name <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                            <User className="w-4 h-4" />
                          </div>
                          <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => {
                              setFormData({ ...formData, name: e.target.value });
                              if (errors.name) setErrors({ ...errors, name: undefined });
                            }}
                            placeholder="e.g. Rajesh Kumar"
                            className={`w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border bg-slate-50/50 transition-colors focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-primary-500/20 ${
                              errors.name ? 'border-red-300 focus:border-red-500' : 'border-slate-200 focus:border-primary-500'
                            }`}
                          />
                        </div>
                        {errors.name && (
                          <p className="mt-1 text-[11px] font-medium text-red-600 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            {errors.name}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Work Email Address <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                            <Mail className="w-4 h-4" />
                          </div>
                          <input
                            type="email"
                            value={formData.email}
                            onChange={(e) => {
                              setFormData({ ...formData, email: e.target.value });
                              if (errors.email) setErrors({ ...errors, email: undefined });
                            }}
                            placeholder="name@business.com"
                            className={`w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border bg-slate-50/50 transition-colors focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-primary-500/20 ${
                              errors.email ? 'border-red-300 focus:border-red-500' : 'border-slate-200 focus:border-primary-500'
                            }`}
                          />
                        </div>
                        {errors.email && (
                          <p className="mt-1 text-[11px] font-medium text-red-600 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            {errors.email}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Category Dropdown */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Issue Category <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                          <HelpCircle className="w-4 h-4" />
                        </div>
                        <select
                          value={formData.category}
                          onChange={(e) => {
                            setFormData({ ...formData, category: e.target.value });
                            if (errors.category) setErrors({ ...errors, category: undefined });
                          }}
                          className={`w-full pl-9 pr-8 py-2.5 text-xs rounded-xl border bg-slate-50/50 transition-colors focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-primary-500/20 ${
                            errors.category ? 'border-red-300 focus:border-red-500' : 'border-slate-200 focus:border-primary-500'
                          }`}
                        >
                          {SUPPORT_CATEGORIES.map((c) => (
                            <option key={c.value} value={c.value}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      {errors.category && (
                        <p className="mt-1 text-[11px] font-medium text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {errors.category}
                        </p>
                      )}
                    </div>

                    {/* Subject */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Subject <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                          <FileText className="w-4 h-4" />
                        </div>
                        <input
                          type="text"
                          value={formData.subject}
                          onChange={(e) => {
                            setFormData({ ...formData, subject: e.target.value });
                            if (errors.subject) setErrors({ ...errors, subject: undefined });
                          }}
                          placeholder="Brief summary of your inquiry"
                          className={`w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border bg-slate-50/50 transition-colors focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-primary-500/20 ${
                            errors.subject ? 'border-red-300 focus:border-red-500' : 'border-slate-200 focus:border-primary-500'
                          }`}
                        />
                      </div>
                      {errors.subject && (
                        <p className="mt-1 text-[11px] font-medium text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {errors.subject}
                        </p>
                      )}
                    </div>

                    {/* Detailed Message */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Detailed Message <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        rows={4}
                        value={formData.message}
                        onChange={(e) => {
                          setFormData({ ...formData, message: e.target.value });
                          if (errors.message) setErrors({ ...errors, message: undefined });
                        }}
                        placeholder="Please describe what happened, any error messages displayed, or details about your inquiry..."
                        className={`w-full p-3 text-xs rounded-xl border bg-slate-50/50 transition-colors focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-primary-500/20 ${
                          errors.message ? 'border-red-300 focus:border-red-500' : 'border-slate-200 focus:border-primary-500'
                        }`}
                      />
                      {errors.message && (
                        <p className="mt-1 text-[11px] font-medium text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {errors.message}
                        </p>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="pt-2 flex items-center justify-between gap-3">
                      <Link
                        to={backPath}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors py-2"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Cancel</span>
                      </Link>

                      <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary px-6 py-2.5 text-xs font-bold shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        {loading ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            <span>Submitting Ticket...</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" />
                            <span>Submit Support Request</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                /* Success Confirmation State */
                <div className="py-6 text-center space-y-6 animate-fade-in">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-xs border border-emerald-100">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>

                  <div className="space-y-1">
                    <h2 className="text-xl font-black text-slate-900 tracking-tight">
                      Support Ticket Created
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                      Your request has been logged with status <strong>{submittedData.status}</strong>. Save your Ticket ID for tracking updates.
                    </p>
                  </div>

                  {/* Ticket Summary Card */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 text-left space-y-3 max-w-md mx-auto text-xs">
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
                      <span className="text-slate-500 font-medium">Ticket ID</span>
                      <span className="font-mono font-bold text-primary-600 bg-primary-50 px-2.5 py-0.5 rounded-md border border-primary-100">
                        {submittedData.ticketId}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-slate-600">
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Requester</span>
                        <span className="font-semibold text-slate-800">{submittedData.details.name}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Email</span>
                        <span className="font-semibold text-slate-800 truncate block">{submittedData.details.email}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Category</span>
                        <span className="font-semibold text-slate-800">{submittedData.details.category}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Status</span>
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusPillClass(submittedData.status)}`}>
                          {submittedData.status}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Subject</span>
                      <span className="font-medium text-slate-800">{submittedData.details.subject}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="btn-secondary w-full sm:w-auto px-5 py-2.5 text-xs font-semibold cursor-pointer"
                    >
                      Submit Another Request
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(backPath)}
                      className="btn-primary w-full sm:w-auto px-6 py-2.5 text-xs font-bold shadow-md cursor-pointer"
                    >
                      {backLabel}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tenant-Isolated Owner Support Ticket History */}
        {isAuthenticated && (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-primary-600" />
                  <span>My Support Tickets</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Showing tickets submitted by {currentTenant.name} ({formatBusinessId(currentTenant.id)})
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">
                {myTickets.length} {myTickets.length === 1 ? 'ticket' : 'tickets'}
              </span>
            </div>

            {myTickets.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                No support tickets submitted for your business yet.
              </div>
            ) : (
              <div className="space-y-3">
                {myTickets.map(ticket => (
                  <div key={ticket.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-primary-600 bg-primary-50 px-2 py-0.5 rounded-md border border-primary-100">
                          {ticket.ticketNumber}
                        </span>
                        <span className="text-xs font-bold text-slate-900">{ticket.subject}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusPillClass(ticket.statusLabel)}`}>
                        {ticket.statusLabel}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                      <span>{ticket.category}</span>
                      <span>•</span>
                      <span>{ticket.createdAt}</span>
                    </div>

                    {ticket.messages && ticket.messages.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-slate-200/80">
                        {ticket.messages.map(msg => (
                          <div
                            key={msg.id}
                            className={`p-2.5 rounded-xl text-xs ${
                              msg.role === 'admin'
                                ? 'bg-indigo-50 border border-indigo-100 text-indigo-900'
                                : 'bg-white border border-slate-200 text-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[10px] mb-1">
                              <span className="font-bold">
                                {msg.role === 'admin' ? `Support Team (${msg.sender})` : msg.sender}
                              </span>
                              <span className="text-slate-400">{msg.timestamp}</span>
                            </div>
                            <p className="leading-relaxed whitespace-pre-line">{msg.text}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Bottom Footer */}
        <div className="mt-4 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
          <span>BillFlow Cloud Platform • Support Portal</span>
        </div>
      </div>
    </div>
  );
};

export default ContactSupportPage;
