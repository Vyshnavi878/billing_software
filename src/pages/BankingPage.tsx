import React, { useMemo, useState } from 'react';
import { Landmark, Wallet, Plus, ArrowLeftRight, CheckCircle2 } from 'lucide-react';
import {
  PageHeader, StatCard, DataTable, StatusBadge, Button, Modal, Input, Select, type Column,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { mockBankAccounts, type BankAccount } from '../data/ownerDashboardData';

type BankTab = 'all' | 'cash' | 'bank' | 'upi' | 'transfers' | 'reconciliation';

interface TransferRecord {
  id: string;
  from: string;
  to: string;
  amount: number;
  date: string;
  reference: string;
  reconciled: boolean;
}

export const BankingPage: React.FC = () => {
  const { showToast } = useApp();
  const [tab, setTab] = useState<BankTab>('all');
  const [accounts, setAccounts] = useState<BankAccount[]>(mockBankAccounts);
  const [transfers, setTransfers] = useState<TransferRecord[]>([
    { id: 'tr-1', from: 'Store Cash Drawer', to: 'ICICI Current Account', amount: 25000, date: '2026-12-21', reference: 'DEP-992104', reconciled: true },
    { id: 'tr-2', from: 'UPI Merchant Settlement', to: 'ICICI Current Account', amount: 42800, date: '2026-12-19', reference: 'UPI-SET-8841', reconciled: false },
  ]);

  const [showAdd, setShowAdd] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);

  const [name, setName] = useState('');
  const [type, setType] = useState<BankAccount['type']>('Bank');
  const [accountNumber, setAccountNumber] = useState('');
  const [balance, setBalance] = useState('50000');

  const [fromId, setFromId] = useState(mockBankAccounts[2]?.id || '');
  const [toId, setToId] = useState(mockBankAccounts[0]?.id || '');
  const [transferAmount, setTransferAmount] = useState('10000');

  const visibleAccounts = useMemo(() => {
    if (tab === 'cash') return accounts.filter(a => a.type === 'Cash');
    if (tab === 'bank') return accounts.filter(a => a.type === 'Bank');
    if (tab === 'upi') return accounts.filter(a => a.type === 'UPI Wallet');
    return accounts;
  }, [accounts, tab]);

  const totalBalance = accounts.reduce((s, a) => s + a.balance, 0);
  const bankBalance = accounts.filter(a => a.type === 'Bank').reduce((s, a) => s + a.balance, 0);
  const cashBalance = accounts.filter(a => a.type === 'Cash').reduce((s, a) => s + a.balance, 0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const next: BankAccount = {
      id: `bank-${Date.now()}`,
      name: name.trim(),
      accountNumber: accountNumber.trim() || 'XXXX 0000',
      type,
      balance: Number(balance) || 0,
      lastUpdated: 'Just now',
      status: 'active',
    };
    setAccounts(prev => [next, ...prev]);
    setShowAdd(false);
    setName(''); setAccountNumber('');
    showToast(`Account "${next.name}" added`, 'success');
  };

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(transferAmount) || 0;
    if (amt <= 0 || fromId === toId) {
      showToast('Choose two different accounts and a valid amount', 'error');
      return;
    }
    const fromAcc = accounts.find(a => a.id === fromId);
    const toAcc = accounts.find(a => a.id === toId);
    if (!fromAcc || !toAcc) return;

    setAccounts(prev =>
      prev.map(a =>
        a.id === fromId
          ? { ...a, balance: Math.max(0, a.balance - amt), lastUpdated: 'Just now' }
          : a.id === toId
          ? { ...a, balance: a.balance + amt, lastUpdated: 'Just now' }
          : a
      )
    );
    setTransfers(prev => [
      { id: `tr-${Date.now()}`, from: fromAcc.name, to: toAcc.name, amount: amt, date: new Date().toISOString().slice(0, 10), reference: `TRF-${Math.floor(100000 + Math.random() * 900000)}`, reconciled: false },
      ...prev,
    ]);
    setShowTransfer(false);
    showToast(`Transferred ₹${amt.toLocaleString('en-IN')} to ${toAcc.name}`, 'success');
  };

  const columns: Column<BankAccount>[] = [
    { key: 'name', header: 'Account Name', sortable: true, render: a => (<div><p className="font-bold text-slate-900">{a.name}</p><p className="text-[11px] font-mono text-slate-400">{a.accountNumber}{a.ifsc ? ` · ${a.ifsc}` : ''}</p></div>) },
    { key: 'type', header: 'Type', render: a => <StatusBadge status={a.type === 'Bank' ? 'growth' : a.type === 'Cash' ? 'active' : 'starter'} label={a.type} size="sm" withDot={false} /> },
    { key: 'balance', header: 'Current Balance', align: 'right', sortable: true, render: a => <span className="font-bold text-slate-900">₹{a.balance.toLocaleString('en-IN')}</span> },
    { key: 'lastUpdated', header: 'Last Updated', render: a => <span className="text-slate-500">{a.lastUpdated}</span> },
    { key: 'status', header: 'Status', render: a => <StatusBadge status={a.status} size="sm" /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Banking & Cash"
        subtitle="Cash accounts, bank accounts, UPI wallets, transfers, and reconciliation."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Banking & Cash' }]}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" leftIcon={ArrowLeftRight} onClick={() => setShowTransfer(true)}>Transfer Funds</Button>
            <Button leftIcon={Plus} onClick={() => setShowAdd(true)}>Add Account</Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Total Liquidity" value={`₹${totalBalance.toLocaleString('en-IN')}`} icon={Wallet} iconColor="text-primary-600" iconBg="bg-primary-50 border-primary-100" />
        <StatCard title="Bank Balances" value={`₹${bankBalance.toLocaleString('en-IN')}`} icon={Landmark} iconColor="text-indigo-600" iconBg="bg-indigo-50 border-indigo-100" />
        <StatCard title="Cash in Hand" value={`₹${cashBalance.toLocaleString('en-IN')}`} icon={Wallet} iconColor="text-emerald-600" iconBg="bg-emerald-50 border-emerald-100" />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin border-b border-slate-200 pb-2">
        {[
          { id: 'all', label: 'All Accounts' },
          { id: 'cash', label: 'Cash Accounts' },
          { id: 'bank', label: 'Bank Accounts' },
          { id: 'upi', label: 'UPI Accounts' },
          { id: 'transfers', label: `Account Transfers (${transfers.length})` },
          { id: 'reconciliation', label: 'Reconciliation' },
        ].map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as BankTab)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
              tab === t.id ? 'bg-primary-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {(tab === 'all' || tab === 'cash' || tab === 'bank' || tab === 'upi') && (
        <DataTable data={visibleAccounts} columns={columns} keyExtractor={a => a.id} pageSize={8} />
      )}

      {(tab === 'transfers' || tab === 'reconciliation') && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="table-base text-xs">
            <thead>
              <tr>
                <th>Reference</th>
                <th>From</th>
                <th>To</th>
                <th>Date</th>
                <th className="text-right">Amount</th>
                <th>Reconciled</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {transfers.map(tr => (
                <tr key={tr.id}>
                  <td className="font-mono font-bold text-slate-900">{tr.reference}</td>
                  <td>{tr.from}</td>
                  <td>{tr.to}</td>
                  <td className="font-mono">{tr.date}</td>
                  <td className="text-right font-bold">₹{tr.amount.toLocaleString('en-IN')}</td>
                  <td><StatusBadge status={tr.reconciled ? 'active' : 'pending'} label={tr.reconciled ? 'Matched' : 'Pending'} size="sm" /></td>
                  <td className="text-right">
                    {!tr.reconciled ? (
                      <Button size="sm" variant="secondary" leftIcon={CheckCircle2} onClick={() => {
                        setTransfers(prev => prev.map(item => (item.id === tr.id ? { ...item, reconciled: true } : item)));
                        showToast(`Transaction ${tr.reference} reconciled`, 'success');
                      }}>
                        Reconcile
                      </Button>
                    ) : (
                      <span className="text-emerald-600 font-semibold">Done</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="Add Account" footer={<><Button variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button><Button type="submit" form="add-bank-modal">Save Account</Button></>}>
        <form id="add-bank-modal" onSubmit={handleAdd} className="space-y-4">
          <Input label="Account Name" required value={name} onChange={e => setName(e.target.value)} />
          <Select label="Type" value={type} onChange={e => setType(e.target.value as BankAccount['type'])} options={[{ label: 'Bank', value: 'Bank' }, { label: 'Cash', value: 'Cash' }, { label: 'UPI Wallet', value: 'UPI Wallet' }]} />
          <Input label="Account Number / UPI ID" value={accountNumber} onChange={e => setAccountNumber(e.target.value)} />
          <Input label="Opening Balance (₹)" type="number" value={balance} onChange={e => setBalance(e.target.value)} />
        </form>
      </Modal>

      <Modal isOpen={showTransfer} onClose={() => setShowTransfer(false)} title="Transfer Funds" footer={<><Button variant="secondary" onClick={() => setShowTransfer(false)}>Cancel</Button><Button type="submit" form="transfer-form">Confirm Transfer</Button></>}>
        <form id="transfer-form" onSubmit={handleTransfer} className="space-y-4">
          <Select label="From Account" value={fromId} onChange={e => setFromId(e.target.value)} options={accounts.map(a => ({ label: `${a.name} (₹${a.balance.toLocaleString('en-IN')})`, value: a.id }))} />
          <Select label="To Account" value={toId} onChange={e => setToId(e.target.value)} options={accounts.map(a => ({ label: `${a.name} (₹${a.balance.toLocaleString('en-IN')})`, value: a.id }))} />
          <Input label="Amount (₹)" type="number" required min="1" value={transferAmount} onChange={e => setTransferAmount(e.target.value)} />
        </form>
      </Modal>
    </div>
  );
};

export default BankingPage;
