/**
 * Aurelia Restaurant — Secure Backend API (Node.js + Express)
 *
 * Responsibilities:
 *  - Authoritative server-side cart pricing & coupon validation
 *  - Razorpay order creation & HMAC-SHA256 payment signature verification
 *  - Live order lookup (for Order Tracking screen)
 *  - Reservation confirmation emails via Nodemailer (when SMTP is configured)
 *
 * Secret keys (RAZORPAY_KEY_SECRET, SUPABASE_SERVICE_ROLE_KEY, SMTP_PASS)
 * live strictly on the server and are never exposed to frontend bundles.
 */

import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import Razorpay from 'razorpay';
import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';
import {
  INITIAL_MENU_ITEMS,
  INITIAL_COUPONS,
} from '../src/data/restaurantData.js';

const PORT = Number(process.env.PORT) || 5000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const isSupabaseReady = Boolean(
  SUPABASE_URL &&
    SUPABASE_SERVICE_KEY &&
    !SUPABASE_URL.includes('YOUR_PROJECT_REF') &&
    !SUPABASE_SERVICE_KEY.includes('YOUR_SUPABASE_SERVICE_ROLE_KEY')
);

const supabaseAdmin = isSupabaseReady
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null;

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
const isRazorpayReady = Boolean(
  RAZORPAY_KEY_ID &&
    RAZORPAY_KEY_SECRET &&
    !RAZORPAY_KEY_ID.includes('YOUR_KEY_ID') &&
    !RAZORPAY_KEY_SECRET.includes('YOUR_RAZORPAY_KEY_SECRET')
);

const razorpayClient = isRazorpayReady
  ? new Razorpay({
      key_id: RAZORPAY_KEY_ID,
      key_secret: RAZORPAY_KEY_SECRET,
    })
  : null;

const SMTP_HOST = process.env.SMTP_HOST || '';
const SMTP_PORT = Number(process.env.SMTP_PORT) || 587;
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const EMAIL_FROM =
  process.env.EMAIL_FROM || 'Aurelia Dining <concierge@aureliadining.com>';
const isEmailReady = Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS);

const mailTransporter = isEmailReady
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_PORT === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    })
  : null;

const app = express();
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || origin === CORS_ORIGIN || /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
        return cb(null, true);
      }
      return cb(new Error('Origin blocked by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

// =============================================================================
// ROLE-BASED ACCESS CONTROL MIDDLEWARE (Admin API protection)
// =============================================================================
async function requireAdmin(req, res, next) {
  try {
    if (!supabaseAdmin) {
      return res.status(503).json({
        error: 'Supabase auth backend is not configured on the server.',
      });
    }
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    if (!token) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
    if (userErr || !userData?.user) {
      return res.status(401).json({ error: 'Invalid or expired session token.' });
    }
    const { data: profile, error: profErr } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (profErr || profile?.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: admin role required.' });
    }
    req.user = userData.user;
    return next();
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Authorization check failed.' });
  }
}

app.get('/api/admin/summary', requireAdmin, async (_req, res) => {
  try {
    const [ordersRes, resvRes, menuRes] = await Promise.all([
      supabaseAdmin.from('orders').select('total_amount, status'),
      supabaseAdmin.from('reservations').select('status'),
      supabaseAdmin.from('menu_items').select('id', { count: 'exact', head: true }),
    ]);
    const orders = ordersRes.data || [];
    const revenue = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
    return res.json({
      totalOrders: orders.length,
      totalRevenue: roundMoney(revenue),
      totalReservations: (resvRes.data || []).length,
      totalMenuItems: menuRes.count || 0,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// =============================================================================
// SHARED AUTHORITATIVE PRICING & COUPON HELPERS
// =============================================================================
const TAX_RATE = 0.05; // 5% GST
const DELIVERY_FEE = 79;
const FREE_DELIVERY_THRESHOLD = 1500;

function roundMoney(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function generateOrderNumber() {
  const random = Math.floor(1000 + Math.random() * 9000);
  const tail = String(Date.now()).slice(-3);
  return `AUR-ORD-${random}${tail}`;
}

async function getAuthoritativeMenuMap() {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('menu_items')
      .select('id, name, price, category, image_url, is_available');
    if (!error && Array.isArray(data) && data.length > 0) {
      return new Map(data.map((i) => [String(i.id), i]));
    }
  }
  return new Map(INITIAL_MENU_ITEMS.map((i) => [String(i.id), i]));
}

async function findCouponByCode(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) return null;

  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('coupons')
      .select('*')
      .eq('code', code)
      .maybeSingle();
    if (!error && data) return data;
  }

  return INITIAL_COUPONS.find((c) => c.code.toUpperCase() === code) || null;
}

function evaluateCoupon(coupon, subtotal) {
  if (!coupon) return { valid: false, message: 'Coupon code not found.' };
  if (coupon.is_active === false) {
    return { valid: false, message: 'This coupon is no longer active.' };
  }
  if (coupon.expires_at) {
    const today = new Date().toISOString().slice(0, 10);
    if (String(coupon.expires_at).slice(0, 10) < today) {
      return { valid: false, message: 'This coupon has expired.' };
    }
  }
  if (
    coupon.usage_limit &&
    Number(coupon.used_count || 0) >= Number(coupon.usage_limit)
  ) {
    return { valid: false, message: 'This coupon has reached its usage limit.' };
  }
  const minOrder = Number(coupon.min_order_amount || 0);
  if (subtotal < minOrder) {
    return {
      valid: false,
      message: `Minimum order amount of ₹${minOrder} required for ${coupon.code}.`,
    };
  }

  let discount = 0;
  if (coupon.discount_type === 'percentage') {
    discount = (subtotal * Number(coupon.discount_value)) / 100;
    if (coupon.max_discount !== null && coupon.max_discount !== undefined) {
      discount = Math.min(discount, Number(coupon.max_discount));
    }
  } else {
    discount = Number(coupon.discount_value);
  }
  discount = roundMoney(Math.min(discount, subtotal));

  return {
    valid: true,
    discount,
    coupon: {
      code: coupon.code,
      description: coupon.description,
      discount_type: coupon.discount_type,
      discount_value: Number(coupon.discount_value),
      min_order_amount: minOrder,
      max_discount: coupon.max_discount ? Number(coupon.max_discount) : null,
      expires_at: coupon.expires_at || null,
    },
    message: `Coupon ${coupon.code} applied! You saved ₹${discount}.`,
  };
}

function computeBreakdown(subtotal, discountAmount, orderType) {
  const taxable = Math.max(0, roundMoney(subtotal - discountAmount));
  const taxAmount = roundMoney(taxable * TAX_RATE);
  const deliveryCharge =
    orderType === 'pickup' || taxable === 0 || taxable >= FREE_DELIVERY_THRESHOLD
      ? 0
      : DELIVERY_FEE;
  const totalAmount = roundMoney(taxable + taxAmount + deliveryCharge);
  return {
    subtotal: roundMoney(subtotal),
    discountAmount: roundMoney(discountAmount),
    taxAmount,
    deliveryCharge,
    totalAmount,
  };
}

// =============================================================================
// ROUTES
// =============================================================================
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    services: {
      razorpayConfigured: isRazorpayReady,
      supabaseConfigured: isSupabaseReady,
      emailConfigured: isEmailReady,
    },
  });
});

app.post('/api/coupons/validate', async (req, res) => {
  try {
    const { code, subtotal } = req.body || {};
    const numSubtotal = Number(subtotal);
    if (!code || Number.isNaN(numSubtotal) || numSubtotal < 0) {
      return res.status(400).json({
        valid: false,
        message: 'Provide a valid coupon code and cart subtotal.',
      });
    }
    const coupon = await findCouponByCode(code);
    const result = evaluateCoupon(coupon, numSubtotal);
    return res.status(result.valid ? 200 : 400).json(result);
  } catch (err) {
    return res.status(500).json({
      valid: false,
      message: err.message || 'Failed to validate coupon.',
    });
  }
});

app.post('/api/payments/create-order', async (req, res) => {
  try {
    const { items, customer, orderType = 'delivery', couponCode = '' } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart cannot be empty.' });
    }
    if (!customer?.name || !customer?.email || !customer?.phone) {
      return res
        .status(400)
        .json({ error: 'Customer name, email, and phone are required.' });
    }

    const menuMap = await getAuthoritativeMenuMap();
    const normalizedItems = [];
    let subtotal = 0;

    for (const raw of items) {
      const qty = Math.floor(Number(raw.quantity));
      if (!qty || qty < 1 || qty > 50) {
        return res.status(400).json({ error: 'Invalid item quantity.' });
      }
      const catalogItem = menuMap.get(String(raw.id));
      if (!catalogItem || catalogItem.is_available === false) {
        return res
          .status(400)
          .json({ error: `Item unavailable: ${raw.name || raw.id}` });
      }
      const unitPrice = roundMoney(catalogItem.price);
      const lineTotal = roundMoney(unitPrice * qty);
      subtotal += lineTotal;
      normalizedItems.push({
        id: catalogItem.id,
        name: catalogItem.name,
        category: catalogItem.category,
        price: unitPrice,
        quantity: qty,
        line_total: lineTotal,
        image_url: catalogItem.image_url,
      });
    }

    let appliedCoupon = null;
    let discountAmount = 0;
    if (couponCode) {
      const coupon = await findCouponByCode(couponCode);
      const result = evaluateCoupon(coupon, subtotal);
      if (!result.valid) {
        return res.status(400).json({ error: result.message });
      }
      appliedCoupon = result.coupon.code;
      discountAmount = result.discount;
    }

    const breakdown = computeBreakdown(subtotal, discountAmount, orderType);
    const amountPaise = Math.round(breakdown.totalAmount * 100);
    const orderNumber = generateOrderNumber();
    const initialHistory = [
      {
        stage: 'placed',
        label: 'Order Placed',
        timestamp: new Date().toISOString(),
        note: 'Order received by Aurelia kitchen.',
      },
    ];

    if (!isRazorpayReady || !razorpayClient) {
      return res.status(503).json({
        configured: false,
        error:
          'Razorpay credentials are not configured on the server yet. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env to process live/test gateway payments.',
      });
    }

    const rzpOrder = await razorpayClient.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: orderNumber,
      notes: {
        customer_name: String(customer.name).slice(0, 60),
        order_type: orderType,
        coupon_code: appliedCoupon || 'NONE',
      },
    });

    if (supabaseAdmin) {
      const { error: dbErr } = await supabaseAdmin.from('orders').insert([
        {
          order_number: orderNumber,
          customer_name: customer.name.trim(),
          customer_email: customer.email.trim().toLowerCase(),
          customer_phone: customer.phone.trim(),
          order_type: orderType,
          delivery_address: customer.address?.trim() || '',
          delivery_city: customer.city?.trim() || '',
          delivery_pincode: customer.pincode?.trim() || '',
          notes: customer.notes?.trim() || '',
          items: normalizedItems,
          subtotal: breakdown.subtotal,
          discount_amount: breakdown.discountAmount,
          coupon_code: appliedCoupon,
          tax_amount: breakdown.taxAmount,
          delivery_charge: breakdown.deliveryCharge,
          total_amount: breakdown.totalAmount,
          payment_method: 'razorpay',
          payment_status: 'pending',
          razorpay_order_id: rzpOrder.id,
          status: 'placed',
          status_history: initialHistory,
        },
      ]);
      if (dbErr) {
        return res.status(500).json({ error: dbErr.message });
      }
    }

    return res.json({
      configured: true,
      orderNumber,
      razorpayOrderId: rzpOrder.id,
      amountPaise,
      currency: 'INR',
      keyId: RAZORPAY_KEY_ID, // Public key ID only — NEVER return RAZORPAY_KEY_SECRET
      breakdown,
      items: normalizedItems,
      couponCode: appliedCoupon,
    });
  } catch (err) {
    return res.status(500).json({
      error: err.message || 'Unable to create Razorpay order.',
    });
  }
});

app.post('/api/payments/verify', async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderNumber,
    } = req.body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res
        .status(400)
        .json({ verified: false, error: 'Missing Razorpay verification fields.' });
    }

    if (!isRazorpayReady) {
      return res.status(503).json({
        verified: false,
        error: 'Razorpay verification is unavailable: server secret not configured.',
      });
    }

    const expectedSig = crypto
      .createHmac('sha256', RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const sigBuf = Buffer.from(String(razorpay_signature), 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    const isMatch =
      sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

    if (!isMatch) {
      if (supabaseAdmin && razorpay_order_id) {
        await supabaseAdmin
          .from('orders')
          .update({ payment_status: 'failed' })
          .eq('razorpay_order_id', razorpay_order_id);
      }
      return res.status(400).json({
        verified: false,
        error: 'Payment signature mismatch. Possible tampering detected.',
      });
    }

    if (supabaseAdmin) {
      const { data: existing } = await supabaseAdmin
        .from('orders')
        .select('status_history, coupon_code')
        .eq('razorpay_order_id', razorpay_order_id)
        .maybeSingle();

      const nextHistory = [
        ...(Array.isArray(existing?.status_history) ? existing.status_history : []),
        {
          stage: 'confirmed',
          label: 'Order Confirmed',
          timestamp: new Date().toISOString(),
          note: `Payment verified (${razorpay_payment_id}).`,
        },
      ];

      await supabaseAdmin
        .from('orders')
        .update({
          payment_status: 'paid',
          razorpay_payment_id,
          status: 'confirmed',
          status_history: nextHistory,
        })
        .eq('razorpay_order_id', razorpay_order_id);

      if (existing?.coupon_code) {
        const { data: couponRow } = await supabaseAdmin
          .from('coupons')
          .select('used_count')
          .eq('code', existing.coupon_code)
          .maybeSingle();
        if (couponRow) {
          await supabaseAdmin
            .from('coupons')
            .update({ used_count: Number(couponRow.used_count || 0) + 1 })
            .eq('code', existing.coupon_code);
        }
      }
    }

    return res.json({
      verified: true,
      orderNumber,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
    });
  } catch (err) {
    return res.status(500).json({
      verified: false,
      error: err.message || 'Signature verification failed.',
    });
  }
});

app.post('/api/payments/fail', async (req, res) => {
  try {
    const { razorpay_order_id } = req.body || {};
    if (supabaseAdmin && razorpay_order_id) {
      await supabaseAdmin
        .from('orders')
        .update({ payment_status: 'failed' })
        .eq('razorpay_order_id', razorpay_order_id);
    }
    return res.json({ recorded: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/orders/:orderNumber', async (req, res) => {
  try {
    const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
    if (!orderNumber) {
      return res.status(400).json({ error: 'Order number is required.' });
    }
    if (!supabaseAdmin) {
      return res.status(404).json({
        error: 'Supabase server storage is not configured; using local Demo tracking.',
      });
    }
    const { data, error } = await supabaseAdmin
      .from('orders')
      .select(
        'order_number, customer_name, order_type, delivery_city, items, subtotal, discount_amount, coupon_code, tax_amount, delivery_charge, total_amount, payment_status, razorpay_payment_id, status, status_history, created_at, updated_at'
      )
      .eq('order_number', orderNumber)
      .maybeSingle();

    if (error) return res.status(500).json({ error: error.message });
    if (!data) return res.status(404).json({ error: `Order ${orderNumber} not found.` });
    return res.json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/reservations/notify', async (req, res) => {
  try {
    const {
      confirmation_code,
      name,
      email,
      reservation_date,
      reservation_time,
      guests,
      seating,
      special_requests,
    } = req.body || {};

    if (!email || !confirmation_code || !name) {
      return res.status(400).json({
        emailSent: false,
        reason: 'Missing required reservation details.',
      });
    }

    if (!isEmailReady || !mailTransporter) {
      return res.json({
        emailSent: false,
        reason: 'SMTP email integration is not configured yet.',
      });
    }

    const html = `
      <div style="background:#0E0D0B;color:#F5EFE6;font-family:Georgia,serif;padding:32px;border:1px solid #E4C590;">
        <h1 style="color:#E4C590;letter-spacing:0.2em;margin:0 0 8px;">AURELIA</h1>
        <p style="font-family:sans-serif;font-size:11px;letter-spacing:0.28em;text-transform:uppercase;color:#C7BFB1;margin:0 0 24px;">Hearth &amp; Table · Reservation Confirmed</p>
        <p style="font-family:sans-serif;font-size:15px;">Dear ${name},</p>
        <p style="font-family:sans-serif;font-size:14px;line-height:1.6;color:#C7BFB1;">
          We have received your table reservation request. Our maître d’ looks forward to welcoming you.
        </p>
        <div style="background:#171613;border:1px solid rgba(228,197,144,0.3);padding:18px;margin:20px 0;font-family:sans-serif;font-size:13px;">
          <p><strong style="color:#E4C590;">Reference ID:</strong> ${confirmation_code}</p>
          <p><strong style="color:#E4C590;">Date:</strong> ${reservation_date}</p>
          <p><strong style="color:#E4C590;">Time:</strong> ${reservation_time}</p>
          <p><strong style="color:#E4C590;">Guests:</strong> ${guests} (${seating || 'Main Dining'})</p>
          ${special_requests ? `<p><strong style="color:#E4C590;">Requests:</strong> ${special_requests}</p>` : ''}
        </div>
        <p style="font-family:sans-serif;font-size:12px;color:#A6A29A;">If you need to adjust your booking, please reply to this email or contact us via WhatsApp.</p>
      </div>
    `;

    await mailTransporter.sendMail({
      from: EMAIL_FROM,
      to: email,
      subject: `Aurelia Reservation Request · ${confirmation_code}`,
      html,
    });

    if (supabaseAdmin) {
      await supabaseAdmin
        .from('reservations')
        .update({ email_sent: true })
        .eq('confirmation_code', confirmation_code);
    }

    return res.json({ emailSent: true });
  } catch (err) {
    return res.status(500).json({
      emailSent: false,
      reason: err.message || 'Failed to send confirmation email.',
    });
  }
});

app.listen(PORT, () => {
  console.log(`Aurelia API listening on http://127.0.0.1:${PORT}`);
  console.log(
    `  Razorpay: ${isRazorpayReady ? 'configured' : 'not configured'} | Supabase: ${
      isSupabaseReady ? 'configured' : 'fallback catalog'
    } | SMTP: ${isEmailReady ? 'configured' : 'not configured'}`
  );
});
