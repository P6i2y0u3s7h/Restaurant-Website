import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  User,
  ShoppingBag,
  CalendarDays,
  Package,
  LogOut,
  Loader2,
  Save,
  LayoutDashboard,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../ui/ToastProvider';
import { fetchMyOrders, fetchMyReservations } from '../../services/api';
import { formatPrice, formatDateTime } from '../../lib/format';
import { Logo } from '../ui/Logo';
import { DiamondDivider } from '../ui/Ornament';

export function ProfilePage({
  onBackHome,
  onTrackOrder,
  onCheckout,
  onOpenAdmin,
}) {
  const { user, profile, isAdmin, updateProfile, signOut } = useAuth();
  const { items, totals, openCart } = useCart();
  const { showToast } = useToast();

  const [tab, setTab] = useState('profile');
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [saving, setSaving] = useState(false);

  const [orders, setOrders] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setFullName(profile?.full_name || '');
    setPhone(profile?.phone || '');
  }, [profile]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [myOrds, myRes] = await Promise.all([
          fetchMyOrders({ userId: user?.id, email: profile?.email || user?.email }),
          fetchMyReservations({ userId: user?.id, email: profile?.email || user?.email }),
        ]);
        if (active) {
          setOrders(myOrds);
          setReservations(myRes);
        }
      } catch (err) {
        if (active) showToast(err.message || 'Could not load history.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    if (user) load();
    return () => {
      active = false;
    };
  }, [user, profile?.email, showToast]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ fullName, phone });
      showToast('Profile updated successfully.');
    } catch (err) {
      showToast(err.message || 'Failed to save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    showToast('Signed out successfully.', 'info');
    onBackHome();
  };

  const initials = (profile?.full_name || profile?.email || 'G')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="min-h-screen bg-obsidian-deep text-cream">
      <header className="sticky top-0 z-40 border-b border-gold/20 bg-obsidian/95 backdrop-blur-md">
        <div className="container-luxury flex items-center justify-between py-4">
          <Logo compact onClick={onBackHome} />
          <div className="flex items-center gap-2.5">
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 border border-gold/40 bg-gold/10 px-3 py-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold hover:bg-gold hover:text-obsidian"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Dashboard
              </button>
            )}
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 border border-white/15 px-3 py-2 text-[10.5px] uppercase tracking-[0.18em] text-cream-muted hover:border-gold hover:text-gold"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 border border-red-400/30 px-3 py-2 text-[10.5px] uppercase tracking-[0.18em] text-red-200 hover:bg-red-500/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="container-luxury max-w-5xl py-12">
        {/* Account header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 border border-gold/20 bg-obsidian-card p-6 sm:p-8 mb-8">
          <div className="flex items-center gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-gold/60 bg-obsidian text-gold font-serif text-2xl">
              {initials}
            </div>
            <div>
              <h1 className="font-serif text-3xl sm:text-4xl text-cream leading-tight">
                {profile?.full_name || 'Aurelia Guest'}
              </h1>
              <p className="text-xs text-silver mt-1">{profile?.email}</p>
              <span className="mt-2 inline-block border border-gold/35 bg-gold/10 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-gold">
                {profile?.role || 'customer'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-center sm:text-right border-t sm:border-t-0 border-white/10 pt-4 sm:pt-0">
            <div>
              <p className="font-serif text-3xl text-gold">{orders.length}</p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-silver">Orders</p>
            </div>
            <div>
              <p className="font-serif text-3xl text-gold">{reservations.length}</p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-silver">Bookings</p>
            </div>
            <div>
              <p className="font-serif text-3xl text-gold">{items.reduce((s, i) => s + i.quantity, 0)}</p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-silver">In Bag</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3 mb-8">
          {[
            { id: 'profile', label: 'Profile', icon: User },
            { id: 'orders', label: `My Orders (${orders.length})`, icon: Package },
            { id: 'reservations', label: `Reservations (${reservations.length})`, icon: CalendarDays },
            { id: 'cart', label: `Cart (${items.reduce((s, i) => s + i.quantity, 0)})`, icon: ShoppingBag },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] border transition-colors ${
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

        {/* TAB: PROFILE */}
        {tab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-lg border border-gold/20 bg-obsidian-card p-6 sm:p-8 space-y-5"
          >
            <h2 className="font-serif text-3xl text-cream">Personal Details</h2>
            <DiamondDivider align="left" />

            <div>
              <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-luxury"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                Email Address (read-only)
              </label>
              <input
                type="email"
                value={profile?.email || ''}
                disabled
                className="input-luxury opacity-60 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="input-luxury"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="btn-luxury-solid !py-3 !px-6"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Changes
            </button>
          </form>
        )}

        {/* TAB: ORDERS */}
        {tab === 'orders' && (
          <div className="space-y-4">
            {loading ? (
              <div className="py-12 text-center text-gold">
                <Loader2 className="h-6 w-6 animate-spin mx-auto" />
              </div>
            ) : orders.length === 0 ? (
              <div className="border border-gold/15 bg-obsidian-card p-10 text-center">
                <Package className="mx-auto h-8 w-8 text-gold/60 mb-3" />
                <p className="font-serif text-2xl text-cream">No orders yet</p>
                <p className="mt-1 text-sm text-silver">
                  Orders placed using {profile?.email} appear here automatically.
                </p>
                <button type="button" onClick={onBackHome} className="btn-luxury mt-6">
                  Browse Menu
                </button>
              </div>
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.id}
                  className="flex flex-wrap items-center justify-between gap-4 border border-gold/20 bg-obsidian-card p-5"
                >
                  <div>
                    <p className="font-mono text-sm font-semibold text-gold">
                      {ord.order_number}
                    </p>
                    <p className="text-xs text-silver mt-1">
                      {formatDateTime(ord.created_at)} ·{' '}
                      {(ord.items || []).reduce((s, i) => s + Number(i.quantity || 1), 0)} items ·{' '}
                      <span className="uppercase text-cream-muted">
                        {ord.status?.replace(/_/g, ' ')}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-serif text-2xl text-gold">
                      {formatPrice(ord.total_amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onTrackOrder(ord.order_number)}
                      className="btn-luxury !py-2 !px-4 !text-[10px]"
                    >
                      Track Live
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB: RESERVATIONS */}
        {tab === 'reservations' && (
          <div className="space-y-4">
            {loading ? (
              <div className="py-12 text-center text-gold">
                <Loader2 className="h-6 w-6 animate-spin mx-auto" />
              </div>
            ) : reservations.length === 0 ? (
              <div className="border border-gold/15 bg-obsidian-card p-10 text-center">
                <CalendarDays className="mx-auto h-8 w-8 text-gold/60 mb-3" />
                <p className="font-serif text-2xl text-cream">No reservations yet</p>
                <button type="button" onClick={onBackHome} className="btn-luxury mt-6">
                  Book a Table
                </button>
              </div>
            ) : (
              reservations.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-4 border border-gold/20 bg-obsidian-card p-5"
                >
                  <div>
                    <p className="font-mono text-sm font-semibold text-gold">
                      {r.confirmation_code}
                    </p>
                    <p className="text-sm text-cream mt-1">
                      {r.reservation_date} at {r.reservation_time} · {r.guests} guests ({r.seating})
                    </p>
                  </div>
                  <span className="border border-gold/35 bg-gold/10 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold">
                    {r.status}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB: CART */}
        {tab === 'cart' && (
          <div className="border border-gold/20 bg-obsidian-card p-6 sm:p-8 space-y-5">
            {items.length === 0 ? (
              <div className="py-6 text-center">
                <p className="font-serif text-2xl text-cream">Your bag is currently empty</p>
                <button type="button" onClick={onBackHome} className="btn-luxury mt-5">
                  Explore Menu
                </button>
              </div>
            ) : (
              <>
                <div className="divide-y divide-white/10">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <span className="text-cream">
                        {item.quantity} × {item.name}
                      </span>
                      <span className="font-serif text-xl text-gold">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gold/20 pt-4">
                  <span className="font-serif text-2xl text-gold">
                    Total: {formatPrice(totals.totalAmount)}
                  </span>
                  <div className="flex gap-3">
                    <button type="button" onClick={openCart} className="btn-luxury !py-2.5 !px-5">
                      Edit Bag
                    </button>
                    <button type="button" onClick={onCheckout} className="btn-luxury-solid !py-2.5 !px-5">
                      Checkout
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
