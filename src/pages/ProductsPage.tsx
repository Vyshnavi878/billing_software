import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus, ShoppingBag, Package, Upload, Download, Edit2, Trash2,
  Tags, Award, Ruler, Briefcase,
} from 'lucide-react';
import {
  PageHeader, StatCard, TableToolbar, DataTable, StatusBadge, Button, Modal,
  Input, Select, ConfirmationModal, SearchInput, EmptyState, type Column,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import type { Product } from '../types';

type CatalogTab = 'products' | 'services' | 'categories' | 'brands' | 'units';

interface BusinessCategory {
  id: string;
  businessId: string;
  name: string;
  description?: string;
}

interface BusinessBrand {
  id: string;
  businessId: string;
  name: string;
}

interface BusinessUnit {
  id: string;
  businessId: string;
  name: string;
}

const COMMON_UNITS = ['pcs', 'kg', 'g', 'litre', 'ml', 'box', 'packet', 'dozen', 'meter', 'hour', 'day', 'visit', 'job', 'service'];
const GST_OPTIONS = ['0', '5', '12', '18', '28'].map(g => ({ label: `${g}%`, value: g }));

const uid = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

const loadScopedList = <T,>(key: string, fallback: T[]): T[] => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

export const ProductsPage: React.FC = () => {
  const { products, addProduct, updateProduct, deleteProduct, showToast, store, owner } = useApp();

  // Business isolation scope key (uses active business identifier)
  const activeBusinessId = useMemo(() => {
    const raw = (store?.name || owner?.email || 'default-biz').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return raw || 'default-biz';
  }, [store?.name, owner?.email]);

  const storagePrefix = `billflow_catalog_${activeBusinessId}`;

  // Partition products vs services for the active business
  const businessCatalog = useMemo(
    () => products.filter(p => !p.businessId || p.businessId === activeBusinessId || p.businessId === 'biz-1'),
    [products, activeBusinessId]
  );

  const productItems = useMemo(
    () => businessCatalog.filter(p => p.itemType !== 'service'),
    [businessCatalog]
  );

  const serviceItems = useMemo(
    () => businessCatalog.filter(p => p.itemType === 'service'),
    [businessCatalog]
  );

  // Business-specific dynamic Product Categories, Service Categories, Brands, and Units
  const [categories, setCategories] = useState<BusinessCategory[]>(() =>
    loadScopedList<BusinessCategory>(`${storagePrefix}_categories`, [])
  );
  const [serviceCategories, setServiceCategories] = useState<BusinessCategory[]>(() =>
    loadScopedList<BusinessCategory>(`${storagePrefix}_service_categories`, [])
  );
  const [brands, setBrands] = useState<BusinessBrand[]>(() =>
    loadScopedList<BusinessBrand>(`${storagePrefix}_brands`, [])
  );
  const [units, setUnits] = useState<BusinessUnit[]>(() =>
    loadScopedList<BusinessUnit>(
      `${storagePrefix}_units`,
      COMMON_UNITS.map(u => ({ id: `unit-${u}`, businessId: activeBusinessId, name: u }))
    )
  );

  // Reload scoped config when active business changes
  useEffect(() => {
    setCategories(loadScopedList<BusinessCategory>(`${storagePrefix}_categories`, []));
    setServiceCategories(loadScopedList<BusinessCategory>(`${storagePrefix}_service_categories`, []));
    setBrands(loadScopedList<BusinessBrand>(`${storagePrefix}_brands`, []));
    setUnits(
      loadScopedList<BusinessUnit>(
        `${storagePrefix}_units`,
        COMMON_UNITS.map(u => ({ id: `unit-${u}`, businessId: activeBusinessId, name: u }))
      )
    );
  }, [storagePrefix, activeBusinessId]);

  useEffect(() => {
    localStorage.setItem(`${storagePrefix}_categories`, JSON.stringify(categories));
  }, [storagePrefix, categories]);

  useEffect(() => {
    localStorage.setItem(`${storagePrefix}_service_categories`, JSON.stringify(serviceCategories));
  }, [storagePrefix, serviceCategories]);

  useEffect(() => {
    localStorage.setItem(`${storagePrefix}_brands`, JSON.stringify(brands));
  }, [storagePrefix, brands]);

  useEffect(() => {
    localStorage.setItem(`${storagePrefix}_units`, JSON.stringify(units));
  }, [storagePrefix, units]);

  // Seed categories from existing business products if none exist yet (never hardcoded Electronics/Furniture/Stationery)
  const mergedCategoryOptions = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach(c => map.set(c.name.toLowerCase(), c.name));
    productItems.forEach(p => {
      if (p.category && !map.has(p.category.toLowerCase())) {
        map.set(p.category.toLowerCase(), p.category);
      }
    });
    return Array.from(map.values()).sort();
  }, [categories, productItems]);

  const [tab, setTab] = useState<CatalogTab>('products');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [brandFilter, setBrandFilter] = useState('all');

  // Product modal state
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deleteProductTarget, setDeleteProductTarget] = useState<Product | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [pName, setPName] = useState('');
  const [pSku, setPSku] = useState('');
  const [pBarcode, setPBarcode] = useState('');
  const [pCategory, setPCategory] = useState('');
  const [pBrand, setPBrand] = useState('');
  const [pUnit, setPUnit] = useState('pcs');
  const [pPurchasePrice, setPPurchasePrice] = useState('0');
  const [pSellingPrice, setPSellingPrice] = useState('');
  const [pMrp, setPMrp] = useState('');
  const [pGstRate, setPGstRate] = useState('18');
  const [pHsnCode, setPHsnCode] = useState('');
  const [pOpeningStock, setPOpeningStock] = useState('0');
  const [pMinStock, setPMinStock] = useState('5');
  const [imagePreview, setImagePreview] = useState('');

  // Service modal state
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [editingService, setEditingService] = useState<Product | null>(null);
  const [viewingService, setViewingService] = useState<Product | null>(null);
  const [serviceCatFilter, setServiceCatFilter] = useState('all');
  const [serviceStatusFilter, setServiceStatusFilter] = useState('all');
  const [sName, setSName] = useState('');
  const [sCode, setSCode] = useState('');
  const [sCategory, setSCategory] = useState('');
  const [sDesc, setSDesc] = useState('');
  const [sPrice, setSPrice] = useState('');
  const [sGst, setSGst] = useState('18');
  const [sSac, setSSac] = useState('');
  const [sUnit, setSUnit] = useState('service');
  const [sTaxInclusive, setSTaxInclusive] = useState(false);
  const [sActive, setSActive] = useState(true);

  // Quick-add / Manage modals for Category, Service Category, Brand, Unit
  const [catScope, setCatScope] = useState<'product' | 'service'>('product');
  const [showCatModal, setShowCatModal] = useState(false);
  const [editingCat, setEditingCat] = useState<BusinessCategory | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const [showBrandModal, setShowBrandModal] = useState(false);
  const [editingBrand, setEditingBrand] = useState<BusinessBrand | null>(null);
  const [brandName, setBrandName] = useState('');

  const [showUnitModal, setShowUnitModal] = useState(false);
  const [editingUnit, setEditingUnit] = useState<BusinessUnit | null>(null);
  const [unitName, setUnitName] = useState('');

  const [deleteConfigTarget, setDeleteConfigTarget] = useState<{
    type: 'category' | 'brand' | 'unit';
    id: string;
    name: string;
  } | null>(null);

  // Filtered views
  const filteredProducts = useMemo(() => {
    const s = search.trim().toLowerCase();
    return productItems.filter(p => {
      const matchSearch =
        !s ||
        p.name.toLowerCase().includes(s) ||
        p.sku.toLowerCase().includes(s) ||
        (p.barcode || '').toLowerCase().includes(s) ||
        (p.hsnCode || '').toLowerCase().includes(s) ||
        (p.brand || '').toLowerCase().includes(s);
      const matchCat = categoryFilter === 'all' || p.category === categoryFilter;
      const matchBrand = brandFilter === 'all' || (p.brand || '') === brandFilter;
      return matchSearch && matchCat && matchBrand;
    });
  }, [productItems, search, categoryFilter, brandFilter]);

  const filteredServices = useMemo(() => {
    const s = search.trim().toLowerCase();
    return serviceItems.filter(svc => {
      const code = svc.serviceCode || svc.sku || '';
      const isAct = svc.isActive !== false;
      const matchSearch =
        !s ||
        svc.name.toLowerCase().includes(s) ||
        code.toLowerCase().includes(s) ||
        (svc.hsnCode || '').toLowerCase().includes(s);
      const matchCat = serviceCatFilter === 'all' || (svc.category || '') === serviceCatFilter;
      const matchStatus =
        serviceStatusFilter === 'all' ||
        (serviceStatusFilter === 'active' ? isAct : !isAct);
      return matchSearch && matchCat && matchStatus;
    });
  }, [serviceItems, search, serviceCatFilter, serviceStatusFilter]);

  const filteredCategories = useMemo(() => {
    const s = search.trim().toLowerCase();
    return categories.filter(
      c => !s || c.name.toLowerCase().includes(s) || (c.description || '').toLowerCase().includes(s)
    );
  }, [categories, search]);

  const filteredBrands = useMemo(() => {
    const s = search.trim().toLowerCase();
    return brands.filter(b => !s || b.name.toLowerCase().includes(s));
  }, [brands, search]);

  const filteredUnits = useMemo(() => {
    const s = search.trim().toLowerCase();
    return units.filter(u => !s || u.name.toLowerCase().includes(s));
  }, [units, search]);

  // Product modal handlers
  const openAddProduct = () => {
    setEditingProduct(null);
    setPName('');
    setPSku('');
    setPBarcode('');
    setPCategory(mergedCategoryOptions[0] || '');
    setPBrand('');
    setPUnit(units[0]?.name || 'pcs');
    setPPurchasePrice('0');
    setPSellingPrice('');
    setPMrp('');
    setPGstRate('18');
    setPHsnCode('');
    setPOpeningStock('0');
    setPMinStock('5');
    setImagePreview('');
    setShowProductModal(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setPName(p.name);
    setPSku(p.sku);
    setPBarcode(p.barcode || '');
    setPCategory(p.category || '');
    setPBrand(p.brand || '');
    setPUnit(p.unit || 'pcs');
    setPPurchasePrice(String(p.costPrice ?? 0));
    setPSellingPrice(String(p.price ?? 0));
    setPMrp(p.mrp ? String(p.mrp) : '');
    setPGstRate(String(p.gstRate ?? 18));
    setPHsnCode(p.hsnCode || '');
    setPOpeningStock(String(p.stock ?? 0));
    setPMinStock(String(p.minStock ?? 0));
    setImagePreview('');
    setShowProductModal(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) {
      showToast('Product name is required.', 'error');
      return;
    }
    if (!pSellingPrice || Number(pSellingPrice) < 0) {
      showToast('Enter a valid selling price.', 'error');
      return;
    }
    const cleanSku = pSku.trim();
    const cleanBarcode = pBarcode.trim();

    if (
      cleanSku &&
      businessCatalog.some(
        p => p.id !== editingProduct?.id && p.sku.toLowerCase() === cleanSku.toLowerCase()
      )
    ) {
      showToast(`SKU "${cleanSku}" is already used in this business.`, 'error');
      return;
    }
    if (
      cleanBarcode &&
      businessCatalog.some(
        p => p.id !== editingProduct?.id && (p.barcode || '').toLowerCase() === cleanBarcode.toLowerCase()
      )
    ) {
      showToast(`Barcode "${cleanBarcode}" is already used in this business.`, 'error');
      return;
    }

    const stockNum = Math.max(0, Number(pOpeningStock) || 0);
    const minNum = Math.max(0, Number(pMinStock) || 0);
    const stockStatus: Product['status'] =
      stockNum <= 0 ? 'out_of_stock' : stockNum <= minNum ? 'low_stock' : 'in_stock';

    if (editingProduct) {
      updateProduct({
        ...editingProduct,
        businessId: activeBusinessId,
        name: pName.trim(),
        sku: cleanSku || editingProduct.sku,
        barcode: cleanBarcode || undefined,
        category: pCategory || 'Uncategorized',
        brand: pBrand || undefined,
        itemType: 'product',
        unit: pUnit || 'pcs',
        costPrice: Number(pPurchasePrice) || 0,
        price: Number(pSellingPrice) || 0,
        mrp: pMrp ? Number(pMrp) : undefined,
        gstRate: Number(pGstRate) || 0,
        hsnCode: pHsnCode.trim(),
        stock: stockNum,
        minStock: minNum,
        status: stockStatus,
      });
      showToast(`Updated "${pName.trim()}"`, 'success');
    } else {
      addProduct({
        businessId: activeBusinessId,
        name: pName.trim(),
        sku: cleanSku || `SKU-${Date.now().toString().slice(-5)}`,
        barcode: cleanBarcode || undefined,
        category: pCategory || 'Uncategorized',
        brand: pBrand || undefined,
        itemType: 'product',
        unit: pUnit || 'pcs',
        costPrice: Number(pPurchasePrice) || 0,
        price: Number(pSellingPrice) || 0,
        mrp: pMrp ? Number(pMrp) : undefined,
        gstRate: Number(pGstRate) || 0,
        hsnCode: pHsnCode.trim(),
        stock: stockNum,
        minStock: minNum,
        openingStock: stockNum,
        status: stockStatus,
      });
      showToast(`Added "${pName.trim()}"`, 'success');
    }
    setShowProductModal(false);
  };

  const generateNextServiceCode = () => {
    let maxNum = 0;
    serviceItems.forEach(s => {
      const m = (s.serviceCode || s.sku || '').match(/(\d+)$/);
      if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
    });
    return `SRV-${String(maxNum + 1).padStart(4, '0')}`;
  };

  // Service modal handlers (no SKU, barcode, purchase price, opening stock, or min stock)
  const openAddService = () => {
    setEditingService(null);
    setSName('');
    setSCode(generateNextServiceCode());
    setSCategory(serviceCategories[0]?.name || '');
    setSDesc('');
    setSPrice('');
    setSGst('18');
    setSSac('');
    setSUnit(units.find(u => u.name === 'service')?.name || units[0]?.name || 'service');
    setSTaxInclusive(false);
    setSActive(true);
    setShowServiceModal(true);
  };

  const openEditService = (svc: Product) => {
    setEditingService(svc);
    setSName(svc.name);
    setSCode(svc.serviceCode || svc.sku);
    setSCategory(svc.category || '');
    setSDesc(svc.description || '');
    setSPrice(String(svc.price));
    setSGst(String(svc.gstRate));
    setSSac(svc.hsnCode || '');
    setSUnit(svc.unit || 'service');
    setSTaxInclusive(Boolean(svc.taxInclusive));
    setSActive(svc.isActive !== false);
    setShowServiceModal(true);
  };

  const handleSaveService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sName.trim()) {
      showToast('Service name is required.', 'error');
      return;
    }
    const priceNum = Number(sPrice);
    if (sPrice === '' || !Number.isFinite(priceNum) || priceNum < 0) {
      showToast('Selling price must be 0 or greater.', 'error');
      return;
    }
    const codeClean = sCode.trim() || generateNextServiceCode();
    if (
      serviceItems.some(
        s => s.id !== editingService?.id && (s.serviceCode || s.sku).toLowerCase() === codeClean.toLowerCase()
      )
    ) {
      showToast(`Service code "${codeClean}" already exists.`, 'error');
      return;
    }
    if (editingService) {
      updateProduct({
        ...editingService,
        businessId: activeBusinessId,
        itemType: 'service',
        name: sName.trim(),
        serviceCode: codeClean,
        sku: codeClean,
        category: sCategory || 'Uncategorized',
        description: sDesc.trim() || undefined,
        price: priceNum,
        gstRate: Number(sGst) || 0,
        hsnCode: sSac.trim(),
        unit: sUnit || 'service',
        taxInclusive: sTaxInclusive,
        isActive: sActive,
        stock: 0,
        minStock: 0,
        status: 'in_stock',
      });
      showToast(`Updated service "${sName.trim()}"`, 'success');
    } else {
      addProduct({
        businessId: activeBusinessId,
        itemType: 'service',
        name: sName.trim(),
        serviceCode: codeClean,
        sku: codeClean,
        category: sCategory || 'Uncategorized',
        description: sDesc.trim() || undefined,
        costPrice: 0,
        price: priceNum,
        gstRate: Number(sGst) || 0,
        hsnCode: sSac.trim(),
        unit: sUnit || 'service',
        taxInclusive: sTaxInclusive,
        isActive: sActive,
        stock: 0,
        minStock: 0,
        status: 'in_stock',
      });
      showToast(`Added service "${sName.trim()}"`, 'success');
    }
    setShowServiceModal(false);
  };

  // Category / Service Category / Brand / Unit save handlers
  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catName.trim();
    if (!trimmed) {
      showToast('Category name is required.', 'error');
      return;
    }
    const targetList = catScope === 'service' ? serviceCategories : categories;
    const setter = catScope === 'service' ? setServiceCategories : setCategories;
    if (targetList.some(c => c.id !== editingCat?.id && c.name.toLowerCase() === trimmed.toLowerCase())) {
      showToast(`Category "${trimmed}" already exists.`, 'error');
      return;
    }
    if (editingCat) {
      setter(prev => prev.map(c => (c.id === editingCat.id ? { ...c, name: trimmed, description: catDesc.trim() } : c)));
      showToast(`Updated category "${trimmed}"`, 'success');
    } else {
      const next: BusinessCategory = {
        id: uid(catScope === 'service' ? 'scat' : 'cat'),
        businessId: activeBusinessId,
        name: trimmed,
        description: catDesc.trim() || undefined,
      };
      setter(prev => [next, ...prev]);
      if (catScope === 'service' && showServiceModal) setSCategory(trimmed);
      if (catScope === 'product' && showProductModal) setPCategory(trimmed);
      showToast(`Created ${catScope} category "${trimmed}"`, 'success');
    }
    setShowCatModal(false);
    setEditingCat(null);
    setCatName('');
    setCatDesc('');
  };

  const handleSaveBrand = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = brandName.trim();
    if (!trimmed) {
      showToast('Brand name is required.', 'error');
      return;
    }
    if (brands.some(b => b.id !== editingBrand?.id && b.name.toLowerCase() === trimmed.toLowerCase())) {
      showToast(`Brand "${trimmed}" already exists.`, 'error');
      return;
    }
    if (editingBrand) {
      setBrands(prev => prev.map(b => (b.id === editingBrand.id ? { ...b, name: trimmed } : b)));
      showToast(`Updated brand "${trimmed}"`, 'success');
    } else {
      const next: BusinessBrand = { id: uid('brd'), businessId: activeBusinessId, name: trimmed };
      setBrands(prev => [next, ...prev]);
      if (showProductModal) setPBrand(trimmed);
      showToast(`Created brand "${trimmed}"`, 'success');
    }
    setShowBrandModal(false);
    setEditingBrand(null);
    setBrandName('');
  };

  const handleSaveUnit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = unitName.trim();
    if (!trimmed) {
      showToast('Unit name is required.', 'error');
      return;
    }
    if (units.some(u => u.id !== editingUnit?.id && u.name.toLowerCase() === trimmed.toLowerCase())) {
      showToast(`Unit "${trimmed}" already exists.`, 'error');
      return;
    }
    if (editingUnit) {
      setUnits(prev => prev.map(u => (u.id === editingUnit.id ? { ...u, name: trimmed } : u)));
      showToast(`Updated unit "${trimmed}"`, 'success');
    } else {
      const next: BusinessUnit = { id: uid('unit'), businessId: activeBusinessId, name: trimmed };
      setUnits(prev => [next, ...prev]);
      if (showProductModal) setPUnit(trimmed);
      if (showServiceModal) setSUnit(trimmed);
      showToast(`Created unit "${trimmed}"`, 'success');
    }
    setShowUnitModal(false);
    setEditingUnit(null);
    setUnitName('');
  };

  const handleConfirmDeleteConfig = () => {
    if (!deleteConfigTarget) return;
    const { type, id, name } = deleteConfigTarget;
    if (type === 'category') {
      const linkedCount = productItems.filter(p => p.category.toLowerCase() === name.toLowerCase()).length;
      if (linkedCount > 0) {
        showToast(
          `Cannot delete "${name}" — ${linkedCount} product${linkedCount > 1 ? 's are' : ' is'} linked to it. Reassign them first.`,
          'error'
        );
        setDeleteConfigTarget(null);
        return;
      }
      setCategories(prev => prev.filter(c => c.id !== id));
    } else if (type === 'brand') {
      setBrands(prev => prev.filter(b => b.id !== id));
    } else {
      const linkedCount = businessCatalog.filter(p => p.unit.toLowerCase() === name.toLowerCase()).length;
      if (linkedCount > 0) {
        showToast(
          `Cannot delete unit "${name}" — ${linkedCount} item${linkedCount > 1 ? 's use' : ' uses'} it.`,
          'error'
        );
        setDeleteConfigTarget(null);
        return;
      }
      setUnits(prev => prev.filter(u => u.id !== id));
    }
    showToast(`Deleted ${type} "${name}"`, 'info');
    setDeleteConfigTarget(null);
  };

  // Columns
  const productColumns: Column<Product>[] = [
    {
      key: 'name',
      header: 'Product',
      sortable: true,
      render: p => (
        <div>
          <p className="font-bold text-slate-900">{p.name}</p>
          <p className="text-[11px] font-mono text-slate-400">
            SKU: {p.sku}{p.barcode ? ` · Barcode: ${p.barcode}` : ''}{p.hsnCode ? ` · HSN: ${p.hsnCode}` : ''}
          </p>
        </div>
      ),
    },
    { key: 'category', header: 'Category', sortable: true },
    { key: 'brand', header: 'Brand', render: p => p.brand || <span className="text-slate-400">—</span> },
    { key: 'costPrice', header: 'Purchase', align: 'right', render: p => <span className="text-slate-600">₹{p.costPrice.toLocaleString('en-IN')}</span> },
    { key: 'price', header: 'Selling Price', align: 'right', sortable: true, render: p => <span className="font-bold text-slate-900">₹{p.price.toLocaleString('en-IN')}</span> },
    { key: 'gstRate', header: 'GST', render: p => <span className="font-mono text-slate-600">{p.gstRate}%</span> },
    { key: 'stock', header: 'Stock', sortable: true, render: p => <span className="font-semibold text-slate-800">{p.stock} {p.unit}</span> },
    { key: 'status', header: 'Status', render: p => <StatusBadge status={p.status} size="sm" /> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: p => (
        <div className="inline-flex items-center gap-1">
          <button type="button" onClick={() => openEditProduct(p)} className="p-1.5 text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg cursor-pointer" aria-label={`Edit ${p.name}`}><Edit2 className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => setDeleteProductTarget(p)} className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer" aria-label={`Delete ${p.name}`}><Trash2 className="w-3.5 h-3.5" /></button>
        </div>
      ),
    },
  ];

  const serviceColumns: Column<Product>[] = [
    {
      key: 'name',
      header: 'Service Name',
      sortable: true,
      render: s => (
        <div>
          <p className="font-bold text-slate-900">{s.name}</p>
          {s.description && <p className="text-[11px] text-slate-500 truncate max-w-xs">{s.description}</p>}
        </div>
      ),
    },
    { key: 'serviceCode', header: 'Service Code', render: s => <span className="font-mono text-xs text-primary-700">{s.serviceCode || s.sku}</span> },
    { key: 'category', header: 'Category', render: s => s.category || '—' },
    { key: 'hsnCode', header: 'SAC Code', render: s => <span className="font-mono text-slate-600">{s.hsnCode || '—'}</span> },
    { key: 'price', header: 'Selling Price', align: 'right', sortable: true, render: s => <span className="font-bold text-slate-900">₹{s.price.toLocaleString('en-IN')}</span> },
    { key: 'gstRate', header: 'GST (%)', render: s => <span className="font-mono">{s.gstRate}%</span> },
    { key: 'unit', header: 'Unit' },
    {
      key: 'isActive',
      header: 'Status',
      render: s => <StatusBadge status={s.isActive === false ? 'inactive' : 'active'} label={s.isActive === false ? 'Inactive' : 'Active'} size="sm" />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: s => (
        <div className="inline-flex items-center gap-1">
          <button type="button" onClick={() => setViewingService(s)} className="px-2 py-1 text-[11px] font-semibold text-primary-600 hover:bg-primary-50 rounded-lg cursor-pointer">View</button>
          <button type="button" onClick={() => openEditService(s)} className="p-1.5 text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg cursor-pointer" title="Edit"><Edit2 className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => setDeleteProductTarget(s)} className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products & Services"
        subtitle={`Business-specific catalog for ${store?.name || 'your business'}. Manage products, services, categories, brands, and units.`}
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Products & Services' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" leftIcon={Upload} onClick={() => showToast('Import CSV dialog opened (mock)', 'info')}>Import</Button>
            <Button size="sm" variant="secondary" leftIcon={Download} onClick={() => showToast('Catalog exported as CSV (mock)', 'success')}>Export</Button>
            {tab === 'services' ? (
              <Button leftIcon={Plus} onClick={openAddService}>Add Service</Button>
            ) : tab === 'categories' ? (
              <Button leftIcon={Plus} onClick={() => { setEditingCat(null); setCatName(''); setCatDesc(''); setShowCatModal(true); }}>Add Category</Button>
            ) : tab === 'brands' ? (
              <Button leftIcon={Plus} onClick={() => { setEditingBrand(null); setBrandName(''); setShowBrandModal(true); }}>Add Brand</Button>
            ) : tab === 'units' ? (
              <Button leftIcon={Plus} onClick={() => { setEditingUnit(null); setUnitName(''); setShowUnitModal(true); }}>Add Unit</Button>
            ) : (
              <Button leftIcon={Plus} onClick={openAddProduct}>Add Product</Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Products" value={productItems.length} icon={ShoppingBag} />
        <StatCard title="Services" value={serviceItems.length} icon={Briefcase} iconColor="text-violet-600" iconBg="bg-violet-50 border-violet-100" />
        <StatCard title="Categories" value={categories.length} icon={Tags} iconColor="text-indigo-600" iconBg="bg-indigo-50 border-indigo-100" />
        <StatCard title="Low / Out of Stock" value={productItems.filter(p => p.status !== 'in_stock').length} icon={Package} iconColor="text-amber-600" iconBg="bg-amber-50 border-amber-100" />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin border-b border-slate-200 pb-2">
        {[
          { id: 'products', label: 'Product List' },
          { id: 'services', label: 'Services' },
          { id: 'categories', label: 'Categories' },
          { id: 'brands', label: 'Brands' },
          { id: 'units', label: 'Units' },
        ].map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => { setTab(t.id as CatalogTab); setSearch(''); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
              tab === t.id ? 'bg-primary-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'products' && (
        <>
          <TableToolbar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search product, SKU, barcode, brand, or HSN..."
            filters={[
              {
                id: 'category',
                label: 'Category',
                selectedValue: categoryFilter,
                onChange: setCategoryFilter,
                options: [{ label: 'All Categories', value: 'all' }, ...mergedCategoryOptions.map(c => ({ label: c, value: c }))],
              },
              {
                id: 'brand',
                label: 'Brand',
                selectedValue: brandFilter,
                onChange: setBrandFilter,
                options: [{ label: 'All Brands', value: 'all' }, ...brands.map(b => ({ label: b.name, value: b.name }))],
              },
            ]}
            onResetFilters={() => { setSearch(''); setCategoryFilter('all'); setBrandFilter('all'); }}
          />
          <DataTable data={filteredProducts} columns={productColumns} keyExtractor={p => p.id} pageSize={10} emptyTitle="No products found" emptyDescription="Add your first product to get started." />
        </>
      )}

      {tab === 'services' && (
        <>
          <TableToolbar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search service name, code, or SAC..."
            filters={[
              {
                id: 'serviceCategory',
                label: 'Category',
                selectedValue: serviceCatFilter,
                onChange: setServiceCatFilter,
                options: [
                  { label: 'All Categories', value: 'all' },
                  ...serviceCategories.map(c => ({ label: c.name, value: c.name })),
                ],
              },
              {
                id: 'serviceStatus',
                label: 'Status',
                selectedValue: serviceStatusFilter,
                onChange: setServiceStatusFilter,
                options: [
                  { label: 'All Statuses', value: 'all' },
                  { label: 'Active', value: 'active' },
                  { label: 'Inactive', value: 'inactive' },
                ],
              },
            ]}
            onResetFilters={() => {
              setSearch('');
              setServiceCatFilter('all');
              setServiceStatusFilter('all');
            }}
          />
          {serviceItems.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
              <EmptyState
                title="No services added yet"
                description="Add services without SKU, barcode, purchase price, or stock tracking to bill them alongside products."
              />
              <Button leftIcon={Plus} onClick={openAddService}>Add Service</Button>
            </div>
          ) : (
            <DataTable
              data={filteredServices}
              columns={serviceColumns}
              keyExtractor={s => s.id}
              pageSize={10}
              emptyTitle="No matching services"
              emptyDescription="Try adjusting your search or filters."
            />
          )}
        </>
      )}

      {tab === 'categories' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <SearchInput value={search} onChange={setSearch} placeholder="Search categories..." className="w-full sm:w-72" />
            <Button size="sm" leftIcon={Plus} onClick={() => { setEditingCat(null); setCatName(''); setCatDesc(''); setShowCatModal(true); }}>Add Category</Button>
          </div>
          {filteredCategories.length === 0 ? (
            <EmptyState title="No categories created yet" description="Add categories tailored to your business type (e.g., Dairy, Menswear, Diagnostics)." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredCategories.map(cat => {
                const count = productItems.filter(p => p.category.toLowerCase() === cat.name.toLowerCase()).length;
                return (
                  <div key={cat.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900 text-sm">{cat.name}</p>
                      {cat.description && <p className="text-xs text-slate-500 mt-0.5">{cat.description}</p>}
                      <p className="text-[11px] text-slate-400 mt-1">{count} linked {count === 1 ? 'product' : 'products'}</p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button type="button" onClick={() => { setEditingCat(cat); setCatName(cat.name); setCatDesc(cat.description || ''); setShowCatModal(true); }} className="p-1.5 rounded-lg text-slate-500 hover:text-primary-600 hover:bg-primary-50 cursor-pointer"><Edit2 className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setDeleteConfigTarget({ type: 'category', id: cat.id, name: cat.name })} className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'brands' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <SearchInput value={search} onChange={setSearch} placeholder="Search brands..." className="w-full sm:w-72" />
            <Button size="sm" leftIcon={Plus} onClick={() => { setEditingBrand(null); setBrandName(''); setShowBrandModal(true); }}>Add Brand</Button>
          </div>
          {filteredBrands.length === 0 ? (
            <EmptyState title="No brands created yet" description="Add brands specific to your store. Products can also be saved without a brand." />
          ) : (
            <div className="flex flex-wrap gap-2.5">
              {filteredBrands.map(b => (
                <div key={b.id} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800">
                  <Award className="w-3.5 h-3.5 text-primary-500" />
                  <span>{b.name}</span>
                  <button type="button" onClick={() => { setEditingBrand(b); setBrandName(b.name); setShowBrandModal(true); }} className="text-slate-400 hover:text-primary-600 cursor-pointer"><Edit2 className="w-3 h-3" /></button>
                  <button type="button" onClick={() => setDeleteConfigTarget({ type: 'brand', id: b.id, name: b.name })} className="text-slate-400 hover:text-rose-600 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'units' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <SearchInput value={search} onChange={setSearch} placeholder="Search units..." className="w-full sm:w-72" />
            <Button size="sm" leftIcon={Plus} onClick={() => { setEditingUnit(null); setUnitName(''); setShowUnitModal(true); }}>Add Unit</Button>
          </div>
          {filteredUnits.length === 0 ? (
            <EmptyState title="No units found" description="Add custom measurement units for your products and services." />
          ) : (
            <div className="flex flex-wrap gap-2.5">
              {filteredUnits.map(u => (
                <div key={u.id} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800">
                  <Ruler className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{u.name}</span>
                  <button type="button" onClick={() => { setEditingUnit(u); setUnitName(u.name); setShowUnitModal(true); }} className="text-slate-400 hover:text-primary-600 cursor-pointer"><Edit2 className="w-3 h-3" /></button>
                  <button type="button" onClick={() => setDeleteConfigTarget({ type: 'unit', id: u.id, name: u.name })} className="text-slate-400 hover:text-rose-600 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Product Modal */}
      <Modal
        isOpen={showProductModal}
        onClose={() => setShowProductModal(false)}
        size="xl"
        title={editingProduct ? `Edit "${editingProduct.name}"` : 'Add Product'}
        footer={<><Button variant="secondary" onClick={() => setShowProductModal(false)}>Cancel</Button><Button type="submit" form="product-modal-form">{editingProduct ? 'Save Changes' : 'Add Product'}</Button></>}
      >
        <form id="product-modal-form" onSubmit={handleSaveProduct} className="space-y-4">
          <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
              {imagePreview ? <img src={imagePreview} alt="Product preview" className="w-full h-full object-cover" /> : <ShoppingBag className="w-5 h-5 text-slate-400" />}
            </div>
            <div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => setImagePreview(String(reader.result || ''));
                reader.readAsDataURL(file);
              }} />
              <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>Upload Image</Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Product Name" required value={pName} onChange={e => setPName(e.target.value)} containerClassName="sm:col-span-2" />
            <Input label="SKU (Unique)" value={pSku} onChange={e => setPSku(e.target.value)} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Barcode (Unique)" value={pBarcode} onChange={e => setPBarcode(e.target.value)} placeholder="Optional" />
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">Category</label>
                <button type="button" onClick={() => { setEditingCat(null); setCatName(''); setCatDesc(''); setShowCatModal(true); }} className="text-[11px] font-bold text-primary-600 hover:underline cursor-pointer">+ Add New</button>
              </div>
              <select value={pCategory} onChange={e => setPCategory(e.target.value)} className="input-base text-sm">
                <option value="">Select category...</option>
                {mergedCategoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">Brand</label>
                <button type="button" onClick={() => { setEditingBrand(null); setBrandName(''); setShowBrandModal(true); }} className="text-[11px] font-bold text-primary-600 hover:underline cursor-pointer">+ Add New</button>
              </div>
              <select value={pBrand} onChange={e => setPBrand(e.target.value)} className="input-base text-sm">
                <option value="">No Brand</option>
                {brands.map(b => <option key={b.id} value={b.name}>{b.name}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input label="Purchase Price (₹)" type="number" min="0" value={pPurchasePrice} onChange={e => setPPurchasePrice(e.target.value)} />
            <Input label="Selling Price (₹)" type="number" min="0" required value={pSellingPrice} onChange={e => setPSellingPrice(e.target.value)} />
            <Input label="MRP (₹)" type="number" min="0" value={pMrp} onChange={e => setPMrp(e.target.value)} />
            <Select label="GST (%)" value={pGstRate} onChange={e => setPGstRate(e.target.value)} options={GST_OPTIONS} />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input label="HSN Code" value={pHsnCode} onChange={e => setPHsnCode(e.target.value)} />
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">Unit</label>
                <button type="button" onClick={() => { setEditingUnit(null); setUnitName(''); setShowUnitModal(true); }} className="text-[11px] font-bold text-primary-600 hover:underline cursor-pointer">+ Add New</button>
              </div>
              <select value={pUnit} onChange={e => setPUnit(e.target.value)} className="input-base text-sm">
                {units.map(u => <option key={u.id} value={u.name}>{u.name}</option>)}
              </select>
            </div>
            <Input label="Opening Stock" type="number" min="0" value={pOpeningStock} onChange={e => setPOpeningStock(e.target.value)} />
            <Input label="Minimum Stock" type="number" min="0" value={pMinStock} onChange={e => setPMinStock(e.target.value)} />
          </div>
        </form>
      </Modal>

      {/* Add / Edit Service Modal */}
      <Modal
        isOpen={showServiceModal}
        onClose={() => setShowServiceModal(false)}
        size="lg"
        title={editingService ? `Edit Service` : 'Add Service'}
        subtitle="Services are tracked separately from physical inventory (no SKU, barcode, purchase price, or stock)."
        footer={<><Button variant="secondary" onClick={() => setShowServiceModal(false)}>Cancel</Button><Button type="submit" form="service-modal-form">{editingService ? 'Save Service' : 'Add Service'}</Button></>}
      >
        <form id="service-modal-form" onSubmit={handleSaveService} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Service Name" required value={sName} onChange={e => setSName(e.target.value)} />
            <Input label="Service Code" value={sCode} onChange={e => setSCode(e.target.value)} placeholder="Auto-generated" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">Service Category</label>
                <button type="button" onClick={() => { setCatScope('service'); setEditingCat(null); setCatName(''); setCatDesc(''); setShowCatModal(true); }} className="text-[11px] font-bold text-primary-600 hover:underline cursor-pointer">+ Add New</button>
              </div>
              <select value={sCategory} onChange={e => setSCategory(e.target.value)} className="input-base text-sm">
                <option value="">No Category</option>
                {serviceCategories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">Unit</label>
                <button type="button" onClick={() => { setEditingUnit(null); setUnitName(''); setShowUnitModal(true); }} className="text-[11px] font-bold text-primary-600 hover:underline cursor-pointer">+ Add New</button>
              </div>
              <select value={sUnit} onChange={e => setSUnit(e.target.value)} className="input-base text-sm">
                {units.map(u => <option key={u.id} value={u.name}>{u.name}</option>)}
              </select>
            </div>
          </div>
          <Input label="Description" value={sDesc} onChange={e => setSDesc(e.target.value)} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Selling Price (₹)" type="number" min="0" required value={sPrice} onChange={e => setSPrice(e.target.value)} />
            <Input label="SAC Code (Optional)" value={sSac} onChange={e => setSSac(e.target.value)} placeholder="e.g. 998719" />
            <Select label="GST Rate (%)" value={sGst} onChange={e => setSGst(e.target.value)} options={GST_OPTIONS} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs">
              <button type="button" onClick={() => setSTaxInclusive(false)} className={`flex-1 py-1.5 rounded-lg font-semibold cursor-pointer ${!sTaxInclusive ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}>Tax Exclusive</button>
              <button type="button" onClick={() => setSTaxInclusive(true)} className={`flex-1 py-1.5 rounded-lg font-semibold cursor-pointer ${sTaxInclusive ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}>Tax Inclusive</button>
            </div>
            <Select
              label="Status"
              value={sActive ? 'active' : 'inactive'}
              onChange={e => setSActive(e.target.value === 'active')}
              options={[{ label: 'Active', value: 'active' }, { label: 'Inactive', value: 'inactive' }]}
            />
          </div>
        </form>
      </Modal>

      {/* View Service Modal */}
      <Modal
        isOpen={!!viewingService}
        onClose={() => setViewingService(null)}
        title={viewingService?.name}
        subtitle={viewingService ? `Service Code: ${viewingService.serviceCode || viewingService.sku}` : undefined}
        footer={
          viewingService && (
            <>
              <Button variant="secondary" onClick={() => setViewingService(null)}>Close</Button>
              <Button onClick={() => { const s = viewingService; setViewingService(null); openEditService(s); }}>Edit Service</Button>
            </>
          )
        }
      >
        {viewingService && (
          <div className="grid grid-cols-2 gap-3 text-xs p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div><p className="text-slate-400">Category</p><p className="font-bold text-slate-900">{viewingService.category || '—'}</p></div>
            <div><p className="text-slate-400">SAC Code</p><p className="font-mono font-bold text-slate-900">{viewingService.hsnCode || '—'}</p></div>
            <div><p className="text-slate-400">Selling Price</p><p className="font-bold text-primary-700">₹{viewingService.price.toLocaleString('en-IN')} ({viewingService.taxInclusive ? 'Tax Inclusive' : 'Tax Exclusive'})</p></div>
            <div><p className="text-slate-400">GST / Unit</p><p className="font-semibold text-slate-800">{viewingService.gstRate}% · {viewingService.unit}</p></div>
            <div><p className="text-slate-400">Status</p><p className="font-semibold">{viewingService.isActive === false ? 'Inactive' : 'Active'}</p></div>
            {viewingService.description && <div className="col-span-2"><p className="text-slate-400">Description</p><p className="text-slate-700 mt-0.5">{viewingService.description}</p></div>}
          </div>
        )}
      </Modal>

      {/* Category Modal */}
      <Modal
        isOpen={showCatModal}
        onClose={() => setShowCatModal(false)}
        title={editingCat ? 'Edit Category' : 'Add Category'}
        footer={<><Button variant="secondary" onClick={() => setShowCatModal(false)}>Cancel</Button><Button type="submit" form="cat-modal-form">Save Category</Button></>}
      >
        <form id="cat-modal-form" onSubmit={handleSaveCategory} className="space-y-3">
          <Input label="Category Name" required value={catName} onChange={e => setCatName(e.target.value)} />
          <Input label="Description (Optional)" value={catDesc} onChange={e => setCatDesc(e.target.value)} />
        </form>
      </Modal>

      {/* Brand Modal */}
      <Modal
        isOpen={showBrandModal}
        onClose={() => setShowBrandModal(false)}
        title={editingBrand ? 'Edit Brand' : 'Add Brand'}
        footer={<><Button variant="secondary" onClick={() => setShowBrandModal(false)}>Cancel</Button><Button type="submit" form="brand-modal-form">Save Brand</Button></>}
      >
        <form id="brand-modal-form" onSubmit={handleSaveBrand}>
          <Input label="Brand Name" required value={brandName} onChange={e => setBrandName(e.target.value)} />
        </form>
      </Modal>

      {/* Unit Modal */}
      <Modal
        isOpen={showUnitModal}
        onClose={() => setShowUnitModal(false)}
        title={editingUnit ? 'Edit Unit' : 'Add Custom Unit'}
        footer={<><Button variant="secondary" onClick={() => setShowUnitModal(false)}>Cancel</Button><Button type="submit" form="unit-modal-form">Save Unit</Button></>}
      >
        <form id="unit-modal-form" onSubmit={handleSaveUnit}>
          <Input label="Unit Name" required value={unitName} onChange={e => setUnitName(e.target.value)} placeholder="e.g. strip, pair, carton" />
        </form>
      </Modal>

      <ConfirmationModal
        isOpen={!!deleteProductTarget}
        onClose={() => setDeleteProductTarget(null)}
        onConfirm={() => {
          if (deleteProductTarget) {
            deleteProduct(deleteProductTarget.id);
            showToast(`Removed "${deleteProductTarget.name}"`, 'info');
            setDeleteProductTarget(null);
          }
        }}
        title={`Delete "${deleteProductTarget?.name}"?`}
        description="This item will be removed from your business catalog."
        confirmText="Delete"
      />

      <ConfirmationModal
        isOpen={!!deleteConfigTarget}
        onClose={() => setDeleteConfigTarget(null)}
        onConfirm={handleConfirmDeleteConfig}
        title={`Delete ${deleteConfigTarget?.type} "${deleteConfigTarget?.name}"?`}
        description="Linked categories or units cannot be deleted until reassigned."
        confirmText="Delete"
      />
    </div>
  );
};

export default ProductsPage;
