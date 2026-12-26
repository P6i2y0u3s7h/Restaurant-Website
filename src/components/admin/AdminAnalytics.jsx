import React, { useMemo } from 'react';
import {
  ShoppingBag,
  IndianRupee,
  CalendarDays,
  Users,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';
import { formatPrice, formatDateTime } from '../../lib/format';

export function AdminAnalytics({ orders, reservations, menuItems, onJumpOrders }) {
  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'cancelled');
    const totalRevenue = validOrders.reduce(
      (sum, o) => sum + Number(o.total_amount || 0),
      0
    );
    const uniqueCustomers = new Set([
      ...orders.map((o) => (o.customer_email || o.customer_phone || '').toLowerCase()),
      ...reservations.map((r) => (r.email || r.phone || '').toLowerCase()),
    ]);
    uniqueCustomers.delete('');

    // Build 7-day trend buckets ending at latest order or today
    const dayMap = new Map();
    const today = new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dayMap.set(key, {
        key,
        label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
        total: 0,
        count: 0,
      });
    }
    validOrders.forEach((ord) => {
      const key = String(ord.created_at || '').slice(0, 10);
      if (dayMap.has(key)) {
        const entry = dayMap.get(key);
        entry.total += Number(ord.total_amount || 0);
        entry.count += 1;
      }
    });
    const dailySeries = Array.from(dayMap.values());
    const maxDayRevenue = Math.max(...dailySeries.map((d) => d.total), 1000);

    // Revenue by category
    const catTotals = new Map();
    validOrders.forEach((ord) => {
      (ord.items || []).forEach((item) => {
        const cat = item.category || 'Other';
        catTotals.set(
          cat,
          (catTotals.get(cat) || 0) + Number(item.line_total ?? item.price * item.quantity)
        );
      });
    });
    const categorySeries = Array.from(catTotals.entries())
      .map(([name, revenue]) => ({ name, revenue }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);
    const maxCatRev = Math.max(...categorySeries.map((c) => c.revenue), 1);

    const avgOrderValue = validOrders.length > 0 ? totalRevenue / validOrders.length : 0;

    return {
      totalOrders: orders.length,
      totalRevenue,
      avgOrderValue,
      totalReservations: reservations.length,
      totalCustomers: uniqueCustomers.size,
      dailySeries,
      maxDayRevenue,
      categorySeries,
      maxCatRev,
    };
  }, [orders, reservations]);

  const statusTone = {
    placed: 'text-sky-300 border-sky-400/35 bg-sky-500/10',
    confirmed: 'text-emerald-300 border-emerald-400/35 bg-emerald-500/10',
    preparing: 'text-amber-300 border-amber-400/35 bg-amber-500/10',
    out_for_delivery: 'text-purple-300 border-purple-400/35 bg-purple-500/10',
    delivered: 'text-emerald-200 border-emerald-400/45 bg-emerald-500/15',
    cancelled: 'text-red-300 border-red-400/35 bg-red-500/10',
  };

  return (
    <div className="space-y-8">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Orders', value: metrics.totalOrders, sub: `${menuItems.length} active dishes`, icon: ShoppingBag },
          { label: 'Total Revenue', value: formatPrice(metrics.totalRevenue), sub: `Avg ${formatPrice(metrics.avgOrderValue)} / order`, icon: IndianRupee },
          { label: 'Reservations', value: metrics.totalReservations, sub: `${reservations.filter((r) => r.status === 'pending').length} pending review`, icon: CalendarDays },
          { label: 'Total Customers', value: metrics.totalCustomers, sub: 'Unique diners & guests', icon: Users },
        ].map(({ label, value, sub, icon: Icon }) => (
          <div
            key={label}
            className="border border-gold/20 bg-obsidian-card p-5 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] uppercase tracking-[0.22em] text-silver">
                {label}
              </span>
              <Icon className="h-5 w-5 text-gold/55" />
            </div>
            <div>
              <p className="font-serif text-3xl sm:text-4xl text-gold">{value}</p>
              <p className="mt-1 text-[11px] text-silver/80">{sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 7-Day Revenue Bar Chart */}
        <div className="border border-gold/20 bg-obsidian-card p-6 lg:col-span-7">
          <div className="flex items-center justify-between mb-6">
            <div>
              <span className="text-[10px] uppercase tracking-[0.24em] text-gold">
                Sales Analytics
              </span>
              <h3 className="font-serif text-2xl text-cream mt-0.5">
                Last 7 Days Revenue
              </h3>
            </div>
            <TrendingUp className="h-5 w-5 text-gold/70" />
          </div>

          <div className="grid grid-cols-7 gap-2.5 sm:gap-4 items-end h-52 pt-6 border-b border-white/10 pb-2">
            {metrics.dailySeries.map((day) => {
              const pct = Math.max(
                day.total > 0 ? 12 : 3,
                Math.round((day.total / metrics.maxDayRevenue) * 100)
              );
              return (
                <div
                  key={day.key}
                  className="group relative flex h-full flex-col items-center justify-end gap-2"
                >
                  <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-7 whitespace-nowrap border border-gold/40 bg-obsidian px-2 py-0.5 text-[10px] text-gold">
                    {formatPrice(day.total)} ({day.count})
                  </div>
                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full max-w-[44px] transition-all duration-500 ${
                      day.total > 0
                        ? 'bg-gradient-to-t from-gold/45 via-gold/80 to-gold-light group-hover:from-gold group-hover:to-cream'
                        : 'bg-white/10'
                    }`}
                  />
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-7 gap-2.5 sm:gap-4 mt-2.5 text-center">
            {metrics.dailySeries.map((day) => (
              <span key={day.key} className="text-[10.5px] uppercase tracking-wider text-silver">
                {day.label}
              </span>
            ))}
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="border border-gold/20 bg-obsidian-card p-6 lg:col-span-5">
          <span className="text-[10px] uppercase tracking-[0.24em] text-gold">
            Menu Performance
          </span>
          <h3 className="font-serif text-2xl text-cream mt-0.5 mb-6">
            Revenue by Category
          </h3>

          {metrics.categorySeries.length === 0 ? (
            <p className="text-sm text-silver py-10 text-center">
              No completed sales yet.
            </p>
          ) : (
            <div className="space-y-4">
              {metrics.categorySeries.map((cat) => {
                const widthPct = Math.round((cat.revenue / metrics.maxCatRev) * 100);
                return (
                  <div key={cat.name} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="uppercase tracking-[0.16em] text-cream-muted">
                        {cat.name}
                      </span>
                      <span className="font-semibold text-gold">
                        {formatPrice(cat.revenue)}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-white/10 overflow-hidden">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full bg-gradient-to-r from-gold/60 to-gold"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="border border-gold/20 bg-obsidian-card">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h3 className="font-serif text-2xl text-cream">Recent Orders</h3>
          <button
            type="button"
            onClick={onJumpOrders}
            className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-gold hover:text-gold-light"
          >
            Manage All
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-white/10 bg-obsidian-soft text-[10px] uppercase tracking-[0.2em] text-silver">
              <tr>
                <th className="px-5 py-3">Order</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Items</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {orders.slice(0, 5).map((ord) => (
                <tr key={ord.id} className="hover:bg-obsidian-soft/40">
                  <td className="px-5 py-3.5 font-mono text-xs text-gold">
                    {ord.order_number}
                  </td>
                  <td className="px-5 py-3.5 text-cream">{ord.customer_name}</td>
                  <td className="px-5 py-3.5 text-xs text-silver">
                    {(ord.items || []).reduce((s, i) => s + Number(i.quantity || 1), 0)} items
                  </td>
                  <td className="px-5 py-3.5 font-serif text-lg text-gold">
                    {formatPrice(ord.total_amount)}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-block rounded-sm border px-2 py-0.5 text-[10px] uppercase tracking-wider ${
                        statusTone[ord.status] || statusTone.placed
                      }`}
                    >
                      {ord.status?.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-silver">
                    {formatDateTime(ord.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
