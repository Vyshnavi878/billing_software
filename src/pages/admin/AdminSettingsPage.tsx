import React, { useState } from 'react';
import {
  Save, Building2, ShieldCheck, Mail, Phone,
  MapPin, Sliders, Server, CreditCard,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AdminSettingsPage: React.FC = () => {
  const { adminSettings, updateAdminSettings, showToast } = useApp();

  const [platformName, setPlatformName] = useState(adminSettings.platformName);
  const [supportEmail, setSupportEmail] = useState(adminSettings.supportEmail);
  const [contactPhone, setContactPhone] = useState(adminSettings.contactPhone);

  const [companyLegalName, setCompanyLegalName] = useState(adminSettings.companyLegalName);
  const [gstin, setGstin] = useState(adminSettings.gstin);
  const [address, setAddress] = useState(adminSettings.address);
  const [city, setCity] = useState(adminSettings.city);
  const [state, setState] = useState(adminSettings.state);

  const [defaultCurrency, setDefaultCurrency] = useState(adminSettings.defaultCurrency);
  const [trialDays, setTrialDays] = useState(adminSettings.trialDays);
  const [dunningGracePeriodDays, setDunningGracePeriodDays] = useState(adminSettings.dunningGracePeriodDays);
  const [maintenanceMode, setMaintenanceMode] = useState(adminSettings.maintenanceMode);
  const [paymentGatewayLive, setPaymentGatewayLive] = useState(adminSettings.paymentGatewayLive);
  const [allowNewSignups, setAllowNewSignups] = useState(adminSettings.allowNewSignups);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateAdminSettings({
      platformName,
      supportEmail,
      contactPhone,
      companyLegalName,
      gstin,
      address,
      city,
      state,
      defaultCurrency,
      trialDays: Number(trialDays),
      dunningGracePeriodDays: Number(dunningGracePeriodDays),
      maintenanceMode,
      paymentGatewayLive,
      allowNewSignups,
    });
    showToast('Platform profile and configuration saved successfully');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Platform Settings & Company Profile</h1>
        <p className="text-xs text-slate-500 mt-1">
          Manage your SaaS corporate legal entity, operational contacts, and global configuration
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Platform Profile & Branding */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Platform Identity & Support</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Platform SaaS Brand Name *
              </label>
              <input
                type="text"
                required
                value={platformName}
                onChange={e => setPlatformName(e.target.value)}
                className="input-base py-2 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Support & Inquiries Email *
              </label>
              <input
                type="email"
                required
                value={supportEmail}
                onChange={e => setSupportEmail(e.target.value)}
                className="input-base py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Operations Phone Number
            </label>
            <input
              type="text"
              value={contactPhone}
              onChange={e => setContactPhone(e.target.value)}
              className="input-base py-2 text-xs font-mono"
            />
          </div>
        </div>

        {/* Section 2: Platform Business & Legal Details */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Building2 className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Platform Corporate Legal Details</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Registered Legal Entity *
              </label>
              <input
                type="text"
                required
                value={companyLegalName}
                onChange={e => setCompanyLegalName(e.target.value)}
                className="input-base py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Corporate Tax ID / GSTIN
              </label>
              <input
                type="text"
                value={gstin}
                onChange={e => setGstin(e.target.value)}
                className="input-base py-2 text-xs font-mono uppercase font-bold"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Registered Office Address
            </label>
            <input
              type="text"
              value={address}
              onChange={e => setAddress(e.target.value)}
              className="input-base py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={e => setCity(e.target.value)}
                className="input-base py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">State / Jurisdiction</label>
              <input
                type="text"
                value={state}
                onChange={e => setState(e.target.value)}
                className="input-base py-2 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Basic Configuration UI */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Sliders className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">SaaS Operational Configuration</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Default Currency</label>
              <select
                value={defaultCurrency}
                onChange={e => setDefaultCurrency(e.target.value)}
                className="input-base py-2 text-xs"
              >
                <option value="INR">INR (₹ Indian Rupee)</option>
                <option value="USD">USD ($ US Dollar)</option>
                <option value="EUR">EUR (€ Euro)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Free Trial Duration</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="60"
                  value={trialDays}
                  onChange={e => setTrialDays(Number(e.target.value))}
                  className="input-base py-2 text-xs"
                />
                <span className="text-xs text-slate-500 shrink-0">days</span>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Dunning Grace Period</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={dunningGracePeriodDays}
                  onChange={e => setDunningGracePeriodDays(Number(e.target.value))}
                  className="input-base py-2 text-xs"
                />
                <span className="text-xs text-slate-500 shrink-0">days</span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 divide-y divide-slate-100">
            <div className="flex items-center justify-between py-2.5">
              <div>
                <p className="text-xs font-bold text-slate-800">Platform Maintenance Mode</p>
                <p className="text-[11px] text-slate-500">
                  Suspends tenant storefronts and POS checkouts during platform infrastructure updates.
                </p>
              </div>
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={e => setMaintenanceMode(e.target.checked)}
                className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between py-2.5">
              <div>
                <p className="text-xs font-bold text-slate-800">Payment Gateway Live Mode</p>
                <p className="text-[11px] text-slate-500">
                  Enables live card and UPI recurring payments through Razorpay / Stripe gateway.
                </p>
              </div>
              <input
                type="checkbox"
                checked={paymentGatewayLive}
                onChange={e => setPaymentGatewayLive(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between py-2.5">
              <div>
                <p className="text-xs font-bold text-slate-800">Allow New Merchant Signups</p>
                <p className="text-[11px] text-slate-500">
                  Permit prospective business owners to register accounts via self-serve onboarding.
                </p>
              </div>
              <input
                type="checkbox"
                checked={allowNewSignups}
                onChange={e => setAllowNewSignups(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex items-center justify-end">
          <button type="submit" className="btn-primary text-xs py-2.5 px-6 shadow-sm">
            <Save className="w-4 h-4" />
            <span>Save Platform Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminSettingsPage;
