import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Search,
  UtensilsCrossed,
  CalendarDays,
  Mail,
  CheckCircle2,
  XCircle,
  Clock,
  LogOut,
  RefreshCw,
  Download,
  Lock,
  Database,
  Star,
  AlertCircle,
  Loader2,
  Users,
  Eye,
  EyeOff,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import {
  fetchMenuItems,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  fetchReservations,
  updateReservationStatus,
  deleteReservation,
  fetchNewsletterSubscribers,
  getAdminSession,
  signInAdmin,
  signOutAdmin,
  resetDemoData,
} from '../../services/api';
import { MENU_CATEGORIES } from '../../data/restaurantData';
import { Logo } from '../ui/Logo';
import { DiamondDivider } from '../ui/Ornament';
import { MenuItemModal } from './MenuItemModal';

const STATUS_BADGES = {
  pending: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
  confirmed: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
  completed: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
  cancelled: 'border-red-400/40 bg-red-500/15 text-red-200',
};

function exportCsv(filename, headers, rows) {
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.join(','), ...rows.map((r) => r.map(escape).join(','))].join(
    '\n'
  );
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function AdminPortal({ onBackHome, onMenuChanged }) {
  const [session, setSession] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [tab, setTab] = useState('menu');
  const [menuItems, setMenuItems] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const [menuSearch, setMenuSearch] = useState('');
  const [menuCatFilter, setMenuCatFilter] = useState('All');
  const [resSearch, setResSearch] = useState('');
  const [resStatusFilter, setResStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Auth initialization
  useEffect(() => {
    let mounted = true;
    getAdminSession().then((sess) => {
      if (mounted) {
        setSession(sess);
        setAuthChecking(false);
      }
    });

    if (isSupabaseConfigured && supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange(
        (_event, sess) => {
          if (mounted) setSession(sess);
        }
      );
      return () => {
        mounted = false;
        listener.subscription.unsubscribe();
      };
    }

    return () => {
      mounted = false;
    };
  }, []);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [menuRes, bookRes, subRes] = await Promise.all([
        fetchMenuItems({ includeUnavailable: true }),
        fetchReservations(),
        fetchNewsletterSubscribers(),
      ]);
      setMenuItems(menuRes);
      setReservations(bookRes);
      setSubscribers(subRes);
    } catch (err) {
      showToast(err.message || 'Error loading admin data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (session) {
      loadAllData();
    }
  }, [session, loadAllData]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setSigningIn(true);
    try {
      const sess = await signInAdmin(
        email.trim() || 'admin@aureliadining.com',
        password
      );
      setSession(sess);
    } catch (err) {
      setAuthError(err.message || 'Sign in failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleDemoEnter = async () => {
    setSigningIn(true);
    const sess = await signInAdmin('demo-admin@aureliadining.com', 'demo');
    setSession(sess);
    setSigningIn(false);
  };

  const handleLogout = async () => {
    await signOutAdmin();
    setSession(null);
  };

  const handleSaveMenuItem = async (form, id) => {
    if (id) {
      await updateMenuItem(id, form);
      showToast(`Updated "${form.name}"`);
    } else {
      await createMenuItem(form);
      showToast(`Added "${form.name}" to the menu`);
    }
    await loadAllData();
    if (onMenuChanged) onMenuChanged();
  };

  const handleDeleteMenuItem = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return;
    try {
      await deleteMenuItem(item.id, item.image_path);
      showToast(`Deleted "${item.name}"`);
      await loadAllData();
      if (onMenuChanged) onMenuChanged();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleAvailability = async (item) => {
    try {
      await updateMenuItem(item.id, {
        ...item,
        is_available: !item.is_available,
      });
      showToast(
        `${item.name} is now ${!item.is_available ? 'visible' : 'hidden'} on the menu`
      );
      await loadAllData();
      if (onMenuChanged) onMenuChanged();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleStatusChange = async (res, status) => {
    try {
      await updateReservationStatus(res.id, status);
      showToast(`Reservation ${res.confirmation_code} marked ${status}`);
      await loadAllData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteReservation = async (res) => {
    if (!window.confirm(`Delete reservation for ${res.name}?`)) return;
    try {
      await deleteReservation(res.id);
      showToast(`Deleted reservation ${res.confirmation_code}`);
      await loadAllData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleResetDemo = async () => {
    if (!window.confirm('Reset Demo Mode data back to default dishes & bookings?')) return;
    resetDemoData();
    await loadAllData();
    if (onMenuChanged) onMenuChanged();
    showToast('Demo data restored to defaults.');
  };

  const filteredMenu = useMemo(() => {
    return menuItems.filter((item) => {
      const catOk = menuCatFilter === 'All' || item.category === menuCatFilter;
      const q = menuSearch.toLowerCase();
      const qOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [menuItems, menuCatFilter, menuSearch]);

  const filteredReservations = useMemo(() => {
    return reservations.filter((r) => {
      const stOk = resStatusFilter === 'all' || r.status === resStatusFilter;
      const q = resSearch.toLowerCase();
      const qOk =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        (r.confirmation_code || '').toLowerCase().includes(q);
      return stOk && qOk;
    });
  }, [reservations, resStatusFilter, resSearch]);

  const stats = useMemo(() => {
    const pending = reservations.filter((r) => r.status === 'pending').length;
    const confirmed = reservations.filter((r) => r.status === 'confirmed').length;
    const totalCovers = reservations
      .filter((r) => r.status !== 'cancelled')
      .reduce((acc, r) => acc + Number(r.guests || 0), 0);
    return { pending, confirmed, totalCovers };
  }, [reservations]);

  // Loading auth state
  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-obsidian text-gold">
        <Loader2 className="h-7 w-7 animate-spin" />
      </div>
    );
  }

  // Login Screen
  if (!session) {
    return (
      <div className="min-h-screen bg-obsidian-deep flex flex-col items-center justify-center p-5 relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 opacity-20">
          <img
            src="/images/hero-interior.jpg"
            alt=""
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-obsidian-deep/85" />
        </div>

        <div className="relative z-10 w-full max-w-md border border-gold/25 bg-obsidian-soft/95 p-8 sm:p-10 shadow-2xl backdrop-blur-md">
          <div className="flex flex-col items-center text-center mb-8">
            <Logo compact />
            <DiamondDivider className="my-5" />
            <h1 className="font-serif text-3xl text-cream">Admin Sanctuary</h1>
            <p className="mt-2 text-xs text-silver">
              Manage menu dishes, Supabase Storage imagery, and guest reservations.
            </p>
          </div>

          <div
            className={`mb-6 flex items-center gap-2.5 border px-3.5 py-2.5 text-xs ${
              isSupabaseConfigured
                ? 'border-emerald-500/35 bg-emerald-950/25 text-emerald-200'
                : 'border-gold/35 bg-gold/10 text-gold-light'
            }`}
          >
            <Database className="h-4 w-4 shrink-0" />
            {isSupabaseConfigured
              ? 'Connected to live Supabase Auth, Database & Storage.'
              : 'Demo Mode Active — add VITE_SUPABASE_* keys in .env.local for live cloud sync.'}
          </div>

          {authError && (
            <div className="mb-5 flex items-center gap-2 border border-red-500/40 bg-red-950/30 px-3.5 py-2.5 text-xs text-red-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              {authError}
            </div>
          )}

          {isSupabaseConfigured ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@aureliadining.com"
                  className="input-luxury"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-luxury"
                />
              </div>
              <button
                type="submit"
                disabled={signingIn}
                className="btn-luxury-solid w-full mt-2"
              >
                {signingIn ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    Sign In
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleDemoEnter}
                disabled={signingIn}
                className="btn-luxury-solid w-full"
              >
                Enter Demo Admin Dashboard
              </button>
              <p className="text-center text-[11px] text-silver">
                All CRUD edits, image uploads &amp; status updates persist locally in your browser.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onBackHome}
            className="mt-7 flex w-full items-center justify-center gap-2 text-xs uppercase tracking-[0.2em] text-silver hover:text-gold transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Restaurant Website
          </button>
        </div>
      </div>
    );
  }

  // Authenticated Dashboard
  return (
    <div className="min-h-screen bg-obsidian-deep text-cream">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-40 border-b border-gold/20 bg-obsidian/95 backdrop-blur-md">
        <div className="container-luxury flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-5">
            <Logo compact onClick={onBackHome} />
            <span className="hidden sm:inline-flex items-center gap-1.5 border border-gold/30 bg-gold/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
              <Database className="h-3 w-3" />
              {isSupabaseConfigured ? 'Supabase Live' : 'Demo Mode'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 border border-white/15 px-3.5 py-2 text-[11px] uppercase tracking-[0.18em] text-cream-muted hover:border-gold hover:text-gold transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              View Site
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 border border-red-400/30 px-3.5 py-2 text-[11px] uppercase tracking-[0.18em] text-red-200 hover:bg-red-500/20 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="container-luxury py-10">
        {/* Toast feedback */}
        {toast && (
          <div
            className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 border px-4 py-3 text-sm shadow-xl backdrop-blur-md ${
              toast.type === 'error'
                ? 'border-red-400/50 bg-red-950/90 text-red-100'
                : 'border-gold/50 bg-obsidian-card/95 text-cream'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="h-4 w-4 text-red-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-gold" />
            )}
            {toast.message}
          </div>
        )}

        {/* Heading & KPIs */}
        <div className="flex flex-wrap items-end justify-between gap-6 mb-9">
          <div>
            <span className="section-subtitle">Management Console</span>
            <h1 className="mt-1 font-serif text-4xl sm:text-5xl text-cream">
              Aurelia Admin
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {!isSupabaseConfigured && (
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex items-center gap-1.5 border border-white/15 px-3.5 py-2 text-[11px] uppercase tracking-[0.18em] text-silver hover:border-gold hover:text-gold"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reset Demo Data
              </button>
            )}
            <button
              type="button"
              onClick={loadAllData}
              className="inline-flex items-center gap-1.5 border border-gold/30 px-3.5 py-2 text-[11px] uppercase tracking-[0.18em] text-gold hover:bg-gold/10"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 mb-10">
          {[
            { label: 'Menu Dishes', value: menuItems.length, icon: UtensilsCrossed },
            { label: 'Pending Bookings', value: stats.pending, icon: Clock },
            { label: 'Confirmed Bookings', value: stats.confirmed, icon: CheckCircle2 },
            { label: 'Total Covers', value: stats.totalCovers, icon: Users },
          ].map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="border border-gold/15 bg-obsidian-card p-5 flex items-center justify-between"
            >
              <div>
                <p className="text-[10.5px] uppercase tracking-[0.22em] text-silver">
                  {label}
                </p>
                <p className="mt-1 font-serif text-3xl sm:text-4xl text-gold">
                  {value}
                </p>
              </div>
              <Icon className="h-6 w-6 text-gold/45" />
            </div>
          ))}
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3 mb-8">
          {[
            { id: 'menu', label: `Menu Items (${menuItems.length})`, icon: UtensilsCrossed },
            { id: 'reservations', label: `Reservations (${reservations.length})`, icon: CalendarDays },
            { id: 'subscribers', label: `Newsletter (${subscribers.length})`, icon: Mail },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] border transition-colors ${
                tab === id
                  ? 'border-gold bg-gold text-obsidian'
                  : 'border-transparent text-silver hover:text-cream hover:border-gold/30'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: MENU MANAGER */}
        {tab === 'menu' && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="flex flex-wrap items-center gap-3 flex-1">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/70" />
                  <input
                    type="text"
                    placeholder="Search dishes..."
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    className="input-luxury !pl-10 !py-2.5"
                  />
                </div>
                <select
                  value={menuCatFilter}
                  onChange={(e) => setMenuCatFilter(e.target.value)}
                  className="input-luxury !w-auto !py-2.5"
                >
                  {MENU_CATEGORIES.map((c) => (
                    <option key={c} value={c} className="bg-obsidian-card">
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setModalOpen(true);
                }}
                className="btn-luxury-solid !py-2.5 !px-5 !text-[11px]"
              >
                <Plus className="h-4 w-4" />
                Add Menu Dish
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredMenu.map((item) => (
                <article
                  key={item.id}
                  className={`flex flex-col border bg-obsidian-card overflow-hidden transition-colors ${
                    item.is_available
                      ? 'border-gold/20'
                      : 'border-white/10 opacity-65'
                  }`}
                >
                  <div className="relative h-44 bg-obsidian-soft overflow-hidden">
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="bg-obsidian/85 border border-gold/40 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-gold">
                        {item.category}
                      </span>
                      {item.is_featured_dish && (
                        <span className="inline-flex items-center gap-1 bg-gold px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.15em] text-obsidian">
                          <Star className="h-2.5 w-2.5 fill-obsidian" />
                          Hero Dish
                        </span>
                      )}
                      {item.badge && (
                        <span className="bg-obsidian/85 border border-white/25 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-cream">
                          {item.badge}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-2xl leading-tight text-cream">
                        {item.name}
                      </h3>
                      <span className="font-serif text-2xl text-gold shrink-0">
                        ${Number(item.price).toFixed(2)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-silver line-clamp-2">
                      {item.description}
                    </p>

                    <div className="mt-auto pt-4 flex items-center justify-between border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(item)}
                        className={`inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] transition-colors ${
                          item.is_available
                            ? 'text-emerald-300 hover:text-emerald-200'
                            : 'text-silver hover:text-gold'
                        }`}
                      >
                        {item.is_available ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                        {item.is_available ? 'Visible' : 'Hidden'}
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingItem(item);
                            setModalOpen(true);
                          }}
                          aria-label={`Edit ${item.name}`}
                          className="flex h-8 w-8 items-center justify-center border border-gold/30 text-gold hover:bg-gold hover:text-obsidian transition-colors"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMenuItem(item)}
                          aria-label={`Delete ${item.name}`}
                          className="flex h-8 w-8 items-center justify-center border border-red-400/30 text-red-300 hover:bg-red-500/25 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: RESERVATIONS MANAGER */}
        {tab === 'reservations' && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="flex flex-wrap items-center gap-3 flex-1">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/70" />
                  <input
                    type="text"
                    placeholder="Search guest, email, ref code..."
                    value={resSearch}
                    onChange={(e) => setResSearch(e.target.value)}
                    className="input-luxury !pl-10 !py-2.5"
                  />
                </div>
                <select
                  value={resStatusFilter}
                  onChange={(e) => setResStatusFilter(e.target.value)}
                  className="input-luxury !w-auto !py-2.5"
                >
                  <option value="all" className="bg-obsidian-card">All Statuses</option>
                  <option value="pending" className="bg-obsidian-card">Pending</option>
                  <option value="confirmed" className="bg-obsidian-card">Confirmed</option>
                  <option value="completed" className="bg-obsidian-card">Completed</option>
                  <option value="cancelled" className="bg-obsidian-card">Cancelled</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    'aurelia-reservations.csv',
                    [
                      'Ref Code',
                      'Guest',
                      'Phone',
                      'Email',
                      'Date',
                      'Time',
                      'Guests',
                      'Seating',
                      'Status',
                      'Requests',
                    ],
                    filteredReservations.map((r) => [
                      r.confirmation_code,
                      r.name,
                      r.phone,
                      r.email,
                      r.reservation_date,
                      r.reservation_time,
                      r.guests,
                      r.seating,
                      r.status,
                      r.special_requests,
                    ])
                  )
                }
                className="btn-luxury !py-2.5 !px-5 !text-[10.5px]"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>

            <div className="overflow-x-auto border border-gold/20 bg-obsidian-card">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-gold/20 bg-obsidian-soft text-[10.5px] uppercase tracking-[0.2em] text-gold">
                  <tr>
                    <th className="px-4 py-3.5">Ref</th>
                    <th className="px-4 py-3.5">Guest</th>
                    <th className="px-4 py-3.5">Schedule</th>
                    <th className="px-4 py-3.5">Party</th>
                    <th className="px-4 py-3.5">Requests</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredReservations.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-12 text-center text-silver"
                      >
                        No reservations match this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredReservations.map((r) => (
                      <tr
                        key={r.id}
                        className="hover:bg-obsidian-soft/50 transition-colors"
                      >
                        <td className="px-4 py-4 font-mono text-xs text-gold">
                          {r.confirmation_code}
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-medium text-cream">{r.name}</div>
                          <div className="text-xs text-silver">{r.email}</div>
                          <div className="text-xs text-silver/80">{r.phone}</div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-cream">{r.reservation_date}</div>
                          <div className="text-xs text-gold/85">
                            {r.reservation_time}
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-cream">
                            {r.guests} {r.guests === 1 ? 'guest' : 'guests'}
                          </div>
                          <div className="text-xs text-silver">{r.seating}</div>
                        </td>
                        <td className="px-4 py-4 max-w-[220px] text-xs text-cream-muted/80">
                          {r.special_requests || '—'}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-block rounded-sm border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] ${
                              STATUS_BADGES[r.status] || STATUS_BADGES.pending
                            }`}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {r.status !== 'confirmed' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(r, 'confirmed')}
                                title="Confirm reservation"
                                className="flex h-8 w-8 items-center justify-center border border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/20"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {r.status !== 'cancelled' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(r, 'cancelled')}
                                title="Cancel reservation"
                                className="flex h-8 w-8 items-center justify-center border border-amber-400/35 text-amber-300 hover:bg-amber-500/20"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteReservation(r)}
                              title="Delete reservation"
                              className="flex h-8 w-8 items-center justify-center border border-red-400/35 text-red-300 hover:bg-red-500/20"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: NEWSLETTER SUBSCRIBERS */}
        {tab === 'subscribers' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <p className="text-sm text-silver">
                Guests subscribed to seasonal menu announcements and cellar offers.
              </p>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    'aurelia-newsletter-subscribers.csv',
                    ['Email', 'Subscribed At'],
                    subscribers.map((s) => [s.email, s.created_at])
                  )
                }
                className="btn-luxury !py-2.5 !px-5 !text-[10.5px]"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>
            <div className="border border-gold/20 bg-obsidian-card divide-y divide-white/10">
              {subscribers.length === 0 ? (
                <div className="px-6 py-12 text-center text-silver">
                  No subscribers yet.
                </div>
              ) : (
                subscribers.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 text-sm"
                  >
                    <span className="text-cream">{sub.email}</span>
                    <span className="text-xs text-silver">
                      {sub.created_at
                        ? new Date(sub.created_at).toLocaleDateString()
                        : '—'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>

      <MenuItemModal
        open={modalOpen}
        initialItem={editingItem}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveMenuItem}
      />
    </div>
  );
}
