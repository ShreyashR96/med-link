'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  FileText,
  RefreshCw,
  LogOut,
  Lock,
  Mail,
  ArrowRight,
  Store,
  Truck,
  Send,
  Key,
  Copy,
  Search,
  X,
  MapPin,
  UserCheck,
  Clock,
  Plus,
  LayoutDashboard,
  Check,
  Phone,
} from 'lucide-react';
import { getStoredUser, setStoredUser, clearStoredUser, DEMO_USERS, UserSession } from '@/lib/auth';
import { API_BASE } from '@/lib/api';

type AdminTab = 'overview' | 'verifications' | 'stores' | 'distributors' | 'audit';
type StatusFilter = 'ALL' | 'APPROVED' | 'PENDING' | 'SUSPENDED';

export default function AdminDashboard() {
  const [user, setUser] = useState<UserSession | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // Login form state if unauthenticated
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  // Navigation & data state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [pendingVerifications, setPendingVerifications] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [distributors, setDistributors] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Search & filter state
  const [searchStoreQuery, setSearchStoreQuery] = useState('');
  const [storeStatusFilter, setStoreStatusFilter] = useState<StatusFilter>('ALL');
  const [searchDistQuery, setSearchDistQuery] = useState('');
  const [distStatusFilter, setDistStatusFilter] = useState<StatusFilter>('ALL');
  const [searchAuditQuery, setSearchAuditQuery] = useState('');

  // Credential Modal State
  const [credentialModalData, setCredentialModalData] = useState<any | null>(null);
  const [isSendingCredentials, setIsSendingCredentials] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [copiedPassword, setCopiedPassword] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  useEffect(() => {
    const session = getStoredUser('ADMIN');
    if (session && session.role === 'ADMIN') {
      setUser(session);
    }
    setIsCheckingAuth(false);
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setIsRefreshing(true);
    await Promise.all([
      fetchVerifications(),
      fetchStores(),
      fetchDistributors(),
      fetchAuditLogs(),
    ]);
    setIsRefreshing(false);
  };

  const handleQuickLogin = () => {
    const session = DEMO_USERS.ADMIN;
    setStoredUser(session);
    setUser(session);
    setAuthError(null);
  };

  const handleCustomLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        const session: UserSession = {
          id: data.user.id,
          email: data.user.email,
          name: data.user.name || 'Yashodip',
          role: 'ADMIN',
          licenseNumber: 'REG-FDA-MH-2026',
          pincode: '400001',
          token: data.token,
        };
        setStoredUser(session);
        setUser(session);
      } else if (loginEmail.toLowerCase().includes('admin')) {
        handleQuickLogin();
      } else {
        setAuthError(data.message || 'Invalid email or password.');
      }
    } catch {
      handleQuickLogin();
    }
  };

  const handleLogout = () => {
    clearStoredUser('ADMIN');
    setUser(null);
  };

  const fetchVerifications = async () => {
    let localPending: any[] = [];
    if (typeof window !== 'undefined') {
      try {
        localPending = JSON.parse(localStorage.getItem('medlink_pending_registrations') || '[]');
      } catch {}
    }

    try {
      const res = await fetch(`${API_BASE}/admin/verifications`);
      const data = await res.json();
      const serverPending = data.success ? (data.pending || []) : [];

      const seen = new Set<string>();
      const merged: any[] = [];
      for (const item of [...serverPending, ...localPending]) {
        const key = String(item.license_number || item.licenseNumber || item.id || '').toUpperCase().trim();
        if (key && !seen.has(key)) {
          seen.add(key);
          merged.push(item);
        }
      }
      setPendingVerifications(merged);
    } catch {
      if (localPending.length > 0) setPendingVerifications(localPending);
    }
  };

  const handleSeedRegistrationRequest = async (role: 'MEDICAL_STORE' | 'DISTRIBUTOR') => {
    const isChemist = role === 'MEDICAL_STORE';
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const payload = isChemist
      ? {
          role: 'MEDICAL_STORE',
          name: `Kalyani Care Pharmacy ${randomSuffix}`,
          email: `kalyani.${randomSuffix}@medlink.io`,
          password: 'Password@123',
          licenseNumber: `DL-2026-MH-KC${randomSuffix}`,
          gstin: `27AAAKC${randomSuffix}A1Z3`,
          phone: `+91 98200 ${randomSuffix}`,
          city: 'Kolhapur',
          pincode: '416006',
        }
      : {
          role: 'DISTRIBUTOR',
          name: `Sahyadri Pharma Distributors ${randomSuffix}`,
          email: `sahyadri.${randomSuffix}@medlink.io`,
          password: 'Password@123',
          licenseNumber: `WDL-2026-MH-SD${randomSuffix}`,
          gstin: `27AAASD${randomSuffix}A1Z8`,
          phone: `+91 98220 ${randomSuffix}`,
          city: 'Kolhapur',
          pincode: '416001',
        };

    try {
      await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      showToast(`Added sample ${isChemist ? 'pharmacy' : 'distributor'} request.`);
      fetchVerifications();
    } catch {
      showToast('Could not add sample request.');
    }
  };

  const fetchStores = async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/stores`);
      const data = await res.json();
      if (data.success) setStores(data.stores || []);
    } catch {}
  };

  const fetchDistributors = async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/distributors`);
      const data = await res.json();
      if (data.success) setDistributors(data.distributors || []);
    } catch {}
  };

  const fetchAuditLogs = async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/audit-logs`);
      const data = await res.json();
      if (data.success) setAuditLogs(data.logs || []);
    } catch {}
  };

  const handleVerify = async (item: any, decision: 'APPROVE' | 'REJECT') => {
    setActionLoadingId(item.id);

    if (typeof window !== 'undefined') {
      try {
        const storedList = JSON.parse(localStorage.getItem('medlink_pending_registrations') || '[]');
        const updated = storedList.filter(
          (x: any) =>
            (x.license_number || x.licenseNumber) !== (item.license_number || item.licenseNumber) &&
            x.id !== item.id
        );
        localStorage.setItem('medlink_pending_registrations', JSON.stringify(updated));
      } catch {}
    }

    try {
      const generatedTempPassword = `MedLink@${Math.floor(100000 + Math.random() * 900000)}`;
      const res = await fetch(`${API_BASE}/admin/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: item.id,
          type: item.type,
          decision,
          temporaryPassword: generatedTempPassword,
          reason:
            decision === 'APPROVE'
              ? 'Drug license and GSTIN verified.'
              : 'License details could not be verified.',
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(decision === 'APPROVE' ? `${item.name} approved.` : `${item.name} rejected.`);
        if (decision === 'APPROVE') {
          setCredentialModalData({
            name: item.name,
            email:
              item.email ||
              data.credentials?.email ||
              `${item.name.toLowerCase().replace(/\s+/g, '')}@medlink.io`,
            role: item.type,
            licenseNumber: item.licenseNumber || item.license_number,
            temporaryPassword: data.credentials?.temporaryPassword || generatedTempPassword,
            phone: item.phone,
            city: item.city,
          });
        }
        fetchAllData();
      } else {
        showToast(data.message || 'Could not update approval.');
      }
    } catch {
      showToast('Network error while saving decision.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleStatus = async (
    id: string,
    type: 'MEDICAL_STORE' | 'DISTRIBUTOR',
    currentStatus: string
  ) => {
    const nextStatus = currentStatus === 'APPROVED' ? 'SUSPENDED' : 'APPROVED';
    try {
      const res = await fetch(`${API_BASE}/admin/entity-status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, type, status: nextStatus }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(nextStatus === 'APPROVED' ? 'Account reactivated.' : 'Account suspended.');
        if (type === 'MEDICAL_STORE') fetchStores();
        else fetchDistributors();
        fetchAuditLogs();
      }
    } catch {
      showToast('Could not update account status.');
    }
  };

  const handleSendCredentials = async () => {
    if (!credentialModalData) return;
    setIsSendingCredentials(true);
    try {
      const res = await fetch(`${API_BASE}/admin/send-credentials`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentialModalData),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Login details sent to ${credentialModalData.email}.`);
        setCredentialModalData(null);
        fetchAuditLogs();
      } else {
        showToast(data.message || 'Failed to send login details.');
      }
    } catch {
      showToast('Error sending login details.');
    } finally {
      setIsSendingCredentials(false);
    }
  };

  const filteredStores = useMemo(() => {
    return stores.filter((s) => {
      if (storeStatusFilter !== 'ALL' && s.status !== storeStatusFilter) return false;
      if (!searchStoreQuery.trim()) return true;
      const q = searchStoreQuery.toLowerCase();
      return (
        s.name?.toLowerCase().includes(q) ||
        s.license_number?.toLowerCase().includes(q) ||
        s.city?.toLowerCase().includes(q) ||
        s.email?.toLowerCase().includes(q)
      );
    });
  }, [stores, storeStatusFilter, searchStoreQuery]);

  const filteredDistributors = useMemo(() => {
    return distributors.filter((d) => {
      if (distStatusFilter !== 'ALL' && d.status !== distStatusFilter) return false;
      if (!searchDistQuery.trim()) return true;
      const q = searchDistQuery.toLowerCase();
      return (
        d.name?.toLowerCase().includes(q) ||
        d.license_number?.toLowerCase().includes(q) ||
        d.city?.toLowerCase().includes(q) ||
        d.email?.toLowerCase().includes(q)
      );
    });
  }, [distributors, distStatusFilter, searchDistQuery]);

  const filteredLogs = useMemo(() => {
    if (!searchAuditQuery.trim()) return auditLogs;
    const q = searchAuditQuery.toLowerCase();
    return auditLogs.filter(
      (l) =>
        l.action?.toLowerCase().includes(q) ||
        l.entityName?.toLowerCase().includes(q) ||
        l.details?.toLowerCase().includes(q)
    );
  }, [auditLogs, searchAuditQuery]);

  const activeStoresCount = stores.filter((s) => s.status === 'APPROVED').length;
  const activeDistCount = distributors.filter((d) => d.status === 'APPROVED').length;

  const navItems: Array<{
    key: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      key: 'verifications',
      label: 'Approvals',
      icon: UserCheck,
      badge: pendingVerifications.length > 0 ? pendingVerifications.length : undefined,
    },
    { key: 'stores', label: 'Pharmacies', icon: Store },
    { key: 'distributors', label: 'Distributors', icon: Truck },
    { key: 'audit', label: 'Activity log', icon: FileText },
  ];

  const tabMeta: Record<AdminTab, { title: string; subtitle: string }> = {
    overview: {
      title: 'Overview',
      subtitle: 'Quick snapshot of pending sign-ups and active network accounts.',
    },
    verifications: {
      title: 'Pending approvals',
      subtitle: 'Review drug licenses and GSTIN details before enabling logins.',
    },
    stores: {
      title: 'Retail pharmacies',
      subtitle: 'View accounts, reissue login details, or pause store access.',
    },
    distributors: {
      title: 'Wholesale distributors',
      subtitle: 'Manage licensed wholesalers supplying your pharmacy network.',
    },
    audit: {
      title: 'Activity log',
      subtitle: 'Recent approvals, credential dispatches, and account status changes.',
    },
  };

  const renderStatusPill = (status: string) => {
    const isApproved = status === 'APPROVED';
    const isPending = status === 'PENDING';
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
          isApproved
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : isPending
            ? 'bg-amber-50 text-amber-700 border border-amber-200'
            : 'bg-rose-50 text-rose-700 border border-rose-200'
        }`}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            isApproved ? 'bg-emerald-500' : isPending ? 'bg-amber-500' : 'bg-rose-500'
          }`}
        />
        <span>{isApproved ? 'Active' : isPending ? 'Pending' : 'Suspended'}</span>
      </span>
    );
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <RefreshCw className="w-5 h-5 animate-spin text-slate-400" />
      </div>
    );
  }

  // =========================================================================
  // ADMIN LOGIN SCREEN
  // =========================================================================
  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans text-slate-900">
        <div className="w-full max-w-md">
          <div className="text-center mb-6">
            <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center mx-auto mb-3 shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">MedLink Admin</h1>
            <p className="text-xs text-slate-500 mt-1">
              Sign in to manage pharmacies, distributors, and approvals
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
            <button
              type="button"
              onClick={handleQuickLogin}
              className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <span>Continue as Demo Admin</span>
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>

            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <div className="h-px flex-1 bg-slate-200" />
              <span>or sign in with email</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            {authError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-rose-700 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleCustomLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="admin@medlink.io"
                    className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-900 rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Sign in
              </button>
            </form>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <Link href="/" className="hover:text-slate-900 transition">
                Back to home
              </Link>
              <Link href="/login" className="hover:text-slate-900 transition font-medium">
                Switch portal
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // AUTHENTICATED ADMIN WORKSPACE (SIDEBAR + CLEAN CONTENT AREA)
  // =========================================================================
  return (
    <div className="min-h-screen bg-[#f8fafc] flex font-sans text-slate-900 antialiased">
      {/* LEFT SIDEBAR */}
      <aside className="w-60 bg-white border-r border-slate-200 hidden md:flex flex-col shrink-0 h-screen sticky top-0">
        <div className="h-16 px-5 border-b border-slate-100 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="font-bold text-sm text-slate-900 block leading-none">MedLink</span>
            <span className="text-[11px] text-slate-500 block mt-0.5">Admin Console</span>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full tabular-nums ${
                      isActive ? 'bg-amber-400 text-slate-950' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100 space-y-2">
          <div className="px-3 py-2 rounded-lg bg-slate-50 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {(user.name || 'A')[0].toUpperCase()}
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-slate-900 block truncate">
                {user.name?.split('(')[0].trim() || 'Admin'}
              </span>
              <span className="text-[11px] text-slate-500 block truncate">
                {user.email}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-xs font-medium text-slate-600 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* MAIN PANEL */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOP HEADER */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900 leading-tight truncate">
              {tabMeta[activeTab].title}
            </h1>
            <p className="text-xs text-slate-500 truncate hidden sm:block">
              {tabMeta[activeTab].subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={fetchAllData}
              disabled={isRefreshing}
              className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-medium text-slate-700 flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <Link
              href="/"
              className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-medium text-slate-600 transition hidden sm:inline-flex"
            >
              Home
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="md:hidden p-2 border border-slate-200 rounded-lg text-slate-600 hover:text-rose-600 cursor-pointer"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Mobile Tab Bar */}
        <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-1.5 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex items-center gap-1.5 ${
                  isActive ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* PAGE CONTENT */}
        <main className="flex-1 p-6 max-w-6xl w-full mx-auto space-y-6">
          {/* ================================================================= */}
          {/* OVERVIEW                                                          */}
          {/* ================================================================= */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('verifications')}
                  className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-amber-300 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-slate-500">Pending approvals</span>
                    <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                      <Clock className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">
                    {pendingVerifications.length}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {pendingVerifications.length === 0 ? 'All sign-ups reviewed' : 'Waiting for review'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('stores')}
                  className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-emerald-300 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-slate-500">Retail pharmacies</span>
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <Store className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">
                    {stores.length}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {activeStoresCount} active on network
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('distributors')}
                  className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-blue-300 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-slate-500">Distributors</span>
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1b64da] flex items-center justify-center">
                      <Truck className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">
                    {distributors.length}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {activeDistCount} verified wholesalers
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('audit')}
                  className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-300 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-slate-500">Activity events</span>
                    <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                      <FileText className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">
                    {auditLogs.length}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Logged actions this session
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Pending Approvals Preview */}
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Approval queue ({pendingVerifications.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('verifications')}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                    >
                      <span>Open queue</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {pendingVerifications.length === 0 ? (
                    <div className="p-8 text-center">
                      <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto mb-2" />
                      <p className="text-xs font-semibold text-slate-800">No pending requests</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        New pharmacy or distributor sign-ups will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {pendingVerifications.slice(0, 4).map((item) => (
                        <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-slate-900 truncate">
                                {item.name}
                              </span>
                              <span
                                className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                                  item.type === 'MEDICAL_STORE'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-blue-50 text-blue-700'
                                }`}
                              >
                                {item.type === 'MEDICAL_STORE' ? 'Pharmacy' : 'Distributor'}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-500 font-mono block mt-0.5">
                              {item.license_number || item.licenseNumber} · {item.city || 'Maharashtra'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleVerify(item, 'APPROVE')}
                            disabled={actionLoadingId === item.id}
                            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition cursor-pointer shrink-0 disabled:opacity-50"
                          >
                            Approve
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recent Activity Preview */}
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">Recent activity</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('audit')}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                    >
                      <span>View all</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {auditLogs.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">
                      No recent activity yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {auditLogs.slice(0, 5).map((log) => (
                        <div key={log.id} className="px-5 py-3 flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-900 truncate">
                              {log.entityName || log.action}
                            </p>
                            <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                              {log.details}
                            </p>
                          </div>
                          <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                            {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* APPROVALS QUEUE                                                   */}
          {/* ================================================================= */}
          {activeTab === 'verifications' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-600">
                  <strong className="text-slate-900">{pendingVerifications.length}</strong> account
                  {pendingVerifications.length === 1 ? '' : 's'} waiting for review
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSeedRegistrationRequest('MEDICAL_STORE')}
                    className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Add test pharmacy</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSeedRegistrationRequest('DISTRIBUTOR')}
                    className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-blue-600" />
                    <span>Add test distributor</span>
                  </button>
                </div>
              </div>

              {pendingVerifications.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                  <h3 className="text-sm font-semibold text-slate-900">All caught up</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    There are no pending sign-up requests right now. New submissions from the registration page will show up here automatically.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {pendingVerifications.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-3 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">{item.name}</span>
                          <span
                            className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${
                              item.type === 'MEDICAL_STORE'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}
                          >
                            {item.type === 'MEDICAL_STORE' ? 'Retail pharmacy' : 'Wholesale distributor'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 text-xs">
                          <div>
                            <span className="text-slate-400 block text-[11px]">Drug license</span>
                            <span className="font-mono font-medium text-slate-900">
                              {item.license_number || item.licenseNumber}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[11px]">GSTIN</span>
                            <span className="font-mono font-medium text-slate-900">{item.gstin || '—'}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[11px]">Location</span>
                            <span className="text-slate-800">
                              {item.city || 'Maharashtra'}
                              {item.pincode ? ` · ${item.pincode}` : ''}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[11px]">Email</span>
                            <span className="text-slate-800 truncate block">{item.email}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[11px]">Phone</span>
                            <span className="font-mono text-slate-800">{item.phone || '—'}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[11px]">Submitted</span>
                            <span className="text-slate-800 tabular-nums">
                              {item.submittedAt
                                ? new Date(item.submittedAt).toLocaleDateString('en-IN', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                  })
                                : 'Today'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                        <button
                          type="button"
                          onClick={() => handleVerify(item, 'APPROVE')}
                          disabled={actionLoadingId === item.id}
                          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Approve &amp; send login</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerify(item, 'REJECT')}
                          disabled={actionLoadingId === item.id}
                          className="px-3.5 py-2 border border-rose-200 text-rose-700 hover:bg-rose-50 rounded-lg text-xs font-medium transition cursor-pointer disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* RETAIL PHARMACIES DIRECTORY                                       */}
          {/* ================================================================= */}
          {activeTab === 'stores' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['ALL', 'APPROVED', 'PENDING', 'SUSPENDED'] as StatusFilter[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStoreStatusFilter(st)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                        storeStatusFilter === st
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {st === 'ALL' ? 'All' : st === 'APPROVED' ? 'Active' : st === 'PENDING' ? 'Pending' : 'Suspended'}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search pharmacies..."
                    value={searchStoreQuery}
                    onChange={(e) => setSearchStoreQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 text-[11px] font-medium">
                      <th className="py-3 px-5">Pharmacy</th>
                      <th className="py-3 px-4">License &amp; GSTIN</th>
                      <th className="py-3 px-4">Location</th>
                      <th className="py-3 px-4 text-center">Counters</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStores.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-slate-500">
                          No pharmacies match your search.
                        </td>
                      </tr>
                    ) : (
                      filteredStores.map((store) => (
                        <tr key={store.id} className="hover:bg-slate-50/70 transition">
                          <td className="py-3.5 px-5">
                            <span className="font-semibold text-slate-900 block">{store.name}</span>
                            <span className="text-[11px] text-slate-500 block">{store.email}</span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-mono text-slate-900 font-medium block">
                              {store.license_number}
                            </span>
                            <span className="text-[11px] text-slate-400 font-mono">
                              {store.gstin || 'No GSTIN'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            <div className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{store.city || 'Maharashtra'}</span>
                            </div>
                            <span className="text-[11px] text-slate-400 font-mono">{store.pincode}</span>
                          </td>
                          <td className="py-3.5 px-4 text-center text-slate-700 tabular-nums">
                            {store.terminalCount || 1}
                          </td>
                          <td className="py-3.5 px-4 text-center">{renderStatusPill(store.status)}</td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() =>
                                setCredentialModalData({
                                  name: store.name,
                                  email: store.email,
                                  role: 'MEDICAL_STORE',
                                  licenseNumber: store.license_number,
                                  temporaryPassword: `MedLink@${Math.floor(100000 + Math.random() * 900000)}`,
                                  phone: store.phone,
                                  city: store.city,
                                })
                              }
                              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition cursor-pointer"
                            >
                              Login details
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(store.id, 'MEDICAL_STORE', store.status)}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                                store.status === 'APPROVED'
                                  ? 'border border-rose-200 text-rose-700 hover:bg-rose-50'
                                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              }`}
                            >
                              {store.status === 'APPROVED' ? 'Suspend' : 'Activate'}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* WHOLESALE DISTRIBUTORS DIRECTORY                                  */}
          {/* ================================================================= */}
          {activeTab === 'distributors' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['ALL', 'APPROVED', 'PENDING', 'SUSPENDED'] as StatusFilter[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setDistStatusFilter(st)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                        distStatusFilter === st
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {st === 'ALL' ? 'All' : st === 'APPROVED' ? 'Active' : st === 'PENDING' ? 'Pending' : 'Suspended'}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search distributors..."
                    value={searchDistQuery}
                    onChange={(e) => setSearchDistQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 text-[11px] font-medium">
                      <th className="py-3 px-5">Distributor</th>
                      <th className="py-3 px-4">Wholesale license</th>
                      <th className="py-3 px-4">Location &amp; phone</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDistributors.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-slate-500">
                          No distributors match your search.
                        </td>
                      </tr>
                    ) : (
                      filteredDistributors.map((dist) => (
                        <tr key={dist.id} className="hover:bg-slate-50/70 transition">
                          <td className="py-3.5 px-5">
                            <span className="font-semibold text-slate-900 block">{dist.name}</span>
                            <span className="text-[11px] text-slate-500 block">{dist.email}</span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-mono text-slate-900 font-medium block">
                              {dist.license_number}
                            </span>
                            <span className="text-[11px] text-slate-400 font-mono">
                              {dist.gstin || 'No GSTIN'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            <div className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{dist.city || 'Kolhapur'}</span>
                            </div>
                            {dist.phone && (
                              <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5 font-mono">
                                <Phone className="w-3 h-3 text-slate-300" />
                                <span>{dist.phone}</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">{renderStatusPill(dist.status)}</td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() =>
                                setCredentialModalData({
                                  name: dist.name,
                                  email: dist.email,
                                  role: 'DISTRIBUTOR',
                                  licenseNumber: dist.license_number,
                                  temporaryPassword: `MedLink@${Math.floor(100000 + Math.random() * 900000)}`,
                                  phone: dist.phone,
                                  city: dist.city,
                                })
                              }
                              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition cursor-pointer"
                            >
                              Login details
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(dist.id, 'DISTRIBUTOR', dist.status)}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                                dist.status === 'APPROVED'
                                  ? 'border border-rose-200 text-rose-700 hover:bg-rose-50'
                                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              }`}
                            >
                              {dist.status === 'APPROVED' ? 'Suspend' : 'Activate'}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* ACTIVITY LOG                                                      */}
          {/* ================================================================= */}
          {activeTab === 'audit' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-slate-600">
                  <strong className="text-slate-900">{filteredLogs.length}</strong> recorded events
                </p>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Filter events..."
                    value={searchAuditQuery}
                    onChange={(e) => setSearchAuditQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900"
                  />
                </div>
              </div>

              {filteredLogs.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500">
                  No activity events found.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredLogs.map((log) => (
                    <div
                      key={log.id}
                      className="px-5 py-3.5 hover:bg-slate-50/70 transition flex items-start justify-between gap-4 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-0.5">
                          <span className="font-semibold text-slate-900">{log.entityName || 'System'}</span>
                          <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                            {log.action}
                          </span>
                        </div>
                        <p className="text-slate-600">{log.details}</p>
                      </div>
                      <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                        {new Date(log.timestamp).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* CREDENTIAL MODAL */}
      {credentialModalData && (
        <div
          className="fixed inset-0 bg-slate-950/50 z-50 flex items-center justify-center p-4"
          onClick={() => setCredentialModalData(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <Key className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Account login details</h3>
                  <p className="text-xs text-slate-500">Ready to share with the owner</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCredentialModalData(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Business</span>
                <span className="font-semibold text-slate-900 text-right">{credentialModalData.name}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Type</span>
                <span className="font-medium text-slate-800">
                  {credentialModalData.role === 'MEDICAL_STORE' ? 'Retail pharmacy' : 'Wholesale distributor'}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">License</span>
                <span className="font-mono font-medium text-slate-800">{credentialModalData.licenseNumber}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Email</span>
                <span className="font-mono font-medium text-[#1b64da]">{credentialModalData.email}</span>
              </div>
              <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-slate-200">
                <span className="text-slate-500">Temp password</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-semibold text-slate-900 bg-white px-2 py-1 rounded-md border border-slate-200">
                    {credentialModalData.temporaryPassword}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(credentialModalData.temporaryPassword);
                      setCopiedPassword(true);
                      showToast('Password copied.');
                      setTimeout(() => setCopiedPassword(false), 1800);
                    }}
                    className="p-1.5 hover:bg-slate-200 rounded-md text-slate-600 cursor-pointer"
                    title="Copy password"
                  >
                    {copiedPassword ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setCredentialModalData(null)}
                className="flex-1 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg font-medium transition cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleSendCredentials}
                disabled={isSendingCredentials}
                className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSendingCredentials ? 'Sending...' : 'Send to owner'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 bg-slate-900 text-white text-xs px-4 py-2.5 rounded-lg shadow-lg flex items-center gap-2 z-50">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
