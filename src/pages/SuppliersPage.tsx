import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus, Truck, IndianRupee, Eye, Edit2, Power, Download, CreditCard, RotateCcw,
} from 'lucide-react';
import {
  PageHeader, StatCard, DataTable, StatusBadge, Button, Modal,
  Input, Select, SearchInput, EmptyState, type Column,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { mockSuppliers, mockPurchases, type Supplier } from '../data/ownerDashboardData';

interface RichSupplier extends Supplier {
  businessId?: string;
  supplierType?: 'individual' | 'business';
  streetAddress?: string;
  state?: string;
  pinCode?: string;
  country?: string;
  openingBalance?: number;
  paymentTerms?: 'Due on Receipt' | '7 Days' | '15 Days' | '30 Days';
  creditLimit?: number;
  notes?: string;
  createdAt?: string;
}

interface SupplierPaymentEntry {
  id: string;
  supplierId: string;
  date: string;
  amount: number;
  method: string;
  reference?: string;
  notes?: string;
}

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PHONE_REGEX = /^[+\d\s-]{10,15}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getTodayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const fc = (v: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

const loadScoped = <T,>(key: string, fallback: T[]): T[] => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

export const SuppliersPage: React.FC = () => {
  const { showToast, store, owner } = useApp();

  const activeBusinessId = useMemo(() => {
    const raw = (store?.name || owner?.email || 'default-biz').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return raw || 'default-biz';
  }, [store?.name, owner?.email]);

  const supKey = `billflow_suppliers_${activeBusinessId}`;
  const payKey = `billflow_supplier_payments_${activeBusinessId}`;

  const [suppliers, setSuppliers] = useState<RichSupplier[]>(() =>
    loadScoped<RichSupplier>(
      supKey,
      mockSuppliers.map(s => ({
        ...s,
        businessId: activeBusinessId,
        supplierType: s.gstin ? 'business' : 'individual',
        country: 'India',
        openingBalance: 0,
        paymentTerms: '15 Days',
        createdAt: '2026-10-01',
      }))
    )
  );

  const [supplierPayments, setSupplierPayments] = useState<SupplierPaymentEntry[]>(() =>
    loadScoped<SupplierPaymentEntry>(payKey, [])
  );

  useEffect(() => {
    localStorage.setItem(supKey, JSON.stringify(suppliers));
  }, [supKey, suppliers]);

  useEffect(() => {
    localStorage.setItem(payKey, JSON.stringify(supplierPayments));
  }, [payKey, supplierPayments]);

  // Listing filters & sorting
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'outstanding'>('all');
  const [sortBy, setSortBy] = useState<'outstanding' | 'purchased' | 'recent'>('outstanding');

  // Modals
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<RichSupplier | null>(null);
  const [selected, setSelected] = useState<RichSupplier | null>(null);
  const [detailTab, setDetailTab] = useState<'profile' | 'ledger'>('profile');

  // Payment entry inside detail modal
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('upi');
  const [payDate, setPayDate] = useState(() => getTodayIso());
  const [payRef, setPayRef] = useState('');

  // Ledger date filter
  const [ledgerFrom, setLedgerFrom] = useState('');
  const [ledgerTo, setLedgerTo] = useState('');

  // Form state
  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [supplierType, setSupplierType] = useState<'individual' | 'business'>('business');
  const [gstin, setGstin] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [country, setCountry] = useState('India');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [paymentTerms, setPaymentTerms] = useState<RichSupplier['paymentTerms']>('15 Days');
  const [creditLimit, setCreditLimit] = useState('');
  const [notes, setNotes] = useState('');

  // Derived supplier metrics from actual purchases, recorded payments & opening balance
  const enrichedSuppliers = useMemo(() => {
    return suppliers.map(s => {
      const bills = mockPurchases.filter(p => p.supplierId === s.id || p.supplierName === s.name);
      const billedTotal = bills.reduce((sum, b) => sum + b.total, 0);
      const billedPaid = bills.reduce((sum, b) => sum + b.paid, 0);
      const recordedPays = supplierPayments.filter(p => p.supplierId === s.id);
      const extraPaid = recordedPays.reduce((sum, p) => sum + p.amount, 0);
      const totalPurchased = billedTotal > 0 ? billedTotal : s.totalPurchased;
      const totalPaid = billedPaid + extraPaid;
      const openBal = Number(s.openingBalance) || 0;
      const outstanding = Math.max(
        0,
        bills.length > 0 ? openBal + billedTotal - totalPaid : Math.max(0, s.payableBalance - extraPaid)
      );
      return {
        supplier: s,
        bills,
        recordedPays,
        totalPurchased,
        totalPaid,
        outstanding,
      };
    });
  }, [suppliers, supplierPayments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enrichedSuppliers.filter(e => {
      const s = e.supplier;
      if (statusFilter === 'active' && s.status !== 'active') return false;
      if (statusFilter === 'inactive' && s.status !== 'inactive') return false;
      if (statusFilter === 'outstanding' && e.outstanding <= 0) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.contactPerson.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        (s.gstin || '').toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'outstanding') return b.outstanding - a.outstanding;
      if (sortBy === 'purchased') return b.totalPurchased - a.totalPurchased;
      return (b.supplier.createdAt || '').localeCompare(a.supplier.createdAt || '');
    });
  }, [enrichedSuppliers, search, statusFilter, sortBy]);

  const totalPurchasedAll = enrichedSuppliers.reduce((s, e) => s + e.totalPurchased, 0);
  const totalOutstandingAll = enrichedSuppliers.reduce((s, e) => s + e.outstanding, 0);
  const activeCount = suppliers.filter(s => s.status === 'active').length;
  const inactiveCount = suppliers.filter(s => s.status === 'inactive').length;

  const openAdd = () => {
    setEditing(null);
    setName(''); setContactPerson(''); setPhone(''); setEmail('');
    setSupplierType('business'); setGstin('');
    setStreetAddress(''); setCity(''); setStateName(''); setPinCode(''); setCountry('India');
    setOpeningBalance('0'); setPaymentTerms('15 Days'); setCreditLimit(''); setNotes('');
    setShowForm(true);
  };

  const openEdit = (s: RichSupplier) => {
    setEditing(s);
    setName(s.name); setContactPerson(s.contactPerson); setPhone(s.phone); setEmail(s.email);
    setSupplierType(s.supplierType || 'business'); setGstin(s.gstin || '');
    setStreetAddress(s.streetAddress || ''); setCity(s.city); setStateName(s.state || '');
    setPinCode(s.pinCode || ''); setCountry(s.country || 'India');
    setOpeningBalance(String(s.openingBalance || 0));
    setPaymentTerms(s.paymentTerms || '15 Days');
    setCreditLimit(s.creditLimit ? String(s.creditLimit) : '');
    setNotes(s.notes || '');
    setShowForm(true);
  };

  const handleSaveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { showToast('Supplier name is required.', 'error'); return; }
    if (!PHONE_REGEX.test(phone.trim())) { showToast('Enter a valid phone number.', 'error'); return; }
    if (email.trim() && !EMAIL_REGEX.test(email.trim())) { showToast('Enter a valid email address.', 'error'); return; }
    if (gstin.trim() && !GSTIN_REGEX.test(gstin.trim().toUpperCase())) {
      showToast('Invalid GSTIN format (15 characters expected).', 'error');
      return;
    }

    const payload: RichSupplier = {
      id: editing?.id || `sup-${Date.now()}`,
      businessId: activeBusinessId,
      name: name.trim(),
      contactPerson: contactPerson.trim() || 'Sales Desk',
      phone: phone.trim(),
      email: email.trim(),
      supplierType,
      gstin: gstin.trim().toUpperCase() || undefined,
      streetAddress: streetAddress.trim() || undefined,
      city: city.trim() || '',
      state: stateName.trim() || undefined,
      pinCode: pinCode.trim() || undefined,
      country: country.trim() || 'India',
      openingBalance: Number(openingBalance) || 0,
      paymentTerms,
      creditLimit: creditLimit ? Number(creditLimit) : undefined,
      notes: notes.trim() || undefined,
      payableBalance: editing ? editing.payableBalance : Number(openingBalance) || 0,
      totalPurchased: editing?.totalPurchased || 0,
      status: editing?.status || 'active',
      createdAt: editing?.createdAt || getTodayIso(),
    };

    if (editing) {
      setSuppliers(prev => prev.map(s => (s.id === editing.id ? payload : s)));
      showToast(`Updated supplier "${payload.name}"`, 'success');
    } else {
      setSuppliers(prev => [payload, ...prev]);
      showToast(`Supplier "${payload.name}" added`, 'success');
    }
    setShowForm(false);
  };

  const handleToggleActive = (s: RichSupplier) => {
    const nextStatus = s.status === 'active' ? 'inactive' : 'active';
    setSuppliers(prev => prev.map(x => (x.id === s.id ? { ...x, status: nextStatus } : x)));
    showToast(`${s.name} marked as ${nextStatus}.`, 'info');
  };

  const handleRecordPayment = () => {
    if (!selected) return;
    const amt = Number(payAmount) || 0;
    if (amt <= 0) { showToast('Enter a valid payment amount.', 'error'); return; }
    const entry: SupplierPaymentEntry = {
      id: `spay-${Date.now()}`,
      supplierId: selected.id,
      date: payDate || getTodayIso(),
      amount: amt,
      method: payMethod,
      reference: payRef.trim() || undefined,
    };
    setSupplierPayments(prev => [entry, ...prev]);
    setPayAmount('');
    setPayRef('');
    showToast(`Recorded ${fc(amt)} payment to ${selected.name}`, 'success');
  };

  const selectedData = useMemo(
    () => (selected ? enrichedSuppliers.find(e => e.supplier.id === selected.id) || null : null),
    [selected, enrichedSuppliers]
  );

  // Build reconciled ledger rows with running balance
  const ledgerEntries = useMemo(() => {
    if (!selectedData) return [];
    const s = selectedData.supplier;
    const raw: { date: string; ref: string; description: string; debit: number; credit: number }[] = [];
    if ((s.openingBalance || 0) > 0) {
      raw.push({
        date: s.createdAt || '2026-10-01',
        ref: 'OPEN',
        description: 'Opening Balance',
        debit: 0,
        credit: s.openingBalance || 0,
      });
    }
    selectedData.bills.forEach(b => {
      raw.push({
        date: b.date,
        ref: b.billNumber,
        description: `Purchase Bill (${b.status})`,
        debit: 0,
        credit: b.total,
      });
      if (b.paid > 0) {
        raw.push({
          date: b.date,
          ref: `${b.billNumber}-PAY`,
          description: 'Payment against bill',
          debit: b.paid,
          credit: 0,
        });
      }
    });
    selectedData.recordedPays.forEach(p => {
      raw.push({
        date: p.date,
        ref: p.reference || p.id.toUpperCase(),
        description: `Supplier Payment (${p.method.toUpperCase()})`,
        debit: p.amount,
        credit: 0,
      });
    });

    const filteredLedger = raw
      .filter(r => (!ledgerFrom || r.date >= ledgerFrom) && (!ledgerTo || r.date <= ledgerTo))
      .sort((a, b) => a.date.localeCompare(b.date));

    let running = 0;
    return filteredLedger.map(r => {
      running = running + r.credit - r.debit;
      return { ...r, balance: running };
    });
  }, [selectedData, ledgerFrom, ledgerTo]);

  const exportLedgerCsv = () => {
    if (!selectedData) return;
    const header = ['Date', 'Reference', 'Description', 'Debit (Paid)', 'Credit (Billed)', 'Running Balance'];
    const rows = ledgerEntries.map(r => [r.date, r.ref, `"${r.description}"`, r.debit, r.credit, r.balance]);
    const csv = 'data:text/csv;charset=utf-8,' + [header.join(','), ...rows.map(r => r.join(','))].join('\n');
    const a = document.createElement('a');
    a.href = encodeURI(csv);
    a.download = `ledger_${selectedData.supplier.name.replace(/\s+/g, '_')}_${getTodayIso()}.csv`;
    a.click();
    showToast('Supplier ledger exported to CSV', 'success');
  };

  const columns: Column<(typeof enrichedSuppliers)[number]>[] = [
    {
      key: 'supplier',
      header: 'Supplier',
      sortable: true,
      render: e => (
        <div>
          <p className="font-bold text-slate-900">{e.supplier.name}</p>
          <p className="text-[11px] text-slate-400">{e.supplier.city || '—'}</p>
        </div>
      ),
    },
    { key: 'contactPerson', header: 'Contact Person', render: e => e.supplier.contactPerson },
    { key: 'phone', header: 'Phone', render: e => <span className="font-mono text-slate-700">{e.supplier.phone}</span> },
    { key: 'email', header: 'Email', render: e => <span className="text-slate-500 text-xs">{e.supplier.email || '—'}</span> },
    { key: 'gstin', header: 'GSTIN', render: e => <span className="font-mono text-slate-600">{e.supplier.gstin || '—'}</span> },
    { key: 'totalPurchased', header: 'Total Purchased', align: 'right', sortable: true, render: e => <span className="font-semibold text-slate-800">{fc(e.totalPurchased)}</span> },
    { key: 'outstanding', header: 'Outstanding', align: 'right', sortable: true, render: e => <span className={`font-bold ${e.outstanding > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>{fc(e.outstanding)}</span> },
    { key: 'status', header: 'Status', render: e => <StatusBadge status={e.supplier.status} size="sm" /> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: e => (
        <div className="inline-flex items-center gap-1">
          <button type="button" onClick={() => { setSelected(e.supplier); setDetailTab('profile'); }} className="p-1.5 text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg cursor-pointer" title="View Details & Ledger">
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => openEdit(e.supplier)} className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer" title="Edit Supplier">
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => handleToggleActive(e.supplier)} className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer" title={e.supplier.status === 'active' ? 'Deactivate' : 'Reactivate'}>
            <Power className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Suppliers"
        subtitle="Manage vendors, supplier ledgers, outstanding payables, and payment history."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Suppliers' }]}
        actions={<Button leftIcon={Plus} onClick={openAdd}>Add Supplier</Button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Total Suppliers"
          value={suppliers.length}
          subtitle={`${activeCount} Active · ${inactiveCount} Inactive`}
          icon={Truck}
        />
        <StatCard
          title="Total Purchased"
          value={fc(totalPurchasedAll)}
          icon={IndianRupee}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-50 border-indigo-100"
        />
        <StatCard
          title="Total Outstanding"
          value={fc(totalOutstandingAll)}
          icon={IndianRupee}
          iconColor="text-rose-600"
          iconBg="bg-rose-50 border-rose-100"
        />
      </div>

      {/* Filters & Sorting */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search supplier, contact, phone, GSTIN, or city..." className="w-full sm:w-80" />
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)} className="input-base py-1.5 text-xs">
            <option value="all">All Suppliers</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="outstanding">Outstanding Only</option>
          </select>
          <select value={sortBy} onChange={e => setSortBy(e.target.value as any)} className="input-base py-1.5 text-xs">
            <option value="outstanding">Highest Outstanding</option>
            <option value="purchased">Total Purchased</option>
            <option value="recent">Recently Added</option>
          </select>
          {(search || statusFilter !== 'all') && (
            <Button size="sm" variant="ghost" leftIcon={RotateCcw} onClick={() => { setSearch(''); setStatusFilter('all'); }}>
              Reset
            </Button>
          )}
        </div>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={e => e.supplier.id}
        pageSize={10}
        emptyTitle="No suppliers found"
        emptyDescription="Add your first supplier or adjust your search and filter criteria."
      />

      {/* Supplier Profile & Ledger Modal */}
      <Modal
        isOpen={!!selectedData}
        onClose={() => setSelected(null)}
        size="xl"
        title={selectedData?.supplier.name}
        subtitle="Supplier details, ledger & payment history"
      >
        {selectedData && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <div className="flex gap-1.5">
                <button type="button" onClick={() => setDetailTab('profile')} className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${detailTab === 'profile' ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  Profile &amp; Bills
                </button>
                <button type="button" onClick={() => setDetailTab('ledger')} className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${detailTab === 'ledger' ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  Supplier Ledger
                </button>
              </div>
              {detailTab === 'ledger' && (
                <Button size="sm" variant="secondary" leftIcon={Download} onClick={exportLedgerCsv}>Export CSV</Button>
              )}
            </div>

            {detailTab === 'profile' ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <div><p className="text-slate-400">Contact Person</p><p className="font-bold text-slate-900">{selectedData.supplier.contactPerson}</p></div>
                  <div><p className="text-slate-400">Phone</p><p className="font-mono">{selectedData.supplier.phone}</p></div>
                  <div><p className="text-slate-400">GSTIN</p><p className="font-mono">{selectedData.supplier.gstin || 'Unregistered'}</p></div>
                  <div><p className="text-slate-400">Terms</p><p className="font-semibold">{selectedData.supplier.paymentTerms || '15 Days'}</p></div>
                  <div><p className="text-slate-400">Total Purchased</p><p className="font-bold text-slate-900">{fc(selectedData.totalPurchased)}</p></div>
                  <div><p className="text-slate-400">Total Paid</p><p className="font-bold text-emerald-700">{fc(selectedData.totalPaid)}</p></div>
                  <div><p className="text-slate-400">Opening Balance</p><p className="font-mono">{fc(selectedData.supplier.openingBalance || 0)}</p></div>
                  <div><p className="text-slate-400">Outstanding</p><p className="font-bold text-rose-600 text-sm">{fc(selectedData.outstanding)}</p></div>
                </div>

                {selectedData.outstanding > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-end p-3.5 rounded-xl border border-slate-200">
                    <Input label="Amount (₹)" type="number" min="1" value={payAmount} onChange={e => setPayAmount(e.target.value)} placeholder={String(selectedData.outstanding)} />
                    <Select label="Mode" value={payMethod} onChange={e => setPayMethod(e.target.value)} options={['upi', 'bank_transfer', 'cash', 'card', 'cheque'].map(m => ({ label: m.replace('_', ' ').toUpperCase(), value: m }))} />
                    <Input label="Date" type="date" value={payDate} onChange={e => setPayDate(e.target.value)} />
                    <Input label="Ref #" value={payRef} onChange={e => setPayRef(e.target.value)} placeholder="Optional" />
                    <Button leftIcon={CreditCard} onClick={handleRecordPayment}>Record Payment</Button>
                  </div>
                )}

                <div>
                  <h4 className="font-bold text-slate-900 mb-2">Recent Purchase Bills</h4>
                  {selectedData.bills.length === 0 ? (
                    <EmptyState title="No purchase bills yet" description="No purchase bills are linked to this supplier." />
                  ) : (
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                      {selectedData.bills.map(p => (
                        <div key={p.id} className="p-3 flex items-center justify-between bg-white">
                          <div>
                            <p className="font-mono font-bold text-slate-900">{p.billNumber}</p>
                            <p className="text-slate-400">{p.date} · Paid {fc(p.paid)}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">{fc(p.total)}</p>
                            <StatusBadge status={p.status} size="sm" withDot={false} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {selectedData.supplier.notes && (
                  <p className="text-slate-600 bg-amber-50 border border-amber-100 p-3 rounded-xl">
                    <strong>Notes:</strong> {selectedData.supplier.notes}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2 items-end">
                  <Input label="From Date" type="date" value={ledgerFrom} onChange={e => setLedgerFrom(e.target.value)} />
                  <Input label="To Date" type="date" value={ledgerTo} onChange={e => setLedgerTo(e.target.value)} />
                </div>
                <div className="border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b text-slate-600 font-bold">
                      <tr>
                        <th className="p-2.5">Date</th>
                        <th className="p-2.5">Ref #</th>
                        <th className="p-2.5">Description</th>
                        <th className="p-2.5 text-right">Debit (Paid)</th>
                        <th className="p-2.5 text-right">Credit (Billed)</th>
                        <th className="p-2.5 text-right">Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {ledgerEntries.length === 0 ? (
                        <tr><td colSpan={6} className="p-6 text-center text-slate-400 font-sans">No ledger entries in this date range.</td></tr>
                      ) : ledgerEntries.map((r, i) => (
                        <tr key={`${r.ref}-${i}`}>
                          <td className="p-2.5 text-slate-500">{r.date}</td>
                          <td className="p-2.5 font-bold text-slate-800">{r.ref}</td>
                          <td className="p-2.5 font-sans text-slate-700">{r.description}</td>
                          <td className="p-2.5 text-right text-emerald-700">{r.debit > 0 ? fc(r.debit) : '—'}</td>
                          <td className="p-2.5 text-right text-slate-800">{r.credit > 0 ? fc(r.credit) : '—'}</td>
                          <td className="p-2.5 text-right font-bold text-rose-700">{fc(r.balance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Add / Edit Supplier Modal */}
      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        size="lg"
        title={editing ? `Edit "${editing.name}"` : 'Add Supplier'}
        footer={<><Button variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button><Button type="submit" form="supplier-form">{editing ? 'Save Changes' : 'Save Supplier'}</Button></>}
      >
        <form id="supplier-form" onSubmit={handleSaveSupplier} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Supplier Name" required value={name} onChange={e => setName(e.target.value)} />
            <Select label="Supplier Type" value={supplierType} onChange={e => setSupplierType(e.target.value as any)} options={[{ label: 'Business', value: 'business' }, { label: 'Individual', value: 'individual' }]} />
            <Input label="Contact Person" value={contactPerson} onChange={e => setContactPerson(e.target.value)} />
            <Input label="Phone Number" required value={phone} onChange={e => setPhone(e.target.value)} />
            <Input label="Email Address" type="email" value={email} onChange={e => setEmail(e.target.value)} />
            <Input label="GSTIN (Optional)" value={gstin} onChange={e => setGstin(e.target.value.toUpperCase())} className="font-mono uppercase" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
            <Input label="Street Address" value={streetAddress} onChange={e => setStreetAddress(e.target.value)} containerClassName="sm:col-span-2" />
            <Input label="City" value={city} onChange={e => setCity(e.target.value)} />
            <Input label="State" value={stateName} onChange={e => setStateName(e.target.value)} />
            <Input label="PIN Code" value={pinCode} onChange={e => setPinCode(e.target.value)} />
            <Input label="Country" value={country} onChange={e => setCountry(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
            <Input label="Opening Balance (₹)" type="number" min="0" value={openingBalance} onChange={e => setOpeningBalance(e.target.value)} />
            <Select label="Payment Terms" value={paymentTerms} onChange={e => setPaymentTerms(e.target.value as any)} options={['Due on Receipt', '7 Days', '15 Days', '30 Days'].map(t => ({ label: t, value: t }))} />
            <Input label="Credit Limit (₹)" type="number" min="0" value={creditLimit} onChange={e => setCreditLimit(e.target.value)} placeholder="Optional" />
          </div>
          <Input label="Supplier Notes" value={notes} onChange={e => setNotes(e.target.value)} />
        </form>
      </Modal>
    </div>
  );
};

export default SuppliersPage;
