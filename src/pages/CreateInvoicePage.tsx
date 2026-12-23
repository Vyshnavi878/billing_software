import React, { useState, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search, Plus, X, User, Package,
  Trash2, CreditCard, Banknote, Smartphone, Building2,
  FileText, CheckCircle2, AlertCircle, Info, ArrowLeft,
  Calendar, Hash, StickyNote, Eye, ShieldCheck, Truck, Landmark, PenTool
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { mockCustomers } from '../data/mockData';
import type { Customer, Product, Invoice } from '../types';
import InvoicePreviewModal from '../components/invoice/InvoicePreviewModal';
import type { TaxInvoiceData } from '../components/invoice/TaxInvoiceSheet';

// ─── Types ────────────────────────────────────────────────────────────────────
type InvoiceType = 'tax_invoice' | 'bill_of_supply';
type PricingMode = 'exclusive' | 'inclusive';
type DiscountType = 'amount' | 'percent';

interface LineItem {
  id: string;
  productId: string;
  isCustom?: boolean;
  name: string;
  hsnCode: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  discountType: DiscountType;
  gstRate: number;
}

type PaymentMode = 'cash' | 'upi' | 'card' | 'bank_transfer' | 'cheque';
type PaymentType = 'full' | 'partial' | 'pending';

// ─── Indian States & Codes ───────────────────────────────────────────────────
const INDIAN_STATES: { name: string; code: string }[] = [
  { name: 'Andhra Pradesh', code: '37' },
  { name: 'Assam', code: '18' },
  { name: 'Bihar', code: '10' },
  { name: 'Chhattisgarh', code: '22' },
  { name: 'Delhi', code: '07' },
  { name: 'Goa', code: '30' },
  { name: 'Gujarat', code: '24' },
  { name: 'Haryana', code: '06' },
  { name: 'Karnataka', code: '29' },
  { name: 'Kerala', code: '32' },
  { name: 'Madhya Pradesh', code: '23' },
  { name: 'Maharashtra', code: '27' },
  { name: 'Odisha', code: '21' },
  { name: 'Punjab', code: '03' },
  { name: 'Rajasthan', code: '08' },
  { name: 'Tamil Nadu', code: '33' },
  { name: 'Telangana', code: '36' },
  { name: 'Uttar Pradesh', code: '09' },
  { name: 'West Bengal', code: '19' },
];

const formatStateLabel = (name: string, code: string) => `${name} (${code})`;

const extractStateCode = (placeLabel: string): string => {
  const match = placeLabel.match(/\((\d{2})\)/);
  return match ? match[1] : '';
};

const extractStateName = (placeLabel: string): string =>
  placeLabel.replace(/\s*\(\d{2}\)\s*$/, '').trim();

const findStateByNameOrGstin = (stateName?: string, gstin?: string) => {
  if (gstin && gstin.length >= 2) {
    const code = gstin.slice(0, 2);
    const byCode = INDIAN_STATES.find(s => s.code === code);
    if (byCode) return byCode;
  }
  if (stateName) {
    const norm = stateName.trim().toLowerCase();
    const byName = INDIAN_STATES.find(s => s.name.toLowerCase() === norm);
    if (byName) return byName;
  }
  return undefined;
};

// ─── Utilities ────────────────────────────────────────────────────────────────
const fc = (v: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(v);

const fInt = (v: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(v);

const uid = () => Math.random().toString(36).slice(2, 9);

const getLocalIsoDate = (offsetDays = 0): string => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getFinancialYearCode = (isoDate: string): string => {
  const [yStr, mStr] = isoDate.slice(0, 10).split('-');
  const year = Number(yStr) || new Date().getFullYear();
  const month = Number(mStr) || new Date().getMonth() + 1;
  const startYear = month >= 4 ? year : year - 1;
  const endYear = startYear + 1;
  return `${String(startYear).slice(-2)}-${String(endYear).slice(-2)}`;
};

const generateSequentialInvoiceNumber = (
  prefix: string,
  fyCode: string,
  existingInvoices: Invoice[],
  nextNumberHint = 1
): string => {
  const cleanPrefix = (prefix || 'INV').replace(/[/-]+$/, '').toUpperCase();
  const fullPrefix = `${cleanPrefix}/${fyCode}/`;
  let maxSeq = Math.max(0, nextNumberHint - 1);
  existingInvoices.forEach(inv => {
    if (inv.invoiceNumber.startsWith(fullPrefix)) {
      const tail = inv.invoiceNumber.slice(fullPrefix.length);
      const num = parseInt(tail, 10);
      if (Number.isFinite(num) && num > maxSeq) maxSeq = num;
    } else {
      const m = inv.invoiceNumber.match(/(\d+)$/);
      if (m) {
        const num = parseInt(m[1], 10);
        if (Number.isFinite(num) && num > maxSeq && inv.invoiceNumber.includes(fyCode)) {
          maxSeq = num;
        }
      }
    }
  });
  return `${fullPrefix}${String(maxSeq + 1).padStart(4, '0')}`;
};

const TODAY = getLocalIsoDate(0);
const DUE_15 = getLocalIsoDate(15);

// ─── Line item calculation helpers ───────────────────────────────────────────
const computeLine = (
  item: LineItem,
  invoiceType: InvoiceType,
  pricingMode: PricingMode
) => {
  const qty = Math.max(0, Number(item.quantity) || 0);
  const rate = Math.max(0, Number(item.unitPrice) || 0);
  const gross = qty * rate;
  const rawDisc = Math.max(0, Number(item.discount) || 0);
  const discountAmount =
    item.discountType === 'percent'
      ? Math.min(gross, (gross * Math.min(100, rawDisc)) / 100)
      : Math.min(gross, rawDisc);
  const netAfterDisc = Math.max(0, gross - discountAmount);
  const effectiveGstRate = invoiceType === 'bill_of_supply' ? 0 : Math.max(0, Number(item.gstRate) || 0);

  let taxable = netAfterDisc;
  let gstAmount = 0;

  if (invoiceType === 'tax_invoice' && effectiveGstRate > 0) {
    if (pricingMode === 'inclusive') {
      taxable = netAfterDisc / (1 + effectiveGstRate / 100);
      gstAmount = netAfterDisc - taxable;
    } else {
      taxable = netAfterDisc;
      gstAmount = (taxable * effectiveGstRate) / 100;
    }
  }

  return {
    gross,
    discountAmount,
    taxable,
    effectiveGstRate,
    gstAmount,
    total: taxable + gstAmount,
  };
};

// ─── Main Page ────────────────────────────────────────────────────────────────
export const CreateInvoicePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const customerIdParam = searchParams.get('customerId');
  const {
    addInvoice,
    addCustomer,
    addPayment,
    adjustStock,
    customers,
    products,
    invoices,
    store,
    gstSettings,
    invoiceSettings,
    updateInvoiceSettings,
    owner,
  } = useApp();

  // Supplier registered state from GST settings
  const supplierStateCode = gstSettings?.stateCode || '29';
  const supplierStateName = gstSettings?.businessState || store?.state || 'Karnataka';
  const defaultPlaceOfSupply = formatStateLabel(supplierStateName, supplierStateCode);

  // Dynamic GST slab options from product catalog + configured default (no hardcode assumption)
  const availableGstRates = useMemo(() => {
    const rateSet = new Set<number>([0, 5, 12, 18, 28]);
    if (gstSettings?.defaultGstRate !== undefined) rateSet.add(Number(gstSettings.defaultGstRate));
    products.forEach(p => {
      if (Number.isFinite(p.gstRate)) rateSet.add(Number(p.gstRate));
    });
    return Array.from(rateSet).sort((a, b) => a - b);
  }, [products, gstSettings?.defaultGstRate]);

  // Invoice meta
  const [invoiceDate, setInvoiceDate] = useState(TODAY);
  const [dueDate, setDueDate] = useState(DUE_15);
  const [invoiceType, setInvoiceType] = useState<InvoiceType>('tax_invoice');
  const [pricingMode, setPricingMode] = useState<PricingMode>(
    gstSettings?.priceInclusiveTax ? 'inclusive' : 'exclusive'
  );
  const [placeOfSupply, setPlaceOfSupply] = useState(defaultPlaceOfSupply);
  const [invoiceStatusLabel, setInvoiceStatusLabel] = useState<'Draft' | 'Generated' | 'Cancelled'>('Draft');

  // Unique sequential invoice number per business & financial year
  const fyCode = useMemo(() => getFinancialYearCode(invoiceDate), [invoiceDate]);
  const invoiceNo = useMemo(
    () =>
      generateSequentialInvoiceNumber(
        invoiceSettings?.prefix || 'INV',
        fyCode,
        invoices,
        invoiceSettings?.nextNumber || 1
      ),
    [invoiceSettings?.prefix, invoiceSettings?.nextNumber, fyCode, invoices]
  );

  // Customer Mode: 'existing' | 'walkin' | 'new'
  const [customerMode, setCustomerMode] = useState<'existing' | 'walkin' | 'new'>('existing');

  const custList = customers && customers.length > 0 ? customers : mockCustomers;
  const [customer, setCustomer] = useState<Customer | null>(() => {
    if (customerIdParam) {
      return custList.find(c => c.id === customerIdParam) || null;
    }
    return null;
  });
  const [custSearch, setCustSearch] = useState('');
  const [showCustDropdown, setShowCustDropdown] = useState(false);

  // Walk-in manual fields
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInEmail, setWalkInEmail] = useState('');
  const [walkInAddress, setWalkInAddress] = useState('');
  const [walkInGstin, setWalkInGstin] = useState('');

  // New customer quick-form
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustEmail, setNewCustEmail] = useState('');
  const [newCustGstin, setNewCustGstin] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustState, setNewCustState] = useState(defaultPlaceOfSupply);
  const [saveAsRegularCust, setSaveAsRegularCust] = useState(true);

  // Line items (seeded with first catalog product when available)
  const [items, setItems] = useState<LineItem[]>(() => {
    const first = products[0];
    if (!first) return [];
    return [
      {
        id: uid(),
        productId: first.id,
        isCustom: false,
        name: first.name,
        hsnCode: first.hsnCode || '',
        unit: first.unit || 'pcs',
        quantity: 1,
        unitPrice: first.price,
        discount: 0,
        discountType: 'amount',
        gstRate: first.gstRate ?? gstSettings?.defaultGstRate ?? 18,
      },
    ];
  });
  const [prodSearch, setProdSearch] = useState('');
  const [showProdDropdown, setShowProdDropdown] = useState(false);

  // Additional charges & Round off
  const [shippingCharges, setShippingCharges] = useState<number>(0);
  const [additionalCharges, setAdditionalCharges] = useState<number>(0);
  const [autoRoundOff, setAutoRoundOff] = useState(true);
  const [manualRoundOff, setManualRoundOff] = useState<number>(0);

  // Payment
  const [payMode, setPayMode] = useState<PaymentMode>('cash');
  const [payType, setPayType] = useState<PaymentType>('full');
  const [amountPaid, setAmountPaid] = useState<number | ''>('');
  const [paymentDate, setPaymentDate] = useState(TODAY);
  const [paymentReference, setPaymentReference] = useState('');

  // Additional Information
  const [shippingAddress, setShippingAddress] = useState('');
  const [bankName, setBankName] = useState('HDFC Bank Ltd');
  const [bankAccountName, setBankAccountName] = useState(store?.name || 'Kumar Enterprises');
  const [bankAccountNumber, setBankAccountNumber] = useState('50200012345678');
  const [bankIfsc, setBankIfsc] = useState('HDFC0001234');
  const [bankUpiId, setBankUpiId] = useState('');
  const [termsAndConditions, setTermsAndConditions] = useState(
    invoiceSettings?.termsAndConditions ||
      '1. Goods once sold will not be accepted back or exchanged.\n2. Interest @ 18% p.a. will be charged for delayed payments.'
  );
  const [notes, setNotes] = useState('Thank you for your business!');
  const [internalRemarks, setInternalRemarks] = useState('');
  const [authorizedSignatory, setAuthorizedSignatory] = useState(owner?.name || 'Authorized Signatory');

  // UI state
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const custRef = useRef<HTMLDivElement>(null);

  const filteredCusts = custList.filter(c =>
    c.name.toLowerCase().includes(custSearch.toLowerCase()) ||
    c.phone.includes(custSearch) ||
    (c.gstin || '').toLowerCase().includes(custSearch.toLowerCase())
  );

  const filteredProds = products.filter(p =>
    (p.name.toLowerCase().includes(prodSearch.toLowerCase()) ||
      p.sku.toLowerCase().includes(prodSearch.toLowerCase()) ||
      (p.hsnCode || '').toLowerCase().includes(prodSearch.toLowerCase())) &&
    !items.find(i => i.productId === p.id)
  );

  // Determine intra-state vs inter-state GST treatment
  const posStateCode = extractStateCode(placeOfSupply) || supplierStateCode;
  const posStateName = extractStateName(placeOfSupply) || supplierStateName;
  const isInterstate = posStateCode !== supplierStateCode;

  // ── Item helpers ────────────────────────────────────────────────────────
  const addProduct = useCallback((p: Product) => {
    setItems(prev => [
      ...prev,
      {
        id: uid(),
        productId: p.id,
        isCustom: false,
        name: p.name,
        hsnCode: p.hsnCode || '',
        unit: p.unit || 'pcs',
        quantity: 1,
        unitPrice: p.price,
        discount: 0,
        discountType: 'amount',
        gstRate: p.gstRate ?? gstSettings?.defaultGstRate ?? 0,
      },
    ]);
    setProdSearch('');
    setShowProdDropdown(false);
  }, [gstSettings?.defaultGstRate]);

  const addCustomItem = () => {
    setItems(prev => [
      ...prev,
      {
        id: uid(),
        productId: `custom-${Date.now()}`,
        isCustom: true,
        name: '',
        hsnCode: '',
        unit: 'pcs',
        quantity: 1,
        unitPrice: 0,
        discount: 0,
        discountType: 'amount',
        gstRate: gstSettings?.defaultGstRate ?? 0,
      },
    ]);
  };

  const updateItem = useCallback(<K extends keyof LineItem>(id: string, key: K, val: LineItem[K]) => {
    setItems(prev => prev.map(i => (i.id === id ? { ...i, [key]: val } : i)));
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems(prev => prev.filter(i => i.id !== id));
  }, []);

  const handleSelectExistingCustomer = (c: Customer) => {
    setCustomer(c);
    setCustSearch('');
    setShowCustDropdown(false);
    setErrors(prev => ({ ...prev, customer: '' }));
    const matchedState = findStateByNameOrGstin(c.state, c.gstin);
    if (matchedState) {
      setPlaceOfSupply(formatStateLabel(matchedState.name, matchedState.code));
    }
  };

  // ── Summary calculations ────────────────────────────────────────────────
  const computedLines = useMemo(
    () => items.map(item => ({ item, calc: computeLine(item, invoiceType, pricingMode) })),
    [items, invoiceType, pricingMode]
  );

  const subtotal = computedLines.reduce((s, r) => s + r.calc.gross, 0);
  const totalDisc = computedLines.reduce((s, r) => s + r.calc.discountAmount, 0);
  const taxable = computedLines.reduce((s, r) => s + r.calc.taxable, 0);
  const totalGst = invoiceType === 'bill_of_supply'
    ? 0
    : computedLines.reduce((s, r) => s + r.calc.gstAmount, 0);
  const cgst = isInterstate ? 0 : totalGst / 2;
  const sgst = isInterstate ? 0 : totalGst / 2;
  const igst = isInterstate ? totalGst : 0;

  const extraShip = Math.max(0, Number(shippingCharges) || 0);
  const extraOther = Math.max(0, Number(additionalCharges) || 0);
  const rawGrandTotal = taxable + totalGst + extraShip + extraOther;
  const roundOff = autoRoundOff ? Math.round(rawGrandTotal) - rawGrandTotal : Number(manualRoundOff) || 0;
  const finalTotal = Math.max(0, Number((rawGrandTotal + roundOff).toFixed(2)));

  // Enforce payment rules
  const paidAmount =
    payType === 'full'
      ? finalTotal
      : payType === 'pending'
      ? 0
      : Math.max(0, Number(amountPaid) || 0);
  const balanceDue = Math.max(0, Number((finalTotal - paidAmount).toFixed(2)));

  // ── Validation ──────────────────────────────────────────────────────────
  const validate = () => {
    const e: Record<string, string> = {};
    if (dueDate && invoiceDate && dueDate < invoiceDate) {
      e.dueDate = 'Due date cannot be earlier than invoice date';
    }
    if (customerMode === 'existing' && !customer) {
      e.customer = 'Select an existing customer or switch to Walk-in Customer';
    }
    if (customerMode === 'new') {
      if (!newCustName.trim()) e.custName = 'Customer name is required';
      if (!newCustPhone.trim()) e.custPhone = 'Phone number is required';
    }
    if (items.length === 0) {
      e.items = 'Add at least one product or item';
    }
    const emptyName = items.find(i => !i.name.trim());
    if (emptyName) {
      e.items = 'All line items must have a description';
    }
    if (payType === 'partial') {
      const val = Number(amountPaid);
      if (!amountPaid || !Number.isFinite(val) || val <= 0 || val >= finalTotal) {
        e.amountPaid = `Partial payment must be greater than ₹0 and less than ${fc(finalTotal)}`;
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const getEffectiveCustomer = () => {
    if (customerMode === 'walkin') {
      return {
        id: `walkin-${Date.now()}`,
        name: walkInName.trim() || 'Walk-in Customer',
        phone: walkInPhone.trim() || 'N/A',
        email: walkInEmail.trim() || undefined,
        gstin: walkInGstin.trim() || undefined,
        address: walkInAddress.trim() || 'Over-the-counter Sale',
        state: posStateName,
        stateCode: posStateCode,
      };
    }
    if (customerMode === 'existing' && customer) {
      const st = findStateByNameOrGstin(customer.state, customer.gstin);
      return {
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        gstin: customer.gstin,
        address: [customer.address, customer.city].filter(Boolean).join(', '),
        state: st?.name || customer.state || posStateName,
        stateCode: st?.code || posStateCode,
      };
    }
    const stName = extractStateName(newCustState) || posStateName;
    const stCode = extractStateCode(newCustState) || posStateCode;
    return {
      id: `cust-${Date.now()}`,
      name: newCustName.trim() || 'Customer',
      phone: newCustPhone.trim(),
      email: newCustEmail.trim() || undefined,
      gstin: newCustGstin.trim() || undefined,
      address: newCustAddress.trim() || stName,
      state: stName,
      stateCode: stCode,
    };
  };

  const effCust = getEffectiveCustomer();

  const paymentMethodLabel = (mode: PaymentMode) => {
    switch (mode) {
      case 'cash':
        return 'Cash';
      case 'upi':
        return 'UPI';
      case 'card':
        return 'Card';
      case 'bank_transfer':
        return 'Bank Transfer';
      case 'cheque':
        return 'Cheque';
    }
  };

  const currentPreviewData: TaxInvoiceData = {
    invoiceNumber: invoiceNo,
    invoiceDate,
    dueDate,
    invoiceType,
    isInterstate,
    pricingMode,
    customerName: effCust.name,
    customerPhone: effCust.phone,
    customerEmail: effCust.email,
    customerGstin: effCust.gstin,
    customerAddress: effCust.address,
    shippingAddress: shippingAddress.trim() || undefined,
    customerState: effCust.state,
    customerStateCode: effCust.stateCode,
    placeOfSupply,
    items: computedLines.map(({ item, calc }) => ({
      productName: item.name || 'Unnamed Item',
      hsnCode: item.hsnCode || '—',
      unit: item.unit,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      discount: calc.discountAmount,
      taxableAmount: calc.taxable,
      gstRate: calc.effectiveGstRate,
      total: calc.total,
    })),
    subtotal,
    discount: totalDisc,
    taxableAmount: taxable,
    shippingCharges: extraShip,
    additionalCharges: extraOther,
    cgst,
    sgst,
    igst,
    gst: totalGst,
    roundOff,
    total: finalTotal,
    paid: paidAmount,
    balance: balanceDue,
    status: payType === 'full' ? 'paid' : payType === 'pending' ? 'pending' : 'partial',
    paymentMethod: payType === 'pending' ? 'Pending' : paymentMethodLabel(payMode),
    paymentDate: payType === 'pending' ? undefined : paymentDate,
    paymentReference: payType === 'pending' ? undefined : paymentReference.trim() || undefined,
    notes,
    termsAndConditions,
    authorizedSignatory: authorizedSignatory.trim() || undefined,
    bankDetails: {
      bankName: bankName.trim() || undefined,
      accountName: bankAccountName.trim() || undefined,
      accountNumber: bankAccountNumber.trim() || undefined,
      ifsc: bankIfsc.trim() || undefined,
      upiId: bankUpiId.trim() || undefined,
    },
  };

  const handleGenerate = async () => {
    if (!validate()) return;
    setGenerating(true);

    const effective = getEffectiveCustomer();

    // Save new customer only when user opts in (never for walk-in)
    if (customerMode === 'new' && saveAsRegularCust && newCustName.trim()) {
      addCustomer({
        name: newCustName.trim(),
        phone: newCustPhone.trim(),
        email: newCustEmail.trim() || '',
        address: newCustAddress.trim() || effective.state,
        city: effective.state,
        state: effective.state,
        gstin: newCustGstin.trim() || undefined,
        status: 'active',
      });
    }

    const finalStatus: Invoice['status'] =
      payType === 'full' ? 'paid' : payType === 'partial' ? 'partial' : 'pending';

    const newInvoice: Invoice = {
      id: `inv-${Date.now()}`,
      businessId: 'biz-1',
      invoiceNumber: invoiceNo,
      customerId: effective.id,
      customerName: effective.name,
      customerPhone: effective.phone,
      customerEmail: effective.email,
      customerGstin: effective.gstin,
      customerAddress: effective.address,
      date: invoiceDate,
      dueDate,
      items: computedLines.map(({ item, calc }) => ({
        productId: item.productId,
        productName: item.name,
        quantity: item.quantity,
        unit: item.unit,
        price: item.unitPrice,
        discount: calc.discountAmount,
        gstRate: calc.effectiveGstRate,
        total: calc.total,
        hsnCode: item.hsnCode,
      })),
      subtotal,
      discount: totalDisc,
      gst: totalGst,
      total: finalTotal,
      paid: paidAmount,
      balance: balanceDue,
      status: finalStatus,
      paymentMethod: payType === 'pending' ? 'Pending' : paymentMethodLabel(payMode),
      notes: internalRemarks.trim() ? `${notes}\n[Internal]: ${internalRemarks.trim()}` : notes,
      paymentRecords:
        paidAmount > 0
          ? [
              {
                id: `pr-${Date.now()}`,
                amount: paidAmount,
                method: payMode,
                date: paymentDate,
                reference: paymentReference.trim() || undefined,
                notes: 'Recorded during invoice generation',
              },
            ]
          : [],
    };

    addInvoice(newInvoice);

    // Deduct inventory stock automatically for physical catalog products only (never services)
    items.forEach(item => {
      const matched = products.find(p => p.id === item.productId);
      if (!item.isCustom && matched && matched.itemType !== 'service') {
        adjustStock(item.productId, {
          type: 'decrease',
          quantity: item.quantity,
          reason: `Sold via invoice ${invoiceNo}`,
          notes: `Customer: ${effective.name}`,
        });
      }
    });

    // Record initial payment in Payments module when paid > 0
    if (paidAmount > 0) {
      addPayment({
        invoiceId: newInvoice.id,
        invoiceNumber: newInvoice.invoiceNumber,
        customerId: effective.id,
        customerName: effective.name,
        amount: paidAmount,
        method: payMode,
        date: paymentDate,
        reference: paymentReference.trim() || undefined,
        notes: payType === 'full' ? 'Full invoice settlement' : 'Partial advance payment',
        status: 'completed',
      });
    }

    // Increment sequential invoice counter
    updateInvoiceSettings({ nextNumber: (invoiceSettings?.nextNumber || 1) + 1 });
    setInvoiceStatusLabel('Generated');

    await new Promise(r => setTimeout(r, 400));
    navigate('/billing/success', {
      state: {
        ...currentPreviewData,
        status: finalStatus,
      },
    });
  };

  const handleDraft = async () => {
    setSaving(true);
    const effective = getEffectiveCustomer();
    const draftInvoice: Invoice = {
      id: `inv-draft-${Date.now()}`,
      businessId: 'biz-1',
      invoiceNumber: invoiceNo,
      customerId: effective.id,
      customerName: effective.name || 'Draft Customer',
      customerPhone: effective.phone || '',
      customerEmail: effective.email,
      customerGstin: effective.gstin,
      customerAddress: effective.address,
      date: invoiceDate,
      dueDate,
      items: computedLines.map(({ item, calc }) => ({
        productId: item.productId,
        productName: item.name || 'Item',
        quantity: item.quantity,
        unit: item.unit,
        price: item.unitPrice,
        discount: calc.discountAmount,
        gstRate: calc.effectiveGstRate,
        total: calc.total,
        hsnCode: item.hsnCode,
      })),
      subtotal,
      discount: totalDisc,
      gst: totalGst,
      total: finalTotal,
      paid: 0,
      balance: finalTotal,
      status: 'draft',
      notes,
    };

    addInvoice(draftInvoice);
    await new Promise(r => setTimeout(r, 350));
    setSaving(false);
    navigate('/billing');
  };

  // Unique GST rates present on current line items
  const activeGstSlabs = useMemo(
    () =>
      Array.from(new Set(computedLines.map(r => r.calc.effectiveGstRate))).sort((a, b) => a - b),
    [computedLines]
  );

  return (
    <div className="animate-fade-in">
      {/* ── Top Bar ──────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/billing')}
            className="btn-secondary gap-1.5 py-2 px-3 text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="page-title text-xl sm:text-2xl">Create Invoice</h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                Status: {invoiceStatusLabel}
              </span>
            </div>
            <p className="page-subtitle flex items-center gap-1.5 mt-0.5 flex-wrap">
              <Hash className="w-3.5 h-3.5 text-primary-500" />
              <span className="font-mono text-primary-700 font-semibold">{invoiceNo}</span>
              <span className="text-slate-300">·</span>
              <span className="text-xs text-slate-500">FY {fyCode}</span>
              <span className="text-slate-300">·</span>
              <span className="text-emerald-600 font-medium text-xs flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                {invoiceType === 'bill_of_supply'
                  ? 'Bill of Supply'
                  : isInterstate
                  ? 'IGST (Interstate)'
                  : 'CGST + SGST (Same State)'}
              </span>
            </p>
          </div>
        </div>

        {/* Desktop actions */}
        <div className="hidden lg:flex items-center gap-2.5">
          <button onClick={handleDraft} disabled={saving} className="btn-secondary">
            {saving ? <Spinner /> : <FileText className="w-4 h-4" />}
            Save Draft
          </button>
          <button
            onClick={() => setShowPreviewModal(true)}
            className="btn-secondary text-primary-700 hover:text-primary-800 border-primary-200 hover:bg-primary-50"
          >
            <Eye className="w-4 h-4" />
            Preview Invoice
          </button>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="btn-primary px-6 shadow-md shadow-primary-600/20"
          >
            {generating ? <Spinner /> : <CheckCircle2 className="w-4 h-4" />}
            Generate Invoice
          </button>
        </div>
      </div>

      {/* ── Two-Column Layout ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── LEFT COLUMN (Main Form) ────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-5">
          {/* 1. Invoice Meta */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="label-text">Invoice Type</label>
                <select
                  value={invoiceType}
                  onChange={e => setInvoiceType(e.target.value as InvoiceType)}
                  className="input-base text-sm"
                >
                  <option value="tax_invoice">Tax Invoice</option>
                  <option value="bill_of_supply">Bill of Supply</option>
                </select>
              </div>
              <div>
                <label className="label-text">Invoice Date</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    type="date"
                    value={invoiceDate}
                    onChange={e => setInvoiceDate(e.target.value)}
                    className="input-base pl-9 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="label-text">Payment Due Date</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    type="date"
                    value={dueDate}
                    min={invoiceDate}
                    onChange={e => {
                      setDueDate(e.target.value);
                      setErrors(prev => ({ ...prev, dueDate: '' }));
                    }}
                    className={`input-base pl-9 text-sm ${errors.dueDate ? 'input-error' : ''}`}
                  />
                </div>
                {errors.dueDate && <ErrorMsg msg={errors.dueDate} />}
              </div>
              <div>
                <label className="label-text">Place of Supply</label>
                <select
                  value={placeOfSupply}
                  onChange={e => setPlaceOfSupply(e.target.value)}
                  className="input-base text-sm"
                >
                  {INDIAN_STATES.map(st => {
                    const label = formatStateLabel(st.name, st.code);
                    return (
                      <option key={st.code} value={label}>{label}</option>
                    );
                  })}
                </select>
              </div>
            </div>

            {invoiceType === 'tax_invoice' && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
                <span className="text-slate-500">
                  Supplier State: <span className="font-semibold text-slate-800">{supplierStateName} ({supplierStateCode})</span>
                  {' · '}Tax Treatment:{' '}
                  <span className={`font-bold ${isInterstate ? 'text-indigo-700' : 'text-emerald-700'}`}>
                    {isInterstate ? 'Interstate (IGST)' : 'Same-State (CGST + SGST)'}
                  </span>
                </span>
                <div className="flex items-center bg-slate-100 rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => setPricingMode('exclusive')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                      pricingMode === 'exclusive' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    Tax Exclusive
                  </button>
                  <button
                    type="button"
                    onClick={() => setPricingMode('inclusive')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                      pricingMode === 'inclusive' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    Tax Inclusive
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* ── 2. Customer Section ──────────────────────────────────── */}
          <Section
            title="Customer Details"
            icon={<User className="w-4 h-4 text-primary-600" />}
            error={errors.customer}
          >
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl mb-4">
              {([
                { id: 'existing', label: 'Existing Customer' },
                { id: 'walkin', label: 'Walk-in Customer' },
                { id: 'new', label: '+ Add Customer' },
              ] as const).map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setCustomerMode(tab.id);
                    setErrors(prev => ({ ...prev, customer: '', custName: '', custPhone: '' }));
                  }}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    customerMode === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {customerMode === 'existing' && (
              <div className="space-y-3">
                {customer && (() => {
                  const st = findStateByNameOrGstin(customer.state, customer.gstin);
                  return (
                    <div className="flex items-start justify-between gap-3 p-4 bg-primary-50/70 border border-primary-200 rounded-xl">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center text-white font-bold text-base flex-shrink-0">
                          {customer.name.charAt(0)}
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-bold text-slate-900 text-sm">{customer.name}</p>
                          <p className="text-xs text-slate-600">
                            {customer.phone}{customer.email ? ` · ${customer.email}` : ''}
                          </p>
                          <p className="text-xs text-slate-500">
                            {[customer.address, customer.city].filter(Boolean).join(', ')}
                          </p>
                          <div className="flex items-center gap-2 flex-wrap pt-1 text-[11px]">
                            <span className="font-mono bg-white px-2 py-0.5 rounded border border-primary-200 text-primary-800 font-semibold">
                              GSTIN: {customer.gstin || 'Unregistered'}
                            </span>
                            <span className="bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-700 font-medium">
                              State: {st ? `${st.name} (${st.code})` : customer.state || 'Not set'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCustomer(null)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors flex-shrink-0 cursor-pointer"
                        title="Change customer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })()}

                {!customer && (
                  <div className="relative" ref={custRef}>
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Search existing customer by name, phone, or GSTIN..."
                      value={custSearch}
                      onChange={e => { setCustSearch(e.target.value); setShowCustDropdown(true); }}
                      onFocus={() => setShowCustDropdown(true)}
                      className="input-base pl-10 text-sm"
                    />
                    {showCustDropdown && custSearch && (
                      <div className="absolute top-full left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-xl z-30 mt-1 max-h-56 overflow-y-auto divide-y divide-slate-100">
                        {filteredCusts.length > 0 ? filteredCusts.map(c => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => handleSelectExistingCustomer(c)}
                            className="flex items-center gap-3 w-full px-4 py-3 hover:bg-primary-50/60 text-left transition-colors cursor-pointer"
                          >
                            <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-bold flex-shrink-0">
                              {c.name.charAt(0)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-slate-900 text-sm">{c.name}</p>
                              <p className="text-xs text-slate-500">
                                {c.phone} {c.gstin ? `· GST: ${c.gstin}` : ''}
                              </p>
                            </div>
                            <span className="text-xs text-primary-600 font-medium">Select</span>
                          </button>
                        )) : (
                          <div className="px-4 py-3 text-sm text-slate-400 text-center">
                            No customer matches &quot;{custSearch}&quot;
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {customerMode === 'walkin' && (
              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 text-sm">Walk-in Customer</span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                        No Registration Required
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Optionally enter basic customer details for this invoice without saving to the permanent directory.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-emerald-100">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 mb-1 block">Customer Name</label>
                    <input
                      type="text"
                      placeholder="Walk-in Customer"
                      value={walkInName}
                      onChange={e => setWalkInName(e.target.value)}
                      className="input-base text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 mb-1 block">Mobile Number</label>
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={walkInPhone}
                      onChange={e => setWalkInPhone(e.target.value)}
                      className="input-base text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 mb-1 block">Email (Optional)</label>
                    <input
                      type="email"
                      placeholder="buyer@example.com"
                      value={walkInEmail}
                      onChange={e => setWalkInEmail(e.target.value)}
                      className="input-base text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 mb-1 block">GSTIN (Optional)</label>
                    <input
                      type="text"
                      placeholder="29AABCK1234L1Z5"
                      value={walkInGstin}
                      onChange={e => setWalkInGstin(e.target.value.toUpperCase())}
                      className="input-base text-xs font-mono bg-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-slate-600 mb-1 block">Billing Address (Optional)</label>
                    <input
                      type="text"
                      placeholder="Street, city"
                      value={walkInAddress}
                      onChange={e => setWalkInAddress(e.target.value)}
                      className="input-base text-xs bg-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {customerMode === 'new' && (
              <div className="space-y-4 bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="label-text">Customer Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Ramesh Chandra"
                      value={newCustName}
                      onChange={e => {
                        setNewCustName(e.target.value);
                        setErrors(prev => ({ ...prev, custName: '' }));
                      }}
                      className={`input-base text-sm ${errors.custName ? 'input-error' : ''}`}
                    />
                    {errors.custName && <ErrorMsg msg={errors.custName} />}
                  </div>
                  <div>
                    <label className="label-text">Mobile Number *</label>
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={newCustPhone}
                      onChange={e => {
                        setNewCustPhone(e.target.value);
                        setErrors(prev => ({ ...prev, custPhone: '' }));
                      }}
                      className={`input-base text-sm ${errors.custPhone ? 'input-error' : ''}`}
                    />
                    {errors.custPhone && <ErrorMsg msg={errors.custPhone} />}
                  </div>
                  <div>
                    <label className="label-text">Email (Optional)</label>
                    <input
                      type="email"
                      placeholder="customer@domain.com"
                      value={newCustEmail}
                      onChange={e => setNewCustEmail(e.target.value)}
                      className="input-base text-sm"
                    />
                  </div>
                  <div>
                    <label className="label-text">GSTIN (Optional)</label>
                    <input
                      type="text"
                      placeholder="29AABCK1234L1Z5"
                      value={newCustGstin}
                      onChange={e => setNewCustGstin(e.target.value.toUpperCase())}
                      className="input-base text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="label-text">State</label>
                    <select
                      value={newCustState}
                      onChange={e => {
                        setNewCustState(e.target.value);
                        setPlaceOfSupply(e.target.value);
                      }}
                      className="input-base text-sm"
                    >
                      {INDIAN_STATES.map(st => {
                        const label = formatStateLabel(st.name, st.code);
                        return <option key={st.code} value={label}>{label}</option>;
                      })}
                    </select>
                  </div>
                  <div>
                    <label className="label-text">Billing Address</label>
                    <input
                      type="text"
                      placeholder="Street, area, city"
                      value={newCustAddress}
                      onChange={e => setNewCustAddress(e.target.value)}
                      className="input-base text-sm"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer pt-2 border-t border-slate-200">
                  <input
                    type="checkbox"
                    checked={saveAsRegularCust}
                    onChange={e => setSaveAsRegularCust(e.target.checked)}
                    className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span>Save as regular customer in directory for future billing</span>
                </label>
              </div>
            )}
          </Section>

          {/* ── 3. Products & Services Section ───────────────────────── */}
          <Section
            title="Products & Services"
            icon={<Package className="w-4 h-4 text-primary-600" />}
            error={errors.items}
          >
            <div className="flex items-center gap-2.5 mb-4 flex-wrap sm:flex-nowrap">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search catalog by product name, SKU, or HSN..."
                  value={prodSearch}
                  onChange={e => { setProdSearch(e.target.value); setShowProdDropdown(true); }}
                  onFocus={() => setShowProdDropdown(true)}
                  className="input-base pl-10 text-sm"
                />
                {showProdDropdown && prodSearch && (
                  <div className="absolute top-full left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-xl z-30 mt-1 max-h-56 overflow-y-auto divide-y divide-slate-100">
                    {filteredProds.length > 0 ? filteredProds.map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          addProduct(p);
                          setErrors(prev => ({ ...prev, items: '' }));
                        }}
                        className="flex items-center gap-3 w-full px-4 py-2.5 hover:bg-primary-50/60 text-left transition-colors"
                      >
                        <div className="w-8 h-8 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center flex-shrink-0">
                          <Package className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-900 text-sm flex items-center gap-1.5">
                            <span>{p.name}</span>
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                              p.itemType === 'service'
                                ? 'bg-violet-100 text-violet-700'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}>
                              {p.itemType === 'service' ? 'Service' : 'Product'}
                            </span>
                          </p>
                          <p className="text-xs text-slate-400">
                            {p.itemType === 'service'
                              ? `${p.serviceCode || p.sku} · ${fc(p.price)} · SAC: ${p.hsnCode || '—'} · GST ${p.gstRate}%`
                              : `${p.sku} · ${fc(p.price)} · HSN: ${p.hsnCode || '—'} · GST ${p.gstRate}% · Stock: ${p.stock} ${p.unit}`}
                          </p>
                        </div>
                        <Plus className="w-4 h-4 text-primary-600 flex-shrink-0" />
                      </button>
                    )) : (
                      <div className="px-4 py-3 text-sm text-slate-400 text-center">
                        No catalog product matches &quot;{prodSearch}&quot;
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={addCustomItem}
                className="btn-secondary gap-1 text-xs font-semibold py-2.5 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Custom Item
              </button>
            </div>

            {/* Line Items Table (Desktop) */}
            {items.length > 0 && (
              <div className="hidden sm:block overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                      <th className="py-2.5 px-3 min-w-[160px]">Item Description</th>
                      <th className="py-2.5 px-2 w-20 text-center">HSN/SAC</th>
                      <th className="py-2.5 px-2 w-16 text-center">Unit</th>
                      <th className="py-2.5 px-2 w-16 text-center">Qty</th>
                      <th className="py-2.5 px-2 w-24 text-right">Rate (₹)</th>
                      <th className="py-2.5 px-2 w-28 text-right">Discount</th>
                      {invoiceType === 'tax_invoice' && (
                        <th className="py-2.5 px-2 w-20 text-center">GST %</th>
                      )}
                      <th className="py-2.5 px-2 w-24 text-right">Taxable</th>
                      <th className="py-2.5 px-3 w-24 text-right font-bold">Total (₹)</th>
                      <th className="py-2.5 px-1 w-8 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {computedLines.map(({ item, calc }) => (
                      <tr key={item.id} className="hover:bg-slate-50/50">
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={item.name}
                            onChange={e => updateItem(item.id, 'name', e.target.value)}
                            placeholder="Product / service name"
                            className="w-full font-semibold text-slate-800 text-xs border border-transparent hover:border-slate-200 focus:border-primary-500 rounded px-1.5 py-1 focus:outline-none"
                          />
                        </td>
                        <td className="py-2 px-1 text-center">
                          <input
                            type="text"
                            value={item.hsnCode}
                            onChange={e => updateItem(item.id, 'hsnCode', e.target.value)}
                            placeholder="HSN"
                            className="w-16 font-mono text-xs text-center border border-transparent hover:border-slate-200 focus:border-primary-500 rounded py-1 focus:outline-none"
                          />
                        </td>
                        <td className="py-2 px-1 text-center">
                          <input
                            type="text"
                            value={item.unit}
                            onChange={e => updateItem(item.id, 'unit', e.target.value)}
                            className="w-12 text-xs text-center border border-transparent hover:border-slate-200 focus:border-primary-500 rounded py-1 focus:outline-none"
                          />
                        </td>
                        <td className="py-2 px-1 text-center">
                          <input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={e => updateItem(item.id, 'quantity', Math.max(1, Number(e.target.value)))}
                            className="w-14 text-center font-semibold text-xs border border-slate-200 rounded py-1 focus:outline-none focus:border-primary-500"
                          />
                        </td>
                        <td className="py-2 px-1 text-right">
                          <input
                            type="number"
                            min={0}
                            value={item.unitPrice}
                            onChange={e => updateItem(item.id, 'unitPrice', Math.max(0, Number(e.target.value)))}
                            className="w-20 text-right font-mono text-xs border border-slate-200 rounded py-1 px-1.5 focus:outline-none focus:border-primary-500"
                          />
                        </td>
                        <td className="py-2 px-1 text-right">
                          <div className="flex items-center gap-0.5 justify-end">
                            <input
                              type="number"
                              min={0}
                              max={item.discountType === 'percent' ? 100 : undefined}
                              value={item.discount}
                              onChange={e => updateItem(item.id, 'discount', Math.max(0, Number(e.target.value)))}
                              className="w-14 text-right font-mono text-xs text-emerald-700 border border-slate-200 rounded py-1 px-1 focus:outline-none focus:border-primary-500"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateItem(item.id, 'discountType', item.discountType === 'amount' ? 'percent' : 'amount')
                              }
                              className="px-1.5 py-1 text-[10px] font-bold rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                              title="Toggle ₹ / % discount"
                            >
                              {item.discountType === 'percent' ? '%' : '₹'}
                            </button>
                          </div>
                        </td>
                        {invoiceType === 'tax_invoice' && (
                          <td className="py-2 px-1 text-center">
                            <select
                              value={item.gstRate}
                              onChange={e => updateItem(item.id, 'gstRate', Number(e.target.value))}
                              className="text-xs font-semibold bg-white border border-slate-200 rounded py-1 px-1 focus:outline-none focus:border-primary-500"
                            >
                              {availableGstRates.map(r => (
                                <option key={r} value={r}>{r}%</option>
                              ))}
                            </select>
                          </td>
                        )}
                        <td className="py-2 px-2 text-right font-mono text-slate-600">
                          {fInt(calc.taxable)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                          {fInt(calc.total)}
                        </td>
                        <td className="py-2 px-1 text-center">
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Mobile Cards */}
            <div className="sm:hidden space-y-3">
              {computedLines.map(({ item, calc }) => (
                <div key={item.id} className="bg-slate-50 rounded-xl p-3 border border-slate-200 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <input
                      type="text"
                      value={item.name}
                      onChange={e => updateItem(item.id, 'name', e.target.value)}
                      placeholder="Product / service name"
                      className="font-bold text-slate-900 text-xs bg-transparent border-b border-dashed border-slate-300 focus:border-primary-500 focus:outline-none w-full pb-0.5"
                    />
                    <button type="button" onClick={() => removeItem(item.id)} className="p-1 text-slate-400 hover:text-rose-600">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    <div>
                      <span className="text-[10px] text-slate-500 font-semibold block">Qty</span>
                      <input type="number" min={1} value={item.quantity} onChange={e => updateItem(item.id, 'quantity', Math.max(1, Number(e.target.value)))} className="input-base py-1 px-1.5 text-xs text-center mt-0.5" />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 font-semibold block">Rate ₹</span>
                      <input type="number" min={0} value={item.unitPrice} onChange={e => updateItem(item.id, 'unitPrice', Math.max(0, Number(e.target.value)))} className="input-base py-1 px-1.5 text-xs text-right mt-0.5" />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 font-semibold block">Disc ({item.discountType === 'percent' ? '%' : '₹'})</span>
                      <input type="number" min={0} value={item.discount} onChange={e => updateItem(item.id, 'discount', Math.max(0, Number(e.target.value)))} className="input-base py-1 px-1.5 text-xs text-right mt-0.5" />
                    </div>
                    {invoiceType === 'tax_invoice' && (
                      <div>
                        <span className="text-[10px] text-slate-500 font-semibold block">GST</span>
                        <select value={item.gstRate} onChange={e => updateItem(item.id, 'gstRate', Number(e.target.value))} className="input-base py-1 px-1 text-xs mt-0.5">
                          {availableGstRates.map(r => <option key={r} value={r}>{r}%</option>)}
                        </select>
                      </div>
                    )}
                  </div>
                  <div className="flex justify-between items-center pt-1 border-t border-slate-200 text-xs">
                    <span className="text-slate-400 text-[11px]">HSN: {item.hsnCode || '—'} · Taxable: {fc(calc.taxable)}</span>
                    <span className="font-bold text-slate-900">Total: {fc(calc.total)}</span>
                  </div>
                </div>
              ))}
            </div>

            {items.length === 0 && (
              <div className="text-center py-8 border-2 border-dashed border-slate-200 rounded-xl text-slate-400">
                <Package className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm font-medium">No items added to this invoice yet.</p>
                <p className="text-xs text-slate-400 mt-0.5">Search catalog or add a custom line item.</p>
              </div>
            )}
          </Section>

          {/* ── 7. Additional Information ────────────────────────────── */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 space-y-4">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <StickyNote className="w-4 h-4 text-primary-600" />
              Additional Information
            </h3>

            <div>
              <label className="label-text flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-slate-400" />
                Shipping Address <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                placeholder="Leave blank if same as billing address"
                value={shippingAddress}
                onChange={e => setShippingAddress(e.target.value)}
                className="input-base text-sm"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-3">
              <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5 text-slate-400" /> Bank Account Details
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input type="text" placeholder="Bank Name" value={bankName} onChange={e => setBankName(e.target.value)} className="input-base text-xs" />
                <input type="text" placeholder="Account Holder Name" value={bankAccountName} onChange={e => setBankAccountName(e.target.value)} className="input-base text-xs" />
                <input type="text" placeholder="Account Number" value={bankAccountNumber} onChange={e => setBankAccountNumber(e.target.value)} className="input-base text-xs font-mono" />
                <input type="text" placeholder="IFSC Code" value={bankIfsc} onChange={e => setBankIfsc(e.target.value.toUpperCase())} className="input-base text-xs font-mono" />
                <input type="text" placeholder="UPI ID (Optional)" value={bankUpiId} onChange={e => setBankUpiId(e.target.value)} className="input-base text-xs font-mono sm:col-span-2" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="label-text">Terms & Conditions</label>
                <textarea
                  rows={3}
                  value={termsAndConditions}
                  onChange={e => setTermsAndConditions(e.target.value)}
                  className="input-base resize-none text-xs"
                />
              </div>
              <div>
                <label className="label-text">Customer Note (Printed)</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="input-base resize-none text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-text">
                  Internal Remarks <span className="text-amber-600 font-normal">(Not printed on invoice)</span>
                </label>
                <input
                  type="text"
                  placeholder="Private note for internal tracking..."
                  value={internalRemarks}
                  onChange={e => setInternalRemarks(e.target.value)}
                  className="input-base text-xs"
                />
              </div>
              <div>
                <label className="label-text flex items-center gap-1">
                  <PenTool className="w-3 h-3 text-slate-400" /> Authorized Signature
                </label>
                <input
                  type="text"
                  placeholder="Name of authorized signatory"
                  value={authorizedSignatory}
                  onChange={e => setAuthorizedSignatory(e.target.value)}
                  className="input-base text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT COLUMN (Pricing Calculations + Payment) ─────────── */}
        <div className="space-y-5">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 sticky top-20">
            <h3 className="font-bold text-slate-900 text-sm mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary-600" />
              Invoice Summary & Calculations
            </h3>

            {/* Calculations Breakdown */}
            <div className="space-y-2 border-b border-slate-100 pb-3">
              <SummaryRow label="Subtotal (Gross)" value={fc(subtotal)} />
              {totalDisc > 0 && (
                <SummaryRow label="Total Discount" value={`- ${fc(totalDisc)}`} valueClass="text-emerald-600 font-semibold" />
              )}
              <SummaryRow label="Taxable Amount" value={fc(taxable)} />
              {invoiceType === 'tax_invoice' && !isInterstate && (
                <>
                  <SummaryRow label="CGST (Central Tax)" value={fc(cgst)} muted />
                  <SummaryRow label="SGST (State Tax)" value={fc(sgst)} muted />
                </>
              )}
              {invoiceType === 'tax_invoice' && isInterstate && (
                <SummaryRow label="IGST (Integrated Tax)" value={fc(igst)} muted />
              )}
              {invoiceType === 'tax_invoice' && (
                <SummaryRow label="Total GST" value={fc(totalGst)} valueClass="text-primary-700 font-semibold" />
              )}
            </div>

            {/* 5. Additional Charges */}
            <div className="py-3 border-b border-slate-100 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <label className="text-slate-600">Shipping Charges (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={shippingCharges}
                  onChange={e => setShippingCharges(Math.max(0, Number(e.target.value)))}
                  className="w-24 text-right font-mono text-xs border border-slate-200 rounded-lg py-1 px-2 focus:outline-none focus:border-primary-500"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="text-slate-600">Additional Charges (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={additionalCharges}
                  onChange={e => setAdditionalCharges(Math.max(0, Number(e.target.value)))}
                  className="w-24 text-right font-mono text-xs border border-slate-200 rounded-lg py-1 px-2 focus:outline-none focus:border-primary-500"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="text-slate-600 flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoRoundOff}
                    onChange={e => setAutoRoundOff(e.target.checked)}
                    className="rounded border-slate-300 text-primary-600"
                  />
                  <span>Round Off</span>
                </label>
                {autoRoundOff ? (
                  <span className="font-mono text-slate-500">
                    {roundOff >= 0 ? '+' : ''}{roundOff.toFixed(2)}
                  </span>
                ) : (
                  <input
                    type="number"
                    step="0.01"
                    value={manualRoundOff}
                    onChange={e => setManualRoundOff(Number(e.target.value))}
                    className="w-24 text-right font-mono text-xs border border-slate-200 rounded-lg py-1 px-2 focus:outline-none focus:border-primary-500"
                  />
                )}
              </div>
            </div>

            {/* Grand Total */}
            <div className="py-3 flex justify-between items-center">
              <span className="font-bold text-slate-900 text-sm">Grand Total</span>
              <span className="font-mono font-black text-2xl text-primary-700">{fc(finalTotal)}</span>
            </div>

            {/* 6. Payment Section */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Payment Details</p>

              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { val: 'full', label: 'Full Paid' },
                  { val: 'partial', label: 'Partial' },
                  { val: 'pending', label: 'Pending' },
                ] as { val: PaymentType; label: string }[]).map(pt => (
                  <button
                    key={pt.val}
                    type="button"
                    onClick={() => {
                      setPayType(pt.val);
                      setErrors(prev => ({ ...prev, amountPaid: '' }));
                    }}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      payType === pt.val
                        ? 'bg-primary-600 text-white border-primary-600 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {pt.label}
                  </button>
                ))}
              </div>

              {payType === 'partial' && (
                <div>
                  <label className="label-text">Amount Paid (₹)</label>
                  <input
                    type="number"
                    min={0}
                    max={finalTotal}
                    value={amountPaid}
                    onChange={e => {
                      setAmountPaid(e.target.value === '' ? '' : Number(e.target.value));
                      setErrors(prev => ({ ...prev, amountPaid: '' }));
                    }}
                    placeholder="Enter partial amount"
                    className={`input-base text-sm font-mono ${errors.amountPaid ? 'input-error' : ''}`}
                  />
                  {errors.amountPaid && <ErrorMsg msg={errors.amountPaid} />}
                </div>
              )}

              {payType !== 'pending' && (
                <>
                  <div>
                    <label className="label-text mb-1.5 block">Payment Mode</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {([
                        { val: 'cash', icon: <Banknote className="w-3.5 h-3.5" />, label: 'Cash' },
                        { val: 'upi', icon: <Smartphone className="w-3.5 h-3.5" />, label: 'UPI' },
                        { val: 'card', icon: <CreditCard className="w-3.5 h-3.5" />, label: 'Card' },
                        { val: 'bank_transfer', icon: <Building2 className="w-3.5 h-3.5" />, label: 'Bank' },
                        { val: 'cheque', icon: <FileText className="w-3.5 h-3.5" />, label: 'Cheque' },
                      ] as { val: PaymentMode; icon: React.ReactNode; label: string }[]).map(pm => (
                        <button
                          key={pm.val}
                          type="button"
                          onClick={() => setPayMode(pm.val)}
                          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                            payMode === pm.val
                              ? 'bg-primary-50 text-primary-700 border-primary-300 shadow-xs'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {pm.icon}
                          <span>{pm.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 mb-1 block">Payment Date</label>
                      <input
                        type="date"
                        value={paymentDate}
                        onChange={e => setPaymentDate(e.target.value)}
                        className="input-base text-xs py-1.5"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 mb-1 block">Reference / Txn ID</label>
                      <input
                        type="text"
                        placeholder="Optional"
                        value={paymentReference}
                        onChange={e => setPaymentReference(e.target.value)}
                        className="input-base text-xs py-1.5 font-mono"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="bg-slate-50 rounded-xl p-3 space-y-1.5 text-xs">
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-600">Amount Paid:</span>
                  <span className="font-mono text-emerald-700">{fc(paidAmount)}</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span className={balanceDue > 0 ? 'text-rose-600' : 'text-slate-500'}>Balance Due:</span>
                  <span className={`font-mono ${balanceDue > 0 ? 'text-rose-600' : 'text-slate-600'}`}>
                    {fc(balanceDue)}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-5 space-y-2 pt-2">
              <button
                type="button"
                onClick={handleGenerate}
                disabled={generating}
                className="btn-primary w-full h-11 shadow-md shadow-primary-600/20"
              >
                {generating ? <Spinner /> : <CheckCircle2 className="w-4 h-4" />}
                Generate Invoice
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(true)}
                  className="btn-secondary h-10 text-primary-700 border-primary-200 hover:bg-primary-50"
                >
                  <Eye className="w-4 h-4" />
                  Preview
                </button>
                <button
                  type="button"
                  onClick={handleDraft}
                  disabled={saving}
                  className="btn-secondary h-10"
                >
                  {saving ? <Spinner /> : <FileText className="w-4 h-4" />}
                  Save Draft
                </button>
              </div>
            </div>
          </div>

          {/* GST Slab Breakdown */}
          {invoiceType === 'tax_invoice' && items.length > 0 && (
            <div className="bg-primary-50/70 border border-primary-100 rounded-2xl p-4 text-xs">
              <p className="font-bold text-primary-900 mb-2 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-primary-600" />
                GST Slab Breakdown ({isInterstate ? 'IGST' : 'CGST + SGST'})
              </p>
              <div className="space-y-1.5">
                {activeGstSlabs.map(rate => {
                  const slabRows = computedLines.filter(r => r.calc.effectiveGstRate === rate);
                  const taxVal = slabRows.reduce((s, r) => s + r.calc.taxable, 0);
                  const slabGst = slabRows.reduce((s, r) => s + r.calc.gstAmount, 0);
                  return (
                    <div key={rate} className="space-y-0.5 text-primary-800 border-b border-primary-100/70 last:border-0 pb-1 last:pb-0">
                      <div className="flex justify-between font-semibold">
                        <span>{rate}% on {fc(taxVal)}</span>
                        <span className="font-mono">{fc(slabGst)}</span>
                      </div>
                      {isInterstate ? (
                        <p className="text-[10px] text-primary-600">IGST ({rate}%): {fc(slabGst)}</p>
                      ) : (
                        <p className="text-[10px] text-primary-600">
                          CGST ({rate / 2}%): {fc(slabGst / 2)} · SGST ({rate / 2}%): {fc(slabGst / 2)}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="lg:hidden fixed bottom-16 left-0 right-0 p-3 bg-white/95 backdrop-blur-sm border-t border-slate-200 shadow-2xl z-30 flex items-center gap-2">
        <button type="button" onClick={() => setShowPreviewModal(true)} className="btn-secondary flex-1 h-11 text-xs font-bold">
          <Eye className="w-4 h-4" />
          Preview
        </button>
        <button type="button" onClick={handleGenerate} disabled={generating} className="btn-primary flex-[2] h-11 text-xs font-bold shadow-md">
          {generating ? <Spinner /> : <CheckCircle2 className="w-4 h-4" />}
          Generate — {fc(finalTotal)}
        </button>
      </div>
      <div className="lg:hidden h-28" />

      {/* Live Preview Modal */}
      <InvoicePreviewModal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        invoiceData={currentPreviewData}
      />
    </div>
  );
};

// ─── Small Components ─────────────────────────────────────────────────────────
const Section: React.FC<{
  title: string;
  icon: React.ReactNode;
  error?: string;
  children: React.ReactNode;
}> = ({ title, icon, error, children }) => (
  <div className={`bg-white rounded-2xl shadow-sm border p-5 transition-all ${
    error ? 'border-red-300 ring-2 ring-red-100' : 'border-slate-200/80'
  }`}>
    <div className="flex items-center gap-2 mb-4">
      {icon}
      <h3 className="font-bold text-slate-900 text-sm">{title}</h3>
      {error && (
        <span className="ml-auto text-xs text-red-500 flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5" />
          {error}
        </span>
      )}
    </div>
    {children}
  </div>
);

const SummaryRow: React.FC<{
  label: string;
  value: string;
  valueClass?: string;
  muted?: boolean;
}> = ({ label, value, valueClass, muted }) => (
  <div className="flex justify-between items-center text-xs">
    <span className={muted ? 'text-slate-400 pl-2' : 'text-slate-600'}>{label}</span>
    <span className={`font-mono ${valueClass || 'text-slate-800'}`}>{value}</span>
  </div>
);

const ErrorMsg: React.FC<{ msg: string }> = ({ msg }) => (
  <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
    <AlertCircle className="w-3 h-3" />
    {msg}
  </p>
);

const Spinner = () => (
  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
);

export default CreateInvoicePage;
