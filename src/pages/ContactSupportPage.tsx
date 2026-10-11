import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Zap, ArrowLeft, Mail, Phone, Clock, Send,
  CheckCircle2, AlertCircle, Headphones, User,
  FileText, ShieldCheck, HelpCircle, Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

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

const CATEGORIES = [
  { value: '', label: 'Select an issue category...' },
  { value: 'account', label: 'Account Access & Login Issues' },
  { value: 'billing', label: 'Billing & Invoice Generation' },
  { value: 'subscription', label: 'Subscription, Plans & Upgrades' },
  { value: 'gst', label: 'GST Reports & Tax Calculations' },
  { value: 'inventory', label: 'Inventory & Stock Management' },
  { value: 'technical', label: 'Technical Glitch / Bug Report' },
  { value: 'other', label: 'General Inquiry / Other' },
];

export const ContactSupportPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useApp();

  const [formData, setFormData] = useState<SupportFormState>({
    name: '',
    email: '',
    category: '',
    subject: '',
    message: '',
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [submittedData, setSubmittedData] = useState<{
    ticketId: string;
    submittedAt: string;
    details: SupportFormState;
  } | null>(null);

  const validate = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Full name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email address is required';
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
      newErrors.message = 'Please describe your inquiry or problem';
    } else if (formData.message.trim().length < 10) {
      newErrors.message = 'Message must be at least 10 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      showToast('Please fix the errors in the form', 'error');
      return;
    }

    setLoading(true);

    // Simulate form submission for frontend demonstration
    setTimeout(() => {
      const ticketId = 'TKT-' + Math.floor(100000 + Math.random() * 900000);
      const submittedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ', Today';

      setSubmittedData({
        ticketId,
        submittedAt,
        details: { ...formData },
      });
      setLoading(false);
      showToast('Support request demo submitted successfully!', 'success');
    }, 700);
  };

  const handleReset = () => {
    setFormData({
      name: '',
      email: '',
      category: '',
      subject: '',
      message: '',
    });
    setErrors({});
    setSubmittedData(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between relative overflow-hidden py-8 px-4 sm:px-6 lg:px-8">
      {/* Background decoration */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-primary-600/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl" />
      </div>

      <div className="max-w-5xl w-full mx-auto relative z-10 my-auto">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between mb-6">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-primary-600 transition-colors bg-white px-3.5 py-2 rounded-xl border border-slate-200/80 shadow-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Login</span>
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
          {/* Left Column: Context, Information & Contact Channels */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
              <div className="absolute -right-12 -bottom-12 w-48 h-48 bg-primary-500/20 rounded-full blur-2xl" />

              <div className="relative z-10 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-primary-300 text-xs font-semibold backdrop-blur-xs">
                  <Headphones className="w-3.5 h-3.5" />
                  <span>Customer Care & Technical Help</span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
                  Contact Support
                </h1>

                <p className="text-slate-300 text-sm leading-relaxed">
                  Have questions about your billing account, subscription plans, or need technical assistance? Our dedicated support team is here to assist you.
                </p>

                <div className="pt-4 border-t border-white/10 space-y-3.5">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Mail className="w-4 h-4 text-primary-400" />
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Email Support</div>
                      <div className="text-sm font-semibold text-white font-mono">support@billflow.in</div>
                      <div className="text-[11px] text-slate-400">Response within 2 hours</div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Phone className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Toll-Free Helpline</div>
                      <div className="text-sm font-semibold text-white font-mono">+91 1800 200 4567</div>
                      <div className="text-[11px] text-slate-400">Toll-free across India</div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Clock className="w-4 h-4 text-amber-400" />
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Business Operating Hours</div>
                      <div className="text-sm font-medium text-white">Monday – Saturday</div>
                      <div className="text-[11px] text-slate-400">9:00 AM – 7:00 PM IST</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Tips / Security Box */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <ShieldCheck className="w-4 h-4 text-primary-600" />
                <span>Quick Resolution Guidance</span>
              </div>
              <ul className="text-xs text-slate-600 space-y-2 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-1.5 shrink-0" />
                  <span><strong>Login Issues:</strong> Try using the one-click demo credentials on the login screen if testing offline.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-1.5 shrink-0" />
                  <span><strong>GST & Invoices:</strong> Invoice numbering and tax preferences can be updated directly from Store Settings.</span>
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
                      Fill out the details below and our team will get back to you shortly.
                    </p>
                  </div>

                  {/* Demo Simulation Notice */}
                  <div className="mb-5 p-3.5 bg-amber-50 border border-amber-200/70 rounded-2xl flex items-start gap-2.5 text-xs text-amber-800">
                    <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Frontend Demonstration:</span> Submitting this form tests local client-side validation and simulated ticket generation. No real email will be transmitted.
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                    {/* Name & Email Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Name */}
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

                      {/* Email */}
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
                          {CATEGORIES.map((c) => (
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

                    {/* Message Area */}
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
                        to="/login"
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
                            <span>Submitting Demo Ticket...</span>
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
                /* Success Feedback State */
                <div className="py-6 text-center space-y-6 animate-fade-in">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-xs border border-emerald-100">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>

                  <div className="space-y-1">
                    <h2 className="text-xl font-black text-slate-900 tracking-tight">
                      Support Request Simulated
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                      Your test support inquiry has been recorded in the frontend demo session.
                    </p>
                  </div>

                  {/* Ticket Summary Card */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 text-left space-y-3 max-w-md mx-auto text-xs">
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
                      <span className="text-slate-500 font-medium">Demo Ticket ID</span>
                      <span className="font-mono font-bold text-primary-600 bg-primary-50 px-2 py-0.5 rounded-md border border-primary-100">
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
                        <span className="font-semibold text-slate-800">
                          {CATEGORIES.find((c) => c.value === submittedData.details.category)?.label || submittedData.details.category}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Logged At</span>
                        <span className="font-semibold text-slate-800">{submittedData.submittedAt}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Subject</span>
                      <span className="font-medium text-slate-800">{submittedData.details.subject}</span>
                    </div>
                  </div>

                  {/* Demo disclaimer */}
                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/60 text-xs text-amber-800 max-w-md mx-auto">
                    <strong>Note:</strong> This is a UI demo only. In production, this would be routed to <code className="font-mono text-amber-900">support@billflow.in</code> with automated tracking.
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
                      onClick={() => navigate('/login')}
                      className="btn-primary w-full sm:w-auto px-6 py-2.5 text-xs font-bold shadow-md cursor-pointer"
                    >
                      Return to Login
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Security / Copyright Footer */}
        <div className="mt-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
          <span>BillFlow Cloud Platform • Support Portal Demo</span>
        </div>
      </div>
    </div>
  );
};

export default ContactSupportPage;
