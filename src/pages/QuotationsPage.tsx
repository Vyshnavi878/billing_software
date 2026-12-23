import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Plus, FileCheck, ArrowRight, Eye, Trash2, CheckCircle2, XCircle,
  Clock, Download, Edit3, Copy, RefreshCw, Send, Mail, MessageCircle,
  RotateCcw,
} from 'lucide-react';
import {
  PageHeader, StatCard, DataTable, StatusBadge, Button, Modal,
  Input, Select, ConfirmationModal, SearchInput, type Column,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { mockQuotations } from '../data/ownerDashboardData';
import type { Customer, Invoice, Product } from '../types';

type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
type QuoteTab = 'all' | QuoteStatus;

interface QuoteItem {
  id: string;
  productId?: string;
  name: string;
  hsnCode: string;
  unit: string;
  quantity: number;
  rate: number;
  discount: number;
  discountType: 'amount' | 'percent';
  gstRate: number;
}

interface RichQuotation {
  id: string;
  quoteNumber: string;
  customerId?: string;
  customerName: string;
  phone: string;
  billingAddress: string;
  customerGstin?: string;
  placeOfSupply: string;
  date: string;
  validityDays: number;
  validUntil: string;
  items: QuoteItem[];
  overallDiscount: number;
  shippingCharges: number;
  additionalCharges: number;
  isInterstate: boolean;
  taxableAmount: number;
  discountTotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  gstTotal: number;
  roundOff: number;
  total: number;
  status: QuoteStatus;
  notes: string;
  terms: string;
  convertedInvoiceId?: string;
}

const INDIAN_STATES = [
  { name: 'Andhra Pradesh', code: '37' },
  { name: 'Delhi', code: '07' },
  { name: 'Gujarat', code: '24' },
  { name: 'Karnataka', code: '29' },
  { name: 'Kerala', code: '32' },
  { name: 'Maharashtra', code: '27' },
  { name: 'Rajasthan', code: '08' },
  { name: 'Tamil Nadu', code: '33' },
  { name: 'Telangana', code: '36' },
  { name: 'Uttar Pradesh', code: '09' },
  { name: 'West Bengal', code: '19' },
];

const formatStateLabel = (name: string, code: string) => `${name} (${code})`;
const extractStateCode = (label: string) => label.match(/\((\d{2})\)/)?.[1] || '29';

const getLocalIsoDate = (offsetDays = 0): string => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const addDaysIso = (iso: string, days: number): string => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};

const getFinancialYearCode = (isoDate: string): string => {
  const [yStr, mStr] = isoDate.slice(0, 10).split('-');
  const year = Number(yStr) || new Date().getFullYear();
  const month = Number(mStr) || new Date().getMonth() + 1;
  const startYear = month >= 4 ? year : year - 1;
  return `${String(startYear).slice(-2)}-${String(startYear + 1).slice(-2)}`;
};

const fc = (v: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(v);

const uid = () => Math.random().toString(36).slice(2, 9);

const computeQuoteTotals = (
  items: QuoteItem[],
  overallDiscount: number,
  shippingCharges: number,
  additionalCharges: number,
  isInterstate: boolean
) => {
  let subtotal = 0;
  let itemDiscountTotal = 0;

  const lineCalcs = items.map(item => {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const rate = Math.max(0, Number(item.rate) || 0);
    const gross = qty * rate;
    const rawDisc = Math.max(0, Number(item.discount) || 0);
    const discAmt =
      item.discountType === 'percent'
        ? Math.min(gross, (gross * Math.min(100, rawDisc)) / 100)
        : Math.min(gross, rawDisc);
    const afterItemDisc = Math.max(0, gross - discAmt);
    subtotal += gross;
    itemDiscountTotal += discAmt;
    return { item, gross, discAmt, afterItemDisc };
  });

  const baseAfterItemDisc = lineCalcs.reduce((s, r) => s + r.afterItemDisc, 0);
  const clampedOverall = Math.min(baseAfterItemDisc, Math.max(0, Number(overallDiscount) || 0));
  const discountRatio = baseAfterItemDisc > 0 ? (baseAfterItemDisc - clampedOverall) / baseAfterItemDisc : 1;

  let taxableAmount = 0;
  let gstTotal = 0;
  const rateBreakdown: Record<number, { taxable: number; gst: number }> = {};

  const enrichedItems = lineCalcs.map(r => {
    const taxable = r.afterItemDisc * discountRatio;
    const rate = Math.max(0, Number(r.item.gstRate) || 0);
    const gst = (taxable * rate) / 100;
    taxableAmount += taxable;
    gstTotal += gst;
    if (!rateBreakdown[rate]) rateBreakdown[rate] = { taxable: 0, gst: 0 };
    rateBreakdown[rate].taxable += taxable;
    rateBreakdown[rate].gst += gst;
    return { ...r, taxable, gst, lineTotal: taxable + gst };
  });

  const cgst = isInterstate ? 0 : gstTotal / 2;
  const sgst = isInterstate ? 0 : gstTotal / 2;
  const igst = isInterstate ? gstTotal : 0;
  const rawTotal =
    taxableAmount + gstTotal + Math.max(0, Number(shippingCharges) || 0) + Math.max(0, Number(additionalCharges) || 0);
  const total = Math.round(rawTotal);
  const roundOff = total - rawTotal;

  return {
    subtotal,
    itemDiscountTotal,
    overallDiscount: clampedOverall,
    discountTotal: itemDiscountTotal + clampedOverall,
    taxableAmount,
    cgst,
    sgst,
    igst,
    gstTotal,
    roundOff,
    total,
    rateBreakdown,
    enrichedItems,
  };
};

const getEffectiveStatus = (q: RichQuotation, todayIso: string): QuoteStatus => {
  if (q.status === 'accepted' || q.status === 'rejected') return q.status;
  if (q.validUntil && q.validUntil < todayIso) return 'expired';
  return q.status;
};

const buildSeedQuotes = (): RichQuotation[] => {
  const mapped: RichQuotation[] = mockQuotations.map((q, idx) => {
    const mappedStatus: QuoteStatus =
      q.statusLabel === 'Accepted'
        ? 'accepted'
        : q.statusLabel === 'Rejected'
        ? 'rejected'
        : q.statusLabel === 'Draft'
        ? 'draft'
        : 'sent';
    const baseRate = Math.round(q.total / 1.18);
    const items: QuoteItem[] = [
      {
        id: `seed-${idx}-1`,
        name: `Supply & Installation Package (${q.itemsCount} items)`,
        hsnCode: '9403',
        unit: 'pcs',
        quantity: 1,
        rate: baseRate,
        discount: 0,
        discountType: 'amount',
        gstRate: 18,
      },
    ];
    const calc = computeQuoteTotals(items, 0, 0, 0, false);
    return {
      id: q.id,
      quoteNumber: q.quoteNumber,
      customerName: q.customerName,
      phone: q.phone,
      billingAddress: 'Bengaluru, Karnataka',
      placeOfSupply: 'Karnataka (29)',
      date: q.date,
      validityDays: 15,
      validUntil: q.validUntil,
      items,
      overallDiscount: 0,
      shippingCharges: 0,
      additionalCharges: 0,
      isInterstate: false,
      taxableAmount: calc.taxableAmount,
      discountTotal: calc.discountTotal,
      cgst: calc.cgst,
      sgst: calc.sgst,
      igst: calc.igst,
      gstTotal: calc.gstTotal,
      roundOff: calc.roundOff,
      total: calc.total,
      status: mappedStatus,
      notes: 'Thank you for your enquiry. Prices valid for 15 days.',
      terms: '1. Quotation valid until the expiry date.\n2. Delivery within 7 working days of order confirmation.',
    };
  });

  const expiredItems: QuoteItem[] = [
    {
      id: 'seed-exp-1',
      name: 'Commercial Furniture Bundle',
      hsnCode: '9401',
      unit: 'set',
      quantity: 2,
      rate: 23500,
      discount: 1000,
      discountType: 'amount',
      gstRate: 18,
    },
  ];
  const expCalc = computeQuoteTotals(expiredItems, 0, 0, 0, false);
  mapped.push({
    id: 'qt-5',
    quoteNumber: 'QT-2026-0041',
    customerName: 'Suresh Babu',
    phone: '+91 93210 98765',
    billingAddress: 'Chennai, Tamil Nadu',
    placeOfSupply: 'Tamil Nadu (33)',
    date: '2026-11-12',
    validityDays: 15,
    validUntil: '2026-11-27',
    items: expiredItems,
    overallDiscount: 0,
    shippingCharges: 0,
    additionalCharges: 0,
    isInterstate: true,
    taxableAmount: expCalc.taxableAmount,
    discountTotal: expCalc.discountTotal,
    cgst: expCalc.cgst,
    sgst: expCalc.sgst,
    igst: expCalc.igst,
    gstTotal: expCalc.gstTotal,
    roundOff: expCalc.roundOff,
    total: expCalc.total,
    status: 'expired',
    notes: 'Expired quote — renew if customer confirms.',
    terms: '1. Subject to stock availability upon renewal.',
  });

  return mapped;
};

export const QuotationsPage: React.FC = () => {
  const {
    showToast,
    customers,
    products,
    store,
    gstSettings,
    invoiceSettings,
    addCustomer,
    addInvoice,
    invoices,
    updateInvoiceSettings,
  } = useApp();
  const navigate = useNavigate();
  const todayIso = useMemo(() => getLocalIsoDate(0), []);
  const supplierStateCode = gstSettings?.stateCode || '29';
  const supplierStateName = gstSettings?.businessState || store?.state || 'Karnataka';
  const defaultPlace = formatStateLabel(supplierStateName, supplierStateCode);

  const [quotes, setQuotes] = useState<RichQuotation[]>(() => buildSeedQuotes());
  const [tab, setTab] = useState<QuoteTab>('all');
  const [search, setSearch] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterValidUntil, setFilterValidUntil] = useState('');
  const [filterCustomer, setFilterCustomer] = useState('all');

  const [showForm, setShowForm] = useState(false);
  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);
  const [selectedQuote, setSelectedQuote] = useState<RichQuotation | null>(null);
  const [previewQuote, setPreviewQuote] = useState<RichQuotation | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RichQuotation | null>(null);

  // Create / Edit Form state
  const [quoteNumber, setQuoteNumber] = useState('');
  const [quoteDate, setQuoteDate] = useState(todayIso);
  const [validityDays, setValidityDays] = useState(15);
  const [validUntil, setValidUntil] = useState(() => addDaysIso(todayIso, 15));
  const [customerMode, setCustomerMode] = useState<'existing' | 'new'>('existing');
  const [selectedCustomerId, setSelectedCustomerId] = useState(customers[0]?.id || '');
  const [custName, setCustName] = useState(customers[0]?.name || '');
  const [custPhone, setCustPhone] = useState(customers[0]?.phone || '');
  const [custAddress, setCustAddress] = useState(customers[0]?.address || '');
  const [custGstin, setCustGstin] = useState(customers[0]?.gstin || '');
  const [placeOfSupply, setPlaceOfSupply] = useState(defaultPlace);
  const [items, setItems] = useState<QuoteItem[]>([]);
  const [overallDiscount, setOverallDiscount] = useState(0);
  const [shippingCharges, setShippingCharges] = useState(0);
  const [additionalCharges, setAdditionalCharges] = useState(0);
  const [notes, setNotes] = useState('Thank you for your enquiry.');
  const [terms, setTerms] = useState(
    '1. Quotation valid until the expiry date.\n2. Delivery within 7 working days of order confirmation.'
  );

  const availableGstRates = useMemo(() => {
    const s = new Set<number>([0, 5, 12, 18, 28]);
    products.forEach(p => {
      if (Number.isFinite(p.gstRate)) s.add(p.gstRate);
    });
    return Array.from(s).sort((a, b) => a - b);
  }, [products]);

  const generateNextQuoteNo = (dateStr: string) => {
    const fy = getFinancialYearCode(dateStr);
    let maxSeq = 0;
    quotes.forEach(q => {
      const m = q.quoteNumber.match(/(\d+)$/);
      if (m) maxSeq = Math.max(maxSeq, parseInt(m[1], 10));
    });
    return `QT/${fy}/${String(maxSeq + 1).padStart(4, '0')}`;
  };

  const resetFormForCreate = () => {
    const firstCust = customers[0];
    const firstProd = products[0];
    setEditingQuoteId(null);
    setQuoteNumber(generateNextQuoteNo(todayIso));
    setQuoteDate(todayIso);
    setValidityDays(15);
    setValidUntil(addDaysIso(todayIso, 15));
    setCustomerMode(firstCust ? 'existing' : 'new');
    setSelectedCustomerId(firstCust?.id || '');
    setCustName(firstCust?.name || '');
    setCustPhone(firstCust?.phone || '');
    setCustAddress(firstCust ? [firstCust.address, firstCust.city].filter(Boolean).join(', ') : '');
    setCustGstin(firstCust?.gstin || '');
    setPlaceOfSupply(defaultPlace);
    setItems(
      firstProd
        ? [
            {
              id: uid(),
              productId: firstProd.id,
              name: firstProd.name,
              hsnCode: firstProd.hsnCode || '',
              unit: firstProd.unit || 'pcs',
              quantity: 1,
              rate: firstProd.price,
              discount: 0,
              discountType: 'amount',
              gstRate: firstProd.gstRate ?? 18,
            },
          ]
        : [
            {
              id: uid(),
              name: '',
              hsnCode: '',
              unit: 'pcs',
              quantity: 1,
              rate: 0,
              discount: 0,
              discountType: 'amount',
              gstRate: gstSettings?.defaultGstRate ?? 18,
            },
          ]
    );
    setOverallDiscount(0);
    setShippingCharges(0);
    setAdditionalCharges(0);
    setNotes('Thank you for your enquiry.');
    setTerms('1. Quotation valid until the expiry date.\n2. Delivery within 7 working days of order confirmation.');
    setShowForm(true);
  };

  const openEditDraft = (q: RichQuotation) => {
    if (getEffectiveStatus(q, todayIso) !== 'draft') {
      showToast('Only draft quotations can be edited.', 'error');
      return;
    }
    setEditingQuoteId(q.id);
    setQuoteNumber(q.quoteNumber);
    setQuoteDate(q.date);
    setValidityDays(q.validityDays || 15);
    setValidUntil(q.validUntil);
    setCustomerMode(q.customerId ? 'existing' : 'new');
    setSelectedCustomerId(q.customerId || '');
    setCustName(q.customerName);
    setCustPhone(q.phone);
    setCustAddress(q.billingAddress);
    setCustGstin(q.customerGstin || '');
    setPlaceOfSupply(q.placeOfSupply || defaultPlace);
    setItems(q.items.map(i => ({ ...i })));
    setOverallDiscount(q.overallDiscount || 0);
    setShippingCharges(q.shippingCharges || 0);
    setAdditionalCharges(q.additionalCharges || 0);
    setNotes(q.notes);
    setTerms(q.terms);
    setShowForm(true);
  };

  const isInterstateForm = extractStateCode(placeOfSupply) !== supplierStateCode;
  const formCalc = useMemo(
    () => computeQuoteTotals(items, overallDiscount, shippingCharges, additionalCharges, isInterstateForm),
    [items, overallDiscount, shippingCharges, additionalCharges, isInterstateForm]
  );

  const handleCustomerPick = (id: string) => {
    setSelectedCustomerId(id);
    const c = customers.find(x => x.id === id);
    if (c) {
      setCustName(c.name);
      setCustPhone(c.phone);
      setCustAddress([c.address, c.city].filter(Boolean).join(', '));
      setCustGstin(c.gstin || '');
      if (c.state) {
        const st = INDIAN_STATES.find(s => s.name.toLowerCase() === c.state!.toLowerCase());
        if (st) setPlaceOfSupply(formatStateLabel(st.name, st.code));
      }
    }
  };

  const handleProductPick = (itemId: string, prodId: string) => {
    const p: Product | undefined = products.find(x => x.id === prodId);
    if (!p) return;
    setItems(prev =>
      prev.map(i =>
        i.id === itemId
          ? {
              ...i,
              productId: p.id,
              name: p.name,
              hsnCode: p.hsnCode || '',
              unit: p.unit || 'pcs',
              rate: p.price,
              gstRate: p.gstRate ?? 18,
            }
          : i
      )
    );
  };

  const buildQuotationPayload = (targetStatus: QuoteStatus): RichQuotation => ({
    id: editingQuoteId || `qt-${Date.now()}`,
    quoteNumber: quoteNumber || generateNextQuoteNo(quoteDate),
    customerId: customerMode === 'existing' ? selectedCustomerId : undefined,
    customerName: custName.trim(),
    phone: custPhone.trim() || 'N/A',
    billingAddress: custAddress.trim() || placeOfSupply,
    customerGstin: custGstin.trim() || undefined,
    placeOfSupply,
    date: quoteDate,
    validityDays,
    validUntil,
    items,
    overallDiscount: formCalc.overallDiscount,
    shippingCharges: Math.max(0, Number(shippingCharges) || 0),
    additionalCharges: Math.max(0, Number(additionalCharges) || 0),
    isInterstate: isInterstateForm,
    taxableAmount: formCalc.taxableAmount,
    discountTotal: formCalc.discountTotal,
    cgst: formCalc.cgst,
    sgst: formCalc.sgst,
    igst: formCalc.igst,
    gstTotal: formCalc.gstTotal,
    roundOff: formCalc.roundOff,
    total: formCalc.total,
    status: targetStatus,
    notes,
    terms,
  });

  const handleSaveQuotation = (targetStatus: 'draft' | 'sent') => {
    if (!custName.trim()) {
      showToast('Customer name is required.', 'error');
      return;
    }
    if (items.length === 0 || items.some(i => !i.name.trim())) {
      showToast('Add at least one item with a valid description.', 'error');
      return;
    }
    if (validUntil < quoteDate) {
      showToast('Valid-until date cannot be earlier than quotation date.', 'error');
      return;
    }

    if (customerMode === 'new' && !editingQuoteId) {
      const createdCust: Omit<Customer, 'id' | 'totalOrders' | 'totalSpent' | 'lastPurchase'> = {
        name: custName.trim(),
        phone: custPhone.trim() || '+91 98000 00000',
        email: '',
        address: custAddress.trim() || 'Local Address',
        city: placeOfSupply.replace(/\s*\(\d+\)\s*$/, ''),
        gstin: custGstin.trim() || undefined,
        status: 'active',
      };
      addCustomer(createdCust);
    }

    const payload = buildQuotationPayload(targetStatus);
    if (editingQuoteId) {
      setQuotes(prev => prev.map(q => (q.id === editingQuoteId ? payload : q)));
      showToast(`Quotation ${payload.quoteNumber} updated`, 'success');
    } else {
      setQuotes(prev => [payload, ...prev]);
      showToast(
        targetStatus === 'draft'
          ? `Draft ${payload.quoteNumber} saved`
          : `Quotation ${payload.quoteNumber} generated`,
        'success'
      );
    }
    setShowForm(false);
  };

  const downloadQuotationPdf = (q: RichQuotation) => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    doc.setFontSize(18);
    doc.setTextColor(30, 41, 59);
    doc.text(store?.name || 'BillFlow Cloud', 40, 48);
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`GSTIN: ${gstSettings?.gstin || '29AABCK1234L1Z5'} | State: ${supplierStateName} (${supplierStateCode})`, 40, 64);

    doc.setFontSize(16);
    doc.setTextColor(79, 70, 229);
    doc.text('QUOTATION', 555, 48, { align: 'right' });
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text(`Quote #: ${q.quoteNumber}`, 555, 64, { align: 'right' });
    doc.text(`Date: ${q.date} | Valid Until: ${q.validUntil}`, 555, 78, { align: 'right' });

    doc.setFontSize(11);
    doc.text('Bill To:', 40, 108);
    doc.setFontSize(10);
    doc.text(`${q.customerName} (${q.phone})`, 40, 122);
    doc.text(`${q.billingAddress}${q.customerGstin ? ` | GSTIN: ${q.customerGstin}` : ''}`, 40, 136);
    doc.text(`Place of Supply: ${q.placeOfSupply}`, 40, 150);

    const calc = computeQuoteTotals(q.items, q.overallDiscount, q.shippingCharges, q.additionalCharges, q.isInterstate);
    autoTable(doc, {
      startY: 168,
      head: [['#', 'Description', 'HSN/SAC', 'Qty', 'Rate', 'Disc', 'GST %', 'Total']],
      body: calc.enrichedItems.map((r, idx) => [
        String(idx + 1),
        r.item.name,
        r.item.hsnCode || '—',
        `${r.item.quantity} ${r.item.unit}`,
        `Rs. ${r.item.rate.toFixed(2)}`,
        `Rs. ${r.discAmt.toFixed(2)}`,
        `${r.item.gstRate}%`,
        `Rs. ${r.lineTotal.toFixed(2)}`,
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [79, 70, 229] },
    });

    const finalY = ((doc as any).lastAutoTable?.finalY || 280) + 18;
    doc.setFontSize(10);
    doc.text(`Taxable Amount: Rs. ${q.taxableAmount.toFixed(2)}`, 390, finalY);
    if (q.isInterstate) {
      doc.text(`IGST: Rs. ${q.igst.toFixed(2)}`, 390, finalY + 14);
    } else {
      doc.text(`CGST: Rs. ${q.cgst.toFixed(2)}  |  SGST: Rs. ${q.sgst.toFixed(2)}`, 390, finalY + 14);
    }
    if (q.shippingCharges > 0) doc.text(`Shipping: Rs. ${q.shippingCharges.toFixed(2)}`, 390, finalY + 28);
    doc.setFontSize(12);
    doc.setTextColor(79, 70, 229);
    doc.text(`Grand Total: Rs. ${q.total.toLocaleString('en-IN')}`, 390, finalY + 46);

    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Notes: ${q.notes}`, 40, finalY + 72);
    doc.text(`Terms: ${q.terms.replace(/\n/g, ' | ')}`, 40, finalY + 86);
    doc.save(`${q.quoteNumber.replace(/[/\\]/g, '-')}.pdf`);
    showToast(`Downloaded PDF for ${q.quoteNumber}`, 'success');
  };

  const handleSend = (q: RichQuotation, channel: 'whatsapp' | 'email') => {
    const text = `Quotation ${q.quoteNumber} from ${store?.name || 'BillFlow'} for ${q.customerName}. Total: ${fc(q.total)}. Valid until ${q.validUntil}.`;
    if (channel === 'whatsapp') {
      const digits = q.phone.replace(/[^\d]/g, '');
      window.open(`https://wa.me/${digits}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    } else {
      window.open(`mailto:?subject=${encodeURIComponent(`Quotation ${q.quoteNumber}`)}&body=${encodeURIComponent(text)}`, '_blank');
    }
    if (getEffectiveStatus(q, todayIso) === 'draft') {
      setQuotes(prev => prev.map(x => (x.id === q.id ? { ...x, status: 'sent' } : x)));
    }
    showToast(`Prepared ${channel === 'whatsapp' ? 'WhatsApp' : 'Email'} message for ${q.quoteNumber}`, 'info');
  };

  const handleStatusChange = (q: RichQuotation, next: 'accepted' | 'rejected') => {
    setQuotes(prev => prev.map(x => (x.id === q.id ? { ...x, status: next } : x)));
    showToast(`${q.quoteNumber} marked as ${next === 'accepted' ? 'Accepted' : 'Rejected'}`, 'success');
    setSelectedQuote(null);
  };

  const handleDuplicate = (q: RichQuotation) => {
    const copy: RichQuotation = {
      ...q,
      id: `qt-${Date.now()}`,
      quoteNumber: generateNextQuoteNo(todayIso),
      date: todayIso,
      validUntil: addDaysIso(todayIso, q.validityDays || 15),
      status: 'draft',
      items: q.items.map(i => ({ ...i, id: uid() })),
      convertedInvoiceId: undefined,
    };
    setQuotes(prev => [copy, ...prev]);
    showToast(`Duplicated as draft ${copy.quoteNumber}`, 'success');
  };

  const handleRenew = (q: RichQuotation) => {
    const nextExpiry = addDaysIso(todayIso, q.validityDays || 15);
    setQuotes(prev =>
      prev.map(x => (x.id === q.id ? { ...x, status: 'sent', validUntil: nextExpiry } : x))
    );
    showToast(`${q.quoteNumber} renewed until ${nextExpiry}`, 'success');
  };

  const handleConvertToInvoice = (q: RichQuotation) => {
    if (getEffectiveStatus(q, todayIso) !== 'accepted') {
      showToast('Only accepted quotations can be converted to an invoice.', 'error');
      return;
    }
    const fy = getFinancialYearCode(todayIso);
    const prefix = (invoiceSettings?.prefix || 'INV').replace(/[/-]+$/, '').toUpperCase();
    const seq = Math.max(invoiceSettings?.nextNumber || 1, invoices.length + 1);
    const invNo = `${prefix}/${fy}/${String(seq).padStart(4, '0')}`;
    const newInvId = `inv-${Date.now()}`;
    const newInvoice: Invoice = {
      id: newInvId,
      businessId: 'biz-1',
      invoiceNumber: invNo,
      customerId: q.customerId || `cust-${Date.now()}`,
      customerName: q.customerName,
      customerPhone: q.phone,
      customerGstin: q.customerGstin,
      customerAddress: q.billingAddress,
      date: todayIso,
      dueDate: addDaysIso(todayIso, 15),
      items: q.items.map(i => {
        const gross = i.quantity * i.rate;
        const disc = i.discountType === 'percent' ? (gross * i.discount) / 100 : i.discount;
        const taxable = Math.max(0, gross - disc);
        return {
          productId: i.productId || `custom-${Date.now()}`,
          productName: i.name,
          quantity: i.quantity,
          unit: i.unit,
          price: i.rate,
          discount: disc,
          gstRate: i.gstRate,
          total: taxable + (taxable * i.gstRate) / 100,
          hsnCode: i.hsnCode,
        };
      }),
      subtotal: q.taxableAmount + q.discountTotal,
      discount: q.discountTotal,
      gst: q.gstTotal,
      total: q.total,
      paid: 0,
      balance: q.total,
      status: 'pending',
      notes: `Converted from quotation ${q.quoteNumber}. ${q.notes}`,
    };
    addInvoice(newInvoice);
    updateInvoiceSettings({ nextNumber: seq + 1 });
    setQuotes(prev => prev.map(x => (x.id === q.id ? { ...x, convertedInvoiceId: newInvId } : x)));
    showToast(`Converted ${q.quoteNumber} to invoice ${invNo}`, 'success');
    navigate(`/invoices/${newInvId}`);
  };

  const enrichedQuotes = useMemo(
    () => quotes.map(q => ({ ...q, effectiveStatus: getEffectiveStatus(q, todayIso) })),
    [quotes, todayIso]
  );

  const uniqueCustomers = useMemo(
    () => Array.from(new Set(quotes.map(q => q.customerName))).sort(),
    [quotes]
  );

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return enrichedQuotes.filter(q => {
      if (tab !== 'all' && q.effectiveStatus !== tab) return false;
      if (filterDate && q.date !== filterDate) return false;
      if (filterValidUntil && q.validUntil !== filterValidUntil) return false;
      if (filterCustomer !== 'all' && q.customerName !== filterCustomer) return false;
      if (
        s &&
        !q.quoteNumber.toLowerCase().includes(s) &&
        !q.customerName.toLowerCase().includes(s) &&
        !q.phone.toLowerCase().includes(s)
      ) {
        return false;
      }
      return true;
    });
  }, [enrichedQuotes, tab, search, filterDate, filterValidUntil, filterCustomer]);

  const statusBadgeMap: Record<QuoteStatus, string> = {
    draft: 'draft',
    sent: 'pending',
    accepted: 'completed',
    rejected: 'cancelled',
    expired: 'overdue',
  };

  const columns: Column<(typeof enrichedQuotes)[number]>[] = [
    {
      key: 'quoteNumber',
      header: 'Quote #',
      sortable: true,
      render: q => <span className="font-mono font-bold text-slate-900">{q.quoteNumber}</span>,
    },
    {
      key: 'customerName',
      header: 'Customer',
      sortable: true,
      render: q => (
        <div>
          <p className="font-bold text-slate-900">{q.customerName}</p>
          <p className="text-[11px] text-slate-400 font-mono">{q.phone}</p>
        </div>
      ),
    },
    { key: 'date', header: 'Quote Date', sortable: true, render: q => <span className="font-mono text-slate-500">{q.date}</span> },
    { key: 'validUntil', header: 'Valid Until', sortable: true, render: q => <span className="font-mono text-slate-600">{q.validUntil}</span> },
    {
      key: 'total',
      header: 'Grand Total',
      align: 'right',
      sortable: true,
      render: q => <span className="font-bold text-slate-900">{fc(q.total)}</span>,
    },
    {
      key: 'effectiveStatus',
      header: 'Status',
      sortable: true,
      render: q => (
        <StatusBadge
          status={statusBadgeMap[q.effectiveStatus]}
          label={q.effectiveStatus.charAt(0).toUpperCase() + q.effectiveStatus.slice(1)}
          size="sm"
        />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: q => (
        <div className="inline-flex items-center gap-1">
          <button type="button" onClick={() => setSelectedQuote(q)} className="p-1.5 text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg cursor-pointer" title="View">
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => downloadQuotationPdf(q)} className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer" title="Download PDF">
            <Download className="w-3.5 h-3.5" />
          </button>
          {q.effectiveStatus === 'draft' && (
            <button type="button" onClick={() => openEditDraft(q)} className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer" title="Edit Draft">
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          )}
          {q.effectiveStatus === 'accepted' && (
            <Button size="sm" variant="secondary" rightIcon={ArrowRight} onClick={() => handleConvertToInvoice(q)}>
              Convert
            </Button>
          )}
          {q.effectiveStatus === 'expired' && (
            <button type="button" onClick={() => handleRenew(q)} className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer" title="Renew Expired Quote">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          )}
          <button type="button" onClick={() => handleDuplicate(q)} className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg cursor-pointer" title="Duplicate">
            <Copy className="w-3.5 h-3.5" />
          </button>
          {q.effectiveStatus === 'draft' && (
            <button type="button" onClick={() => setDeleteTarget(q)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer" title="Delete Draft">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const tabs: { id: QuoteTab; label: string; count: number }[] = [
    { id: 'all', label: 'All Quotations', count: enrichedQuotes.length },
    { id: 'draft', label: 'Draft', count: enrichedQuotes.filter(q => q.effectiveStatus === 'draft').length },
    { id: 'sent', label: 'Sent', count: enrichedQuotes.filter(q => q.effectiveStatus === 'sent').length },
    { id: 'accepted', label: 'Accepted', count: enrichedQuotes.filter(q => q.effectiveStatus === 'accepted').length },
    { id: 'rejected', label: 'Rejected', count: enrichedQuotes.filter(q => q.effectiveStatus === 'rejected').length },
    { id: 'expired', label: 'Expired', count: enrichedQuotes.filter(q => q.effectiveStatus === 'expired').length },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quotations"
        subtitle="Create estimates, track approvals, and convert accepted quotes to GST invoices."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Quotations' }]}
        actions={<Button leftIcon={Plus} onClick={resetFormForCreate}>Create Quotation</Button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="All Quotations" value={enrichedQuotes.length} icon={FileCheck} />
        <StatCard title="Accepted" value={enrichedQuotes.filter(q => q.effectiveStatus === 'accepted').length} icon={CheckCircle2} iconColor="text-emerald-600" iconBg="bg-emerald-50 border-emerald-100" />
        <StatCard title="Rejected" value={enrichedQuotes.filter(q => q.effectiveStatus === 'rejected').length} icon={XCircle} iconColor="text-rose-600" iconBg="bg-rose-50 border-rose-100" />
        <StatCard title="Expired" value={enrichedQuotes.filter(q => q.effectiveStatus === 'expired').length} icon={Clock} iconColor="text-amber-600" iconBg="bg-amber-50 border-amber-100" />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin border-b border-slate-200 pb-2">
        {tabs.map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              tab === t.id ? 'bg-primary-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label} <span className="opacity-75">({t.count})</span>
          </button>
        ))}
      </div>

      {/* Search + Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[200px]">
          <SearchInput value={search} onChange={setSearch} placeholder="Search quote #, customer, or phone..." />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-slate-500 mb-1">Quote Date</label>
          <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} className="input-base py-1.5 text-xs" />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-slate-500 mb-1">Valid Until</label>
          <input type="date" value={filterValidUntil} onChange={e => setFilterValidUntil(e.target.value)} className="input-base py-1.5 text-xs" />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-slate-500 mb-1">Customer</label>
          <select value={filterCustomer} onChange={e => setFilterCustomer(e.target.value)} className="input-base py-1.5 text-xs">
            <option value="all">All Customers</option>
            {uniqueCustomers.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        {(filterDate || filterValidUntil || filterCustomer !== 'all' || search) && (
          <Button
            size="sm"
            variant="ghost"
            leftIcon={RotateCcw}
            onClick={() => {
              setFilterDate('');
              setFilterValidUntil('');
              setFilterCustomer('all');
              setSearch('');
            }}
          >
            Reset
          </Button>
        )}
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={q => q.id}
        pageSize={10}
        emptyTitle="No quotations found"
        emptyDescription="Create your first quotation or adjust filters."
      />

      {/* Create / Edit Quotation Modal */}
      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        size="xl"
        title={editingQuoteId ? `Edit Draft ${quoteNumber}` : `Create Quotation (${quoteNumber})`}
        subtitle={`${isInterstateForm ? 'Inter-state (IGST)' : 'Intra-state (CGST + SGST)'} · Totals update live`}
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2 w-full">
            <Button variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button variant="secondary" leftIcon={Eye} onClick={() => setPreviewQuote(buildQuotationPayload('draft'))}>
              Preview Quotation
            </Button>
            <Button variant="secondary" onClick={() => handleSaveQuotation('draft')}>
              Save Draft
            </Button>
            <Button leftIcon={Send} onClick={() => handleSaveQuotation('sent')}>
              Generate Quotation
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Input label="Quote Date" type="date" value={quoteDate} onChange={e => {
              setQuoteDate(e.target.value);
              setValidUntil(addDaysIso(e.target.value, validityDays));
            }} />
            <Input label="Validity (Days)" type="number" min="1" value={String(validityDays)} onChange={e => {
              const d = Math.max(1, Number(e.target.value) || 1);
              setValidityDays(d);
              setValidUntil(addDaysIso(quoteDate, d));
            }} />
            <Input label="Valid Until" type="date" min={quoteDate} value={validUntil} onChange={e => setValidUntil(e.target.value)} />
            <Select
              label="Place of Supply"
              value={placeOfSupply}
              onChange={e => setPlaceOfSupply(e.target.value)}
              options={INDIAN_STATES.map(s => {
                const label = formatStateLabel(s.name, s.code);
                return { label, value: label };
              })}
            />
          </div>

          {/* Customer */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setCustomerMode('existing')} className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${customerMode === 'existing' ? 'bg-primary-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
                Existing Customer
              </button>
              <button type="button" onClick={() => { setCustomerMode('new'); setCustName(''); setCustPhone(''); setCustAddress(''); setCustGstin(''); }} className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${customerMode === 'new' ? 'bg-primary-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
                + Add New Customer
              </button>
            </div>
            {customerMode === 'existing' && (
              <Select
                label="Select Customer"
                value={selectedCustomerId}
                onChange={e => handleCustomerPick(e.target.value)}
                options={customers.map(c => ({ label: `${c.name} (${c.phone})`, value: c.id }))}
              />
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Input label="Customer Name *" value={custName} onChange={e => setCustName(e.target.value)} />
              <Input label="Mobile Number" value={custPhone} onChange={e => setCustPhone(e.target.value)} />
              <Input label="GSTIN" value={custGstin} onChange={e => setCustGstin(e.target.value.toUpperCase())} />
              <Input label="Billing Address" value={custAddress} onChange={e => setCustAddress(e.target.value)} />
            </div>
          </div>

          {/* Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-bold text-slate-800">Products & Services</p>
              <Button size="sm" variant="secondary" leftIcon={Plus} onClick={() => setItems(prev => [...prev, { id: uid(), name: '', hsnCode: '', unit: 'pcs', quantity: 1, rate: 0, discount: 0, discountType: 'amount', gstRate: gstSettings?.defaultGstRate ?? 18 }])}>
                Add Item
              </Button>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-2 min-w-[160px]">Item / Description</th>
                    <th className="p-2 w-20">HSN/SAC</th>
                    <th className="p-2 w-16">Qty</th>
                    <th className="p-2 w-24">Rate</th>
                    <th className="p-2 w-28">Discount</th>
                    <th className="p-2 w-20">GST %</th>
                    <th className="p-2 w-24 text-right">Total</th>
                    <th className="p-2 w-8"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item, idx) => {
                    const line = formCalc.enrichedItems[idx];
                    return (
                      <tr key={item.id}>
                        <td className="p-2 space-y-1">
                          {products.length > 0 && (
                            <select value={item.productId || ''} onChange={e => handleProductPick(item.id, e.target.value)} className="w-full text-[11px] border border-slate-200 rounded px-1.5 py-1 bg-white">
                              <option value="">Custom item...</option>
                              {products.map(p => (
                                <option key={p.id} value={p.id}>
                                  [{p.itemType === 'service' ? 'Service' : 'Product'}] {p.name}
                                </option>
                              ))}
                            </select>
                          )}
                          <input value={item.name} onChange={e => setItems(prev => prev.map(x => x.id === item.id ? { ...x, name: e.target.value } : x))} placeholder="Description" className="w-full border border-slate-200 rounded px-1.5 py-1 text-xs" />
                        </td>
                        <td className="p-2"><input value={item.hsnCode} onChange={e => setItems(prev => prev.map(x => x.id === item.id ? { ...x, hsnCode: e.target.value } : x))} className="w-full border border-slate-200 rounded px-1.5 py-1 font-mono" /></td>
                        <td className="p-2"><input type="number" min={1} value={item.quantity} onChange={e => setItems(prev => prev.map(x => x.id === item.id ? { ...x, quantity: Math.max(1, Number(e.target.value)) } : x))} className="w-full border border-slate-200 rounded px-1.5 py-1 text-center" /></td>
                        <td className="p-2"><input type="number" min={0} value={item.rate} onChange={e => setItems(prev => prev.map(x => x.id === item.id ? { ...x, rate: Math.max(0, Number(e.target.value)) } : x))} className="w-full border border-slate-200 rounded px-1.5 py-1 font-mono text-right" /></td>
                        <td className="p-2">
                          <div className="flex gap-1">
                            <input type="number" min={0} value={item.discount} onChange={e => setItems(prev => prev.map(x => x.id === item.id ? { ...x, discount: Math.max(0, Number(e.target.value)) } : x))} className="w-16 border border-slate-200 rounded px-1 py-1 font-mono text-right" />
                            <button type="button" onClick={() => setItems(prev => prev.map(x => x.id === item.id ? { ...x, discountType: x.discountType === 'amount' ? 'percent' : 'amount' } : x))} className="px-1.5 rounded bg-slate-100 font-bold cursor-pointer">
                              {item.discountType === 'percent' ? '%' : '₹'}
                            </button>
                          </div>
                        </td>
                        <td className="p-2">
                          <select value={item.gstRate} onChange={e => setItems(prev => prev.map(x => x.id === item.id ? { ...x, gstRate: Number(e.target.value) } : x))} className="w-full border border-slate-200 rounded px-1 py-1 bg-white">
                            {availableGstRates.map(r => <option key={r} value={r}>{r}%</option>)}
                          </select>
                        </td>
                        <td className="p-2 text-right font-mono font-bold">{fc(line?.lineTotal || 0)}</td>
                        <td className="p-2 text-center">
                          <button type="button" onClick={() => setItems(prev => prev.filter(x => x.id !== item.id))} className="text-slate-400 hover:text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Overall Discount (₹)" type="number" min="0" value={String(overallDiscount)} onChange={e => setOverallDiscount(Math.max(0, Number(e.target.value)))} />
            <Input label="Shipping Charges (₹)" type="number" min="0" value={String(shippingCharges)} onChange={e => setShippingCharges(Math.max(0, Number(e.target.value)))} />
            <Input label="Additional Charges (₹)" type="number" min="0" value={String(additionalCharges)} onChange={e => setAdditionalCharges(Math.max(0, Number(e.target.value)))} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Notes" value={notes} onChange={e => setNotes(e.target.value)} />
            <Input label="Terms & Conditions" value={terms} onChange={e => setTerms(e.target.value)} />
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 text-slate-600">
              <p>Taxable: <strong>{fc(formCalc.taxableAmount)}</strong> · Discount: <strong>{fc(formCalc.discountTotal)}</strong></p>
              <p>
                {isInterstateForm
                  ? `IGST: ${fc(formCalc.igst)}`
                  : `CGST: ${fc(formCalc.cgst)} · SGST: ${fc(formCalc.sgst)}`}
                {Math.abs(formCalc.roundOff) > 0.001 ? ` · Round Off: ${formCalc.roundOff >= 0 ? '+' : ''}${formCalc.roundOff.toFixed(2)}` : ''}
              </p>
            </div>
            <span className="text-lg font-black text-primary-700 font-mono">Total: {fc(formCalc.total)}</span>
          </div>
        </div>
      </Modal>

      {/* Quote Detail Modal */}
      <Modal
        isOpen={!!selectedQuote}
        onClose={() => setSelectedQuote(null)}
        size="lg"
        title={selectedQuote?.quoteNumber}
        subtitle={selectedQuote ? `Quotation for ${selectedQuote.customerName}` : undefined}
        footer={
          selectedQuote && (() => {
            const eff = getEffectiveStatus(selectedQuote, todayIso);
            return (
              <div className="flex flex-wrap items-center justify-end gap-2 w-full">
                <Button size="sm" variant="secondary" leftIcon={Download} onClick={() => downloadQuotationPdf(selectedQuote)}>PDF</Button>
                <Button size="sm" variant="secondary" leftIcon={MessageCircle} onClick={() => handleSend(selectedQuote, 'whatsapp')}>WhatsApp</Button>
                <Button size="sm" variant="secondary" leftIcon={Mail} onClick={() => handleSend(selectedQuote, 'email')}>Email</Button>
                {eff === 'draft' && (
                  <Button size="sm" variant="secondary" leftIcon={Edit3} onClick={() => { setSelectedQuote(null); openEditDraft(selectedQuote); }}>Edit Draft</Button>
                )}
                {eff === 'sent' && (
                  <>
                    <Button size="sm" variant="secondary" onClick={() => handleStatusChange(selectedQuote, 'accepted')}>Accept</Button>
                    <Button size="sm" variant="danger-outline" onClick={() => handleStatusChange(selectedQuote, 'rejected')}>Reject</Button>
                  </>
                )}
                {eff === 'expired' && (
                  <Button size="sm" variant="secondary" leftIcon={RefreshCw} onClick={() => { handleRenew(selectedQuote); setSelectedQuote(null); }}>Renew</Button>
                )}
                {eff === 'accepted' && (
                  <Button size="sm" rightIcon={ArrowRight} onClick={() => { setSelectedQuote(null); handleConvertToInvoice(selectedQuote); }}>Convert to Invoice</Button>
                )}
              </div>
            );
          })()
        }
      >
        {selectedQuote && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div><p className="text-slate-400">Customer</p><p className="font-bold text-slate-900">{selectedQuote.customerName}</p></div>
              <div><p className="text-slate-400">Mobile</p><p className="font-mono">{selectedQuote.phone}</p></div>
              <div><p className="text-slate-400">Quote Date</p><p className="font-mono">{selectedQuote.date}</p></div>
              <div><p className="text-slate-400">Valid Until</p><p className="font-mono font-bold">{selectedQuote.validUntil}</p></div>
            </div>
            <div className="flex items-center justify-between p-4 rounded-2xl bg-primary-50/50 border border-primary-100">
              <div>
                <p className="font-semibold text-slate-700">Grand Total ({selectedQuote.isInterstate ? 'IGST' : 'CGST + SGST'})</p>
                <p className="text-[11px] text-slate-500">Taxable {fc(selectedQuote.taxableAmount)} · GST {fc(selectedQuote.gstTotal)}</p>
              </div>
              <span className="text-lg font-black text-primary-700 font-mono">{fc(selectedQuote.total)}</span>
            </div>
            {selectedQuote.notes && <p className="text-slate-600"><strong>Notes:</strong> {selectedQuote.notes}</p>}
            {selectedQuote.terms && <p className="text-slate-500 whitespace-pre-line"><strong>Terms:</strong> {selectedQuote.terms}</p>}
          </div>
        )}
      </Modal>

      {/* Preview Quotation Modal */}
      <Modal
        isOpen={!!previewQuote}
        onClose={() => setPreviewQuote(null)}
        size="lg"
        title={`Preview · ${previewQuote?.quoteNumber || ''}`}
        footer={
          previewQuote && (
            <>
              <Button variant="secondary" onClick={() => setPreviewQuote(null)}>Close</Button>
              <Button leftIcon={Download} onClick={() => downloadQuotationPdf(previewQuote)}>Download PDF</Button>
            </>
          )
        }
      >
        {previewQuote && (
          <div className="space-y-4 text-xs p-2">
            <div className="flex justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="text-base font-black text-slate-900">{store?.name || 'BillFlow Cloud'}</p>
                <p className="text-slate-500">GSTIN: {gstSettings?.gstin || '29AABCK1234L1Z5'}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-primary-700 uppercase tracking-wider">Quotation</p>
                <p className="font-mono font-bold">{previewQuote.quoteNumber}</p>
                <p className="text-slate-500">Valid until {previewQuote.validUntil}</p>
              </div>
            </div>
            <div>
              <p className="font-bold text-slate-800">{previewQuote.customerName}</p>
              <p className="text-slate-500">{previewQuote.phone} · {previewQuote.billingAddress}</p>
            </div>
            <div className="border rounded-xl overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b text-slate-600">
                  <tr><th className="p-2">Item</th><th className="p-2 text-center">Qty</th><th className="p-2 text-right">Rate</th><th className="p-2 text-center">GST</th></tr>
                </thead>
                <tbody className="divide-y">
                  {previewQuote.items.map(i => (
                    <tr key={i.id}>
                      <td className="p-2 font-medium">{i.name || 'Item'}</td>
                      <td className="p-2 text-center">{i.quantity} {i.unit}</td>
                      <td className="p-2 text-right font-mono">{fc(i.rate)}</td>
                      <td className="p-2 text-center">{i.gstRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="text-right space-y-0.5">
              <p>Taxable: {fc(previewQuote.taxableAmount)}</p>
              <p>{previewQuote.isInterstate ? `IGST: ${fc(previewQuote.igst)}` : `CGST: ${fc(previewQuote.cgst)} · SGST: ${fc(previewQuote.sgst)}`}</p>
              <p className="text-base font-black text-primary-700">Grand Total: {fc(previewQuote.total)}</p>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmationModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget && getEffectiveStatus(deleteTarget, todayIso) === 'draft') {
            setQuotes(prev => prev.filter(q => q.id !== deleteTarget.id));
            showToast(`Deleted draft ${deleteTarget.quoteNumber}`, 'info');
          }
          setDeleteTarget(null);
        }}
        title={`Delete draft ${deleteTarget?.quoteNumber}?`}
        description="Only draft quotations can be deleted."
        confirmText="Delete"
      />
    </div>
  );
};

export default QuotationsPage;
