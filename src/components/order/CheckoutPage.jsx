import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ShieldCheck,
  CreditCard,
  Smartphone,
  Truck,
  Store,
  Loader2,
  CheckCircle2,
  XCircle,
  Tag,
  AlertTriangle,
  Package,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../ui/ToastProvider';
import { formatPrice } from '../../lib/format';
import {
  createServerRazorpayOrder,
  verifyServerRazorpayPayment,
  recordPaymentFailure,
  saveDemoOrder,
  saveRecentOrderNumber,
} from '../../services/api';
import { Logo } from '../ui/Logo';
import { DiamondDivider } from '../ui/Ornament';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[data-razorpay-sdk="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.dataset.razorpaySdk = 'true';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutPage({ onBackHome, onTrackOrder }) {
  const {
    items,
    orderType,
    setOrderType,
    appliedCoupon,
    totals,
    clearCart,
    applyCoupon,
    removeCoupon,
  } = useCart();
  const { showToast } = useToast();
  const { user, profile } = useAuth();

  const [form, setForm] = useState({
    name: profile?.full_name || '',
    phone: profile?.phone || '',
    email: profile?.email || '',
    address: '',
    city: '',
    pincode: '',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [couponCode, setCouponCode] = useState('');
  const [couponErr, setCouponErr] = useState('');
  const [processing, setProcessing] = useState(false);

  // 'form' | 'sandbox_choice' | 'success' | 'failed'
  const [stage, setStage] = useState('form');
  const [sandboxNote, setSandboxNote] = useState('');
  const [orderResult, setOrderResult] = useState(null);
  const [failureReason, setFailureReason] = useState('');

  const validate = () => {
    const e = {};
    if (!form.name.trim() || form.name.trim().length < 2) e.name = 'Enter your full name.';
    if (form.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a valid 10-digit phone number.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Enter a valid email address.';
    if (orderType === 'delivery') {
      if (!form.address.trim() || form.address.trim().length < 6)
        e.address = 'Enter your full delivery address.';
      if (!form.city.trim()) e.city = 'Enter city.';
      if (!/^\d{5,6}$/.test(form.pincode.trim())) e.pincode = 'Enter a valid 5–6 digit PIN code.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponErr('');
    const res = await applyCoupon(couponCode);
    if (res.valid) {
      showToast(res.message);
      setCouponCode('');
    } else {
      setCouponErr(res.message);
    }
  };

  const handlePayWithRazorpay = async (e) => {
    e.preventDefault();
    if (items.length === 0) {
      showToast('Your bag is empty.', 'error');
      return;
    }
    if (!validate()) return;

    setProcessing(true);
    setFailureReason('');

    try {
      // 1. Ask Express backend to calculate authoritative totals & create Razorpay Order
      const serverOrder = await createServerRazorpayOrder({
        items,
        customer: form,
        orderType,
        couponCode: totals.validCoupon?.code || '',
      });

      // 2. Load Razorpay Checkout JS dynamically
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        throw new Error('Could not load Razorpay Checkout SDK. Check your internet connection.');
      }

      // 3. Launch official Razorpay Checkout supporting UPI, Cards, NetBanking & Wallets
      const rzp = new window.Razorpay({
        key: serverOrder.keyId,
        amount: serverOrder.amountPaise,
        currency: serverOrder.currency,
        name: 'Aurelia Hearth & Table',
        description: `Order ${serverOrder.orderNumber}`,
        order_id: serverOrder.razorpayOrderId,
        prefill: {
          name: form.name,
          email: form.email,
          contact: form.phone,
        },
        theme: { color: '#E4C590' },
        handler: async (response) => {
          try {
            // 4. Secure server-side HMAC-SHA256 verification
            const verification = await verifyServerRazorpayPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderNumber: serverOrder.orderNumber,
            });
            saveRecentOrderNumber(serverOrder.orderNumber);
            setOrderResult({
              order_number: serverOrder.orderNumber,
              payment_id: verification.razorpayPaymentId,
              total_amount: serverOrder.breakdown.totalAmount,
              order_type: orderType,
              customer_name: form.name,
              mode: 'live',
            });
            clearCart();
            setStage('success');
            showToast('Payment verified & order confirmed!');
          } catch (verifyErr) {
            setFailureReason(verifyErr.message);
            setStage('failed');
          } finally {
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
            showToast('Payment cancelled before completion.', 'info');
          },
        },
      });

      rzp.on('payment.failed', async (resp) => {
        await recordPaymentFailure(serverOrder.razorpayOrderId);
        setFailureReason(
          resp?.error?.description || 'Payment declined by Razorpay gateway.'
        );
        setStage('failed');
        setProcessing(false);
      });

      rzp.open();
    } catch (err) {
      if (err.serverUnavailable || err.notConfigured) {
        // Transparently offer Sandbox Preview mode when backend/Razorpay keys aren't set yet
        setSandboxNote(err.message);
        setStage('sandbox_choice');
        setProcessing(false);
        return;
      }
      setFailureReason(err.message || 'Unable to initiate payment.');
      setStage('failed');
      setProcessing(false);
    }
  };

  const handleSandboxComplete = async (outcome) => {
    setProcessing(true);
    try {
      if (outcome === 'fail') {
        setFailureReason('Simulated gateway decline (Sandbox Preview Mode).');
        setStage('failed');
        return;
      }

      const saved = await saveDemoOrder({
        user_id: user?.id || null,
        customer_name: form.name.trim(),
        customer_email: form.email.trim().toLowerCase(),
        customer_phone: form.phone.trim(),
        order_type: orderType,
        delivery_address: form.address.trim(),
        delivery_city: form.city.trim(),
        delivery_pincode: form.pincode.trim(),
        notes: form.notes.trim(),
        items: items.map((i) => ({
          id: i.id,
          name: i.name,
          category: i.category,
          price: i.price,
          quantity: i.quantity,
          line_total: i.price * i.quantity,
        })),
        subtotal: totals.subtotal,
        discount_amount: totals.discountAmount,
        coupon_code: totals.validCoupon?.code || null,
        tax_amount: totals.taxAmount,
        delivery_charge: totals.deliveryCharge,
        total_amount: totals.totalAmount,
        payment_method: 'razorpay_sandbox',
        payment_status: 'paid',
        razorpay_order_id: `sandbox_order_${Date.now()}`,
        razorpay_payment_id: `sandbox_pay_${Date.now()}`,
        status: 'confirmed',
      });

      setOrderResult({
        order_number: saved.order_number,
        payment_id: saved.razorpay_payment_id,
        total_amount: saved.total_amount,
        order_type: saved.order_type,
        customer_name: saved.customer_name,
        mode: 'sandbox',
      });
      clearCart();
      setStage('success');
      showToast(`Sandbox order ${saved.order_number} confirmed!`);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian-deep text-cream">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-gold/20 bg-obsidian/95 backdrop-blur-md">
        <div className="container-luxury flex items-center justify-between py-4">
          <Logo compact onClick={onBackHome} />
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 border border-white/15 px-3.5 py-2 text-[11px] uppercase tracking-[0.18em] text-cream-muted hover:border-gold hover:text-gold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Menu
          </button>
        </div>
      </header>

      <main className="container-luxury py-12 lg:py-16">
        {stage === 'success' && orderResult ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mx-auto max-w-xl border border-gold/30 bg-obsidian-card p-8 sm:p-12 text-center shadow-2xl"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-500/15 text-emerald-300">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <span className="section-subtitle mt-6 block">
              {orderResult.mode === 'live'
                ? 'Razorpay Payment Verified'
                : 'Sandbox Order Confirmed'}
            </span>
            <h1 className="mt-2 font-serif text-4xl sm:text-5xl text-cream">
              Order Received!
            </h1>
            <DiamondDivider className="my-5" />
            <p className="text-sm leading-relaxed text-cream-muted/85">
              Thank you, <span className="text-cream font-medium">{orderResult.customer_name}</span>. Your{' '}
              {orderResult.order_type} order totaling{' '}
              <span className="text-gold font-semibold">
                {formatPrice(orderResult.total_amount)}
              </span>{' '}
              is now confirmed in our kitchen queue.
            </p>

            <div className="mt-6 space-y-2 border border-gold/25 bg-obsidian p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-silver uppercase tracking-wider">Order Number</span>
                <span className="font-mono font-semibold text-gold">
                  {orderResult.order_number}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-silver uppercase tracking-wider">Payment Ref</span>
                <span className="font-mono text-cream-muted">
                  {orderResult.payment_id}
                </span>
              </div>
            </div>

            {orderResult.mode === 'sandbox' && (
              <p className="mt-4 text-[11px] text-amber-200/80">
                Created in local Sandbox Preview mode. Add Razorpay &amp; Supabase keys in `.env` and start `npm run server` for real gateway transactions.
              </p>
            )}

            <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
              <button
                type="button"
                onClick={() => onTrackOrder(orderResult.order_number)}
                className="btn-luxury-solid"
              >
                <Package className="h-4 w-4" />
                Track Live Order
              </button>
              <button
                type="button"
                onClick={onBackHome}
                className="btn-luxury"
              >
                Return Home
              </button>
            </div>
          </motion.div>
        ) : stage === 'failed' ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mx-auto max-w-xl border border-red-500/35 bg-obsidian-card p-8 sm:p-12 text-center shadow-2xl"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-red-400/50 bg-red-500/15 text-red-300">
              <XCircle className="h-9 w-9" />
            </div>
            <span className="mt-6 block text-xs uppercase tracking-[0.26em] text-red-300">
              Payment Unsuccessful
            </span>
            <h1 className="mt-2 font-serif text-4xl text-cream">
              Transaction Failed
            </h1>
            <DiamondDivider className="my-5" />
            <p className="text-sm text-cream-muted/85">{failureReason}</p>
            <p className="mt-2 text-xs text-silver">
              No funds were captured. Your bag items are safely saved so you can retry immediately.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
              <button
                type="button"
                onClick={() => setStage('form')}
                className="btn-luxury-solid"
              >
                Retry Payment
              </button>
              <button
                type="button"
                onClick={onBackHome}
                className="btn-luxury"
              >
                Return Home
              </button>
            </div>
          </motion.div>
        ) : stage === 'sandbox_choice' ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto max-w-xl border border-amber-400/40 bg-obsidian-card p-8 sm:p-10 text-center"
          >
            <AlertTriangle className="mx-auto h-10 w-10 text-amber-300 mb-4" />
            <h2 className="font-serif text-3xl text-cream">
              Razorpay Server Not Configured Yet
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-cream-muted/85">
              {sandboxNote}
            </p>
            <div className="mt-5 border border-gold/20 bg-obsidian p-4 text-left text-xs text-silver space-y-1.5">
              <p className="text-gold font-semibold uppercase tracking-wider">
                To enable real Razorpay UPI &amp; Cards:
              </p>
              <p>1. Set your Razorpay server keys inside `.env` (never prefixed with `VITE_`).</p>
              <p>2. Run `npm run server` alongside `npm run dev` (or `npm run dev:all`).</p>
            </div>
            <p className="mt-5 text-xs text-silver">
              For testing the end-to-end UI flow (confirmation, failure screen, live tracking &amp; admin orders), choose a sandbox outcome below:
            </p>
            <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
              <button
                type="button"
                disabled={processing}
                onClick={() => handleSandboxComplete('success')}
                className="btn-luxury-solid !py-3 !px-5 !text-[10.5px]"
              >
                {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Simulate Verified Order'}
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={() => handleSandboxComplete('fail')}
                className="border border-red-400/45 px-5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-red-200 hover:bg-red-500/20"
              >
                Simulate Failed Payment
              </button>
            </div>
            <button
              type="button"
              onClick={() => setStage('form')}
              className="mt-5 text-xs uppercase tracking-[0.2em] text-silver hover:text-gold"
            >
              Back to Checkout Form
            </button>
          </motion.div>
        ) : items.length === 0 ? (
          <div className="mx-auto max-w-md border border-gold/20 bg-obsidian-card p-10 text-center">
            <h1 className="font-serif text-3xl text-cream">No items to checkout</h1>
            <p className="mt-2 text-sm text-silver">
              Add dishes from our menu before proceeding to payment.
            </p>
            <button type="button" onClick={onBackHome} className="btn-luxury mt-6">
              Browse Menu
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Delivery Form */}
            <form onSubmit={handlePayWithRazorpay} className="lg:col-span-7 space-y-8" noValidate>
              <div>
                <span className="section-subtitle">Secure Checkout</span>
                <h1 className="mt-2 font-serif text-4xl sm:text-5xl text-cream">
                  Complete Your Order
                </h1>
                <DiamondDivider align="left" className="mt-4" />
              </div>

              {/* Order Type */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'delivery', label: 'Doorstep Delivery', sub: '35–45 min insulated', icon: Truck },
                  { id: 'pickup', label: 'Self Pickup', sub: 'Ready in 20–25 min', icon: Store },
                ].map(({ id, label, sub, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setOrderType(id)}
                    className={`flex items-start gap-3 border p-4 text-left transition-colors ${
                      orderType === id
                        ? 'border-gold bg-gold/10 text-cream'
                        : 'border-white/15 bg-obsidian-card text-silver hover:border-gold/40'
                    }`}
                  >
                    <Icon className="mt-0.5 h-5 w-5 text-gold shrink-0" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.18em]">
                        {label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-silver">{sub}</p>
                    </div>
                  </button>
                ))}
              </div>

              {/* Customer Info */}
              <div className="border border-gold/15 bg-obsidian-card/70 p-6 space-y-4">
                <h2 className="font-serif text-2xl text-cream">
                  Customer Information
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Aarav Mehta"
                      className={`input-luxury ${errors.name ? '!border-red-400' : ''}`}
                    />
                    {errors.name && <p className="mt-1 text-xs text-red-300">{errors.name}</p>}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="9876543210"
                      className={`input-luxury ${errors.phone ? '!border-red-400' : ''}`}
                    />
                    {errors.phone && <p className="mt-1 text-xs text-red-300">{errors.phone}</p>}
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="guest@example.com"
                      className={`input-luxury ${errors.email ? '!border-red-400' : ''}`}
                    />
                    {errors.email && <p className="mt-1 text-xs text-red-300">{errors.email}</p>}
                  </div>
                </div>

                {orderType === 'delivery' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                        Delivery Address *
                      </label>
                      <input
                        type="text"
                        value={form.address}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                        placeholder="Apartment, Street, Landmark"
                        className={`input-luxury ${errors.address ? '!border-red-400' : ''}`}
                      />
                      {errors.address && <p className="mt-1 text-xs text-red-300">{errors.address}</p>}
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                        City *
                      </label>
                      <input
                        type="text"
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                        placeholder="Mumbai"
                        className={`input-luxury ${errors.city ? '!border-red-400' : ''}`}
                      />
                      {errors.city && <p className="mt-1 text-xs text-red-300">{errors.city}</p>}
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                        PIN Code *
                      </label>
                      <input
                        type="text"
                        value={form.pincode}
                        onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                        placeholder="400001"
                        className={`input-luxury ${errors.pincode ? '!border-red-400' : ''}`}
                      />
                      {errors.pincode && <p className="mt-1 text-xs text-red-300">{errors.pincode}</p>}
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                    Kitchen / Delivery Notes (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Cutlery preferences, spice notes, gate instructions..."
                    className="input-luxury resize-none"
                  />
                </div>
              </div>

              {/* Payment Method Card */}
              <div className="border border-gold/25 bg-obsidian-card p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="h-6 w-6 text-gold" />
                    <div>
                      <h2 className="font-serif text-2xl text-cream">
                        Razorpay Secure Payment
                      </h2>
                      <p className="text-xs text-silver">
                        Server-verified HMAC-SHA256 checkout. Secrets never leave the backend.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 text-[10.5px] uppercase tracking-wider text-cream-muted">
                  <span className="inline-flex items-center gap-1.5 border border-white/15 bg-obsidian px-2.5 py-1">
                    <Smartphone className="h-3.5 w-3.5 text-gold" /> UPI / GPay / PhonePe
                  </span>
                  <span className="inline-flex items-center gap-1.5 border border-white/15 bg-obsidian px-2.5 py-1">
                    <CreditCard className="h-3.5 w-3.5 text-gold" /> Cards &amp; NetBanking
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={processing}
                  className="btn-luxury-solid mt-6 w-full"
                >
                  {processing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Connecting to Razorpay...
                    </>
                  ) : (
                    <>Pay {formatPrice(totals.totalAmount)} via Razorpay</>
                  )}
                </button>
              </div>
            </form>

            {/* Order Summary Column */}
            <aside className="lg:col-span-5">
              <div className="sticky top-24 border border-gold/25 bg-obsidian-card p-6 sm:p-8 space-y-6">
                <h2 className="font-serif text-3xl text-cream">Order Summary</h2>

                <div className="max-h-72 overflow-y-auto divide-y divide-white/10 pr-1">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="h-12 w-12 shrink-0 object-cover border border-gold/15"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-cream">{item.name}</p>
                          <p className="text-xs text-silver">
                            {item.quantity} × {formatPrice(item.price)}
                          </p>
                        </div>
                      </div>
                      <span className="font-serif text-lg text-gold shrink-0">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Coupon */}
                {appliedCoupon && totals.validCoupon ? (
                  <div className="flex items-center justify-between border border-emerald-400/40 bg-emerald-950/25 px-3.5 py-2.5 text-xs">
                    <span className="text-emerald-200">
                      <strong className="font-mono">{appliedCoupon.code}</strong> applied (−
                      {formatPrice(totals.discountAmount)})
                    </span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-silver hover:text-cream"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="space-y-1.5">
                    <div className="flex">
                      <div className="relative flex-1">
                        <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gold/75" />
                        <input
                          type="text"
                          value={couponCode}
                          onChange={(e) => {
                            setCouponCode(e.target.value.toUpperCase());
                            setCouponErr('');
                          }}
                          placeholder="Have a coupon? AURELIA20"
                          className="input-luxury !pl-9 !py-2.5 !text-xs font-mono uppercase !border-r-0"
                        />
                      </div>
                      <button
                        type="submit"
                        className="border border-gold/60 bg-gold/10 px-4 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold hover:bg-gold hover:text-obsidian"
                      >
                        Apply
                      </button>
                    </div>
                    {couponErr && <p className="text-xs text-red-300">{couponErr}</p>}
                  </form>
                )}

                <div className="space-y-2 border-t border-white/10 pt-4 text-sm text-cream-muted">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatPrice(totals.subtotal)}</span>
                  </div>
                  {totals.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-300">
                      <span>Discount ({totals.validCoupon?.code})</span>
                      <span>−{formatPrice(totals.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>GST (5%)</span>
                    <span>{formatPrice(totals.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{orderType === 'pickup' ? 'Pickup Fee' : 'Delivery'}</span>
                    <span>
                      {totals.deliveryCharge === 0 ? (
                        <span className="text-emerald-300">FREE</span>
                      ) : (
                        formatPrice(totals.deliveryCharge)
                      )}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-gold/20 pt-3 text-base text-cream">
                    <span>Grand Total</span>
                    <span className="font-serif text-3xl text-gold">
                      {formatPrice(totals.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
