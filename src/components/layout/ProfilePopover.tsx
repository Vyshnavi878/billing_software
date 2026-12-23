import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown, Building2, Phone, Mail, MapPin, ShieldCheck,
  User, Store, LogOut,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { UserRole } from '../../types';
import LogoutConfirmationModal from './LogoutConfirmationModal';

export interface ProfilePopoverProps {
  role?: UserRole;
}

export const ProfilePopover: React.FC<ProfilePopoverProps> = ({ role }) => {
  const { owner, store, adminLogout, logout } = useApp();
  const [open, setOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const activeRole: UserRole =
    role ||
    (location.pathname.startsWith('/admin')
      ? 'platform_admin'
      : 'business_owner');

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const getUserDetails = () => {
    if (activeRole === 'platform_admin') {
      return {
        name: 'Super Admin',
        email: 'superadmin@billflow.in',
        role: 'Super Admin',
        initials: 'SA',
        bg: 'from-purple-600 to-indigo-700',
        badge: 'bg-purple-50 text-purple-700',
        icon: ShieldCheck,
      };
    }
    return {
      name: owner.name,
      email: owner.email,
      phone: owner.phone,
      role: owner.role || 'Store Owner',
      initials: owner.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase(),
      bg: 'from-primary-500 to-indigo-600',
      badge: 'bg-primary-50 text-primary-700',
      icon: Store,
    };
  };

  const user = getUserDetails();
  const RoleIcon = user.icon;

  return (
    <div className="relative shrink-0" ref={popoverRef}>
      {/* Profile Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        className="flex items-center gap-1.5 p-1 sm:p-1.5 rounded-xl hover:bg-slate-100 active:bg-slate-200/70 transition-all duration-200 group cursor-pointer"
        aria-label="Account information"
        aria-expanded={open}
      >
        <div className="relative shrink-0">
          <div
            className={`w-8 h-8 rounded-full bg-gradient-to-br ${user.bg} flex items-center justify-center text-white font-bold text-xs shadow-xs ring-2 ring-slate-100 group-hover:ring-slate-200 transition-all`}
          >
            {user.initials}
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white" />
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-500 group-hover:text-slate-800 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Popover Card - Minimal account & business info only */}
      {open && (
        <div
          className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 p-4 z-50 animate-scale-in"
          role="dialog"
          aria-label="User profile information"
        >
          {/* User Info Header */}
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div
              className={`w-11 h-11 rounded-xl bg-gradient-to-br ${user.bg} flex items-center justify-center text-white font-bold text-sm shadow-md shrink-0`}
            >
              {user.initials}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-sm font-bold text-slate-900 truncate leading-snug">
                {user.name}
              </h4>
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md mt-0.5 ${user.badge}`}
              >
                <RoleIcon className="w-3 h-3" />
                {user.role}
              </span>
            </div>
          </div>

          {/* Context details */}
          <div className="pt-3 space-y-2.5">
            {activeRole === 'business_owner' && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-start gap-2.5">
                  <Building2 className="w-4 h-4 text-primary-600 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 truncate">{store.name}</p>
                    {store.tagline && (
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">{store.tagline}</p>
                    )}
                    {store.gstin && (
                      <p className="text-[10px] font-mono font-medium text-slate-600 mt-1">
                        GSTIN: <span className="text-slate-800">{store.gstin}</span>
                      </p>
                    )}
                    {store.city && store.state && (
                      <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-1">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{store.city}, {store.state}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Direct Contact info */}
            <div className="px-1 space-y-1.5 pt-1">
              {user.email && (
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{user.email}</span>
                </div>
              )}
              {'phone' in user && user.phone && (
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-mono">{user.phone}</span>
                </div>
              )}
            </div>
            {/* Quick actions: My Profile & Logout */}
            <div className="pt-2.5 mt-2 border-t border-slate-100 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate(activeRole === 'platform_admin' ? '/admin/profile' : '/profile');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <User className="w-4 h-4 text-slate-500" aria-hidden="true" />
                <span>My Profile</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setShowLogoutConfirm(true);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-rose-500" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <LogoutConfirmationModal
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={() => {
          setShowLogoutConfirm(false);
          if (activeRole === 'platform_admin') {
            adminLogout();
          } else {
            logout();
          }
          navigate('/login', { replace: true });
        }}
      />
    </div>
  );
};

export default ProfilePopover;
