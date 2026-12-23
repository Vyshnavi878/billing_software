import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail, Phone, Save, KeyRound, Store, Upload, X,
  ShieldCheck, Laptop, Smartphone, LogOut,
} from 'lucide-react';
import {
  PageHeader, Button, Input, StatusBadge, ConfirmationModal,
} from '../components/ui';
import { useApp } from '../context/AppContext';

interface ActiveSession {
  id: string;
  device: string;
  browser: string;
  location: string;
  lastActive: string;
  current: boolean;
  icon: 'desktop' | 'mobile';
}

const initialSessions: ActiveSession[] = [
  { id: 's-1', device: 'Windows Desktop', browser: 'Chrome 131', location: 'Bengaluru, IN', lastActive: 'Active now', current: true, icon: 'desktop' },
  { id: 's-2', device: 'Counter Tablet', browser: 'Edge Mobile', location: 'Bengaluru, IN', lastActive: '2 hours ago', current: false, icon: 'mobile' },
  { id: 's-3', device: 'Android Phone', browser: 'BillFlow App', location: 'Mysuru, IN', lastActive: 'Yesterday, 07:45 PM', current: false, icon: 'mobile' },
];

export const OwnerProfilePage: React.FC = () => {
  const { owner, store, updateOwner, ownerSubscription, showToast } = useApp();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(owner.name);
  const [email, setEmail] = useState(owner.email);
  const [phone, setPhone] = useState(owner.phone);
  const [photo, setPhoto] = useState(owner.avatar || '');
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sessions, setSessions] = useState<ActiveSession[]>(initialSessions);
  const [showRevokeModal, setShowRevokeModal] = useState(false);

  const initials = name
    .split(' ')
    .map(n => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      updateOwner({ name, email, phone, avatar: photo || undefined });
      setSaving(false);
    }, 450);
  };

  const handleLogoutOtherDevices = () => {
    setSessions(prev => prev.filter(s => s.current));
    setShowRevokeModal(false);
    showToast('Signed out from all other devices', 'success');
  };

  const otherSessionCount = sessions.filter(s => !s.current).length;

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="My Profile"
        subtitle="Manage your profile photo, personal information, security settings, and active sessions."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'My Profile' }]}
      />

      {/* Profile Header & Photo Upload */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-indigo-600 text-white font-black text-2xl flex items-center justify-center shadow-lg overflow-hidden shrink-0">
          {photo ? (
            <img src={photo} alt="Profile" className="w-full h-full object-cover" />
          ) : (
            initials
          )}
        </div>
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-lg font-bold text-slate-900">{name}</h2>
            <StatusBadge status="growth" label={owner.role || 'Store Owner'} size="sm" withDot={false} />
            <StatusBadge status={ownerSubscription.state} size="sm" />
          </div>
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Store className="w-3.5 h-3.5" /> {store.name}
          </p>
          <div className="flex items-center gap-2 pt-1">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
            <Button size="sm" variant="secondary" leftIcon={Upload} onClick={() => fileRef.current?.click()}>
              {photo ? 'Change Photo' : 'Upload Photo'}
            </Button>
            {photo && (
              <Button size="sm" variant="ghost" leftIcon={X} onClick={() => setPhoto('')}>
                Remove
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Edit Profile Form */}
      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
        <h3 className="text-sm font-bold text-slate-900">Profile Information</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Full Name" value={name} onChange={e => setName(e.target.value)} required />
          <Input label="Email Address" type="email" leftIcon={Mail} value={email} onChange={e => setEmail(e.target.value)} required />
          <Input label="Mobile Number" type="tel" leftIcon={Phone} value={phone} onChange={e => setPhone(e.target.value)} />
          <Input label="Business Name" value={store.name} disabled />
        </div>
        <div className="flex justify-end pt-2 border-t border-slate-100">
          <Button type="submit" leftIcon={Save} isLoading={saving} loadingText="Saving...">
            Save Profile Changes
          </Button>
        </div>
      </form>

      {/* Security Settings */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-primary-600" />
          <h3 className="text-sm font-bold text-slate-900">Security Settings</h3>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-100">
          <div>
            <p className="text-xs font-bold text-slate-900">Account Password</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Update your password to keep your store account secure.</p>
          </div>
          <Button size="sm" variant="secondary" leftIcon={KeyRound} onClick={() => navigate('/change-password')}>
            Change Password
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-100">
          <div>
            <p className="text-xs font-bold text-slate-900">Two-Factor Authentication (2FA)</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Require an authenticator code when signing in from a new device.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={mfaEnabled}
            onClick={() => {
              setMfaEnabled(prev => !prev);
              showToast(`Two-factor authentication ${!mfaEnabled ? 'enabled' : 'disabled'} (mock)`, 'info');
            }}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              mfaEnabled ? 'bg-primary-600' : 'bg-slate-300'
            }`}
          >
            <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${mfaEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>
      </div>

      {/* Active Sessions */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Active Sessions</h3>
            <p className="text-xs text-slate-500 mt-0.5">Devices currently signed in to your BillFlow Pro account.</p>
          </div>
          {otherSessionCount > 0 && (
            <Button size="sm" variant="danger-outline" leftIcon={LogOut} onClick={() => setShowRevokeModal(true)}>
              Logout from Other Devices
            </Button>
          )}
        </div>

        <div className="divide-y divide-slate-100">
          {sessions.map(s => (
            <div key={s.id} className="py-3 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                  {s.icon === 'desktop' ? <Laptop className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 flex items-center gap-2">
                    {s.device}
                    {s.current && <StatusBadge status="active" label="Current" size="sm" />}
                  </p>
                  <p className="text-[11px] text-slate-500">{s.browser} · {s.location}</p>
                </div>
              </div>
              <span className="text-[11px] text-slate-400 shrink-0">{s.lastActive}</span>
            </div>
          ))}
        </div>
      </div>

      <ConfirmationModal
        isOpen={showRevokeModal}
        onClose={() => setShowRevokeModal(false)}
        onConfirm={handleLogoutOtherDevices}
        title="Logout from other devices?"
        description={`This will immediately end ${otherSessionCount} other active session${otherSessionCount > 1 ? 's' : ''}. Your current session will remain signed in.`}
        confirmText="Logout Others"
        variant="danger"
      />
    </div>
  );
};

export default OwnerProfilePage;
