import React, { useState } from 'react';
import {
  Plus, Edit2, Archive, Check, Sparkles, AlertCircle,
  Package, ShieldCheck, X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusBadge, ConfirmationModal } from '../../components/ui';
import type { SubscriptionPlan } from '../../types';

export const AdminPlansPage: React.FC = () => {
  const {
    subscriptionPlans, addSubscriptionPlan, updateSubscriptionPlan,
    archiveSubscriptionPlan, showToast,
  } = useApp();

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [priceMonthly, setPriceMonthly] = useState<number>(999);
  const [priceYearly, setPriceYearly] = useState<number>(9990);
  const [description, setDescription] = useState('');
  const [featuresText, setFeaturesText] = useState('');
  const [maxInvoices, setMaxInvoices] = useState<string>('Unlimited');
  const [maxProducts, setMaxProducts] = useState<string>('500');
  const [maxUsers, setMaxUsers] = useState<number>(5);
  const [popular, setPopular] = useState(false);
  const [status, setStatus] = useState<'active' | 'inactive' | 'archived'>('active');

  // Archive Target
  const [archiveTarget, setArchiveTarget] = useState<SubscriptionPlan | null>(null);

  const handleOpenAddModal = () => {
    setEditingPlan(null);
    setName('');
    setTag('For modern growing stores');
    setPriceMonthly(1999);
    setPriceYearly(19990);
    setDescription('Comprehensive billing and inventory tracking plan');
    setFeaturesText('Unlimited invoices\nUp to 1,000 inventory items\n3 Staff accounts\nGST compliance reports');
    setMaxInvoices('Unlimited');
    setMaxProducts('1000');
    setMaxUsers(3);
    setPopular(false);
    setStatus('active');
    setShowModal(true);
  };

  const handleOpenEditModal = (p: SubscriptionPlan) => {
    setEditingPlan(p);
    setName(p.name);
    setTag(p.tag || '');
    setPriceMonthly(p.priceMonthly);
    setPriceYearly(p.priceYearly);
    setDescription(p.description);
    setFeaturesText(p.features.join('\n'));
    setMaxInvoices(String(p.maxInvoices));
    setMaxProducts(String(p.maxProducts));
    setMaxUsers(p.maxUsers);
    setPopular(!!p.popular);
    setStatus(p.status || 'active');
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Plan name is required', 'error');
      return;
    }

    const featureList = featuresText
      .split('\n')
      .map(f => f.trim())
      .filter(Boolean);

    const parsedMaxInvoices = maxInvoices.toLowerCase() === 'unlimited' ? 'Unlimited' : Number(maxInvoices) || 'Unlimited';
    const parsedMaxProducts = maxProducts.toLowerCase() === 'unlimited' ? 'Unlimited' : Number(maxProducts) || 'Unlimited';

    if (editingPlan) {
      updateSubscriptionPlan({
        ...editingPlan,
        name,
        tag,
        priceMonthly: Number(priceMonthly),
        priceYearly: Number(priceYearly),
        description,
        features: featureList,
        maxInvoices: parsedMaxInvoices,
        maxProducts: parsedMaxProducts,
        maxUsers: Number(maxUsers),
        popular,
        status,
      });
    } else {
      addSubscriptionPlan({
        name,
        tag,
        priceMonthly: Number(priceMonthly),
        priceYearly: Number(priceYearly),
        description,
        features: featureList,
        maxInvoices: parsedMaxInvoices,
        maxProducts: parsedMaxProducts,
        maxUsers: Number(maxUsers),
        popular,
        status,
      });
    }

    setShowModal(false);
  };

  const handleConfirmArchive = () => {
    if (archiveTarget) {
      archiveSubscriptionPlan(archiveTarget.id);
      setArchiveTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Subscription Plans</h1>
          <p className="text-xs text-slate-500 mt-1">
            Create, calibrate pricing, edit quotas and manage SaaS commercial tiers
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenAddModal}
          className="btn-primary text-xs py-2 px-4 shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Plan</span>
        </button>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {subscriptionPlans.map(plan => {
          const isArchived = plan.status === 'archived';
          return (
            <div
              key={plan.id}
              className={`bg-white rounded-3xl p-6 border transition-all duration-200 relative flex flex-col justify-between ${
                isArchived
                  ? 'border-slate-200 opacity-60 bg-slate-50/50'
                  : plan.popular
                  ? 'border-indigo-500 ring-2 ring-indigo-500/20 shadow-md'
                  : 'border-slate-200 shadow-2xs'
              }`}
            >
              {plan.popular && !isArchived && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-[11px] font-bold px-3 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  <span>MOST POPULAR</span>
                </div>
              )}

              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{plan.tag}</p>
                  </div>
                  <StatusBadge status={plan.status || 'active'} size="sm" />
                </div>

                <p className="text-xs text-slate-600 mt-3 min-h-[32px] leading-relaxed">
                  {plan.description}
                </p>

                {/* Pricing Box */}
                <div className="my-5 p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-slate-500">Monthly</span>
                    <span className="text-xl font-bold text-slate-900">
                      ₹{plan.priceMonthly.toLocaleString('en-IN')}/mo
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between pt-1 border-t border-slate-200/60">
                    <span className="text-xs text-slate-500">Yearly</span>
                    <span className="text-sm font-semibold text-indigo-700">
                      ₹{plan.priceYearly.toLocaleString('en-IN')}/yr
                    </span>
                  </div>
                </div>

                {/* Quotas & Limits */}
                <div className="p-3 rounded-xl bg-indigo-50/50 border border-indigo-100/60 text-[11px] text-indigo-900 space-y-1 mb-4">
                  <div>• Invoices Limit: <strong className="font-bold">{plan.maxInvoices}</strong></div>
                  <div>• Products Limit: <strong className="font-bold">{plan.maxProducts}</strong></div>
                  <div>• Staff Logins: <strong className="font-bold">{plan.maxUsers}</strong></div>
                </div>

                {/* Features list */}
                <div className="border-t border-slate-100 pt-4 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Included Features
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {plan.features.map((f, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenEditModal(plan)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Plan</span>
                </button>

                {!isArchived && (
                  <button
                    type="button"
                    onClick={() => setArchiveTarget(plan)}
                    className="p-2 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl transition-colors cursor-pointer"
                    title="Archive Plan"
                  >
                    <Archive className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Plan Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto scrollbar-thin animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                {editingPlan ? `Edit "${editingPlan.name}"` : 'Create New Subscription Plan'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Plan Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Growth Pro"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="input-base py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Marketing Tag</label>
                  <input
                    type="text"
                    placeholder="e.g. Best for retail chains"
                    value={tag}
                    onChange={e => setTag(e.target.value)}
                    className="input-base py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Monthly Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={priceMonthly}
                    onChange={e => setPriceMonthly(Number(e.target.value))}
                    className="input-base py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Yearly Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={priceYearly}
                    onChange={e => setPriceYearly(Number(e.target.value))}
                    className="input-base py-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Short summary of this commercial tier"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="input-base py-2 text-xs resize-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Max Invoices</label>
                  <input
                    type="text"
                    placeholder="Unlimited or number"
                    value={maxInvoices}
                    onChange={e => setMaxInvoices(e.target.value)}
                    className="input-base py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Max Products</label>
                  <input
                    type="text"
                    placeholder="Unlimited or number"
                    value={maxProducts}
                    onChange={e => setMaxProducts(e.target.value)}
                    className="input-base py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Staff Logins</label>
                  <input
                    type="number"
                    min="1"
                    value={maxUsers}
                    onChange={e => setMaxUsers(Number(e.target.value))}
                    className="input-base py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Features List (One feature per line)
                </label>
                <textarea
                  rows={4}
                  placeholder="Unlimited billing&#10;WhatsApp invoice delivery&#10;Priority phone support"
                  value={featuresText}
                  onChange={e => setFeaturesText(e.target.value)}
                  className="input-base py-2 text-xs resize-none font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Status</label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value as any)}
                    className="input-base py-2 text-xs"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="popular-plan"
                    checked={popular}
                    onChange={e => setPopular(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <label htmlFor="popular-plan" className="text-xs font-semibold text-slate-700 cursor-pointer">
                    Highlight as "Most Popular"
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary text-xs py-2 px-4"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary text-xs py-2 px-4">
                  {editingPlan ? 'Save Changes' : 'Create Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Archive Modal */}
      <ConfirmationModal
        isOpen={!!archiveTarget}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
        variant="danger"
        title={`Archive Plan "${archiveTarget?.name}"?`}
        description="Archiving will hide this tier from new business registrations. Existing subscribers will retain their current billing pricing."
        confirmText="Archive Plan"
      />
    </div>
  );
};

export default AdminPlansPage;
