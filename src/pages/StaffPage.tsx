import React, { useState } from 'react';
import { UserCog, Plus, ShieldCheck, Activity } from 'lucide-react';
import {
  PageHeader, StatCard, DataTable, StatusBadge, Button, Modal, Input, Select, type Column,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { mockStaffMembers, type StaffMember } from '../data/ownerDashboardData';

type StaffTab = 'list' | 'roles' | 'logins' | 'activity';

const ROLE_OPTIONS = [
  { label: 'Manager', value: 'Store Manager' },
  { label: 'Cashier', value: 'Billing Cashier' },
  { label: 'Inventory Staff', value: 'Inventory Clerk' },
  { label: 'Accountant', value: 'Accountant' },
];

const ROLE_PERMISSIONS = [
  { role: 'Manager', perms: ['Billing', 'Invoices', 'Inventory', 'Customers', 'Reports', 'Expenses'] },
  { role: 'Cashier', perms: ['Billing & POS', 'Create Invoices', 'Record Payments'] },
  { role: 'Inventory Staff', perms: ['Products', 'Stock In/Out', 'Stock Adjustments', 'Purchases'] },
  { role: 'Accountant', perms: ['Invoices', 'Payments', 'Expenses', 'GST & Tax', 'Reports'] },
];

export const StaffPage: React.FC = () => {
  const { showToast } = useApp();
  const [tab, setTab] = useState<StaffTab>('list');
  const [staff, setStaff] = useState<StaffMember[]>(mockStaffMembers);
  const [showModal, setShowModal] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<StaffMember['role']>('Billing Cashier');
  const [salary, setSalary] = useState('22000');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    const next: StaffMember = {
      id: `st-${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim() || '+91 98000 00000',
      role,
      joinedDate: new Date().toISOString().slice(0, 10),
      salary: Number(salary) || 0,
      status: 'active',
    };
    setStaff(prev => [next, ...prev]);
    setShowModal(false);
    setName(''); setEmail(''); setPhone('');
    showToast(`Staff member "${next.name}" added`, 'success');
  };

  const toggleStatus = (id: string) => {
    setStaff(prev => prev.map(s => (s.id === id ? { ...s, status: s.status === 'active' ? 'inactive' : 'active' } : s)));
    showToast('Staff status updated', 'info');
  };

  const columns: Column<StaffMember>[] = [
    { key: 'name', header: 'Staff Member', sortable: true, render: s => (<div><p className="font-bold text-slate-900">{s.name}</p><p className="text-[11px] text-slate-400">{s.email}</p></div>) },
    { key: 'role', header: 'Role', sortable: true, render: s => <StatusBadge status="growth" label={s.role} size="sm" withDot={false} /> },
    { key: 'phone', header: 'Mobile', render: s => <span className="font-mono text-slate-600">{s.phone}</span> },
    { key: 'salary', header: 'Monthly Salary', align: 'right', render: s => <span className="font-bold text-slate-900">₹{s.salary.toLocaleString('en-IN')}</span> },
    { key: 'status', header: 'Status', render: s => <StatusBadge status={s.status} size="sm" /> },
    { key: 'actions', header: 'Action', align: 'right', render: s => <Button size="sm" variant={s.status === 'active' ? 'danger-outline' : 'secondary'} onClick={() => toggleStatus(s.id)}>{s.status === 'active' ? 'Deactivate' : 'Activate'}</Button> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Management"
        subtitle="Manage store staff, roles, permissions, login history, and activity logs."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Staff Management' }]}
        actions={<Button leftIcon={Plus} onClick={() => setShowModal(true)}>Add Staff</Button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Total Staff" value={staff.length} icon={UserCog} />
        <StatCard title="Active Staff" value={staff.filter(s => s.status === 'active').length} icon={ShieldCheck} iconColor="text-emerald-600" iconBg="bg-emerald-50 border-emerald-100" />
        <StatCard title="Monthly Payroll" value={`₹${staff.filter(s => s.status === 'active').reduce((sum, s) => sum + s.salary, 0).toLocaleString('en-IN')}`} icon={UserCog} iconColor="text-indigo-600" iconBg="bg-indigo-50 border-indigo-100" />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin border-b border-slate-200 pb-2">
        {[
          { id: 'list', label: 'Staff List' },
          { id: 'roles', label: 'Roles & Permissions' },
          { id: 'logins', label: 'Login Activity' },
          { id: 'activity', label: 'Staff Activity' },
        ].map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as StaffTab)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
              tab === t.id ? 'bg-primary-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'list' && <DataTable data={staff} columns={columns} keyExtractor={s => s.id} pageSize={8} />}

      {tab === 'roles' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ROLE_PERMISSIONS.map(rp => (
            <div key={rp.role} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">{rp.role}</h3>
                <StatusBadge status="growth" label={`${rp.perms.length} Modules`} size="sm" withDot={false} />
              </div>
              <div className="flex flex-wrap gap-2">
                {rp.perms.map(perm => (
                  <span key={perm} className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700">
                    {perm}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {(tab === 'logins' || tab === 'activity') && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
          {[
            { who: 'Anjali Verma (Cashier)', event: tab === 'logins' ? 'Signed in from Counter POS Chrome' : 'Issued Tax Invoice INV-2026-0092 (₹14,800)', time: '18 mins ago' },
            { who: 'Karthik Reddy (Manager)', event: tab === 'logins' ? 'Signed in from Mobile App' : 'Approved discount on QT-2026-0048', time: '2 hours ago' },
            { who: 'Prakash Rao (Inventory Staff)', event: tab === 'logins' ? 'Signed in from Warehouse Tablet' : 'Adjusted stock +10 pcs for Office Chair Ergonomic Pro', time: 'Yesterday' },
          ].map((row, idx) => (
            <div key={idx} className="p-4 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <Activity className="w-4 h-4 text-primary-600 shrink-0" />
                <div><p className="font-bold text-slate-900">{row.who}</p><p className="text-slate-600">{row.event}</p></div>
              </div>
              <span className="text-[11px] text-slate-400 shrink-0">{row.time}</span>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Staff Member" footer={<><Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button><Button type="submit" form="add-staff-modal">Save Staff</Button></>}>
        <form id="add-staff-modal" onSubmit={handleAdd} className="space-y-4">
          <Input label="Full Name" required value={name} onChange={e => setName(e.target.value)} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Email" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
            <Input label="Mobile Number" value={phone} onChange={e => setPhone(e.target.value)} />
            <Select label="Role" value={role} onChange={e => setRole(e.target.value as StaffMember['role'])} options={ROLE_OPTIONS} />
            <Input label="Monthly Salary (₹)" type="number" value={salary} onChange={e => setSalary(e.target.value)} />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default StaffPage;
