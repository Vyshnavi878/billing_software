import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck, KeyRound, Mail, Phone, Save, Upload, X, Laptop, Smartphone, LogOut,
} from 'lucide-react';
import { PageHeader, Button, Input, StatusBadge, ConfirmationModal } from '../../components/ui';
import { useApp } from '../../context/AppContext';

export const AdminProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('Aarav Mehta');
  const [email, setEmail] = useState('admin@billflow.in');
  const [phone, setPhone] = useState('+91 98201 11220');
  const [photo, setPhoto] = useState('');
  const [saving, setSaving] = useState(false);
  const [showRevokeModal, setShowRevokeModal] = useState(false);
  const [sessions, setSessions] = useState([
    { id: 'as-1', device: 'MacBook Pro — Chrome', location: 'Mumbai, IN', lastActive: 'Active now', current: true, mobile: false },
    { id: 'as-2', device: 'iPhone 15 — Safari', location: 'Mumbai, IN', lastActive: '1 hour ago', current: false, mobile: true },
  ]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      showToast('Admin profile updated successfully', 'success');
    }, 450);
  };

  const otherCount = sessions.filter(s => !s.current).length;

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="My Profile"
        subtitle="Manage your Super Admin personal details, photo, security, and active sessions."
        breadcrumbs={[
          { label: 'Admin', to: '/admin/dashboard' },
          { label: 'My Profile' },
        ]}
      />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-700 text-white font-black text-2xl flex items-center justify-center shadow-lg overflow-hidden shrink-0">
          {photo ? <img src={photo} alt="Admin avatar" className="w-full h-full object-cover" /> : 'AM'}
        </div>
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-lg font-bold text-slate-900">{name}</h2>
            <StatusBadge status="enterprise" label="Super Admin" size="sm" />
            <StatusBadge status="active" label="MFA Enabled" size="sm" />
          </div>
          <p className="text-xs text-slate-500">Platform Operations · Last sign-in: Today, 11:42 AM</p>
          <div className="flex items-center gap-2 pt-1">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => {
              const file = e.target.files?.[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = () => setPhoto(String(reader.result || ''));
              reader.readAsDataURL(file);
            }} />
            <Button size="sm" variant="secondary" leftIcon={Upload} onClick={() => fileRef.current?.click()}>
              {photo ? 'Change Photo' : 'Upload Photo'}
            </Button>
            {photo && <Button size="sm" variant="ghost" leftIcon={X} onClick={() => setPhoto('')}>Remove</Button>}
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
        <h3 className="text-sm font-bold text-slate-900">Account Information</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Full Name" value={name} onChange={e => setName(e.target.value)} required />
          <Input label="Email Address" type="email" leftIcon={Mail} value={email} onChange={e => setEmail(e.target.value)} required />
          <Input label="Mobile Number" type="tel" leftIcon={Phone} value={phone} onChange={e => setPhone(e.target.value)} />
          <Input label="Role" value="Platform Super Administrator" disabled />
        </div>
        <div className="flex justify-end pt-2 border-t border-slate-100">
          <Button type="submit" leftIcon={Save} isLoading={saving} loadingText="Saving...">
            Save Changes
          </Button>
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          <h3 className="text-sm font-bold text-slate-900">Security &amp; Authentication</h3>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-100">
          <div>
            <p className="text-xs font-bold text-slate-900">Password</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Use a strong unique password for your Super Admin account.</p>
          </div>
          <Button size="sm" variant="secondary" leftIcon={KeyRound} onClick={() => navigate('/change-password')}>
            Change Password
          </Button>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-100">
          <div>
            <p className="text-xs font-bold text-slate-900">Two-Factor Authentication (MFA)</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Authenticator app verification is enforced on all admin logins.</p>
          </div>
          <StatusBadge status="active" label="Enforced" size="sm" />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Active Sessions</h3>
            <p className="text-xs text-slate-500 mt-0.5">Signed-in admin devices.</p>
          </div>
          {otherCount > 0 && (
            <Button size="sm" variant="danger-outline" leftIcon={LogOut} onClick={() => setShowRevokeModal(true)}>
              Logout from Other Devices
            </Button>
          )}
        </div>
        <div className="divide-y divide-slate-100">
          {sessions.map(s => (
            <div key={s.id} className="py-3 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                  {s.mobile ? <Smartphone className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                </div>
                <div>
                  <p className="font-bold text-slate-900 flex items-center gap-2">
                    {s.device}
                    {s.current && <StatusBadge status="active" label="Current" size="sm" />}
                  </p>
                  <p className="text-[11px] text-slate-500">{s.location}</p>
                </div>
              </div>
              <span className="text-[11px] text-slate-400">{s.lastActive}</span>
            </div>
          ))}
        </div>
      </div>

      <ConfirmationModal
        isOpen={showRevokeModal}
        onClose={() => setShowRevokeModal(false)}
        onConfirm={() => {
          setSessions(prev => prev.filter(s => s.current));
          setShowRevokeModal(false);
          showToast('Logged out from all other admin devices', 'success');
        }}
        title="Logout from other devices?"
        description="All other admin sessions will be terminated immediately."
        confirmText="Logout Others"
        variant="danger"
      />
    </div>
  );
};

export default AdminProfilePage;
