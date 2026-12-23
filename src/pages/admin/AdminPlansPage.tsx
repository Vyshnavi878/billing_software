import React, { useState } from 'react';
import {
  Plus, Edit2, Archive, Check, Sparkles, X, AlertCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusBadge, ConfirmationModal, ExportButton } from '../../components/ui';
import {
  FIXED_DURATION_PLANS,
  getFixedPlanByName,
  mapLegacyPlanNameToFixedKey,
} from '../../data/subscriptionPlanCatalog';
import type { SubscriptionPlan } from '../../types';

const DEFAULT_ALL_FEATURES = [
  'All BillFlow Cloud features included',
  'Unlimited invoices & customers',
  'Complete inventory & GST reports',
  'Full multi-user staff access',
];

export const AdminPlansPage: React.FC = () => {
  const {
    subscriptionPlans,
    tenantSubscriptions,
    addSubscriptionPlan,
    updateSubscriptionPlan,
    archiveSubscriptionPlan,
    showToast,
  } = useApp();

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);

  // Fixed-duration plan form fields
  const [planName, setPlanName] = useState<string>(FIXED_DURATION_PLANS[0].name);
  const [planPrice, setPlanPrice] = useState<string>(String(FIXED_DURATION_PLANS[0].defaultPrice));
  const [tag, setTag] = useState('');
  const [description, setDescription] = useState('');
  const [popular, setPopular] = useState(false);
  const [status, setStatus] = useState<'active' | 'inactive' | 'archived'>('active');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Archive Target
  const [archiveTarget, setArchiveTarget] = useState<SubscriptionPlan | null>(null);

  const selectedPreset = getFixedPlanByName(planName) || FIXED_DURATION_PLANS[0];

  const handleOpenAddModal = () => {
    const firstAvailable =
      FIXED_DURATION_PLANS.find(
        opt =>
          !subscriptionPlans.some(
            p => p.status !== 'archived' && p.name.trim().toLowerCase() === opt.name.toLowerCase()
          )
      ) || FIXED_DURATION_PLANS[0];

    setEditingPlan(null);
    setPlanName(firstAvailable.name);
    setPlanPrice(String(firstAvailable.defaultPrice));
    setTag('');
    setDescription('');
    setPopular(false);
    setStatus('active');
    setFormErrors({});
    setShowModal(true);
  };

  const handleOpenEditModal = (p: SubscriptionPlan) => {
    const matchedPreset =
      getFixedPlanByName(p.name) ||
      FIXED_DURATION_PLANS.find(opt => opt.id === mapLegacyPlanNameToFixedKey(p.name)) ||
      FIXED_DURATION_PLANS[0];

    const resolvedPrice =
      typeof p.price === 'number' && Number.isFinite(p.price)
        ? p.price
        : getFixedPlanByName(p.name)
        ? p.priceMonthly
        : matchedPreset.defaultPrice;

    setEditingPlan(p);
    setPlanName(matchedPreset.name);
    setPlanPrice(String(resolvedPrice));
    setTag(p.tag || '');
    setDescription(p.description || '');
    setPopular(!!p.popular);
    setStatus(p.status || 'active');
    setFormErrors({});
    setShowModal(true);
  };

  const handlePlanNameChange = (nextName: string) => {
    setPlanName(nextName);
    const preset = getFixedPlanByName(nextName);
    if (preset) {
      setPlanPrice(String(preset.defaultPrice));
    }
    setFormErrors(prev => ({ ...prev, planName: '', planPrice: '', general: '' }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const preset = getFixedPlanByName(planName);

    if (!preset) {
      errs.planName = 'Please select one of the predefined subscription plans.';
    }

    const numericPrice = Number(planPrice);
    if (planPrice.trim() === '' || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      errs.planPrice = 'Enter a valid plan price greater than ₹0.';
    }

    if (!editingPlan && preset) {
      const duplicate = subscriptionPlans.some(
        p => p.status !== 'archived' && p.name.trim().toLowerCase() === preset.name.toLowerCase()
      );
      if (duplicate) {
        errs.general = `A "${preset.name}" plan already exists. Edit the existing plan instead of creating a duplicate.`;
      }
    }

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      showToast(errs.general || errs.planName || errs.planPrice || 'Please fix validation errors.', 'error');
      return;
    }

    if (!preset) return;

    const monthlyEquivalent = Math.max(1, Math.round(numericPrice / Math.max(1, preset.durationMonths)));
    const yearlyEquivalent =
      preset.durationMonths >= 12
        ? Math.round((numericPrice / preset.durationMonths) * 12)
        : Math.round(monthlyEquivalent * 12);

    const payload = {
      name: preset.name,
      tag: tag.trim(),
      durationLabel: preset.durationLabel,
      durationMonths: preset.durationMonths,
      price: numericPrice,
      priceMonthly: preset.durationMonths === 1 ? numericPrice : monthlyEquivalent,
      priceYearly: preset.durationMonths === 12 ? numericPrice : yearlyEquivalent,
      description:
        description.trim() ||
        `Full access to all BillFlow Cloud features for ${preset.durationLabel.toLowerCase()}.`,
      features: editingPlan?.features?.length ? editingPlan.features : DEFAULT_ALL_FEATURES,
      maxInvoices: 'Unlimited' as const,
      maxProducts: 'Unlimited' as const,
      maxUsers: editingPlan?.maxUsers || 999,
      popular,
      status,
    };

    if (editingPlan) {
      updateSubscriptionPlan({
        ...editingPlan,
        ...payload,
      });
    } else {
      addSubscriptionPlan(payload);
    }

    setShowModal(false);
  };

  const handleConfirmArchive = () => {
    if (archiveTarget) {
      archiveSubscriptionPlan(archiveTarget.id);
      setArchiveTarget(null);
    }
  };

  const getPlanBusinessCount = (p: SubscriptionPlan) =>
    tenantSubscriptions.filter(
      s =>
        s.status === 'active' &&
        (s.planId === p.id || s.planName.toLowerCase().includes(p.name.toLowerCase()))
    ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Subscription Plans</h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure fixed-duration paid subscription plans. The 14-day free trial is managed separately.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <ExportButton
            size="md"
            getExportOptions={() => ({
              title: 'Subscription Plans Report',
              fileBaseName: 'subscription-plans',
              sheetName: 'Plans',
              subtitle: 'Commercial plan catalog, fixed durations, pricing, and subscribed business counts.',
              rows: subscriptionPlans,
              columns: [
                { header: 'Plan Name', accessor: p => p.name, width: 20 },
                {
                  header: 'Subscription Duration',
                  accessor: p => p.durationLabel || 'Monthly / Yearly',
                  width: 20,
                },
                {
                  header: 'Plan Price (INR)',
                  accessor: p => (typeof p.price === 'number' ? p.price : p.priceMonthly),
                  type: 'currency',
                  width: 18,
                },
                {
                  header: 'Number of Businesses',
                  accessor: p => getPlanBusinessCount(p),
                  type: 'number',
                  width: 18,
                },
                { header: 'Plan Status', accessor: p => p.status || 'active', type: 'status', width: 14 },
                { header: 'Created Date', accessor: () => '—', type: 'date', width: 15 },
              ],
            })}
          />
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="btn-primary text-xs py-2 px-4 shadow-sm shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Plan</span>
          </button>
        </div>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {subscriptionPlans.map(plan => {
          const isArchived = plan.status === 'archived';
          const hasFixedDuration = typeof plan.price === 'number' && !!plan.durationLabel;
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
                    {plan.tag && <p className="text-xs text-slate-500 mt-0.5">{plan.tag}</p>}
                  </div>
                  <StatusBadge status={plan.status || 'active'} size="sm" />
                </div>

                <p className="text-xs text-slate-600 mt-3 min-h-[32px] leading-relaxed">
                  {plan.description}
                </p>

                {/* Pricing Box */}
                <div className="my-5 p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  {hasFixedDuration ? (
                    <>
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs text-slate-500">Duration</span>
                        <span className="text-xs font-semibold text-indigo-700">
                          {plan.durationLabel}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between pt-1 border-t border-slate-200/60">
                        <span className="text-xs text-slate-500">Plan Price</span>
                        <span className="text-xl font-bold text-slate-900">
                          ₹{plan.price!.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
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
                    </>
                  )}
                </div>

                {/* Included Access Summary */}
                <div className="border-t border-slate-100 pt-4 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Included Access
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {(hasFixedDuration ? DEFAULT_ALL_FEATURES : plan.features).map((f, i) => (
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

      {/* Plan Create / Edit Modal */}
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
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 pt-4" noValidate>
              {formErrors.general && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  <span>{formErrors.general}</span>
                </div>
              )}

              <div>
                <label htmlFor="plan-name-select" className="text-xs font-semibold text-slate-700 block mb-1">
                  Plan Name <span className="text-rose-500">*</span>
                </label>
                <select
                  id="plan-name-select"
                  required
                  value={planName}
                  onChange={e => handlePlanNameChange(e.target.value)}
                  className={`input-base py-2 text-xs ${
                    formErrors.planName ? 'border-rose-400 focus:border-rose-500' : ''
                  }`}
                >
                  {FIXED_DURATION_PLANS.map(opt => (
                    <option key={opt.id} value={opt.name}>
                      {opt.name}
                    </option>
                  ))}
                </select>
                {formErrors.planName && (
                  <p role="alert" className="text-[11px] text-rose-600 font-medium mt-1">
                    {formErrors.planName}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="plan-duration-readonly" className="text-xs font-semibold text-slate-700 block mb-1">
                    Subscription Duration
                  </label>
                  <input
                    id="plan-duration-readonly"
                    type="text"
                    readOnly
                    value={selectedPreset.displayLabel}
                    className="input-base py-2 text-xs bg-slate-50 text-slate-700 font-medium cursor-not-allowed"
                  />
                </div>

                <div>
                  <label htmlFor="plan-price-input" className="text-xs font-semibold text-slate-700 block mb-1">
                    Plan Price (₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="plan-price-input"
                    type="number"
                    required
                    min="1"
                    step="1"
                    value={planPrice}
                    onChange={e => {
                      setPlanPrice(e.target.value);
                      setFormErrors(prev => ({ ...prev, planPrice: '' }));
                    }}
                    className={`input-base py-2 text-xs font-mono ${
                      formErrors.planPrice ? 'border-rose-400 focus:border-rose-500' : ''
                    }`}
                  />
                  {formErrors.planPrice && (
                    <p role="alert" className="text-[11px] text-rose-600 font-medium mt-1">
                      {formErrors.planPrice}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="plan-tag-input" className="text-xs font-semibold text-slate-700 block mb-1">
                  Marketing Tag
                </label>
                <input
                  id="plan-tag-input"
                  type="text"
                  placeholder="e.g. Best Value, Most Popular, Long-Term Savings"
                  value={tag}
                  onChange={e => setTag(e.target.value)}
                  className="input-base py-2 text-xs"
                />
              </div>

              <div>
                <label htmlFor="plan-description-input" className="text-xs font-semibold text-slate-700 block mb-1">
                  Description
                </label>
                <textarea
                  id="plan-description-input"
                  rows={3}
                  placeholder="Optional description of this subscription plan"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="input-base py-2 text-xs resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label htmlFor="plan-status-select" className="text-xs font-semibold text-slate-700 block mb-1">
                    Status
                  </label>
                  <select
                    id="plan-status-select"
                    value={status}
                    onChange={e => setStatus(e.target.value as 'active' | 'inactive' | 'archived')}
                    className="input-base py-2 text-xs"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <div className="flex items-center gap-2 sm:pt-6">
                  <input
                    type="checkbox"
                    id="popular-plan"
                    checked={popular}
                    onChange={e => setPopular(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <label htmlFor="popular-plan" className="text-xs font-semibold text-slate-700 cursor-pointer">
                    Highlight as &quot;Most Popular&quot;
                  </label>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                All paid plans include the same software features. The 14-day free trial is managed separately from paid subscription plans.
              </p>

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

      {/* Plan Comparison Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">Plan Comparison</h3>
          <p className="text-xs text-slate-500">Compare subscription durations and pricing across available plans.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="table-base text-xs">
            <thead>
              <tr>
                <th>Plan Name</th>
                <th>Subscription Duration</th>
                <th>Price (₹)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {subscriptionPlans.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center text-slate-500 py-6">
                    No subscription plans configured yet.
                  </td>
                </tr>
              ) : (
                subscriptionPlans.map(p => {
                  const preset = getFixedPlanByName(p.name);
                  const displayDuration = p.durationLabel || preset?.durationLabel || '—';
                  const displayPrice =
                    typeof p.price === 'number'
                      ? p.price
                      : preset?.defaultPrice ?? p.priceMonthly;
                  return (
                    <tr key={p.id}>
                      <td className="font-bold text-slate-900">{p.name}</td>
                      <td>{displayDuration}</td>
                      <td className="font-semibold text-slate-900">
                        ₹{displayPrice.toLocaleString('en-IN')}
                      </td>
                      <td>
                        <StatusBadge status={p.status || 'active'} size="sm" />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Archive Modal */}
      <ConfirmationModal
        isOpen={!!archiveTarget}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
        variant="danger"
        title={`Archive Plan "${archiveTarget?.name}"?`}
        description="Archiving will hide this plan from new business registrations. Existing subscribers will retain their current billing pricing."
        confirmText="Archive Plan"
      />
    </div>
  );
};

export default AdminPlansPage;
