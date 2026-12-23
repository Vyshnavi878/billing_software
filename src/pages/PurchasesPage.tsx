import React, { useEffect, useMemo, useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Plus, ShoppingCart, IndianRupee, Clock, RotateCcw, Eye, Download,
  CreditCard, Trash2, Edit3, Ban, Send, ArrowRight, CheckCircle2,
} from 'lucide-react';
import {
  PageHeader, StatCard, TableToolbar, DataTable, StatusBadge, Button, Modal,
  Input, Select, SearchInput, EmptyState, type Column,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { mockPurchases, mockSuppliers, type PurchaseBill, type Supplier } from '../data/ownerDashboardData';

type PurchaseTab = 'bills' | 'orders' | 'returns' | 'payments';
type BillStatus = 'draft' | 'paid' | 'partial' | 'pending' | 'overdue' | 'cancelled';
type POStatus = 'draft' | 'sent' | 'partially_received' | 'received' | 'cancelled';

interface PurchaseLineItem {
  id: string;
  productId?: string;
  name: string;
  hsnCode: string;
  unit: string;
  quantity: number;
  receivedQty?: number;
  rate: number;
  discount: number;
  gstRate: number;
}

interface RichPurchaseBill extends Omit<PurchaseBill, 'status'> {
  status: BillStatus;
  supplierInvoiceNo: string;
  supplierGstin?: string;
  supplierPhone?: string;
  items: PurchaseLineItem[];
  additionalCharges: number;
  roundOff: number;
  isInterstate: boolean;
  taxableAmount: number;
  gstTotal: number;
  stockPosted?: boolean;
}

interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  date: string;
  expectedDate: string;
  items: PurchaseLineItem[];
  total: number;
  status: POStatus;
  notes?: string;
}

interface PurchaseReturn {
  id: string;
  returnNumber: string;
  billId: string;
  billNumber: string;
  supplierName: string;
  date: string;
  productId?: string;
  productName: string;
  quantity: number;
  taxAmount: number;
  amount: number;
  reason: string;
  status: 'draft' | 'posted' | 'cancelled';
}

interface PurchasePayment {
  id: string;
  billNumber: string;
  supplierId: string;
  supplierName: string;
  date: string;
  method: string;
  reference?: string;
  amount: number;
}

const getTodayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const addDaysIso = (iso: string, days: number) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};

const fc = (v: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(v);

const uid = (p: string) => `${p}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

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

export const PurchasesPage: React.FC = () => {
  const { showToast, products, adjustStock, store, owner, gstSettings } = useApp();

  const activeBusinessId = useMemo(() => {
    const raw = (store?.name || owner?.email || 'default-biz').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return raw || 'default-biz';
  }, [store?.name, owner?.email]);

  const billsKey = `billflow_purchases_${activeBusinessId}`;
  const poKey = `billflow_po_${activeBusinessId}`;
  const retKey = `billflow_purchase_returns_${activeBusinessId}`;
  const payKey = `billflow_supplier_payments_${activeBusinessId}`;

  const supplierList: Supplier[] = useMemo(
    () => loadScoped<Supplier>(`billflow_suppliers_${activeBusinessId}`, mockSuppliers),
    [activeBusinessId]
  );

  const physicalProducts = useMemo(
    () => products.filter(p => p.itemType !== 'service'),
    [products]
  );

  const [tab, setTab] = useState<PurchaseTab>('bills');
  const [purchases, setPurchases] = useState<RichPurchaseBill[]>(() =>
    loadScoped<RichPurchaseBill>(
      billsKey,
      mockPurchases.map(p => ({
        ...p,
        supplierInvoiceNo: `SUP-${p.billNumber.slice(-4)}`,
        items: [],
        additionalCharges: 0,
        roundOff: 0,
        isInterstate: false,
        taxableAmount: Math.round(p.total / 1.18),
        gstTotal: p.total - Math.round(p.total / 1.18),
        stockPosted: true,
      }))
    )
  );
  const [orders, setOrders] = useState<PurchaseOrder[]>(() => loadScoped<PurchaseOrder>(poKey, []));
  const [returns, setReturns] = useState<PurchaseReturn[]>(() => loadScoped<PurchaseReturn>(retKey, []));
  const [payHistory, setPayHistory] = useState<PurchasePayment[]>(() =>
    loadScoped<PurchasePayment>(payKey, [
      { id: 'pp-1', billNumber: 'PO-2026-0142', supplierId: 'sup-1', supplierName: 'Bharat Electronics Distributors', date: '2026-12-21', method: 'bank_transfer', reference: 'NEFT/8812', amount: 42000 },
      { id: 'pp-2', billNumber: 'PO-2026-0139', supplierId: 'sup-2', supplierName: 'Karnataka Office Furniture Mart', date: '2026-12-18', method: 'upi', reference: 'UPI/9921', amount: 34000 },
    ])
  );

  useEffect(() => { localStorage.setItem(billsKey, JSON.stringify(purchases)); }, [billsKey, purchases]);
  useEffect(() => { localStorage.setItem(poKey, JSON.stringify(orders)); }, [poKey, orders]);
  useEffect(() => { localStorage.setItem(retKey, JSON.stringify(returns)); }, [retKey, returns]);
  useEffect(() => { localStorage.setItem(payKey, JSON.stringify(payHistory)); }, [payKey, payHistory]);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [payModeFilter, setPayModeFilter] = useState('all');
  const [payFrom, setPayFrom] = useState('');
  const [payTo, setPayTo] = useState('');

  // Create / Edit Purchase Bill modal
  const [showBillModal, setShowBillModal] = useState(false);
  const [editingBillId, setEditingBillId] = useState<string | null>(null);
  const [selSupId, setSelSupId] = useState(supplierList[0]?.id || '');
  const [supInvNo, setSupInvNo] = useState('');
  const [billDate, setBillDate] = useState(() => getTodayIso());
  const [dueDate, setDueDate] = useState(() => addDaysIso(getTodayIso(), 15));
  const [isInterstate, setIsInterstate] = useState(false);
  const [billItems, setBillItems] = useState<PurchaseLineItem[]>([]);
  const [extraCharges, setExtraCharges] = useState(0);
  const [payStatus, setPayStatus] = useState<'paid' | 'partial' | 'pending'>('pending');
  const [paidAmount, setPaidAmount] = useState(0);
  const [payMode, setPayMode] = useState('upi');
  const [payRef, setPayRef] = useState('');

  // View Bill / Record Payment / PO / Return modals
  const [viewingBill, setViewingBill] = useState<RichPurchaseBill | null>(null);
  const [payingBill, setPayingBill] = useState<RichPurchaseBill | null>(null);
  const [quickPayAmt, setQuickPayAmt] = useState('');
  const [quickPayMode, setQuickPayMode] = useState('upi');
  const [quickPayRef, setQuickPayRef] = useState('');

  const [showPoModal, setShowPoModal] = useState(false);
  const [poSupId, setPoSupId] = useState(supplierList[0]?.id || '');
  const [poExpected, setPoExpected] = useState(() => addDaysIso(getTodayIso(), 7));
  const [poItems, setPoItems] = useState<PurchaseLineItem[]>([]);

  const [returnTarget, setReturnTarget] = useState<RichPurchaseBill | null>(null);
  const [retProdId, setRetProdId] = useState('');
  const [retQty, setRetQty] = useState('1');
  const [retAmount, setRetAmount] = useState('');
  const [retReason, setRetReason] = useState('Damaged items on delivery');

  // KPI metrics (posted bills only — exclude draft & cancelled)
  const postedBills = useMemo(
    () => purchases.filter(p => p.status !== 'draft' && p.status !== 'cancelled'),
    [purchases]
  );
  const totalPurchasesVal = postedBills.reduce((s, p) => s + p.total, 0);
  const totalPayablesVal = postedBills.reduce((s, p) => s + p.balance, 0);

  // Bill summary calculations
  const billCalc = useMemo(() => {
    let subtotal = 0;
    let totalDisc = 0;
    let taxable = 0;
    let gst = 0;
    const rows = billItems.map(i => {
      const gross = Math.max(0, i.quantity) * Math.max(0, i.rate);
      const disc = Math.min(gross, Math.max(0, i.discount));
      const tx = Math.max(0, gross - disc);
      const tax = (tx * Math.max(0, i.gstRate)) / 100;
      subtotal += gross;
      totalDisc += disc;
      taxable += tx;
      gst += tax;
      return { ...i, taxable: tx, tax, total: tx + tax };
    });
    const rawTotal = taxable + gst + Math.max(0, extraCharges);
    const grandTotal = Math.round(rawTotal);
    const roundOff = grandTotal - rawTotal;
    return { rows, subtotal, totalDisc, taxable, gst, roundOff, grandTotal };
  }, [billItems, extraCharges]);

  const effectivePaid =
    payStatus === 'paid'
      ? billCalc.grandTotal
      : payStatus === 'pending'
      ? 0
      : Math.min(billCalc.grandTotal, Math.max(0, Number(paidAmount) || 0));

  const openCreateBill = () => {
    const firstProd = physicalProducts[0];
    setEditingBillId(null);
    setSelSupId(supplierList[0]?.id || '');
    setSupInvNo('');
    setBillDate(getTodayIso());
    setDueDate(addDaysIso(getTodayIso(), 15));
    setIsInterstate(false);
    setBillItems(
      firstProd
        ? [{ id: uid('li'), productId: firstProd.id, name: firstProd.name, hsnCode: firstProd.hsnCode || '', unit: firstProd.unit, quantity: 1, rate: firstProd.costPrice || firstProd.price, discount: 0, gstRate: firstProd.gstRate }]
        : [{ id: uid('li'), name: '', hsnCode: '', unit: 'pcs', quantity: 1, rate: 0, discount: 0, gstRate: gstSettings?.defaultGstRate ?? 18 }]
    );
    setExtraCharges(0);
    setPayStatus('pending');
    setPaidAmount(0);
    setPayRef('');
    setShowBillModal(true);
  };

  const openEditDraftBill = (b: RichPurchaseBill) => {
    if (b.status !== 'draft') {
      showToast('Only draft purchase bills can be edited.', 'error');
      return;
    }
    setEditingBillId(b.id);
    setSelSupId(b.supplierId);
    setSupInvNo(b.supplierInvoiceNo || '');
    setBillDate(b.date);
    setDueDate(b.dueDate);
    setIsInterstate(Boolean(b.isInterstate));
    setBillItems(b.items.map(i => ({ ...i })));
    setExtraCharges(b.additionalCharges || 0);
    setPayStatus(b.paid === 0 ? 'pending' : b.balance === 0 ? 'paid' : 'partial');
    setPaidAmount(b.paid);
    setShowBillModal(true);
  };

  const handleSaveBill = (mode: 'draft' | 'post') => {
    const sup = supplierList.find(s => s.id === selSupId);
    if (!sup) { showToast('Select a supplier.', 'error'); return; }
    if (!supInvNo.trim()) { showToast('Supplier invoice number is required.', 'error'); return; }
    if (billItems.length === 0 || billItems.some(i => !i.name.trim())) {
      showToast('Add at least one valid product line item.', 'error');
      return;
    }
    if (mode === 'post' && payStatus === 'partial' && (effectivePaid <= 0 || effectivePaid >= billCalc.grandTotal)) {
      showToast('Partial payment must be greater than ₹0 and less than Grand Total.', 'error');
      return;
    }

    const paid = mode === 'draft' ? 0 : effectivePaid;
    const balance = Math.max(0, billCalc.grandTotal - paid);
    const status: BillStatus =
      mode === 'draft' ? 'draft' : balance === 0 ? 'paid' : paid > 0 ? 'partial' : 'pending';

    const billNo =
      editingBillId
        ? purchases.find(p => p.id === editingBillId)?.billNumber || `PB-${String(purchases.length + 1).padStart(4, '0')}`
        : `PB-${new Date().getFullYear()}-${String(143 + purchases.length).padStart(4, '0')}`;

    const payload: RichPurchaseBill = {
      id: editingBillId || uid('pur'),
      billNumber: billNo,
      supplierId: sup.id,
      supplierName: sup.name,
      supplierInvoiceNo: supInvNo.trim(),
      supplierGstin: sup.gstin,
      supplierPhone: sup.phone,
      date: billDate,
      dueDate,
      itemsCount: billItems.length,
      items: billItems,
      total: billCalc.grandTotal,
      paid,
      balance,
      status,
      additionalCharges: extraCharges,
      roundOff: billCalc.roundOff,
      isInterstate,
      taxableAmount: billCalc.taxable,
      gstTotal: billCalc.gst,
      stockPosted: mode === 'post',
    };

    const existing = editingBillId ? purchases.find(p => p.id === editingBillId) : undefined;
    if (editingBillId) {
      setPurchases(prev => prev.map(p => (p.id === editingBillId ? payload : p)));
    } else {
      setPurchases(prev => [payload, ...prev]);
    }

    // Increase inventory exactly once when posting (never for drafts or services)
    if (mode === 'post' && !existing?.stockPosted) {
      billItems.forEach(item => {
        if (item.productId && physicalProducts.some(p => p.id === item.productId)) {
          adjustStock(item.productId, {
            type: 'increase',
            quantity: item.quantity,
            reason: `Purchase Bill ${billNo}`,
            notes: `Supplier: ${sup.name}`,
          });
        }
      });
      if (paid > 0) {
        setPayHistory(prev => [
          {
            id: uid('pp'),
            billNumber: billNo,
            supplierId: sup.id,
            supplierName: sup.name,
            date: billDate,
            method: payMode,
            reference: payRef.trim() || undefined,
            amount: paid,
          },
          ...prev,
        ]);
      }
    }

    setShowBillModal(false);
    showToast(mode === 'draft' ? `Draft ${billNo} saved` : `Purchase bill ${billNo} posted`, 'success');
  };

  const handleCancelBill = (b: RichPurchaseBill) => {
    if (b.status === 'cancelled') return;
    if (b.stockPosted) {
      b.items.forEach(item => {
        if (item.productId && physicalProducts.some(p => p.id === item.productId)) {
          adjustStock(item.productId, {
            type: 'decrease',
            quantity: item.quantity,
            reason: `Cancelled Purchase Bill ${b.billNumber} (Reversal)`,
          });
        }
      });
    }
    setPurchases(prev => prev.map(x => (x.id === b.id ? { ...x, status: 'cancelled', balance: 0, stockPosted: false } : x)));
    showToast(`Purchase bill ${b.billNumber} cancelled`, 'info');
  };

  const handleQuickPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingBill) return;
    const amt = Number(quickPayAmt) || 0;
    if (amt <= 0 || amt > payingBill.balance) {
      showToast(`Enter an amount between ₹1 and ${fc(payingBill.balance)}.`, 'error');
      return;
    }
    const newPaid = payingBill.paid + amt;
    const newBal = Math.max(0, payingBill.total - newPaid);
    setPurchases(prev =>
      prev.map(x => (x.id === payingBill.id ? { ...x, paid: newPaid, balance: newBal, status: newBal === 0 ? 'paid' : 'partial' } : x))
    );
    setPayHistory(prev => [
      {
        id: uid('pp'),
        billNumber: payingBill.billNumber,
        supplierId: payingBill.supplierId,
        supplierName: payingBill.supplierName,
        date: getTodayIso(),
        method: quickPayMode,
        reference: quickPayRef.trim() || undefined,
        amount: amt,
      },
      ...prev,
    ]);
    setPayingBill(null);
    setQuickPayAmt('');
    setQuickPayRef('');
    showToast(`Recorded ${fc(amt)} payment`, 'success');
  };

  const handleCreatePo = (e: React.FormEvent) => {
    e.preventDefault();
    const sup = supplierList.find(s => s.id === poSupId);
    if (!sup || poItems.length === 0) return;
    const total = poItems.reduce((s, i) => s + i.quantity * i.rate * (1 + i.gstRate / 100), 0);
    const po: PurchaseOrder = {
      id: uid('po'),
      poNumber: `PO-${new Date().getFullYear()}-${String(100 + orders.length).padStart(4, '0')}`,
      supplierId: sup.id,
      supplierName: sup.name,
      date: getTodayIso(),
      expectedDate: poExpected,
      items: poItems,
      total: Math.round(total),
      status: 'sent',
    };
    setOrders(prev => [po, ...prev]);
    setShowPoModal(false);
    showToast(`Purchase order ${po.poNumber} created (no stock/payable posted yet)`, 'success');
  };

  const handleConvertPoToBill = (po: PurchaseOrder) => {
    setSelSupId(po.supplierId);
    setSupInvNo(`INV-${po.poNumber}`);
    setBillDate(getTodayIso());
    setDueDate(addDaysIso(getTodayIso(), 15));
    setBillItems(po.items.map(i => ({ ...i, id: uid('li') })));
    setExtraCharges(0);
    setPayStatus('pending');
    setPaidAmount(0);
    setEditingBillId(null);
    setOrders(prev => prev.map(x => (x.id === po.id ? { ...x, status: 'received' } : x)));
    setShowBillModal(true);
  };

  const handleCreateReturn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget) return;
    const amt = Number(retAmount) || 0;
    const qty = Math.max(1, Number(retQty) || 1);
    if (amt <= 0) return;
    const prod = physicalProducts.find(p => p.id === retProdId);
    const ret: PurchaseReturn = {
      id: uid('pr'),
      returnNumber: `PR-${new Date().getFullYear()}-${String(13 + returns.length).padStart(4, '0')}`,
      billId: returnTarget.id,
      billNumber: returnTarget.billNumber,
      supplierName: returnTarget.supplierName,
      date: getTodayIso(),
      productId: prod?.id,
      productName: prod?.name || 'General Items',
      quantity: qty,
      taxAmount: Math.round((amt * (prod?.gstRate ?? 18)) / 118),
      amount: amt,
      reason: retReason,
      status: 'posted',
    };
    setReturns(prev => [ret, ...prev]);
    if (prod) {
      adjustStock(prod.id, { type: 'decrease', quantity: qty, reason: `Purchase Return ${ret.returnNumber}` });
    }
    setPurchases(prev =>
      prev.map(b =>
        b.id === returnTarget.id
          ? { ...b, balance: Math.max(0, b.balance - amt) }
          : b
      )
    );
    setReturnTarget(null);
    showToast(`Purchase return ${ret.returnNumber} posted`, 'success');
  };

  const downloadBillPdf = (b: RichPurchaseBill) => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    doc.setFontSize(16);
    doc.text('PURCHASE BILL', 40, 48);
    doc.setFontSize(10);
    doc.text(`Bill #: ${b.billNumber} | Supplier Invoice: ${b.supplierInvoiceNo}`, 40, 66);
    doc.text(`Supplier: ${b.supplierName} | Date: ${b.date} | Due: ${b.dueDate}`, 40, 82);
    autoTable(doc, {
      startY: 100,
      head: [['Item', 'HSN', 'Qty', 'Rate', 'GST %', 'Total']],
      body: (b.items.length > 0 ? b.items : [{ name: 'Purchase Items', hsnCode: '—', unit: 'pcs', quantity: b.itemsCount, rate: b.total, discount: 0, gstRate: 18 }]).map(i => [
        i.name,
        i.hsnCode || '—',
        `${i.quantity} ${i.unit}`,
        `Rs. ${i.rate}`,
        `${i.gstRate}%`,
        `Rs. ${Math.round(i.quantity * i.rate * (1 + i.gstRate / 100))}`,
      ]),
    });
    const y = ((doc as any).lastAutoTable?.finalY || 220) + 20;
    doc.text(`Grand Total: Rs. ${b.total.toLocaleString('en-IN')} | Paid: Rs. ${b.paid.toLocaleString('en-IN')} | Balance: Rs. ${b.balance.toLocaleString('en-IN')}`, 40, y);
    doc.save(`${b.billNumber}.pdf`);
  };

  const exportPaymentsCsv = () => {
    const header = ['Ref #', 'Bill #', 'Supplier', 'Date', 'Mode', 'Amount'];
    const rows = filteredPayments.map(p => [p.reference || p.id, p.billNumber, `"${p.supplierName}"`, p.date, p.method, p.amount]);
    const csv = 'data:text/csv;charset=utf-8,' + [header.join(','), ...rows.map(r => r.join(','))].join('\n');
    const a = document.createElement('a');
    a.href = encodeURI(csv);
    a.download = `purchase_payments_${getTodayIso()}.csv`;
    a.click();
  };

  const filteredBills = useMemo(() => {
    const s = search.trim().toLowerCase();
    return purchases.filter(p => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!s) return true;
      return (
        p.billNumber.toLowerCase().includes(s) ||
        p.supplierName.toLowerCase().includes(s) ||
        (p.supplierInvoiceNo || '').toLowerCase().includes(s)
      );
    });
  }, [purchases, search, statusFilter]);

  const filteredPayments = useMemo(() => {
    const s = search.trim().toLowerCase();
    return payHistory.filter(p => {
      if (payModeFilter !== 'all' && p.method !== payModeFilter) return false;
      if (payFrom && p.date < payFrom) return false;
      if (payTo && p.date > payTo) return false;
      if (!s) return true;
      return p.billNumber.toLowerCase().includes(s) || p.supplierName.toLowerCase().includes(s);
    });
  }, [payHistory, search, payModeFilter, payFrom, payTo]);

  const billColumns: Column<RichPurchaseBill>[] = [
    { key: 'billNumber', header: 'Bill #', sortable: true, render: p => (<div><p className="font-mono font-bold text-slate-900">{p.billNumber}</p><p className="text-[11px] text-slate-400 font-mono">Inv: {p.supplierInvoiceNo || '—'}</p></div>) },
    { key: 'supplierName', header: 'Supplier', sortable: true, render: p => <span className="font-semibold text-slate-800">{p.supplierName}</span> },
    { key: 'date', header: 'Date', sortable: true, render: p => <span className="font-mono text-slate-500">{p.date}</span> },
    { key: 'dueDate', header: 'Due Date', render: p => <span className="font-mono text-slate-600">{p.dueDate}</span> },
    { key: 'total', header: 'Total', align: 'right', sortable: true, render: p => <span className="font-bold">{fc(p.total)}</span> },
    { key: 'paid', header: 'Paid', align: 'right', render: p => <span className="text-emerald-700 font-semibold">{fc(p.paid)}</span> },
    { key: 'balance', header: 'Balance', align: 'right', sortable: true, render: p => <span className={`font-bold ${p.balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>{fc(p.balance)}</span> },
    { key: 'status', header: 'Status', render: p => <StatusBadge status={p.status === 'draft' ? 'draft' : p.status} size="sm" /> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: p => (
        <div className="inline-flex items-center gap-1">
          <button type="button" onClick={() => setViewingBill(p)} className="p-1.5 text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg cursor-pointer" title="View"><Eye className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => downloadBillPdf(p)} className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer" title="Download PDF"><Download className="w-3.5 h-3.5" /></button>
          {p.status === 'draft' && (
            <button type="button" onClick={() => openEditDraftBill(p)} className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer" title="Edit Draft"><Edit3 className="w-3.5 h-3.5" /></button>
          )}
          {p.balance > 0 && p.status !== 'draft' && p.status !== 'cancelled' && (
            <button type="button" onClick={() => { setPayingBill(p); setQuickPayAmt(String(p.balance)); }} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg cursor-pointer" title="Record Payment"><CreditCard className="w-3.5 h-3.5" /></button>
          )}
          {p.status !== 'draft' && p.status !== 'cancelled' && (
            <>
              <button type="button" onClick={() => { setReturnTarget(p); setRetProdId(physicalProducts[0]?.id || ''); setRetAmount('0'); }} className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer" title="Return"><RotateCcw className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => handleCancelBill(p)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer" title="Cancel Bill"><Ban className="w-3.5 h-3.5" /></button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchase Management"
        subtitle="Manage purchase orders, supplier bills, returns, and outgoing payment history."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Purchase Management' }]}
        actions={
          <div className="flex gap-2">
            {tab === 'orders' && (
              <Button variant="secondary" leftIcon={Plus} onClick={() => {
                setPoSupId(supplierList[0]?.id || '');
                const fp = physicalProducts[0];
                setPoItems(fp ? [{ id: uid('poi'), productId: fp.id, name: fp.name, hsnCode: fp.hsnCode || '', unit: fp.unit, quantity: 1, rate: fp.costPrice || fp.price, discount: 0, gstRate: fp.gstRate }] : []);
                setShowPoModal(true);
              }}>Create PO</Button>
            )}
            <Button leftIcon={Plus} onClick={openCreateBill}>Create Purchase Bill</Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Total Purchase Bills" value={postedBills.length} icon={ShoppingCart} />
        <StatCard title="Total Purchases" value={fc(totalPurchasesVal)} icon={IndianRupee} iconColor="text-indigo-600" iconBg="bg-indigo-50 border-indigo-100" />
        <StatCard title="Total Payables" value={fc(totalPayablesVal)} icon={Clock} iconColor="text-rose-600" iconBg="bg-rose-50 border-rose-100" />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin border-b border-slate-200 pb-2">
        {[
          { id: 'bills', label: `Purchase Bills (${purchases.length})` },
          { id: 'orders', label: `Purchase Orders (${orders.length})` },
          { id: 'returns', label: `Purchase Returns (${returns.length})` },
          { id: 'payments', label: `Payment History (${payHistory.length})` },
        ].map(t => (
          <button key={t.id} type="button" onClick={() => { setTab(t.id as PurchaseTab); setSearch(''); }} className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${tab === t.id ? 'bg-primary-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'bills' && (
        <>
          <TableToolbar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search bill #, supplier, or invoice #..."
            filters={[{ id: 'status', label: 'Status', selectedValue: statusFilter, onChange: setStatusFilter, options: [{ label: 'All', value: 'all' }, { label: 'Draft', value: 'draft' }, { label: 'Paid', value: 'paid' }, { label: 'Partial', value: 'partial' }, { label: 'Pending', value: 'pending' }, { label: 'Cancelled', value: 'cancelled' }] }]}
            onResetFilters={() => { setSearch(''); setStatusFilter('all'); }}
          />
          <DataTable data={filteredBills} columns={billColumns} keyExtractor={p => p.id} pageSize={10} emptyTitle="No purchase bills found" emptyDescription="Create your first purchase bill to track inventory and payables." />
        </>
      )}

      {tab === 'orders' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          {orders.length === 0 ? (
            <EmptyState title="No purchase orders yet" description="Create a purchase order before receiving goods. Stock updates only when converted and posted as a bill." />
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {orders.map(po => (
                <div key={po.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono font-bold text-slate-900">{po.poNumber} · {po.supplierName}</p>
                    <p className="text-slate-500">{po.date} · Expected: {po.expectedDate} · {po.items.length} item(s)</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold">{fc(po.total)}</span>
                    <StatusBadge status={po.status === 'received' ? 'completed' : 'pending'} label={po.status.replace('_', ' ')} size="sm" />
                    {po.status !== 'received' && po.status !== 'cancelled' && (
                      <Button size="sm" variant="secondary" rightIcon={ArrowRight} onClick={() => handleConvertPoToBill(po)}>Convert to Bill</Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'returns' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          {returns.length === 0 ? (
            <div className="p-8"><EmptyState title="No purchase returns" description="Record a return against any posted purchase bill." /></div>
          ) : (
            <table className="table-base text-xs">
              <thead><tr><th>Return #</th><th>Bill #</th><th>Supplier</th><th>Item &amp; Qty</th><th>Reason</th><th>Status</th><th className="text-right">Amount</th></tr></thead>
              <tbody>
                {returns.map(r => (
                  <tr key={r.id}>
                    <td className="font-mono font-bold text-slate-900">{r.returnNumber}</td>
                    <td className="font-mono text-slate-500">{r.billNumber}</td>
                    <td>{r.supplierName}</td>
                    <td>{r.productName} ({r.quantity})</td>
                    <td>{r.reason}</td>
                    <td><StatusBadge status={r.status === 'posted' ? 'completed' : 'draft'} label={r.status} size="sm" /></td>
                    <td className="text-right font-bold text-rose-600">{fc(r.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'payments' && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm flex flex-wrap items-end gap-3">
            <SearchInput value={search} onChange={setSearch} placeholder="Search bill # or supplier..." className="w-full sm:w-64" />
            <select value={payModeFilter} onChange={e => setPayModeFilter(e.target.value)} className="input-base py-1.5 text-xs">
              <option value="all">All Modes</option>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="card">Card</option>
            </select>
            <input type="date" value={payFrom} onChange={e => setPayFrom(e.target.value)} className="input-base py-1.5 text-xs" />
            <input type="date" value={payTo} onChange={e => setPayTo(e.target.value)} className="input-base py-1.5 text-xs" />
            <Button size="sm" variant="secondary" leftIcon={Download} onClick={exportPaymentsCsv}>Export CSV</Button>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
            <table className="table-base text-xs">
              <thead><tr><th>Ref #</th><th>Bill #</th><th>Supplier</th><th>Mode</th><th>Date</th><th className="text-right">Amount Paid</th></tr></thead>
              <tbody>
                {filteredPayments.map(p => (
                  <tr key={p.id}>
                    <td className="font-mono text-slate-600">{p.reference || p.id.toUpperCase()}</td>
                    <td className="font-mono font-bold text-slate-900">{p.billNumber}</td>
                    <td>{p.supplierName}</td>
                    <td><span className="uppercase text-[10px] font-bold bg-slate-100 px-2 py-0.5 rounded">{p.method}</span></td>
                    <td className="font-mono">{p.date}</td>
                    <td className="text-right font-bold text-slate-900">{fc(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Purchase Bill Modal */}
      <Modal
        isOpen={showBillModal}
        onClose={() => setShowBillModal(false)}
        size="xl"
        title={editingBillId ? 'Edit Draft Purchase Bill' : 'Create Purchase Bill'}
        subtitle={`${isInterstate ? 'Inter-state (IGST)' : 'Intra-state (CGST + SGST)'} · Drafts do not affect stock or payables`}
        footer={
          <div className="flex flex-wrap gap-2 justify-end w-full">
            <Button variant="secondary" onClick={() => setShowBillModal(false)}>Cancel</Button>
            <Button variant="secondary" onClick={() => handleSaveBill('draft')}>Save Draft</Button>
            <Button leftIcon={CheckCircle2} onClick={() => handleSaveBill('post')}>Save &amp; Post Purchase</Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Select label="Supplier *" value={selSupId} onChange={e => setSelSupId(e.target.value)} options={supplierList.map(s => ({ label: s.name, value: s.id }))} />
            <Input label="Supplier Invoice # *" value={supInvNo} onChange={e => setSupInvNo(e.target.value)} placeholder="e.g. SUP-9021" />
            <Input label="Purchase Date" type="date" value={billDate} onChange={e => setBillDate(e.target.value)} />
            <Input label="Due Date" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
              <input type="checkbox" checked={isInterstate} onChange={e => setIsInterstate(e.target.checked)} className="rounded" />
              <span>Inter-state Purchase (Apply IGST)</span>
            </label>
            <Button size="sm" variant="secondary" leftIcon={Plus} onClick={() => setBillItems(prev => [...prev, { id: uid('li'), name: '', hsnCode: '', unit: 'pcs', quantity: 1, rate: 0, discount: 0, gstRate: 18 }])}>Add Item</Button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 font-bold text-slate-600 border-b">
                <tr><th className="p-2">Product</th><th className="p-2 w-16">Qty</th><th className="p-2 w-24">Rate</th><th className="p-2 w-20">Disc</th><th className="p-2 w-16">GST %</th><th className="p-2 w-24 text-right">Total</th><th className="p-2 w-8"></th></tr>
              </thead>
              <tbody className="divide-y">
                {billItems.map((i, idx) => (
                  <tr key={i.id}>
                    <td className="p-2 space-y-1">
                      <select value={i.productId || ''} onChange={e => {
                        const prod = physicalProducts.find(x => x.id === e.target.value);
                        if (!prod) return;
                        setBillItems(prev => prev.map(r => r.id === i.id ? { ...r, productId: prod.id, name: prod.name, hsnCode: prod.hsnCode || '', unit: prod.unit, rate: prod.costPrice || prod.price, gstRate: prod.gstRate } : r));
                      }} className="w-full border rounded px-1.5 py-1 bg-white">
                        <option value="">Custom item...</option>
                        {physicalProducts.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                      <input value={i.name} onChange={e => setBillItems(prev => prev.map(r => r.id === i.id ? { ...r, name: e.target.value } : r))} placeholder="Item description" className="w-full border rounded px-1.5 py-1" />
                    </td>
                    <td className="p-2"><input type="number" min={1} value={i.quantity} onChange={e => setBillItems(prev => prev.map(r => r.id === i.id ? { ...r, quantity: Math.max(1, Number(e.target.value)) } : r))} className="w-full border rounded px-1.5 py-1 text-center" /></td>
                    <td className="p-2"><input type="number" min={0} value={i.rate} onChange={e => setBillItems(prev => prev.map(r => r.id === i.id ? { ...r, rate: Math.max(0, Number(e.target.value)) } : r))} className="w-full border rounded px-1.5 py-1 text-right font-mono" /></td>
                    <td className="p-2"><input type="number" min={0} value={i.discount} onChange={e => setBillItems(prev => prev.map(r => r.id === i.id ? { ...r, discount: Math.max(0, Number(e.target.value)) } : r))} className="w-full border rounded px-1.5 py-1 text-right font-mono" /></td>
                    <td className="p-2">
                      <select value={i.gstRate} onChange={e => setBillItems(prev => prev.map(r => r.id === i.id ? { ...r, gstRate: Number(e.target.value) } : r))} className="w-full border rounded px-1 py-1 bg-white">
                        {[0, 5, 12, 18, 28].map(r => <option key={r} value={r}>{r}%</option>)}
                      </select>
                    </td>
                    <td className="p-2 text-right font-mono font-bold">{fc(billCalc.rows[idx]?.total || 0)}</td>
                    <td className="p-2"><button type="button" onClick={() => setBillItems(prev => prev.filter(r => r.id !== i.id))} className="text-slate-400 hover:text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <Input label="Additional Charges (₹)" type="number" min="0" value={String(extraCharges)} onChange={e => setExtraCharges(Math.max(0, Number(e.target.value)))} />
            <Select label="Payment Status" value={payStatus} onChange={e => setPayStatus(e.target.value as any)} options={[{ label: 'Pending', value: 'pending' }, { label: 'Partially Paid', value: 'partial' }, { label: 'Paid', value: 'paid' }]} />
            {payStatus === 'partial' && <Input label="Amount Paid (₹)" type="number" min="0" value={String(paidAmount)} onChange={e => setPaidAmount(Number(e.target.value))} />}
            {payStatus !== 'pending' && <Select label="Mode" value={payMode} onChange={e => setPayMode(e.target.value)} options={['upi', 'bank_transfer', 'cash', 'card'].map(m => ({ label: m.replace('_', ' ').toUpperCase(), value: m }))} />}
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border flex flex-wrap justify-between gap-2">
            <span>Taxable: <strong>{fc(billCalc.taxable)}</strong> · {isInterstate ? `IGST: ${fc(billCalc.gst)}` : `CGST: ${fc(billCalc.gst / 2)} · SGST: ${fc(billCalc.gst / 2)}`}</span>
            <span className="text-base font-black text-primary-700 font-mono">Grand Total: {fc(billCalc.grandTotal)}</span>
          </div>
        </div>
      </Modal>

      {/* View Bill Modal */}
      <Modal isOpen={!!viewingBill} onClose={() => setViewingBill(null)} title={viewingBill?.billNumber} footer={<Button onClick={() => setViewingBill(null)}>Close</Button>}>
        {viewingBill && (
          <div className="space-y-3 text-xs">
            <p><strong>Supplier:</strong> {viewingBill.supplierName} (Inv: {viewingBill.supplierInvoiceNo})</p>
            <p><strong>Dates:</strong> {viewingBill.date} → Due {viewingBill.dueDate}</p>
            <p><strong>Total:</strong> {fc(viewingBill.total)} · <strong>Paid:</strong> {fc(viewingBill.paid)} · <strong>Balance:</strong> {fc(viewingBill.balance)}</p>
          </div>
        )}
      </Modal>

      {/* Record Payment Modal */}
      <Modal isOpen={!!payingBill} onClose={() => setPayingBill(null)} title={`Pay ${payingBill?.billNumber}`} footer={<><Button variant="secondary" onClick={() => setPayingBill(null)}>Cancel</Button><Button type="submit" form="quick-pay-form">Record Payment</Button></>}>
        <form id="quick-pay-form" onSubmit={handleQuickPayment} className="space-y-3">
          <Input label="Amount (₹)" type="number" required value={quickPayAmt} onChange={e => setQuickPayAmt(e.target.value)} />
          <Select label="Mode" value={quickPayMode} onChange={e => setQuickPayMode(e.target.value)} options={['upi', 'bank_transfer', 'cash', 'card'].map(m => ({ label: m.replace('_', ' ').toUpperCase(), value: m }))} />
          <Input label="Reference #" value={quickPayRef} onChange={e => setQuickPayRef(e.target.value)} />
        </form>
      </Modal>

      {/* Create PO Modal */}
      <Modal isOpen={showPoModal} onClose={() => setShowPoModal(false)} title="Create Purchase Order" footer={<><Button variant="secondary" onClick={() => setShowPoModal(false)}>Cancel</Button><Button type="submit" form="po-form" leftIcon={Send}>Create PO</Button></>}>
        <form id="po-form" onSubmit={handleCreatePo} className="space-y-3">
          <Select label="Supplier" value={poSupId} onChange={e => setPoSupId(e.target.value)} options={supplierList.map(s => ({ label: s.name, value: s.id }))} />
          <Input label="Expected Delivery" type="date" value={poExpected} onChange={e => setPoExpected(e.target.value)} />
          <p className="text-[11px] text-slate-500">{poItems.length} product(s) included. Inventory &amp; payables update only when converted to a posted bill.</p>
        </form>
      </Modal>

      {/* Purchase Return Modal */}
      <Modal isOpen={!!returnTarget} onClose={() => setReturnTarget(null)} title="Record Purchase Return" subtitle={returnTarget ? `Debit note against ${returnTarget.billNumber}` : undefined} footer={<><Button variant="secondary" onClick={() => setReturnTarget(null)}>Cancel</Button><Button type="submit" form="purchase-return-form">Post Return</Button></>}>
        <form id="purchase-return-form" onSubmit={handleCreateReturn} className="space-y-3">
          <Select label="Product" value={retProdId} onChange={e => setRetProdId(e.target.value)} options={physicalProducts.map(p => ({ label: p.name, value: p.id }))} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Return Qty" type="number" min="1" required value={retQty} onChange={e => setRetQty(e.target.value)} />
            <Input label="Return Amount (₹)" type="number" min="1" required value={retAmount} onChange={e => setRetAmount(e.target.value)} />
          </div>
          <Input label="Reason" required value={retReason} onChange={e => setRetReason(e.target.value)} />
        </form>
      </Modal>
    </div>
  );
};

export default PurchasesPage;
