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
  LogOut,
  RefreshCw,
  Download,
  Lock,
  Database,
  Star,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  BarChart3,
  ShoppingBag,
  Layers,
  Tag,
  MessageCircle,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import {
  fetchMenuItems,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  fetchCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  fetchCoupons,
  saveCoupon,
  deleteCoupon,
  fetchAllOrders,
  updateOrderStatus,
  fetchReservations,
  updateReservationStatus,
  deleteReservation,
  fetchNewsletterSubscribers,
  deleteNewsletterSubscriber,
  getAdminSession,
  signInAdmin,
  signOutAdmin,
  resetDemoData,
} from '../../services/api';
import { formatPrice, formatDateTime, ORDER_STAGES } from '../../lib/format';
import { useToast } from '../ui/ToastProvider';
import { Logo } from '../ui/Logo';
import { DiamondDivider } from '../ui/Ornament';
import { MenuItemModal } from './MenuItemModal';
import { AdminAnalytics } from './AdminAnalytics';

const RES_STATUS_BADGES = {
  pending: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
  confirmed: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
  completed: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
  cancelled: 'border-red-400/40 bg-red-500/15 text-red-200',
};

function exportCsv(filename, headers, rows) {
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function AdminPortal({ onBackHome, onDataChanged }) {
  const { showToast } = useToast();

  const [session, setSession] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [tab, setTab] = useState('overview');
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(false);

  // Filters
  const [menuSearch, setMenuSearch] = useState('');
  const [menuCatFilter, setMenuCatFilter] = useState('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [resSearch, setResSearch] = useState('');
  const [resStatusFilter, setResStatusFilter] = useState('all');

  // Menu Item Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // Inline Category form
  const [catForm, setCatForm] = useState({ id: null, name: '', description: '', sort_order: 10 });

  // Inline Coupon form
  const [couponForm, setCouponForm] = useState({
    id: null,
    code: '',
    description: '',
    discount_type: 'percentage',
    discount_value: '',
    min_order_amount: '0',
    max_discount: '',
    expires_at: '2027-12-31',
    is_active: true,
  });

  useEffect(() => {
    let mounted = true;
    getAdminSession().then((sess) => {
      if (mounted) {
        setSession(sess);
        setAuthChecking(false);
      }
    });
    if (isSupabaseConfigured && supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange((_event, sess) => {
        if (mounted) setSession(sess);
      });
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
      const [menuRes, catRes, ordRes, bookRes, cpnRes, subRes] = await Promise.all([
        fetchMenuItems({ includeUnavailable: true }),
        fetchCategories({ includeInactive: true }),
        fetchAllOrders(),
        fetchReservations(),
        fetchCoupons({ includeInactive: true }),
        fetchNewsletterSubscribers(),
      ]);
      setMenuItems(menuRes);
      setCategories(catRes);
      setOrders(ordRes);
      setReservations(bookRes);
      setCoupons(cpnRes);
      setSubscribers(subRes);
    } catch (err) {
      showToast(err.message || 'Error loading admin data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (session) loadAllData();
  }, [session, loadAllData]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setSigningIn(true);
    try {
      const sess = await signInAdmin(email.trim() || 'admin@aureliadining.com', password);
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
    onDataChanged?.();
  };

  const handleDeleteMenuItem = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return;
    try {
      await deleteMenuItem(item.id, item.image_path);
      showToast(`Deleted "${item.name}"`);
      await loadAllData();
      onDataChanged?.();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleAvailability = async (item) => {
    try {
      await updateMenuItem(item.id, { ...item, is_available: !item.is_available });
      showToast(`${item.name} is now ${!item.is_available ? 'visible' : 'hidden'}`);
      await loadAllData();
      onDataChanged?.();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!catForm.name.trim()) return showToast('Category name is required.', 'error');
    try {
      if (catForm.id) {
        await updateCategory(catForm.id, catForm);
        showToast(`Updated category "${catForm.name}"`);
      } else {
        await createCategory(catForm);
        showToast(`Added category "${catForm.name}"`);
      }
      setCatForm({ id: null, name: '', description: '', sort_order: 10 });
      await loadAllData();
      onDataChanged?.();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await deleteCategory(cat.id);
      showToast(`Deleted "${cat.name}"`);
      await loadAllData();
      onDataChanged?.();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleOrderStatusChange = async (ord, nextStatus) => {
    try {
      await updateOrderStatus(ord, nextStatus);
      showToast(`Order ${ord.order_number} updated to ${nextStatus.replace(/_/g, ' ')}`);
      await loadAllData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveCoupon = async (e) => {
    e.preventDefault();
    if (!couponForm.code.trim() || !couponForm.discount_value) {
      return showToast('Coupon code and value are required.', 'error');
    }
    try {
      await saveCoupon(couponForm, couponForm.id);
      showToast(`Coupon ${couponForm.code.toUpperCase()} saved.`);
      setCouponForm({
        id: null,
        code: '',
        description: '',
        discount_type: 'percentage',
        discount_value: '',
        min_order_amount: '0',
        max_discount: '',
        expires_at: '2027-12-31',
        is_active: true,
      });
      await loadAllData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCoupon = async (cpn) => {
    if (!window.confirm(`Delete coupon ${cpn.code}?`)) return;
    try {
      await deleteCoupon(cpn.id);
      showToast(`Deleted coupon ${cpn.code}`);
      await loadAllData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleResStatusChange = async (res, status) => {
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

  const handleDeleteSubscriber = async (sub) => {
    if (!window.confirm(`Remove ${sub.email}?`)) return;
    try {
      await deleteNewsletterSubscriber(sub.id);
      showToast(`Removed ${sub.email}`);
      await loadAllData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleResetDemo = async () => {
    if (!window.confirm('Reset all Demo Mode data back to defaults?')) return;
    resetDemoData();
    await loadAllData();
    onDataChanged?.();
    showToast('Demo data restored.');
  };

  const filteredMenu = useMemo(
    () =>
      menuItems.filter((item) => {
        const catOk = menuCatFilter === 'All' || item.category === menuCatFilter;
        const q = menuSearch.toLowerCase();
        const qOk =
          !q ||
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q);
        return catOk && qOk;
      }),
    [menuItems, menuCatFilter, menuSearch]
  );

  const filteredOrders = useMemo(
    () =>
      orders.filter((o) => {
        const stOk = orderStatusFilter === 'all' || o.status === orderStatusFilter;
        const q = orderSearch.toLowerCase();
        const qOk =
          !q ||
          (o.order_number || '').toLowerCase().includes(q) ||
          (o.customer_name || '').toLowerCase().includes(q) ||
          (o.customer_phone || '').toLowerCase().includes(q);
        return stOk && qOk;
      }),
    [orders, orderStatusFilter, orderSearch]
  );

  const filteredReservations = useMemo(
    () =>
      reservations.filter((r) => {
        const stOk = resStatusFilter === 'all' || r.status === resStatusFilter;
        const q = resSearch.toLowerCase();
        const qOk =
          !q ||
          r.name.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          r.phone.toLowerCase().includes(q) ||
          (r.confirmation_code || '').toLowerCase().includes(q);
        return stOk && qOk;
      }),
    [reservations, resStatusFilter, resSearch]
  );

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-obsidian text-gold">
        <Loader2 className="h-7 w-7 animate-spin" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-obsidian-deep flex flex-col items-center justify-center p-5 relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 opacity-20">
          <img src="/images/hero-interior.jpg" alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-obsidian-deep/85" />
        </div>

        <div className="relative z-10 w-full max-w-md border border-gold/25 bg-obsidian-soft/95 p-8 sm:p-10 shadow-2xl backdrop-blur-md">
          <div className="flex flex-col items-center text-center mb-8">
            <Logo compact />
            <DiamondDivider className="my-5" />
            <h1 className="font-serif text-3xl text-cream">Admin Sanctuary</h1>
            <p className="mt-2 text-xs text-silver">
              Secure dashboard for orders, analytics, menu, coupons &amp; reservations.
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
              ? 'Protected by live Supabase Authentication & RLS.'
              : 'Demo Mode Active — add Supabase keys in .env.local for live cloud auth.'}
          </div>

          {authError && (
            <div className="mb-5 flex items-center gap-2 border border-red-500/40 bg-red-950/30 px-3.5 py-2.5 text-xs text-red-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              {authError}
            </div>
          )}

          {isSupabaseConfigured ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Admin Email"
                className="input-luxury"
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="input-luxury"
              />
              <button type="submit" disabled={signingIn} className="btn-luxury-solid w-full">
                {signingIn ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" /> Sign In
                  </>
                )}
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={handleDemoEnter}
              disabled={signingIn}
              className="btn-luxury-solid w-full"
            >
              Enter Demo Admin Dashboard
            </button>
          )}

          <button
            type="button"
            onClick={onBackHome}
            className="mt-7 flex w-full items-center justify-center gap-2 text-xs uppercase tracking-[0.2em] text-silver hover:text-gold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Restaurant Website
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-obsidian-deep text-cream">
      <header className="sticky top-0 z-40 border-b border-gold/20 bg-obsidian/95 backdrop-blur-md">
        <div className="container-luxury flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-4">
            <Logo compact onClick={onBackHome} />
            <span className="hidden sm:inline-flex items-center gap-1.5 border border-gold/30 bg-gold/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
              <Database className="h-3 w-3" />
              {isSupabaseConfigured ? 'Supabase Live' : 'Demo Mode'}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {!isSupabaseConfigured && (
              <button
                type="button"
                onClick={handleResetDemo}
                className="hidden md:inline-flex items-center gap-1.5 border border-white/15 px-3 py-2 text-[10.5px] uppercase tracking-[0.18em] text-silver hover:border-gold hover:text-gold"
              >
                Reset Demo
              </button>
            )}
            <button
              type="button"
              onClick={loadAllData}
              className="inline-flex items-center gap-1.5 border border-gold/30 px-3 py-2 text-[10.5px] uppercase tracking-[0.18em] text-gold hover:bg-gold/10"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 border border-white/15 px-3 py-2 text-[10.5px] uppercase tracking-[0.18em] text-cream-muted hover:border-gold hover:text-gold"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Site
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 border border-red-400/30 px-3 py-2 text-[10.5px] uppercase tracking-[0.18em] text-red-200 hover:bg-red-500/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              Exit
            </button>
          </div>
        </div>
      </header>

      <main className="container-luxury py-10">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3 mb-8">
          {[
            { id: 'overview', label: 'Analytics', icon: BarChart3 },
            { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
            { id: 'menu', label: `Menu (${menuItems.length})`, icon: UtensilsCrossed },
            { id: 'categories', label: `Categories (${categories.length})`, icon: Layers },
            { id: 'reservations', label: `Reservations (${reservations.length})`, icon: CalendarDays },
            { id: 'coupons', label: `Coupons (${coupons.length})`, icon: Tag },
            { id: 'subscribers', label: `Newsletter (${subscribers.length})`, icon: Mail },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] border transition-colors ${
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

        {/* OVERVIEW / ANALYTICS */}
        {tab === 'overview' && (
          <AdminAnalytics
            orders={orders}
            reservations={reservations}
            menuItems={menuItems}
            onJumpOrders={() => setTab('orders')}
          />
        )}

        {/* ORDERS */}
        {tab === 'orders' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-3 flex-1">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/70" />
                  <input
                    type="text"
                    placeholder="Order ID, customer, phone..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    className="input-luxury !pl-10 !py-2.5"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="input-luxury !w-auto !py-2.5"
                >
                  <option value="all" className="bg-obsidian-card">All Statuses</option>
                  {ORDER_STAGES.map((s) => (
                    <option key={s.key} value={s.key} className="bg-obsidian-card">
                      {s.label}
                    </option>
                  ))}
                  <option value="cancelled" className="bg-obsidian-card">Cancelled</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    'aurelia-orders.csv',
                    ['Order #', 'Customer', 'Phone', 'Type', 'Total', 'Payment', 'Status', 'Created'],
                    filteredOrders.map((o) => [
                      o.order_number,
                      o.customer_name,
                      o.customer_phone,
                      o.order_type,
                      o.total_amount,
                      o.payment_status,
                      o.status,
                      o.created_at,
                    ])
                  )
                }
                className="btn-luxury !py-2.5 !px-5 !text-[10.5px]"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
            </div>

            <div className="overflow-x-auto border border-gold/20 bg-obsidian-card">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="border-b border-gold/20 bg-obsidian-soft text-[10px] uppercase tracking-[0.2em] text-gold">
                  <tr>
                    <th className="px-4 py-3.5">Order</th>
                    <th className="px-4 py-3.5">Customer &amp; Delivery</th>
                    <th className="px-4 py-3.5">Items</th>
                    <th className="px-4 py-3.5">Bill</th>
                    <th className="px-4 py-3.5">Payment</th>
                    <th className="px-4 py-3.5">Live Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-obsidian-soft/45 align-top">
                      <td className="px-4 py-4">
                        <div className="font-mono text-xs text-gold font-semibold">
                          {ord.order_number}
                        </div>
                        <div className="text-[11px] text-silver mt-1">
                          {formatDateTime(ord.created_at)}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs">
                        <div className="text-sm font-medium text-cream">{ord.customer_name}</div>
                        <div className="text-silver">{ord.customer_phone}</div>
                        <div className="text-gold/80 uppercase mt-1">{ord.order_type}</div>
                        {ord.delivery_address && (
                          <div className="text-silver/85 mt-0.5 max-w-[200px]">
                            {ord.delivery_address}, {ord.delivery_city} {ord.delivery_pincode}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs text-cream-muted space-y-1">
                        {(ord.items || []).map((i, idx) => (
                          <div key={idx}>
                            {i.quantity} × {i.name}
                          </div>
                        ))}
                      </td>
                      <td className="px-4 py-4">
                        <div className="font-serif text-xl text-gold">
                          {formatPrice(ord.total_amount)}
                        </div>
                        {ord.coupon_code && (
                          <div className="text-[10px] text-emerald-300 font-mono">
                            {ord.coupon_code} (−{formatPrice(ord.discount_amount)})
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs">
                        <span
                          className={`inline-block rounded-sm border px-2 py-0.5 text-[10px] uppercase tracking-wider ${
                            ord.payment_status === 'paid'
                              ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                              : 'border-red-400/40 bg-red-500/15 text-red-200'
                          }`}
                        >
                          {ord.payment_status}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <select
                          value={ord.status}
                          onChange={(e) => handleOrderStatusChange(ord, e.target.value)}
                          className="input-luxury !py-2 !px-3 !text-xs !w-48"
                        >
                          {ORDER_STAGES.map((s) => (
                            <option key={s.key} value={s.key} className="bg-obsidian-card">
                              {s.label}
                            </option>
                          ))}
                          <option value="cancelled" className="bg-obsidian-card">
                            Cancelled
                          </option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MENU MANAGER */}
        {tab === 'menu' && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="flex flex-wrap gap-3 flex-1">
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
                  <option value="All" className="bg-obsidian-card">All</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.name} className="bg-obsidian-card">
                      {c.name}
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
                <Plus className="h-4 w-4" /> Add Menu Dish
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredMenu.map((item) => (
                <article
                  key={item.id}
                  className={`flex flex-col border bg-obsidian-card overflow-hidden ${
                    item.is_available ? 'border-gold/20' : 'border-white/10 opacity-65'
                  }`}
                >
                  <div className="relative h-44 bg-obsidian-soft overflow-hidden">
                    <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="bg-obsidian/85 border border-gold/40 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-gold">
                        {item.category}
                      </span>
                      {item.is_featured_dish && (
                        <span className="inline-flex items-center gap-1 bg-gold px-2 py-0.5 text-[9.5px] font-bold uppercase text-obsidian">
                          <Star className="h-2.5 w-2.5 fill-obsidian" /> Hero
                        </span>
                      )}
                      {item.is_bestseller && (
                        <span className="bg-obsidian/85 border border-white/25 px-2 py-0.5 text-[9.5px] uppercase text-cream">
                          Bestseller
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
                        {formatPrice(item.price)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-silver line-clamp-2">{item.description}</p>
                    <div className="mt-auto pt-4 flex items-center justify-between border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(item)}
                        className={`inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] ${
                          item.is_available ? 'text-emerald-300' : 'text-silver'
                        }`}
                      >
                        {item.is_available ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        {item.is_available ? 'Visible' : 'Hidden'}
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingItem(item);
                            setModalOpen(true);
                          }}
                          className="flex h-8 w-8 items-center justify-center border border-gold/30 text-gold hover:bg-gold hover:text-obsidian"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMenuItem(item)}
                          className="flex h-8 w-8 items-center justify-center border border-red-400/30 text-red-300 hover:bg-red-500/25"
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

        {/* CATEGORIES MANAGER */}
        {tab === 'categories' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveCategory}
              className="border border-gold/20 bg-obsidian-card p-6 space-y-4 lg:col-span-4 h-fit"
            >
              <h3 className="font-serif text-2xl text-cream">
                {catForm.id ? 'Edit Category' : 'Add Category'}
              </h3>
              <input
                type="text"
                placeholder="Category name (e.g. Seafood)"
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                className="input-luxury"
              />
              <textarea
                rows={2}
                placeholder="Short description..."
                value={catForm.description}
                onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                className="input-luxury resize-none"
              />
              <input
                type="number"
                placeholder="Sort order"
                value={catForm.sort_order}
                onChange={(e) => setCatForm({ ...catForm, sort_order: e.target.value })}
                className="input-luxury"
              />
              <div className="flex gap-2">
                <button type="submit" className="btn-luxury-solid flex-1 !py-2.5">
                  {catForm.id ? 'Update' : 'Add Category'}
                </button>
                {catForm.id && (
                  <button
                    type="button"
                    onClick={() => setCatForm({ id: null, name: '', description: '', sort_order: 10 })}
                    className="btn-luxury !py-2.5 !px-4"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="border border-gold/20 bg-obsidian-card divide-y divide-white/10 lg:col-span-8">
              {categories.map((cat) => (
                <div key={cat.id} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div>
                    <h4 className="font-serif text-2xl text-cream">{cat.name}</h4>
                    <p className="text-xs text-silver">{cat.description || '—'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCatForm({
                          id: cat.id,
                          name: cat.name,
                          description: cat.description || '',
                          sort_order: cat.sort_order ?? 10,
                        })
                      }
                      className="flex h-8 w-8 items-center justify-center border border-gold/30 text-gold hover:bg-gold hover:text-obsidian"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat)}
                      className="flex h-8 w-8 items-center justify-center border border-red-400/30 text-red-300 hover:bg-red-500/25"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* RESERVATIONS */}
        {tab === 'reservations' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-3 flex-1">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/70" />
                  <input
                    type="text"
                    placeholder="Guest, email, ref ID..."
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
                    ['Ref', 'Guest', 'Phone', 'Email', 'Date', 'Time', 'Guests', 'Channel', 'Status', 'Requests'],
                    filteredReservations.map((r) => [
                      r.confirmation_code,
                      r.name,
                      r.phone,
                      r.email,
                      r.reservation_date,
                      r.reservation_time,
                      r.guests,
                      r.booking_channel || 'web',
                      r.status,
                      r.special_requests,
                    ])
                  )
                }
                className="btn-luxury !py-2.5 !px-5 !text-[10.5px]"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
            </div>

            <div className="overflow-x-auto border border-gold/20 bg-obsidian-card">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-gold/20 bg-obsidian-soft text-[10px] uppercase tracking-[0.2em] text-gold">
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
                  {filteredReservations.map((r) => (
                    <tr key={r.id} className="hover:bg-obsidian-soft/50">
                      <td className="px-4 py-4">
                        <div className="font-mono text-xs text-gold">{r.confirmation_code}</div>
                        {r.booking_channel === 'whatsapp' && (
                          <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-emerald-300">
                            <MessageCircle className="h-3 w-3" /> WhatsApp
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <div className="font-medium text-cream">{r.name}</div>
                        <div className="text-xs text-silver">{r.email}</div>
                        <div className="text-xs text-silver/80">{r.phone}</div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="text-cream">{r.reservation_date}</div>
                        <div className="text-xs text-gold/85">{r.reservation_time}</div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="text-cream">{r.guests} guests</div>
                        <div className="text-xs text-silver">{r.seating}</div>
                      </td>
                      <td className="px-4 py-4 max-w-[220px] text-xs text-cream-muted/80">
                        {r.special_requests || '—'}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-block rounded-sm border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] ${
                            RES_STATUS_BADGES[r.status] || RES_STATUS_BADGES.pending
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
                              onClick={() => handleResStatusChange(r, 'confirmed')}
                              title="Confirm"
                              className="flex h-8 w-8 items-center justify-center border border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/20"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {r.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => handleResStatusChange(r, 'cancelled')}
                              title="Cancel"
                              className="flex h-8 w-8 items-center justify-center border border-amber-400/35 text-amber-300 hover:bg-amber-500/20"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteReservation(r)}
                            title="Delete"
                            className="flex h-8 w-8 items-center justify-center border border-red-400/35 text-red-300 hover:bg-red-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* COUPONS */}
        {tab === 'coupons' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveCoupon}
              className="border border-gold/20 bg-obsidian-card p-6 space-y-4 lg:col-span-5 h-fit"
            >
              <h3 className="font-serif text-2xl text-cream">
                {couponForm.id ? 'Edit Coupon' : 'Create Discount Coupon'}
              </h3>
              <input
                type="text"
                placeholder="Code (e.g. WINTER25)"
                value={couponForm.code}
                onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                className="input-luxury font-mono uppercase"
              />
              <input
                type="text"
                placeholder="Description"
                value={couponForm.description}
                onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
                className="input-luxury"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={couponForm.discount_type}
                  onChange={(e) => setCouponForm({ ...couponForm, discount_type: e.target.value })}
                  className="input-luxury"
                >
                  <option value="percentage" className="bg-obsidian-card">Percentage (%)</option>
                  <option value="fixed" className="bg-obsidian-card">Fixed (₹)</option>
                </select>
                <input
                  type="number"
                  placeholder="Value"
                  value={couponForm.discount_value}
                  onChange={(e) => setCouponForm({ ...couponForm, discount_value: e.target.value })}
                  className="input-luxury"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  placeholder="Min Order (₹)"
                  value={couponForm.min_order_amount}
                  onChange={(e) => setCouponForm({ ...couponForm, min_order_amount: e.target.value })}
                  className="input-luxury"
                />
                <input
                  type="number"
                  placeholder="Max Discount (₹)"
                  value={couponForm.max_discount}
                  onChange={(e) => setCouponForm({ ...couponForm, max_discount: e.target.value })}
                  className="input-luxury"
                />
              </div>
              <input
                type="date"
                value={couponForm.expires_at}
                onChange={(e) => setCouponForm({ ...couponForm, expires_at: e.target.value })}
                className="input-luxury"
              />
              <label className="flex items-center gap-2 text-xs text-cream-muted">
                <input
                  type="checkbox"
                  checked={couponForm.is_active}
                  onChange={(e) => setCouponForm({ ...couponForm, is_active: e.target.checked })}
                  className="h-4 w-4 accent-[#E4C590]"
                />
                Active
              </label>
              <button type="submit" className="btn-luxury-solid w-full !py-2.5">
                {couponForm.id ? 'Update Coupon' : 'Save Coupon'}
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              {coupons.map((cpn) => (
                <div
                  key={cpn.id}
                  className="flex flex-wrap items-center justify-between gap-4 border border-gold/20 bg-obsidian-card p-5"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-lg font-bold tracking-wider text-gold">
                        {cpn.code}
                      </span>
                      <span
                        className={`text-[10px] uppercase tracking-wider px-2 py-0.5 border ${
                          cpn.is_active
                            ? 'border-emerald-400/40 text-emerald-300'
                            : 'border-white/20 text-silver'
                        }`}
                      >
                        {cpn.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <p className="text-xs text-cream-muted mt-1">{cpn.description}</p>
                    <p className="text-[11px] text-silver mt-1">
                      {cpn.discount_type === 'percentage'
                        ? `${cpn.discount_value}% off`
                        : `${formatPrice(cpn.discount_value)} off`}{' '}
                      · Min {formatPrice(cpn.min_order_amount)} · Expires {cpn.expires_at || 'Never'} · Used{' '}
                      {cpn.used_count || 0}×
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCouponForm({
                          id: cpn.id,
                          code: cpn.code,
                          description: cpn.description || '',
                          discount_type: cpn.discount_type,
                          discount_value: String(cpn.discount_value),
                          min_order_amount: String(cpn.min_order_amount || 0),
                          max_discount: cpn.max_discount ? String(cpn.max_discount) : '',
                          expires_at: cpn.expires_at || '',
                          is_active: cpn.is_active !== false,
                        })
                      }
                      className="flex h-8 w-8 items-center justify-center border border-gold/30 text-gold hover:bg-gold hover:text-obsidian"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCoupon(cpn)}
                      className="flex h-8 w-8 items-center justify-center border border-red-400/30 text-red-300 hover:bg-red-500/25"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* NEWSLETTER SUBSCRIBERS */}
        {tab === 'subscribers' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-silver">
                Stored subscriber emails for seasonal offers &amp; cellar announcements.
              </p>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    'aurelia-newsletter.csv',
                    ['Email', 'Subscribed At'],
                    subscribers.map((s) => [s.email, s.created_at])
                  )
                }
                className="btn-luxury !py-2.5 !px-5 !text-[10.5px]"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
            </div>
            <div className="border border-gold/20 bg-obsidian-card divide-y divide-white/10">
              {subscribers.length === 0 ? (
                <div className="px-6 py-12 text-center text-silver">No subscribers yet.</div>
              ) : (
                subscribers.map((sub) => (
                  <div key={sub.id} className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm">
                    <div>
                      <span className="text-cream">{sub.email}</span>
                      <span className="ml-3 text-xs text-silver">
                        {formatDateTime(sub.created_at)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSubscriber(sub)}
                      className="flex h-8 w-8 items-center justify-center border border-red-400/30 text-red-300 hover:bg-red-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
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
        categories={categories}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveMenuItem}
      />
    </div>
  );
}
