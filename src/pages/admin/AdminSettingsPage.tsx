import React, { useMemo, useRef, useState } from 'react';
import {
  Save, ShieldCheck, Palette, Clock, Wallet, Mail, Bell, Lock,
  Database, FileText, Upload, Trash2, Eye, EyeOff, ExternalLink,
  AlertCircle, Info, History,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  PageHeader, Button, Input, Textarea, Select, ConfirmationModal,
} from '../../components/ui';
import { formatBusinessId } from '../../utils/businessId';

type SettingsSection =
  | 'general'
  | 'branding'
  | 'trial'
  | 'gateway'
  | 'email_sms'
  | 'notifications'
  | 'security'
  | 'backup'
  | 'legal';

const SECTIONS: { id: SettingsSection; label: string; icon: React.ElementType }[] = [
  { id: 'general', label: 'General', icon: ShieldCheck },
  { id: 'branding', label: 'Branding', icon: Palette },
  { id: 'trial', label: 'Trial Settings', icon: Clock },
  { id: 'gateway', label: 'Payment Gateway', icon: Wallet },
  { id: 'email_sms', label: 'Email & SMS', icon: Mail },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Security', icon: Lock },
  { id: 'backup', label: 'Backup', icon: Database },
  { id: 'legal', label: 'Terms & Privacy', icon: FileText },
];

interface TrialExtensionRecord {
  id: string;
  businessId: string;
  businessName: string;
  previousExpiry: string;
  newExpiry: string;
  reason: string;
  adminName: string;
  timestamp: string;
}

interface PersistedSettingsExt {
  websiteUrl: string;
  primaryColor: string;
  logoDataUrl: string | null;
  faviconDataUrl: string | null;
  blockAfterTrialExpiry: boolean;
  trialExtensions: TrialExtensionRecord[];
  gatewayProvider: 'razorpay' | 'stripe';
  gatewayApiKey: string;
  smtpHost: string;
  smtpPort: string;
  smtpUsername: string;
  smtpSenderEmail: string;
  smsProvider: string;
  smsSenderId: string;
  notifyFailedPayments: boolean;
  notifyTrialExpiry: boolean;
  notifyWeeklyDigest: boolean;
  notifySubExpiry: boolean;
  notifyAccountSuspension: boolean;
  enforceAdminMfa: boolean;
  passwordMinLength: string;
  requireSpecialChars: boolean;
  sessionTimeoutMins: string;
  maxFailedAttempts: string;
  lockoutDurationMins: string;
  autoBackup: boolean;
  backupRetentionDays: string;
  termsUrl: string;
  privacyUrl: string;
  refundUrl: string;
  effectiveDate: string;
  lastUpdatedDate: string;
}

const STORAGE_KEY = 'billflow_platform_settings_ext_v1';

const loadExtSettings = (fallbackEmail: string): PersistedSettingsExt => {
  const defaults: PersistedSettingsExt = {
    websiteUrl: '',
    primaryColor: '#4f46e5',
    logoDataUrl: null,
    faviconDataUrl: null,
    blockAfterTrialExpiry: true,
    trialExtensions: [],
    gatewayProvider: 'razorpay',
    gatewayApiKey: '',
    smtpHost: '',
    smtpPort: '587',
    smtpUsername: '',
    smtpSenderEmail: fallbackEmail,
    smsProvider: 'MSG91',
    smsSenderId: 'BLFLOW',
    notifyFailedPayments: true,
    notifyTrialExpiry: true,
    notifyWeeklyDigest: true,
    notifySubExpiry: true,
    notifyAccountSuspension: true,
    enforceAdminMfa: true,
    passwordMinLength: '8',
    requireSpecialChars: true,
    sessionTimeoutMins: '30',
    maxFailedAttempts: '5',
    lockoutDurationMins: '15',
    autoBackup: true,
    backupRetentionDays: '30',
    termsUrl: 'https://billflow.in/terms',
    privacyUrl: 'https://billflow.in/privacy',
    refundUrl: 'https://billflow.in/refund-policy',
    effectiveDate: '2026-01-01',
    lastUpdatedDate: '2026-12-23',
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...(JSON.parse(raw) as Partial<PersistedSettingsExt>) };
  } catch {
    return defaults;
  }
};

const isValidHttpUrl = (value: string): boolean => {
  if (!value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const addDaysIso = (baseIso: string, days: number): string => {
  const parsed = baseIso ? new Date(`${baseIso.slice(0, 10)}T00:00:00`) : new Date();
  if (Number.isNaN(parsed.getTime())) return baseIso;
  parsed.setDate(parsed.getDate() + days);
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const AdminSettingsPage: React.FC = () => {
  const { adminSettings, updateAdminSettings, tenants, showToast } = useApp();
  const initialExt = useMemo(() => loadExtSettings(adminSettings.supportEmail), [adminSettings.supportEmail]);

  const [section, setSection] = useState<SettingsSection>('general');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // General
  const [platformName, setPlatformName] = useState(adminSettings.platformName);
  const [supportEmail, setSupportEmail] = useState(adminSettings.supportEmail);
  const [contactPhone, setContactPhone] = useState(adminSettings.contactPhone);
  const [companyLegalName, setCompanyLegalName] = useState(adminSettings.companyLegalName);
  const [gstin, setGstin] = useState(adminSettings.gstin);
  const [websiteUrl, setWebsiteUrl] = useState(initialExt.websiteUrl);
  const [defaultCurrency, setDefaultCurrency] = useState(adminSettings.defaultCurrency || 'INR');
  const [address, setAddress] = useState(adminSettings.address);

  // Branding
  const [primaryColor, setPrimaryColor] = useState(initialExt.primaryColor);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(initialExt.logoDataUrl);
  const [faviconDataUrl, setFaviconDataUrl] = useState<string | null>(initialExt.faviconDataUrl);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);

  // Trial Settings
  const [trialDays, setTrialDays] = useState(String(adminSettings.trialDays || 14));
  const [blockAfterTrialExpiry, setBlockAfterTrialExpiry] = useState(initialExt.blockAfterTrialExpiry);
  const [trialExtensions, setTrialExtensions] = useState<TrialExtensionRecord[]>(initialExt.trialExtensions);
  const trialBusinesses = useMemo(
    () => tenants.filter(t => t.status === 'trial' || t.status === 'expired'),
    [tenants]
  );
  const [extBusinessId, setExtBusinessId] = useState(trialBusinesses[0]?.id || '');
  const [extDays, setExtDays] = useState('7');
  const [extReason, setExtReason] = useState('');

  // Payment Gateway (secrets kept in memory only, never persisted to localStorage)
  const [gatewayProvider, setGatewayProvider] = useState<'razorpay' | 'stripe'>(initialExt.gatewayProvider);
  const [paymentGatewayLive, setPaymentGatewayLive] = useState(adminSettings.paymentGatewayLive);
  const [gatewayApiKey, setGatewayApiKey] = useState(initialExt.gatewayApiKey);
  const [gatewaySecretKey, setGatewaySecretKey] = useState('');
  const [showGatewaySecret, setShowGatewaySecret] = useState(false);

  // Email & SMS (SMTP password kept in memory only)
  const [smtpHost, setSmtpHost] = useState(initialExt.smtpHost);
  const [smtpPort, setSmtpPort] = useState(initialExt.smtpPort);
  const [smtpUsername, setSmtpUsername] = useState(initialExt.smtpUsername);
  const [smtpPassword, setSmtpPassword] = useState('');
  const [showSmtpPassword, setShowSmtpPassword] = useState(false);
  const [smtpSenderEmail, setSmtpSenderEmail] = useState(initialExt.smtpSenderEmail);
  const [smsProvider, setSmsProvider] = useState(initialExt.smsProvider);
  const [smsSenderId, setSmsSenderId] = useState(initialExt.smsSenderId);

  // Notifications
  const [notifyFailedPayments, setNotifyFailedPayments] = useState(initialExt.notifyFailedPayments);
  const [notifyTrialExpiry, setNotifyTrialExpiry] = useState(initialExt.notifyTrialExpiry);
  const [notifyWeeklyDigest, setNotifyWeeklyDigest] = useState(initialExt.notifyWeeklyDigest);
  const [notifySubExpiry, setNotifySubExpiry] = useState(initialExt.notifySubExpiry);
  const [notifyAccountSuspension, setNotifyAccountSuspension] = useState(initialExt.notifyAccountSuspension);

  // Security
  const [enforceAdminMfa, setEnforceAdminMfa] = useState(initialExt.enforceAdminMfa);
  const [maintenanceMode, setMaintenanceMode] = useState(adminSettings.maintenanceMode);
  const [passwordMinLength, setPasswordMinLength] = useState(initialExt.passwordMinLength);
  const [requireSpecialChars, setRequireSpecialChars] = useState(initialExt.requireSpecialChars);
  const [sessionTimeoutMins, setSessionTimeoutMins] = useState(initialExt.sessionTimeoutMins);
  const [maxFailedAttempts, setMaxFailedAttempts] = useState(initialExt.maxFailedAttempts);
  const [lockoutDurationMins, setLockoutDurationMins] = useState(initialExt.lockoutDurationMins);

  // Backup
  const [autoBackup, setAutoBackup] = useState(initialExt.autoBackup);
  const [backupRetentionDays, setBackupRetentionDays] = useState(initialExt.backupRetentionDays);
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);

  // Terms & Privacy
  const [termsUrl, setTermsUrl] = useState(initialExt.termsUrl);
  const [privacyUrl, setPrivacyUrl] = useState(initialExt.privacyUrl);
  const [refundUrl, setRefundUrl] = useState(initialExt.refundUrl);
  const [effectiveDate, setEffectiveDate] = useState(initialExt.effectiveDate);
  const [lastUpdatedDate, setLastUpdatedDate] = useState(initialExt.lastUpdatedDate);

  const persistExt = (patch?: Partial<PersistedSettingsExt>) => {
    const payload: PersistedSettingsExt = {
      websiteUrl: websiteUrl.trim(),
      primaryColor,
      logoDataUrl,
      faviconDataUrl,
      blockAfterTrialExpiry,
      trialExtensions,
      gatewayProvider,
      gatewayApiKey: gatewayApiKey.trim(),
      smtpHost: smtpHost.trim(),
      smtpPort: smtpPort.trim(),
      smtpUsername: smtpUsername.trim(),
      smtpSenderEmail: smtpSenderEmail.trim(),
      smsProvider: smsProvider.trim(),
      smsSenderId: smsSenderId.trim().toUpperCase(),
      notifyFailedPayments,
      notifyTrialExpiry,
      notifyWeeklyDigest,
      notifySubExpiry,
      notifyAccountSuspension,
      enforceAdminMfa,
      passwordMinLength,
      requireSpecialChars,
      sessionTimeoutMins,
      maxFailedAttempts,
      lockoutDurationMins,
      autoBackup,
      backupRetentionDays,
      termsUrl: termsUrl.trim(),
      privacyUrl: privacyUrl.trim(),
      refundUrl: refundUrl.trim(),
      effectiveDate,
      lastUpdatedDate,
      ...(patch || {}),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues for large data URLs.
    }
  };

  const handleImageUpload = (
    file: File | undefined,
    setter: (dataUrl: string | null) => void,
    label: string
  ) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast(`Invalid ${label} file. Please upload a PNG, JPG, SVG, or WebP image.`, 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast(`${label} must be 2 MB or smaller.`, 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setter(typeof reader.result === 'string' ? reader.result : null);
      showToast(`${label} loaded. Click Save Settings to persist.`, 'info');
    };
    reader.readAsDataURL(file);
  };

  const handleExtendTrial = () => {
    const biz = trialBusinesses.find(t => t.id === extBusinessId);
    const daysNum = Number(extDays);
    if (!biz) {
      showToast('Select a trial or expired business to extend.', 'error');
      return;
    }
    if (!Number.isInteger(daysNum) || daysNum <= 0 || daysNum > 90) {
      showToast('Extension duration must be between 1 and 90 days.', 'error');
      return;
    }
    if (!extReason.trim()) {
      showToast('Please enter a reason for extending the trial.', 'error');
      return;
    }
    const prevExpiry = biz.trialExpiryDate || biz.renewalDate;
    const nextExpiry = addDaysIso(prevExpiry, daysNum);
    const record: TrialExtensionRecord = {
      id: `ext-${Date.now()}`,
      businessId: formatBusinessId(biz.id),
      businessName: biz.name,
      previousExpiry: prevExpiry,
      newExpiry: nextExpiry,
      reason: extReason.trim(),
      adminName: 'Super Admin',
      timestamp: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
    };
    const nextHistory = [record, ...trialExtensions];
    setTrialExtensions(nextHistory);
    persistExt({ trialExtensions: nextHistory });
    setExtReason('');
    showToast(`Trial extension recorded for ${biz.name} (+${daysNum} days). Backend sync required for live access.`, 'info');
  };

  const validateActiveSection = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (section === 'general') {
      if (!platformName.trim()) errs.platformName = 'Platform name is required.';
      if (!emailRe.test(supportEmail.trim())) errs.supportEmail = 'Enter a valid support email.';
      if (websiteUrl.trim() && !isValidHttpUrl(websiteUrl)) {
        errs.websiteUrl = 'Enter a valid URL starting with http:// or https://.';
      }
    }
    if (section === 'trial') {
      const td = Number(trialDays);
      if (!Number.isInteger(td) || td < 1 || td > 90) {
        errs.trialDays = 'Trial duration must be between 1 and 90 days.';
      }
    }
    if (section === 'email_sms') {
      const port = Number(smtpPort);
      if (smtpPort.trim() && (!Number.isInteger(port) || port < 1 || port > 65535)) {
        errs.smtpPort = 'SMTP port must be between 1 and 65535.';
      }
      if (smtpSenderEmail.trim() && !emailRe.test(smtpSenderEmail.trim())) {
        errs.smtpSenderEmail = 'Enter a valid SMTP sender email.';
      }
    }
    if (section === 'security') {
      const minLen = Number(passwordMinLength);
      if (!Number.isInteger(minLen) || minLen < 6 || minLen > 32) {
        errs.passwordMinLength = 'Password length must be between 6 and 32.';
      }
      const timeout = Number(sessionTimeoutMins);
      if (!Number.isInteger(timeout) || timeout < 5 || timeout > 1440) {
        errs.sessionTimeoutMins = 'Session timeout must be between 5 and 1440 minutes.';
      }
      const attempts = Number(maxFailedAttempts);
      if (!Number.isInteger(attempts) || attempts < 3 || attempts > 20) {
        errs.maxFailedAttempts = 'Max failed attempts must be between 3 and 20.';
      }
      const lockout = Number(lockoutDurationMins);
      if (!Number.isInteger(lockout) || lockout < 1 || lockout > 1440) {
        errs.lockoutDurationMins = 'Lockout duration must be between 1 and 1440 minutes.';
      }
    }
    if (section === 'backup') {
      const ret = Number(backupRetentionDays);
      if (!Number.isInteger(ret) || ret < 1 || ret > 365) {
        errs.backupRetentionDays = 'Retention period must be between 1 and 365 days.';
      }
    }
    if (section === 'legal') {
      if (termsUrl.trim() && !isValidHttpUrl(termsUrl)) errs.termsUrl = 'Enter a valid http/https URL.';
      if (privacyUrl.trim() && !isValidHttpUrl(privacyUrl)) errs.privacyUrl = 'Enter a valid http/https URL.';
      if (refundUrl.trim() && !isValidHttpUrl(refundUrl)) errs.refundUrl = 'Enter a valid http/https URL.';
    }
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateActiveSection();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      showToast('Please fix validation errors before saving.', 'error');
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 250));
      updateAdminSettings({
        platformName: platformName.trim(),
        supportEmail: supportEmail.trim(),
        contactPhone: contactPhone.trim(),
        companyLegalName: companyLegalName.trim(),
        gstin: gstin.trim().toUpperCase(),
        address: address.trim(),
        defaultCurrency,
        trialDays: Number(trialDays) || 14,
        paymentGatewayLive,
        maintenanceMode,
      });
      persistExt();
    } finally {
      setSaving(false);
    }
  };

  const openPreviewUrl = (url: string, label: string) => {
    if (!url.trim() || !isValidHttpUrl(url)) {
      showToast(`Enter a valid ${label} URL first.`, 'error');
      return;
    }
    window.open(url.trim(), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Settings"
        subtitle="Configure SaaS identity, branding, trial rules, gateways, security, backups, and legal policies."
        breadcrumbs={[
          { label: 'Admin', to: '/admin/dashboard' },
          { label: 'Platform Settings' },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Exactly 9 Settings Tabs */}
        <nav
          aria-label="Platform settings sections"
          className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-2 shadow-sm flex lg:flex-col gap-1 overflow-x-auto scrollbar-thin"
        >
          {SECTIONS.map(item => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setErrors({});
                }}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Settings Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-9 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5"
        >
          {/* 1. General */}
          {section === 'general' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">General Settings</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Platform Name" value={platformName} onChange={e => setPlatformName(e.target.value)} required error={errors.platformName} />
                <Input label="Support Email" type="email" value={supportEmail} onChange={e => setSupportEmail(e.target.value)} required error={errors.supportEmail} />
                <Input label="Contact Phone" value={contactPhone} onChange={e => setContactPhone(e.target.value)} />
                <Input label="Company Legal Name" value={companyLegalName} onChange={e => setCompanyLegalName(e.target.value)} />
                <Input label="GSTIN (Optional)" value={gstin} onChange={e => setGstin(e.target.value.toUpperCase())} className="font-mono uppercase" />
                <Input label="Website URL (Optional)" type="url" placeholder="https://billflow.in" value={websiteUrl} onChange={e => setWebsiteUrl(e.target.value)} error={errors.websiteUrl} />
                <Select
                  label="Default Currency"
                  value={defaultCurrency}
                  onChange={e => setDefaultCurrency(e.target.value)}
                  options={[
                    { label: 'INR (₹)', value: 'INR' },
                    { label: 'USD ($)', value: 'USD' },
                  ]}
                />
              </div>
              <Textarea label="Registered Address" value={address} onChange={e => setAddress(e.target.value)} rows={2} />
            </div>
          )}

          {/* 2. Branding */}
          {section === 'branding' && (
            <div className="space-y-5">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">Branding</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Product Display Name" value={platformName} onChange={e => setPlatformName(e.target.value)} />
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Primary Accent Color</label>
                  <div className="flex items-center gap-3">
                    <input type="color" value={primaryColor} onChange={e => setPrimaryColor(e.target.value)} className="w-10 h-10 rounded-lg border border-slate-200 cursor-pointer" />
                    <span className="font-mono text-xs text-slate-700">{primaryColor}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Logo Upload */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
                  <p className="text-xs font-semibold text-slate-800">Platform Logo</p>
                  <div className="h-20 rounded-xl bg-white border border-dashed border-slate-300 flex items-center justify-center overflow-hidden">
                    {logoDataUrl ? (
                      <img src={logoDataUrl} alt="Platform logo preview" className="max-h-16 max-w-full object-contain" />
                    ) : (
                      <span className="text-[11px] text-slate-400">No logo uploaded</span>
                    )}
                  </div>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={e => handleImageUpload(e.target.files?.[0], setLogoDataUrl, 'Logo')}
                  />
                  <div className="flex items-center gap-2">
                    <Button type="button" size="sm" variant="secondary" leftIcon={Upload} onClick={() => logoInputRef.current?.click()}>
                      {logoDataUrl ? 'Replace' : 'Upload Logo'}
                    </Button>
                    {logoDataUrl && (
                      <Button type="button" size="sm" variant="danger-outline" leftIcon={Trash2} onClick={() => setLogoDataUrl(null)}>
                        Remove
                      </Button>
                    )}
                  </div>
                </div>

                {/* Favicon Upload */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
                  <p className="text-xs font-semibold text-slate-800">Favicon</p>
                  <div className="h-20 rounded-xl bg-white border border-dashed border-slate-300 flex items-center justify-center overflow-hidden">
                    {faviconDataUrl ? (
                      <img src={faviconDataUrl} alt="Favicon preview" className="w-10 h-10 object-contain" />
                    ) : (
                      <span className="text-[11px] text-slate-400">No favicon uploaded</span>
                    )}
                  </div>
                  <input
                    ref={faviconInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={e => handleImageUpload(e.target.files?.[0], setFaviconDataUrl, 'Favicon')}
                  />
                  <div className="flex items-center gap-2">
                    <Button type="button" size="sm" variant="secondary" leftIcon={Upload} onClick={() => faviconInputRef.current?.click()}>
                      {faviconDataUrl ? 'Replace' : 'Upload Favicon'}
                    </Button>
                    {faviconDataUrl && (
                      <Button type="button" size="sm" variant="danger-outline" leftIcon={Trash2} onClick={() => setFaviconDataUrl(null)}>
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* Login Page Branding Preview */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">Login Page Branding Preview</p>
                <div className="rounded-2xl overflow-hidden border border-slate-200 grid grid-cols-1 sm:grid-cols-2">
                  <div className="p-5 text-white space-y-2" style={{ backgroundColor: primaryColor }}>
                    <div className="flex items-center gap-2">
                      {logoDataUrl ? (
                        <img src={logoDataUrl} alt="Preview logo" className="h-7 w-auto object-contain bg-white/90 rounded p-0.5" />
                      ) : (
                        <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center font-bold text-xs">
                          {(platformName || 'B').slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <span className="font-bold text-sm">{platformName || 'BillFlow Cloud'}</span>
                    </div>
                    <p className="text-[11px] text-white/85">Smart SaaS Billing &amp; Business Management</p>
                  </div>
                  <div className="p-5 bg-white flex flex-col justify-center space-y-2">
                    <p className="text-xs font-bold text-slate-900">Sign in to {platformName || 'BillFlow Cloud'}</p>
                    <div className="h-7 rounded-lg bg-slate-100 border border-slate-200" />
                    <div className="h-7 rounded-lg text-white text-[11px] font-semibold flex items-center justify-center" style={{ backgroundColor: primaryColor }}>
                      Sign In
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. Trial Settings */}
          {section === 'trial' && (
            <div className="space-y-5">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">Trial Settings</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Free Trial Duration (Days)"
                  type="number"
                  min={1}
                  max={90}
                  value={trialDays}
                  onChange={e => setTrialDays(e.target.value)}
                  error={errors.trialDays}
                  hint="Default: 14 days. Separate from paid subscription plans."
                />
                <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-100 text-xs text-indigo-900 space-y-1">
                  <p className="font-bold">Trial Expiry Reminders</p>
                  <p className="text-[11px] text-indigo-800">Triggered at <strong>7, 3, and 1 days</strong> before trial expiry.</p>
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={blockAfterTrialExpiry}
                  onChange={e => setBlockAfterTrialExpiry(e.target.checked)}
                  className="w-4 h-4 rounded text-primary-600 mt-0.5"
                />
                <span>
                  <strong>Trial Expiry Behaviour:</strong> Automatically block Owner Dashboard access after trial expiry until a paid plan is activated.
                </span>
              </label>

              {/* Extend Trial */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
                <h4 className="text-xs font-bold text-slate-900">Extend Business Trial</h4>
                {trialBusinesses.length === 0 ? (
                  <p className="text-[11px] text-slate-500">No trial or expired businesses available to extend.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <Select
                      label="Business"
                      value={extBusinessId}
                      onChange={e => setExtBusinessId(e.target.value)}
                      options={trialBusinesses.map(t => ({
                        label: `${t.name} (${formatBusinessId(t.id)})`,
                        value: t.id,
                      }))}
                    />
                    <Input label="Additional Days" type="number" min={1} max={90} value={extDays} onChange={e => setExtDays(e.target.value)} />
                    <Input label="Reason" placeholder="e.g. Onboarding delay" value={extReason} onChange={e => setExtReason(e.target.value)} />
                  </div>
                )}
                <div className="flex justify-end">
                  <Button type="button" size="sm" variant="secondary" onClick={handleExtendTrial} disabled={trialBusinesses.length === 0}>
                    Extend Trial
                  </Button>
                </div>
              </div>

              {/* Trial Extension History */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-slate-500" />
                  Trial Extension History
                </h4>
                {trialExtensions.length === 0 ? (
                  <p className="text-[11px] text-slate-400 italic p-3 rounded-xl border border-dashed border-slate-200">
                    No trial extensions recorded yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="table-base text-[11px]">
                      <thead>
                        <tr>
                          <th>Business</th>
                          <th>Previous Expiry</th>
                          <th>New Expiry</th>
                          <th>Reason</th>
                          <th>Admin</th>
                          <th>Timestamp</th>
                        </tr>
                      </thead>
                      <tbody>
                        {trialExtensions.map(rec => (
                          <tr key={rec.id}>
                            <td className="font-semibold text-slate-900">{rec.businessName}</td>
                            <td className="font-mono">{rec.previousExpiry}</td>
                            <td className="font-mono font-bold text-emerald-700">{rec.newExpiry}</td>
                            <td>{rec.reason}</td>
                            <td>{rec.adminName}</td>
                            <td className="text-slate-500">{rec.timestamp}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. Payment Gateway */}
          {section === 'gateway' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">Payment Gateway</h3>

              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Integration Status: Not Connected (Mock / Simulated UI)</p>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Gateway Status: <strong>Not Connected</strong> • Webhook Status: <strong>Not Configured</strong>. No real payment gateway API calls are made in this frontend-only build.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Active Provider"
                  value={gatewayProvider}
                  onChange={e => setGatewayProvider(e.target.value as 'razorpay' | 'stripe')}
                  options={[
                    { label: 'Razorpay (India UPI / Cards)', value: 'razorpay' },
                    { label: 'Stripe', value: 'stripe' },
                  ]}
                />
                <div className="flex items-center gap-2.5 sm:pt-6">
                  <input
                    id="pg-live-mode"
                    type="checkbox"
                    checked={paymentGatewayLive}
                    onChange={e => setPaymentGatewayLive(e.target.checked)}
                    className="w-4 h-4 rounded text-primary-600"
                  />
                  <label htmlFor="pg-live-mode" className="text-xs font-medium text-slate-700 cursor-pointer">
                    {paymentGatewayLive ? 'Live Mode (Simulated Toggle)' : 'Test Mode'}
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="API Key" placeholder="rzp_test_xxxxxxxx" value={gatewayApiKey} onChange={e => setGatewayApiKey(e.target.value)} className="font-mono" />
                <div className="space-y-1.5">
                  <label htmlFor="pg-secret" className="block text-xs font-semibold text-slate-700">Secret Key (Masked)</label>
                  <div className="relative">
                    <input
                      id="pg-secret"
                      type={showGatewaySecret ? 'text' : 'password'}
                      value={gatewaySecretKey}
                      onChange={e => setGatewaySecretKey(e.target.value)}
                      placeholder="Not persisted in browser storage"
                      className="input-base pr-10 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowGatewaySecret(prev => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label={showGatewaySecret ? 'Hide secret key' : 'Show secret key'}
                    >
                      {showGatewaySecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  showToast('Payment gateway backend is not connected yet. No live connection test was run.', 'warning')
                }
              >
                Test Connection
              </Button>
            </div>
          )}

          {/* 5. Email & SMS */}
          {section === 'email_sms' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">Email &amp; SMS</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="font-semibold text-slate-700">Email Connection Status</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                    Not Connected
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="font-semibold text-slate-700">SMS Connection Status</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                    Not Connected
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="SMTP Host" placeholder="smtp.example.com" value={smtpHost} onChange={e => setSmtpHost(e.target.value)} />
                <Input label="SMTP Port" type="number" value={smtpPort} onChange={e => setSmtpPort(e.target.value)} error={errors.smtpPort} />
                <Input label="SMTP Username" value={smtpUsername} onChange={e => setSmtpUsername(e.target.value)} />
                <div className="space-y-1.5">
                  <label htmlFor="smtp-pass" className="block text-xs font-semibold text-slate-700">SMTP Password (Masked)</label>
                  <div className="relative">
                    <input
                      id="smtp-pass"
                      type={showSmtpPassword ? 'text' : 'password'}
                      value={smtpPassword}
                      onChange={e => setSmtpPassword(e.target.value)}
                      placeholder="Not persisted in browser storage"
                      className="input-base pr-10 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSmtpPassword(prev => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label={showSmtpPassword ? 'Hide SMTP password' : 'Show SMTP password'}
                    >
                      {showSmtpPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <Input label="SMTP Sender Email" type="email" value={smtpSenderEmail} onChange={e => setSmtpSenderEmail(e.target.value)} error={errors.smtpSenderEmail} />
                <Input label="SMS Provider" placeholder="e.g. MSG91, Twilio" value={smsProvider} onChange={e => setSmsProvider(e.target.value)} />
                <Input label="SMS DLT Sender ID" value={smsSenderId} onChange={e => setSmsSenderId(e.target.value.toUpperCase())} maxLength={6} className="font-mono uppercase" />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => showToast('SMTP backend is not connected yet. Test email was not sent.', 'warning')}
                >
                  Test Email
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => showToast('SMS gateway backend is not connected yet. Test SMS was not sent.', 'warning')}
                >
                  Test SMS
                </Button>
              </div>
            </div>
          )}

          {/* 6. Notifications */}
          {section === 'notifications' && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">Notifications</h3>
              {[
                { label: 'Alert Admins on Failed Subscription Payments', checked: notifyFailedPayments, onChange: setNotifyFailedPayments },
                { label: 'Notify Merchants Before Trial Expiry', checked: notifyTrialExpiry, onChange: setNotifyTrialExpiry },
                { label: 'Send Weekly MRR & Signup Digest Email', checked: notifyWeeklyDigest, onChange: setNotifyWeeklyDigest },
                { label: 'Subscription Expiry Reminder', checked: notifySubExpiry, onChange: setNotifySubExpiry },
                { label: 'Account Suspension Alert', checked: notifyAccountSuspension, onChange: setNotifyAccountSuspension },
              ].map(item => (
                <label key={item.label} className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50/50 text-xs text-slate-700 cursor-pointer">
                  <span className="font-medium">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={e => item.onChange(e.target.checked)}
                    className="w-4 h-4 rounded text-primary-600 cursor-pointer"
                  />
                </label>
              ))}
              <p className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-1">
                <Info className="w-3.5 h-3.5 shrink-0" />
                Trial reminder timing (7, 3, and 1 days before expiry) is configured in Trial Settings.
              </p>
            </div>
          )}

          {/* 7. Security */}
          {section === 'security' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">Security Policies</h3>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  These policies are saved for future backend enforcement. Server-side authentication logic must be connected before policies are enforced globally.
                </span>
              </div>

              <div className="space-y-2.5">
                <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={enforceAdminMfa} onChange={e => setEnforceAdminMfa(e.target.checked)} className="w-4 h-4 rounded text-primary-600" />
                  Enforce MFA for All Internal Admins
                </label>
                <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={maintenanceMode} onChange={e => setMaintenanceMode(e.target.checked)} className="w-4 h-4 rounded text-rose-600" />
                  Enable Platform Maintenance Mode Banner
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <Input label="Password Policy — Min Length" type="number" min={6} max={32} value={passwordMinLength} onChange={e => setPasswordMinLength(e.target.value)} error={errors.passwordMinLength} />
                <div className="flex items-center gap-2.5 sm:pt-6">
                  <input id="pw-special" type="checkbox" checked={requireSpecialChars} onChange={e => setRequireSpecialChars(e.target.checked)} className="w-4 h-4 rounded text-primary-600" />
                  <label htmlFor="pw-special" className="text-xs text-slate-700 cursor-pointer">Require uppercase, number &amp; special character</label>
                </div>
                <Input label="Session Timeout (Minutes)" type="number" min={5} max={1440} value={sessionTimeoutMins} onChange={e => setSessionTimeoutMins(e.target.value)} error={errors.sessionTimeoutMins} />
                <Input label="Maximum Failed Login Attempts" type="number" min={3} max={20} value={maxFailedAttempts} onChange={e => setMaxFailedAttempts(e.target.value)} error={errors.maxFailedAttempts} />
                <Input label="Login Lockout Duration (Minutes)" type="number" min={1} max={1440} value={lockoutDurationMins} onChange={e => setLockoutDurationMins(e.target.value)} error={errors.lockoutDurationMins} />
              </div>
            </div>
          )}

          {/* 8. Backup & Recovery */}
          {section === 'backup' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">Backup &amp; Recovery</h3>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>Database backup and restore operations require the backend server and are not connected in this frontend-only build.</span>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={autoBackup} onChange={e => setAutoBackup(e.target.checked)} className="w-4 h-4 rounded text-primary-600" />
                Daily Automated Encrypted Snapshot — Backup Time: <strong>02:00 AM IST</strong>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Backup Retention Period (Days)" type="number" min={1} max={365} value={backupRetentionDays} onChange={e => setBackupRetentionDays(e.target.value)} error={errors.backupRetentionDays} hint="Default: 30 days." />
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <p className="text-slate-400 font-medium">Last Successful Backup</p>
                  <p className="font-semibold text-slate-800 mt-0.5">No backup server connected</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => showToast('Backup service is not connected yet. No snapshot was created.', 'warning')}
                >
                  Manual Backup Now
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="danger-outline"
                  onClick={() => setShowRestoreConfirm(true)}
                >
                  Restore Backup
                </Button>
              </div>

              <div className="space-y-1.5 pt-1">
                <p className="text-xs font-bold text-slate-800">Backup History</p>
                <p className="text-[11px] text-slate-400 italic p-3 rounded-xl border border-dashed border-slate-200">
                  No backup snapshots recorded yet. Connect the backend database backup worker to populate history.
                </p>
              </div>
            </div>
          )}

          {/* 9. Terms & Privacy */}
          {section === 'legal' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">Terms &amp; Privacy</h3>

              {[
                { label: 'Terms of Service URL', value: termsUrl, setter: setTermsUrl, error: errors.termsUrl },
                { label: 'Privacy Policy URL', value: privacyUrl, setter: setPrivacyUrl, error: errors.privacyUrl },
                { label: 'Refund & Cancellation Policy URL', value: refundUrl, setter: setRefundUrl, error: errors.refundUrl },
              ].map(field => (
                <div key={field.label} className="flex items-end gap-2">
                  <div className="flex-1">
                    <Input label={field.label} type="url" value={field.value} onChange={e => field.setter(e.target.value)} error={field.error} />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    leftIcon={ExternalLink}
                    className="mb-0.5"
                    onClick={() => openPreviewUrl(field.value, field.label)}
                  >
                    Preview
                  </Button>
                </div>
              ))}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Effective Date" type="date" value={effectiveDate} onChange={e => setEffectiveDate(e.target.value)} />
                <Input label="Last Updated Date" type="date" value={lastUpdatedDate} onChange={e => setLastUpdatedDate(e.target.value)} />
              </div>
            </div>
          )}

          {/* Single Save Settings Button per Tab */}
          <div className="flex justify-end pt-4 border-t border-slate-100">
            <Button type="submit" leftIcon={Save} isLoading={saving} loadingText="Saving...">
              Save Settings
            </Button>
          </div>
        </form>
      </div>

      <ConfirmationModal
        isOpen={showRestoreConfirm}
        onClose={() => setShowRestoreConfirm(false)}
        onConfirm={() => {
          setShowRestoreConfirm(false);
          showToast('Restore service is not connected yet. No database changes were made.', 'warning');
        }}
        variant="danger"
        title="Confirm Backup Restore"
        description="Restoring a backup requires backend authorization and will overwrite current data. Proceed only when a verified backup server is connected."
        confirmText="Acknowledge"
      />
    </div>
  );
};

export default AdminSettingsPage;
