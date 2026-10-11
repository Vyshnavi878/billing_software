import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2, CheckCircle2, ChevronRight, ChevronLeft,
  FileText, Sparkles, Package, Receipt, ArrowRight,
  Shield, Printer, MapPin, Store,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const OnboardingPage: React.FC = () => {
  const navigate = useNavigate();
  const { store, updateStore, showToast } = useApp();

  const [currentStep, setCurrentStep] = useState(1);

  // Step 1: Store & GST Details
  const [storeName, setStoreName] = useState(store.name || 'Kumar Enterprises');
  const [tagline, setTagline] = useState(store.tagline || 'Quality Products & Reliable Service');
  const [isGstRegistered, setIsGstRegistered] = useState(true);
  const [gstin, setGstin] = useState(store.gstin || '29AABCK1234L1Z5');
  const [address, setAddress] = useState(store.address || 'Shop #14, MG Road Commercial Complex');
  const [city, setCity] = useState(store.city || 'Bengaluru');
  const [state, setState] = useState(store.state || 'Karnataka');
  const [pincode, setPincode] = useState(store.pincode || '560001');

  // Step 2: Invoice & POS Preferences
  const [invoicePrefix, setInvoicePrefix] = useState('INV-');
  const [startingNumber, setStartingNumber] = useState('1001');
  const [paperFormat, setPaperFormat] = useState<'a4' | 'thermal'>('a4');
  const [currency] = useState('INR (₹)');
  const [enableWhatsApp, setEnableWhatsApp] = useState(true);

  // Step 3: Selected Plan
  const [selectedPlan, setSelectedPlan] = useState<'starter' | 'growth' | 'enterprise'>('growth');

  const steps = [
    { num: 1, title: 'Store Profile', icon: Building2 },
    { num: 2, title: 'Invoice & POS', icon: FileText },
    { num: 3, title: 'Choose Plan', icon: Sparkles },
    { num: 4, title: 'Ready to Launch', icon: CheckCircle2 },
  ];

  const handleNext = () => {
    if (currentStep < 4) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleFinish = (target: string = '/') => {
    updateStore({
      name: storeName,
      tagline,
      gstin: isGstRegistered ? gstin : '',
      address,
      city,
      state,
      pincode,
    });
    showToast('Store setup completed! Welcome to BillFlow Pro.', 'success');
    navigate(target);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between py-8 px-4 sm:px-6 lg:px-8">
      {/* Top Header */}
      <div className="max-w-4xl mx-auto w-full mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center text-white shadow-md">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xl font-black text-slate-900 tracking-tight">
                Bill<span className="text-primary-600">Flow</span>
              </span>
              <span className="ml-2 text-[10px] font-bold text-slate-400 bg-slate-200/60 px-2 py-0.5 rounded-full uppercase">
                Setup Wizard
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleFinish('/')}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
          >
            Skip to Dashboard →
          </button>
        </div>

        {/* Stepper Progress */}
        <div className="mt-8">
          <div className="grid grid-cols-4 gap-2 sm:gap-4">
            {steps.map(step => {
              const StepIcon = step.icon;
              const isPast = currentStep > step.num;
              const isCurrent = currentStep === step.num;

              return (
                <div key={step.num} className="flex flex-col items-center text-center">
                  <div
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center font-bold text-xs sm:text-sm transition-all duration-200 ${
                      isPast
                        ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                        : isCurrent
                        ? 'bg-primary-600 text-white shadow-md shadow-primary-600/30 ring-4 ring-primary-100'
                        : 'bg-white border border-slate-200 text-slate-400'
                    }`}
                  >
                    {isPast ? <CheckCircle2 className="w-5 h-5" /> : <StepIcon className="w-4 h-4 sm:w-5 sm:h-5" />}
                  </div>
                  <span
                    className={`mt-2 text-[11px] sm:text-xs font-bold truncate max-w-full ${
                      isCurrent ? 'text-primary-700' : isPast ? 'text-slate-700' : 'text-slate-400'
                    }`}
                  >
                    {step.title}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="w-full bg-slate-200 h-1.5 rounded-full mt-4 overflow-hidden">
            <div
              className="bg-primary-600 h-full transition-all duration-300"
              style={{ width: `${(currentStep / 4) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Card Container */}
      <div className="max-w-3xl mx-auto w-full flex-1">
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xl p-6 sm:p-10">
          {/* STEP 1: Store Profile */}
          {currentStep === 1 && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Business & GST Profile
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Enter your business details as they should appear on customer invoices.
                </p>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Business / Trade Name *
                    </label>
                    <input
                      type="text"
                      value={storeName}
                      onChange={e => setStoreName(e.target.value)}
                      placeholder="e.g. Kumar Enterprises"
                      className="input-base text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Store Tagline / Slogan
                    </label>
                    <input
                      type="text"
                      value={tagline}
                      onChange={e => setTagline(e.target.value)}
                      placeholder="e.g. Electronics & Hardware Store"
                      className="input-base text-sm"
                    />
                  </div>
                </div>

                {/* GST Toggle */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        GST Registered Business
                      </h4>
                      <p className="text-xs text-slate-500">
                        Enable this if you have a GSTIN for tax invoice generation.
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isGstRegistered}
                        onChange={e => setIsGstRegistered(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600" />
                    </label>
                  </div>

                  {isGstRegistered && (
                    <div className="pt-2 border-t border-slate-200/60">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        15-Digit GSTIN *
                      </label>
                      <input
                        type="text"
                        value={gstin}
                        onChange={e => setGstin(e.target.value.toUpperCase())}
                        placeholder="29AABCK1234L1Z5"
                        maxLength={15}
                        className="input-base font-mono text-sm tracking-wider uppercase"
                      />
                    </div>
                  )}
                </div>

                {/* Address */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Store Address
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                    <textarea
                      rows={2}
                      value={address}
                      onChange={e => setAddress(e.target.value)}
                      placeholder="Shop address, street, landmark"
                      className="input-base pl-10 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                    <input
                      type="text"
                      value={city}
                      onChange={e => setCity(e.target.value)}
                      className="input-base text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">State</label>
                    <input
                      type="text"
                      value={state}
                      onChange={e => setState(e.target.value)}
                      className="input-base text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Pincode</label>
                    <input
                      type="text"
                      value={pincode}
                      onChange={e => setPincode(e.target.value)}
                      className="input-base text-sm font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Invoice & POS Preferences */}
          {currentStep === 2 && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Invoice & POS Preferences
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Customize numbering, print format, and delivery preferences.
                </p>
              </div>

              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Invoice Prefix
                    </label>
                    <input
                      type="text"
                      value={invoicePrefix}
                      onChange={e => setInvoicePrefix(e.target.value.toUpperCase())}
                      placeholder="INV-"
                      className="input-base font-mono text-sm uppercase"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Preview: <span className="font-mono font-bold text-slate-700">{invoicePrefix}{startingNumber}</span>
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Starting Invoice Number
                    </label>
                    <input
                      type="number"
                      value={startingNumber}
                      onChange={e => setStartingNumber(e.target.value)}
                      placeholder="1001"
                      className="input-base font-mono text-sm"
                    />
                  </div>
                </div>

                {/* Print Layout Format */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Default Printing Format
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setPaperFormat('a4')}
                      className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                        paperFormat === 'a4'
                          ? 'border-primary-600 bg-primary-50/40 ring-2 ring-primary-100 shadow-sm'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-primary-100 text-primary-700 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Standard A4 / A5</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Professional GST tax invoice with full tax breakup tables.
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaperFormat('thermal')}
                      className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                        paperFormat === 'thermal'
                          ? 'border-primary-600 bg-primary-50/40 ring-2 ring-primary-100 shadow-sm'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                        <Printer className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Thermal POS (3-Inch)</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Compact roll receipts ideal for fast retail counter checkout.
                        </p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Communication */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">
                      WhatsApp Invoice Sharing
                    </h4>
                    <p className="text-xs text-slate-500">
                      Enable one-click invoice PDF dispatch via WhatsApp API simulation.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableWhatsApp}
                    onChange={e => setEnableWhatsApp(e.target.checked)}
                    className="rounded border-slate-300 text-primary-600 focus:ring-primary-500 w-4 h-4"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Choose Plan */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Select Your Subscription Tier
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Start with a 14-day free trial on any plan. You can change or cancel anytime.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Starter */}
                <div
                  onClick={() => setSelectedPlan('starter')}
                  className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                    selectedPlan === 'starter'
                      ? 'border-primary-600 bg-primary-50/30 ring-2 ring-primary-100 shadow-md'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">Starter</h4>
                    <p className="text-xs text-slate-500 mt-0.5">For boutique shops</p>
                    <div className="mt-3">
                      <span className="text-2xl font-black text-slate-900">₹999</span>
                      <span className="text-xs text-slate-500"> /mo</span>
                    </div>
                    <ul className="mt-4 space-y-2 text-xs text-slate-600">
                      <li className="flex items-center gap-1.5">✓ 100 Invoices/mo</li>
                      <li className="flex items-center gap-1.5">✓ 50 Products</li>
                      <li className="flex items-center gap-1.5">✓ 1 Staff seat</li>
                    </ul>
                  </div>
                  <div className="mt-5">
                    <span
                      className={`block w-full py-2 text-center text-xs font-bold rounded-xl ${
                        selectedPlan === 'starter'
                          ? 'bg-primary-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {selectedPlan === 'starter' ? 'Selected' : 'Choose Starter'}
                    </span>
                  </div>
                </div>

                {/* Growth */}
                <div
                  onClick={() => setSelectedPlan('growth')}
                  className={`relative p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                    selectedPlan === 'growth'
                      ? 'border-primary-600 bg-primary-50/50 ring-2 ring-primary-200 shadow-xl'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-primary-600 to-indigo-600 text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-sm">
                    Recommended
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">Growth</h4>
                    <p className="text-xs text-slate-500 mt-0.5">For growing stores</p>
                    <div className="mt-3">
                      <span className="text-2xl font-black text-slate-900">₹2,499</span>
                      <span className="text-xs text-slate-500"> /mo</span>
                    </div>
                    <ul className="mt-4 space-y-2 text-xs text-slate-600">
                      <li className="flex items-center gap-1.5 font-bold text-slate-800">✓ Unlimited Invoices</li>
                      <li className="flex items-center gap-1.5">✓ 5,000 Products</li>
                      <li className="flex items-center gap-1.5">✓ 5 Staff logins</li>
                      <li className="flex items-center gap-1.5">✓ Full GST compliance</li>
                    </ul>
                  </div>
                  <div className="mt-5">
                    <span
                      className={`block w-full py-2 text-center text-xs font-bold rounded-xl ${
                        selectedPlan === 'growth'
                          ? 'bg-primary-600 text-white shadow-md'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {selectedPlan === 'growth' ? 'Selected' : 'Choose Growth'}
                    </span>
                  </div>
                </div>

                {/* Enterprise */}
                <div
                  onClick={() => setSelectedPlan('enterprise')}
                  className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                    selectedPlan === 'enterprise'
                      ? 'border-primary-600 bg-primary-50/30 ring-2 ring-primary-100 shadow-md'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">Enterprise</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Multi-branch stores</p>
                    <div className="mt-3">
                      <span className="text-2xl font-black text-slate-900">₹5,999</span>
                      <span className="text-xs text-slate-500"> /mo</span>
                    </div>
                    <ul className="mt-4 space-y-2 text-xs text-slate-600">
                      <li className="flex items-center gap-1.5 font-bold text-slate-800">✓ Unlimited Everything</li>
                      <li className="flex items-center gap-1.5">✓ Multi-branch tracking</li>
                      <li className="flex items-center gap-1.5">✓ 50 Staff seats</li>
                      <li className="flex items-center gap-1.5">✓ Dedicated manager</li>
                    </ul>
                  </div>
                  <div className="mt-5">
                    <span
                      className={`block w-full py-2 text-center text-xs font-bold rounded-xl ${
                        selectedPlan === 'enterprise'
                          ? 'bg-primary-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {selectedPlan === 'enterprise' ? 'Selected' : 'Choose Enterprise'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-emerald-800 text-xs flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  14-Day Free Trial activated. You will not be charged today. Manage or upgrade in Subscription settings.
                </span>
              </div>
            </div>
          )}

          {/* STEP 4: Ready to Launch */}
          {currentStep === 4 && (
            <div className="space-y-6 text-center animate-fade-in py-4">
              <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                  You're Ready to Bill!
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mt-1">
                  Your store <span className="font-bold text-slate-800">{storeName}</span> has been configured with GST compliance and starting invoice prefix <span className="font-mono font-bold text-slate-800">{invoicePrefix}</span>.
                </p>
              </div>

              {/* Quick actions grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl mx-auto pt-2">
                <button
                  type="button"
                  onClick={() => handleFinish('/billing/create')}
                  className="p-4 bg-slate-50 hover:bg-primary-50/50 rounded-2xl border border-slate-200 hover:border-primary-300 text-left transition-all cursor-pointer group"
                >
                  <Receipt className="w-6 h-6 text-primary-600 mb-2 group-hover:scale-110 transition-transform" />
                  <h4 className="text-xs font-bold text-slate-900">Create First Bill</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">Issue your first GST invoice</p>
                </button>

                <button
                  type="button"
                  onClick={() => handleFinish('/inventory')}
                  className="p-4 bg-slate-50 hover:bg-primary-50/50 rounded-2xl border border-slate-200 hover:border-primary-300 text-left transition-all cursor-pointer group"
                >
                  <Package className="w-6 h-6 text-indigo-600 mb-2 group-hover:scale-110 transition-transform" />
                  <h4 className="text-xs font-bold text-slate-900">Add Products</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">Setup your stock inventory</p>
                </button>

                <button
                  type="button"
                  onClick={() => handleFinish('/subscription')}
                  className="p-4 bg-slate-50 hover:bg-primary-50/50 rounded-2xl border border-slate-200 hover:border-primary-300 text-left transition-all cursor-pointer group"
                >
                  <Sparkles className="w-6 h-6 text-amber-500 mb-2 group-hover:scale-110 transition-transform" />
                  <h4 className="text-xs font-bold text-slate-900">View Subscription</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">Manage trial & plan perks</p>
                </button>
              </div>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="flex items-center justify-between pt-6 border-t border-slate-100 mt-8">
            {currentStep > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                className="btn-secondary py-2 px-4 text-xs font-semibold gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {currentStep < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="btn-primary py-2.5 px-5 text-xs font-bold gap-2 shadow-md cursor-pointer"
              >
                <span>Continue</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleFinish('/')}
                className="btn-primary py-2.5 px-6 text-xs font-bold gap-2 shadow-lg shadow-primary-600/30 cursor-pointer"
              >
                <span>Go to Store Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="max-w-4xl mx-auto w-full text-center text-xs text-slate-400 mt-8">
        BillFlow SaaS • Complete Billing & POS Platform
      </div>
    </div>
  );
};

export default OnboardingPage;
