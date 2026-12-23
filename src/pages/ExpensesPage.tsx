import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  TrendingDown, Plus, Search, Download, Calendar, Tag,
  Edit3, CreditCard, Banknote, Smartphone, Building2,
  PieChart, AlertCircle, Receipt, Wallet, Eye, Ban, Paperclip, Repeat,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Modal, Button, Input, Select } from '../components/ui';
import type { Expense } from '../types';

const DEFAULT_CATEGORIES = [
  'Rent',
  'Salaries',
  'Electricity',
  'Water',
  'Internet',
  'Transport',
  'Marketing',
  'Maintenance',
  'Stationery',
  'Packaging',
  'Tea & Refreshments',
  'Miscellaneous',
];

const categoryColorStyles: Record<string, { bg: string; text: string; border: string; bar: string }> = {
  Rent: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', bar: 'bg-blue-500' },
  Salaries: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', bar: 'bg-emerald-500' },
  Electricity: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', bar: 'bg-amber-500' },
  Water: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200', bar: 'bg-sky-500' },
  Transport: { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200', bar: 'bg-violet-500' },
  Marketing: { bg: 'bg-pink-50', text: 'text-pink-700', border: 'border-pink-200', bar: 'bg-pink-500' },
  Maintenance: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', bar: 'bg-orange-500' },
  Stationery: { bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-200', bar: 'bg-slate-500' },
  Packaging: { bg: 'bg-lime-50', text: 'text-lime-700', border: 'border-lime-200', bar: 'bg-lime-500' },
  Internet: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200', bar: 'bg-cyan-500' },
  'Tea & Refreshments': { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200', bar: 'bg-teal-500' },
  Miscellaneous: { bg: 'bg-zinc-100', text: 'text-zinc-700', border: 'border-zinc-200', bar: 'bg-zinc-500' },
};

type PayStatus = 'paid' | 'unpaid' | 'partial' | 'cancelled';
type DateFilterKey = 'all' | 'today' | 'yesterday' | 'week' | 'this_month' | 'last_month' | 'custom';

interface ExpenseMeta {
  paymentStatus: PayStatus;
  paidAmount: number;
  reference?: string;
  attachmentName?: string;
  attachmentUrl?: string;
  recurring?: {
    frequency: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
    startDate: string;
    endDate?: string;
  };
}

const getLocalIso = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const loadJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

export const ExpensesPage: React.FC = () => {
  const { expenses, expenseCategories, addExpense, updateExpense, showToast, store, owner } = useApp();

  const activeBusinessId = useMemo(() => {
    const raw = (store?.name || owner?.email || 'default-biz').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return raw || 'default-biz';
  }, [store?.name, owner?.email]);

  const catKey = `billflow_expense_cats_${activeBusinessId}`;
  const metaKey = `billflow_expense_meta_${activeBusinessId}`;

  const [customCats, setCustomCats] = useState<string[]>(() => loadJson<string[]>(catKey, []));
  const [metaMap, setMetaMap] = useState<Record<string, ExpenseMeta>>(() => loadJson<Record<string, ExpenseMeta>>(metaKey, {}));

  useEffect(() => { localStorage.setItem(catKey, JSON.stringify(customCats)); }, [catKey, customCats]);
  useEffect(() => { localStorage.setItem(metaKey, JSON.stringify(metaMap)); }, [metaKey, metaMap]);

  const allCategories = useMemo(
    () => Array.from(new Set([...DEFAULT_CATEGORIES, ...expenseCategories, ...customCats])).sort(),
    [expenseCategories, customCats]
  );

  // Dates (100% dynamic local time)
  const todayStr = useMemo(() => getLocalIso(0), []);
  const yesterdayStr = useMemo(() => getLocalIso(-1), []);
  const currentMonthStr = useMemo(() => todayStr.slice(0, 7), [todayStr]);
  const lastMonthStr = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }, []);
  const weekStartStr = useMemo(() => getLocalIso(-6), []);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedMethod, setSelectedMethod] = useState('all');
  const [selectedPayStatus, setSelectedPayStatus] = useState('all');
  const [dateRange, setDateRange] = useState<DateFilterKey>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  // Modals
  const [showFormModal, setShowFormModal] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [viewing, setViewing] = useState<Expense | null>(null);
  const [showNewCatModal, setShowNewCatModal] = useState(false);
  const [newCatInput, setNewCatInput] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  // Form fields
  const [fTitle, setFTitle] = useState('');
  const [fCat, setFCat] = useState('Rent');
  const [fAmount, setFAmount] = useState('');
  const [fDate, setFDate] = useState(() => getLocalIso(0));
  const [fStatus, setFStatus] = useState<'paid' | 'unpaid' | 'partial'>('paid');
  const [fPaid, setFPaid] = useState('');
  const [fMethod, setFMethod] = useState<'cash' | 'upi' | 'bank_transfer' | 'card' | 'other'>('upi');
  const [fVendor, setFVendor] = useState('');
  const [fRef, setFRef] = useState('');
  const [fNotes, setFNotes] = useState('');
  const [fAttachName, setFAttachName] = useState('');
  const [fAttachUrl, setFAttachUrl] = useState('');
  const [fRecurring, setFRecurring] = useState(false);
  const [fFreq, setFFreq] = useState<'weekly' | 'monthly' | 'quarterly' | 'yearly'>('monthly');
  const [fRecEnd, setFRecEnd] = useState('');

  const getMeta = (exp: Expense): ExpenseMeta =>
    metaMap[exp.id] || { paymentStatus: 'paid', paidAmount: exp.amount };

  const formatCurr = (v: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

  const formatDate = (d?: string) => {
    if (!d) return '—';
    const dt = new Date(d);
    return isNaN(dt.getTime()) ? d : dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  // Active (non-cancelled) expenses for KPI & category breakdown
  const activeExpenses = useMemo(
    () => expenses.filter(e => getMeta(e).paymentStatus !== 'cancelled'),
    [expenses, metaMap]
  );

  const todayExpensesTotal = useMemo(
    () => activeExpenses.filter(e => e.date === todayStr).reduce((s, e) => s + e.amount, 0),
    [activeExpenses, todayStr]
  );

  const monthlyExpensesTotal = useMemo(
    () => activeExpenses.filter(e => (e.date || '').startsWith(currentMonthStr)).reduce((s, e) => s + e.amount, 0),
    [activeExpenses, currentMonthStr]
  );

  const categoryBreakdown = useMemo(() => {
    const map: Record<string, { total: number; count: number }> = {};
    activeExpenses.forEach(e => {
      const cat = e.category || 'Miscellaneous';
      if (!map[cat]) map[cat] = { total: 0, count: 0 };
      map[cat].total += e.amount;
      map[cat].count += 1;
    });
    const totalAll = activeExpenses.reduce((s, e) => s + e.amount, 0) || 1;
    return Object.entries(map)
      .map(([category, val]) => ({
        category,
        total: val.total,
        count: val.count,
        percent: Math.round((val.total / totalAll) * 100),
      }))
      .sort((a, b) => b.total - a.total);
  }, [activeExpenses]);

  const topCategory = categoryBreakdown[0] || { category: 'None', total: 0, percent: 0 };

  const recentExpensesCount = useMemo(
    () => activeExpenses.filter(e => (e.date || '').startsWith(currentMonthStr)).length,
    [activeExpenses, currentMonthStr]
  );

  const getMethodBadge = (m: string) => {
    const lower = (m || '').toLowerCase();
    switch (lower) {
      case 'cash':
        return { label: 'Cash', icon: <Banknote className="w-3.5 h-3.5" />, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'upi':
        return { label: 'UPI', icon: <Smartphone className="w-3.5 h-3.5" />, color: 'bg-violet-50 text-violet-700 border-violet-200' };
      case 'card':
        return { label: 'Card', icon: <CreditCard className="w-3.5 h-3.5" />, color: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'bank_transfer':
        return { label: 'Bank', icon: <Building2 className="w-3.5 h-3.5" />, color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
      default:
        return { label: 'Other', icon: <Building2 className="w-3.5 h-3.5" />, color: 'bg-amber-50 text-amber-700 border-amber-200' };
    }
  };

  const getStatusStyle = (st: PayStatus) => {
    switch (st) {
      case 'paid': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'partial': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'unpaid': return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'cancelled': return 'bg-slate-100 text-slate-500 border-slate-200 line-through';
    }
  };

  const filteredExpenses = useMemo(() => {
    const term = search.trim().toLowerCase();
    return expenses.filter(e => {
      const m = getMeta(e);
      const title = (e.title || e.description || '').toLowerCase();
      const cat = (e.category || '').toLowerCase();
      const vend = (e.vendor || '').toLowerCase();
      const ref = (m.reference || '').toLowerCase();
      const note = (e.notes || '').toLowerCase();
      if (term && !title.includes(term) && !cat.includes(term) && !vend.includes(term) && !ref.includes(term) && !note.includes(term)) {
        return false;
      }
      if (selectedCategory !== 'all' && e.category !== selectedCategory) return false;
      if (selectedMethod !== 'all' && (e.paymentMethod || '').toLowerCase() !== selectedMethod) return false;
      if (selectedPayStatus !== 'all' && m.paymentStatus !== selectedPayStatus) return false;
      if (dateRange === 'today' && e.date !== todayStr) return false;
      if (dateRange === 'yesterday' && e.date !== yesterdayStr) return false;
      if (dateRange === 'week' && (e.date < weekStartStr || e.date > todayStr)) return false;
      if (dateRange === 'this_month' && !(e.date || '').startsWith(currentMonthStr)) return false;
      if (dateRange === 'last_month' && !(e.date || '').startsWith(lastMonthStr)) return false;
      if (dateRange === 'custom') {
        if (customFrom && e.date < customFrom) return false;
        if (customTo && e.date > customTo) return false;
      }
      return true;
    });
  }, [expenses, metaMap, search, selectedCategory, selectedMethod, selectedPayStatus, dateRange, customFrom, customTo, todayStr, yesterdayStr, weekStartStr, currentMonthStr, lastMonthStr]);

  const openAdd = () => {
    setEditing(null);
    setFTitle(''); setFCat(allCategories[0] || 'Miscellaneous'); setFAmount('');
    setFDate(todayStr); setFStatus('paid'); setFPaid(''); setFMethod('upi');
    setFVendor(''); setFRef(''); setFNotes(''); setFAttachName(''); setFAttachUrl('');
    setFRecurring(false); setFFreq('monthly'); setFRecEnd('');
    setShowFormModal(true);
  };

  const openEdit = (exp: Expense) => {
    const m = getMeta(exp);
    setEditing(exp);
    setFTitle(exp.title || exp.description || '');
    setFCat(exp.category || 'Miscellaneous');
    setFAmount(String(exp.amount));
    setFDate(exp.date);
    setFStatus(m.paymentStatus === 'cancelled' ? 'paid' : m.paymentStatus);
    setFPaid(String(m.paidAmount));
    setFMethod((['cash', 'upi', 'bank_transfer', 'card'].includes(exp.paymentMethod) ? exp.paymentMethod : 'other') as any);
    setFVendor(exp.vendor || '');
    setFRef(m.reference || '');
    setFNotes(exp.notes || '');
    setFAttachName(m.attachmentName || '');
    setFAttachUrl(m.attachmentUrl || '');
    setFRecurring(Boolean(m.recurring));
    setFFreq(m.recurring?.frequency || 'monthly');
    setFRecEnd(m.recurring?.endDate || '');
    setShowFormModal(true);
  };

  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(fAmount);
    if (!fTitle.trim() || !Number.isFinite(amt) || amt <= 0) {
      showToast('Enter a valid expense title and amount.', 'error');
      return;
    }
    const paid = fStatus === 'paid' ? amt : fStatus === 'unpaid' ? 0 : Number(fPaid);
    if (fStatus === 'partial' && (!Number.isFinite(paid) || paid <= 0 || paid >= amt)) {
      showToast('Paid amount for Partially Paid must be between ₹0 and total amount.', 'error');
      return;
    }

    const id = editing?.id || `exp-${Date.now()}`;
    const payload: Expense = {
      id,
      title: fTitle.trim(),
      description: fTitle.trim(),
      category: fCat,
      amount: amt,
      date: fDate,
      paymentMethod: fMethod,
      vendor: fVendor.trim() || undefined,
      notes: fNotes.trim() || undefined,
      status: 'recorded',
    };

    const meta: ExpenseMeta = {
      paymentStatus: fStatus,
      paidAmount: paid,
      reference: fRef.trim() || undefined,
      attachmentName: fAttachName || undefined,
      attachmentUrl: fAttachUrl || undefined,
      recurring: fRecurring ? { frequency: fFreq, startDate: fDate, endDate: fRecEnd || undefined } : undefined,
    };

    if (editing) {
      updateExpense(payload);
    } else {
      addExpense(payload);
    }
    setMetaMap(prev => ({ ...prev, [id]: meta }));
    setShowFormModal(false);
    showToast(editing ? 'Expense updated' : 'Expense recorded', 'success');
  };

  const handleCancelExpense = (exp: Expense) => {
    setMetaMap(prev => ({ ...prev, [exp.id]: { ...getMeta(exp), paymentStatus: 'cancelled' } }));
    showToast(`Expense "${exp.title}" marked as cancelled.`, 'info');
  };

  const handleAddCustomCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCatInput.trim();
    if (!trimmed) return;
    if (!allCategories.some(c => c.toLowerCase() === trimmed.toLowerCase())) {
      setCustomCats(prev => [...prev, trimmed]);
    }
    setFCat(trimmed);
    setNewCatInput('');
    setShowNewCatModal(false);
    showToast(`Added expense category "${trimmed}"`, 'success');
  };

  const handleExportCSV = () => {
    const headers = ['Date', 'Title', 'Category', 'Total', 'Paid', 'Outstanding', 'Status', 'Payment Mode', 'Vendor', 'Ref #'];
    const rows = filteredExpenses.map(e => {
      const m = getMeta(e);
      const out = Math.max(0, e.amount - m.paidAmount);
      return [e.date, `"${(e.title || '').replace(/"/g, '""')}"`, `"${e.category}"`, e.amount, m.paidAmount, out, m.paymentStatus, e.paymentMethod, `"${e.vendor || ''}"`, `"${m.reference || ''}"`];
    });
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const a = document.createElement('a');
    a.href = encodeURI(csv);
    a.download = `expenses_${todayStr}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div className="page-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100">
              <TrendingDown className="w-5 h-5" />
            </span>
            Expenses
          </h1>
          <p className="page-subtitle text-xs sm:text-sm text-slate-500 mt-1">
            Store overheads, utility bills, rent, and daily operational expenses
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button onClick={handleExportCSV} className="btn-secondary text-xs py-2.5 px-3.5 gap-1.5">
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
          <button onClick={openAdd} className="btn-primary text-xs py-2.5 px-4 gap-1.5 shadow-md shadow-rose-500/20 bg-rose-600 hover:bg-rose-700 border-rose-600">
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="stat-card bg-gradient-to-br from-white to-rose-50/40 border border-rose-100/80 shadow-sm p-4 rounded-2xl">
          <div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-500">Today's Expenses</span><span className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center"><Calendar className="w-4 h-4" /></span></div>
          <p className="text-xl sm:text-2xl font-black text-rose-600 mt-2 font-mono">{formatCurr(todayExpensesTotal)}</p>
          <p className="text-[11px] text-rose-500 mt-1 font-medium">Recorded today ({todayStr})</p>
        </div>
        <div className="stat-card bg-gradient-to-br from-white to-amber-50/40 border border-amber-100/80 shadow-sm p-4 rounded-2xl">
          <div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-500">Monthly Expenses</span><span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center"><Wallet className="w-4 h-4" /></span></div>
          <p className="text-xl sm:text-2xl font-black text-amber-700 mt-2 font-mono">{formatCurr(monthlyExpensesTotal)}</p>
          <p className="text-[11px] text-amber-600 mt-1 font-medium">{currentMonthStr} operations</p>
        </div>
        <div className="stat-card bg-gradient-to-br from-white to-blue-50/40 border border-blue-100/80 shadow-sm p-4 rounded-2xl">
          <div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-500">Top Cost Driver</span><span className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center"><PieChart className="w-4 h-4" /></span></div>
          <p className="text-lg sm:text-xl font-black text-slate-800 mt-2 truncate">{topCategory.category}</p>
          <p className="text-[11px] text-blue-600 mt-1 font-medium">{formatCurr(topCategory.total)} ({topCategory.percent}% of total)</p>
        </div>
        <div className="stat-card bg-gradient-to-br from-white to-slate-50/80 border border-slate-200/80 shadow-sm p-4 rounded-2xl">
          <div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-500">Recent Transactions</span><span className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center"><Receipt className="w-4 h-4" /></span></div>
          <p className="text-xl sm:text-2xl font-black text-slate-800 mt-2 font-mono">{recentExpensesCount}</p>
          <p className="text-[11px] text-slate-500 mt-1 font-medium">Entries in {currentMonthStr}</p>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2"><Tag className="w-4 h-4 text-indigo-600" /><h3 className="font-bold text-xs sm:text-sm text-slate-800">Category Breakdown</h3></div>
          <span className="text-xs text-slate-400">Click any category to filter</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 pt-1">
          {categoryBreakdown.slice(0, 8).map(cb => {
            const style = categoryColorStyles[cb.category] || categoryColorStyles.Miscellaneous;
            const isSelected = selectedCategory === cb.category;
            return (
              <button key={cb.category} onClick={() => setSelectedCategory(isSelected ? 'all' : cb.category)} className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${isSelected ? 'border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/40' : 'border-slate-100 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-200'}`}>
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${style.bg} ${style.text}`}>{cb.category}</span>
                  <span className="text-[11px] font-bold text-slate-400">{cb.percent}%</span>
                </div>
                <div className="flex items-baseline justify-between mt-1.5">
                  <span className="font-black text-sm text-slate-900 font-mono">{formatCurr(cb.total)}</span>
                  <span className="text-[10px] text-slate-400">{cb.count} {cb.count === 1 ? 'entry' : 'entries'}</span>
                </div>
                <div className="w-full bg-slate-200/80 rounded-full h-1.5 mt-2 overflow-hidden">
                  <div className={`h-1.5 rounded-full ${style.bar}`} style={{ width: `${Math.max(4, cb.percent)}%` }} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-2.5">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Search title, category, vendor, ref, notes..." value={search} onChange={e => setSearch(e.target.value)} className="input-base pl-9 text-xs" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)} className="input-base text-xs py-1.5 px-2.5 w-auto">
              <option value="all">All Categories</option>
              {allCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
            <select value={selectedMethod} onChange={e => setSelectedMethod(e.target.value)} className="input-base text-xs py-1.5 px-2.5 w-auto">
              <option value="all">All Payment Modes</option>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="card">Card</option>
              <option value="other">Other</option>
            </select>
            <select value={selectedPayStatus} onChange={e => setSelectedPayStatus(e.target.value)} className="input-base text-xs py-1.5 px-2.5 w-auto">
              <option value="all">All Payment Statuses</option>
              <option value="paid">Paid</option>
              <option value="partial">Partially Paid</option>
              <option value="unpaid">Unpaid</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <select value={dateRange} onChange={e => setDateRange(e.target.value as DateFilterKey)} className="input-base text-xs py-1.5 px-2.5 w-auto">
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="week">This Week</option>
              <option value="this_month">This Month</option>
              <option value="last_month">Last Month</option>
              <option value="custom">Custom Date Range</option>
            </select>
          </div>
        </div>
        {dateRange === 'custom' && (
          <div className="flex flex-wrap gap-2 items-center text-xs">
            <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)} className="input-base py-1.5 text-xs w-auto" />
            <span className="text-slate-400">to</span>
            <input type="date" value={customTo} min={customFrom || undefined} onChange={e => setCustomTo(e.target.value)} className="input-base py-1.5 text-xs w-auto" />
          </div>
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-base text-xs">
            <thead>
              <tr>
                <th>Title / Description</th>
                <th>Category</th>
                <th>Date</th>
                <th className="text-right">Total</th>
                <th className="text-right">Paid</th>
                <th className="text-right">Outstanding</th>
                <th>Status</th>
                <th>Mode</th>
                <th>Vendor</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredExpenses.map(exp => {
                const m = getMeta(exp);
                const out = m.paymentStatus === 'cancelled' ? 0 : Math.max(0, exp.amount - m.paidAmount);
                const style = categoryColorStyles[exp.category] || categoryColorStyles.Miscellaneous;
                const method = getMethodBadge(exp.paymentMethod);
                return (
                  <tr key={exp.id} className="hover:bg-slate-50/70 transition-colors">
                    <td>
                      <p className="font-bold text-slate-900 flex items-center gap-1.5">
                        <span>{exp.title || exp.description}</span>
                        {m.recurring && <span title={`Recurring: ${m.recurring.frequency}`}><Repeat className="w-3 h-3 text-indigo-500" /></span>}
                      </p>
                      {m.reference && <span className="text-[10px] font-mono text-slate-400">Ref: {m.reference}</span>}
                    </td>
                    <td><span className={`inline-flex px-2 py-0.5 rounded-lg border font-semibold ${style.bg} ${style.text} ${style.border}`}>{exp.category}</span></td>
                    <td className="text-slate-600 whitespace-nowrap">{formatDate(exp.date)}</td>
                    <td className="text-right font-mono font-bold text-rose-600">{formatCurr(exp.amount)}</td>
                    <td className="text-right font-mono text-emerald-700">{formatCurr(m.paidAmount)}</td>
                    <td className="text-right font-mono font-semibold text-amber-700">{formatCurr(out)}</td>
                    <td><span className={`inline-flex px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${getStatusStyle(m.paymentStatus)}`}>{m.paymentStatus}</span></td>
                    <td><span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-semibold ${method.color}`}>{method.icon}{method.label}</span></td>
                    <td className="text-slate-600">{exp.vendor || '—'}</td>
                    <td className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <button onClick={() => setViewing(exp)} className="p-1.5 text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg cursor-pointer" title="View Details"><Eye className="w-3.5 h-3.5" /></button>
                        {m.attachmentUrl && (
                          <a href={m.attachmentUrl} download={m.attachmentName || 'receipt'} className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg" title="Download Receipt"><Paperclip className="w-3.5 h-3.5" /></a>
                        )}
                        {m.paymentStatus !== 'cancelled' && (
                          <>
                            <button onClick={() => openEdit(exp)} className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer" title="Edit"><Edit3 className="w-3.5 h-3.5" /></button>
                            <button onClick={() => handleCancelExpense(exp)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer" title="Cancel Expense"><Ban className="w-3.5 h-3.5" /></button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredExpenses.length === 0 && (
                <tr><td colSpan={10} className="text-center py-12 text-slate-400"><AlertCircle className="w-8 h-8 mx-auto text-slate-300 mb-2" />No expense records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Expense Modal */}
      <Modal
        isOpen={showFormModal}
        onClose={() => setShowFormModal(false)}
        size="lg"
        title={editing ? 'Edit Expense' : 'Record Business Expense'}
        footer={<><Button variant="secondary" onClick={() => setShowFormModal(false)}>Cancel</Button><Button type="submit" form="expense-full-form">Save Expense</Button></>}
      >
        <form id="expense-full-form" onSubmit={handleSaveExpense} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Expense Title / Description" required value={fTitle} onChange={e => setFTitle(e.target.value)} />
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">Category *</label>
                <button type="button" onClick={() => setShowNewCatModal(true)} className="text-[11px] font-bold text-primary-600 hover:underline cursor-pointer">+ New Category</button>
              </div>
              <select value={fCat} onChange={e => setFCat(e.target.value)} className="input-base text-sm">
                {allCategories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Amount (₹)" type="number" min="1" required value={fAmount} onChange={e => setFAmount(e.target.value)} />
            <Input label="Expense Date" type="date" required value={fDate} onChange={e => setFDate(e.target.value)} />
            <Select label="Payment Status" value={fStatus} onChange={e => setFStatus(e.target.value as any)} options={[{ label: 'Paid', value: 'paid' }, { label: 'Unpaid', value: 'unpaid' }, { label: 'Partially Paid', value: 'partial' }]} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {fStatus === 'partial' && <Input label="Paid Amount (₹)" type="number" min="1" required value={fPaid} onChange={e => setFPaid(e.target.value)} />}
            {fStatus !== 'unpaid' && (
              <Select label="Payment Mode" value={fMethod} onChange={e => setFMethod(e.target.value as any)} options={[{ label: 'Cash', value: 'cash' }, { label: 'UPI', value: 'upi' }, { label: 'Bank Transfer', value: 'bank_transfer' }, { label: 'Card', value: 'card' }, { label: 'Other', value: 'other' }]} />
            )}
            <Input label="Vendor / Recipient" value={fVendor} onChange={e => setFVendor(e.target.value)} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Reference / Transaction ID" value={fRef} onChange={e => setFRef(e.target.value)} />
            <div>
              <label className="label-text">Receipt Attachment (PDF/JPG/PNG)</label>
              <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={e => {
                const file = e.target.files?.[0];
                if (!file) return;
                setFAttachName(file.name);
                const r = new FileReader();
                r.onload = () => setFAttachUrl(String(r.result || ''));
                r.readAsDataURL(file);
              }} />
              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" leftIcon={Paperclip} onClick={() => fileRef.current?.click()}>Attach File</Button>
                <span className="text-[11px] text-slate-500 truncate">{fAttachName || 'No file attached'}</span>
              </div>
            </div>
          </div>

          <Input label="Notes (Optional)" value={fNotes} onChange={e => setFNotes(e.target.value)} />

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
              <input type="checkbox" checked={fRecurring} onChange={e => setFRecurring(e.target.checked)} className="rounded" />
              <span>Recurring Expense</span>
            </label>
            {fRecurring && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <Select label="Frequency" value={fFreq} onChange={e => setFFreq(e.target.value as any)} options={['weekly', 'monthly', 'quarterly', 'yearly'].map(f => ({ label: f.toUpperCase(), value: f }))} />
                <Input label="End Date (Optional)" type="date" value={fRecEnd} onChange={e => setFRecEnd(e.target.value)} />
              </div>
            )}
          </div>
        </form>
      </Modal>

      {/* View Details Modal */}
      <Modal isOpen={!!viewing} onClose={() => setViewing(null)} title={viewing?.title} footer={<Button onClick={() => setViewing(null)}>Close</Button>}>
        {viewing && (() => {
          const m = getMeta(viewing);
          return (
            <div className="space-y-2 text-xs">
              <p><strong>Category:</strong> {viewing.category} · <strong>Date:</strong> {formatDate(viewing.date)}</p>
              <p><strong>Total:</strong> {formatCurr(viewing.amount)} · <strong>Paid:</strong> {formatCurr(m.paidAmount)} · <strong>Status:</strong> {m.paymentStatus.toUpperCase()}</p>
              {viewing.vendor && <p><strong>Vendor:</strong> {viewing.vendor}</p>}
              {m.reference && <p><strong>Reference #:</strong> {m.reference}</p>}
              {viewing.notes && <p><strong>Notes:</strong> {viewing.notes}</p>}
            </div>
          );
        })()}
      </Modal>

      {/* Quick Add Category Modal */}
      <Modal isOpen={showNewCatModal} onClose={() => setShowNewCatModal(false)} title="Add Expense Category" footer={<><Button variant="secondary" onClick={() => setShowNewCatModal(false)}>Cancel</Button><Button type="submit" form="exp-cat-form">Add Category</Button></>}>
        <form id="exp-cat-form" onSubmit={handleAddCustomCategory}>
          <Input label="Category Name" required value={newCatInput} onChange={e => setNewCatInput(e.target.value)} placeholder="e.g. Security, Cleaning" />
        </form>
      </Modal>
    </div>
  );
};

export default ExpensesPage;
