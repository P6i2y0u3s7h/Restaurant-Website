import {
  supabase,
  isSupabaseConfigured,
  STORAGE_BUCKET,
  resolveFoodImageUrl,
} from '../lib/supabase';
import {
  INITIAL_MENU_ITEMS,
  INITIAL_DEMO_RESERVATIONS,
  INITIAL_CATEGORIES,
  INITIAL_COUPONS,
  INITIAL_DEMO_ORDERS,
} from '../data/restaurantData';
import { evaluateCouponLocally, ORDER_STAGES } from '../lib/format';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

// Bump version key so newly enriched v2 INR catalog initializes cleanly in Demo Mode
const LS_MENU_KEY = 'aurelia_demo_menu_v2';
const LS_CATS_KEY = 'aurelia_demo_categories_v2';
const LS_COUPONS_KEY = 'aurelia_demo_coupons_v2';
const LS_ORDERS_KEY = 'aurelia_demo_orders_v2';
const LS_RES_KEY = 'aurelia_demo_reservations_v2';
const LS_NEWSLETTER_KEY = 'aurelia_demo_newsletter_v2';
const LS_ADMIN_SESSION_KEY = 'aurelia_demo_admin_session_v1';
const LS_MY_ORDERS_KEY = 'aurelia_recent_order_numbers_v2';

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function generateConfirmationCode() {
  const year = new Date().getFullYear();
  const num = Math.floor(1000 + Math.random() * 9000);
  return `AUR-${year}-${num}`;
}

export function generateOrderNumber() {
  const num = Math.floor(1000 + Math.random() * 9000);
  const tail = String(Date.now()).slice(-2);
  return `AUR-ORD-${num}${tail}`;
}

function normalizeMenuItem(item) {
  return {
    ...item,
    price: Number(item.price),
    original_price:
      item.original_price !== null &&
      item.original_price !== '' &&
      item.original_price !== undefined
        ? Number(item.original_price)
        : null,
    rating: Number(item.rating ?? 4.8),
    review_count: Number(item.review_count ?? 64),
    popularity_score: Number(item.popularity_score ?? 80),
    is_bestseller: Boolean(item.is_bestseller),
    is_todays_special: Boolean(item.is_todays_special),
    seasonal_collection: item.seasonal_collection || null,
    dietary_tags: Array.isArray(item.dietary_tags) ? item.dietary_tags : [],
    image_url: resolveFoodImageUrl(item.image_url || item.image_path),
  };
}

// Track user's recent order numbers for fast order tracking recall
export function saveRecentOrderNumber(orderNumber) {
  const list = readJson(LS_MY_ORDERS_KEY, []);
  const next = [orderNumber, ...list.filter((n) => n !== orderNumber)].slice(0, 6);
  writeJson(LS_MY_ORDERS_KEY, next);
}

export function getRecentOrderNumbers() {
  return readJson(LS_MY_ORDERS_KEY, []);
}

// =============================================================================
// BACKEND HEALTH CHECK
// =============================================================================
export async function checkBackendHealth() {
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    if (!res.ok) return { reachable: false, services: {} };
    const data = await res.json();
    return { reachable: true, services: data.services || {} };
  } catch {
    return { reachable: false, services: {} };
  }
}

// =============================================================================
// CATEGORIES API
// =============================================================================
export async function fetchCategories({ includeInactive = false } = {}) {
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true });
    if (!includeInactive) query = query.eq('is_active', true);
    const { data, error } = await query;
    if (!error && data && data.length > 0) return data;
  }

  let cats = readJson(LS_CATS_KEY, null);
  if (!cats || !Array.isArray(cats) || cats.length === 0) {
    cats = INITIAL_CATEGORIES;
    writeJson(LS_CATS_KEY, cats);
  }
  const filtered = includeInactive ? cats : cats.filter((c) => c.is_active !== false);
  return filtered.slice().sort((a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99));
}

export async function createCategory(payload) {
  const name = payload.name.trim();
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const record = {
    name,
    slug,
    description: payload.description?.trim() || '',
    sort_order: Number(payload.sort_order) || 10,
    is_active: payload.is_active !== false,
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('categories')
      .insert([record])
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  const list = readJson(LS_CATS_KEY, INITIAL_CATEGORIES.slice());
  if (list.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
    throw new Error('Category already exists.');
  }
  const saved = { ...record, id: `cat-${Date.now()}` };
  writeJson(LS_CATS_KEY, [...list, saved]);
  return saved;
}

export async function updateCategory(id, payload) {
  const name = payload.name.trim();
  const record = {
    name,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    description: payload.description?.trim() || '',
    sort_order: Number(payload.sort_order) || 10,
    is_active: payload.is_active !== false,
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('categories')
      .update(record)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  const list = readJson(LS_CATS_KEY, INITIAL_CATEGORIES.slice());
  const next = list.map((c) => (c.id === id ? { ...c, ...record } : c));
  writeJson(LS_CATS_KEY, next);
  return next.find((c) => c.id === id);
}

export async function deleteCategory(id) {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return true;
  }
  const list = readJson(LS_CATS_KEY, INITIAL_CATEGORIES.slice());
  writeJson(LS_CATS_KEY, list.filter((c) => c.id !== id));
  return true;
}

// =============================================================================
// MENU ITEMS API
// =============================================================================
export async function fetchMenuItems({ includeUnavailable = false } = {}) {
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('menu_items')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (!includeUnavailable) {
      query = query.eq('is_available', true);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message || 'Unable to load menu items.');
    if (!data || data.length === 0) {
      return INITIAL_MENU_ITEMS.map(normalizeMenuItem);
    }
    return data.map(normalizeMenuItem);
  }

  let items = readJson(LS_MENU_KEY, null);
  if (!items || !Array.isArray(items) || items.length === 0) {
    items = INITIAL_MENU_ITEMS;
    writeJson(LS_MENU_KEY, items);
  }
  const filtered = includeUnavailable
    ? items
    : items.filter((i) => i.is_available !== false);
  return filtered
    .slice()
    .sort((a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99))
    .map(normalizeMenuItem);
}

export async function createMenuItem(payload) {
  const cleanPayload = {
    name: payload.name.trim(),
    category: payload.category,
    description: payload.description.trim(),
    price: Number(payload.price),
    original_price: payload.original_price ? Number(payload.original_price) : null,
    badge: payload.badge?.trim() || null,
    image_url: payload.image_url || '/images/hero-steak.jpg',
    image_path: payload.image_path || null,
    dietary_tags: payload.dietary_tags || [],
    pairing_note: payload.pairing_note?.trim() || null,
    rating: Number(payload.rating) || 4.8,
    review_count: Number(payload.review_count) || 0,
    popularity_score: Number(payload.popularity_score) || 85,
    is_special: Boolean(payload.is_special),
    is_featured_dish: Boolean(payload.is_featured_dish),
    is_bestseller: Boolean(payload.is_bestseller),
    is_todays_special: Boolean(payload.is_todays_special),
    seasonal_collection: payload.seasonal_collection?.trim() || null,
    is_available: payload.is_available !== false,
    sort_order: Number(payload.sort_order) || 50,
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('menu_items')
      .insert([cleanPayload])
      .select()
      .single();
    if (error) throw new Error(error.message || 'Failed to add menu item.');
    return normalizeMenuItem(data);
  }

  const items = readJson(LS_MENU_KEY, INITIAL_MENU_ITEMS.slice());
  const nextItem = {
    ...cleanPayload,
    id: `item-${Date.now()}`,
    created_at: new Date().toISOString(),
  };
  const updated = nextItem.is_featured_dish
    ? items.map((i) => ({ ...i, is_featured_dish: false })).concat(nextItem)
    : items.concat(nextItem);
  writeJson(LS_MENU_KEY, updated);
  return normalizeMenuItem(nextItem);
}

export async function updateMenuItem(id, payload) {
  const cleanPayload = {
    name: payload.name.trim(),
    category: payload.category,
    description: payload.description.trim(),
    price: Number(payload.price),
    original_price: payload.original_price ? Number(payload.original_price) : null,
    badge: payload.badge?.trim() || null,
    image_url: payload.image_url,
    image_path: payload.image_path || null,
    dietary_tags: payload.dietary_tags || [],
    pairing_note: payload.pairing_note?.trim() || null,
    rating: Number(payload.rating) || 4.8,
    review_count: Number(payload.review_count) || 0,
    popularity_score: Number(payload.popularity_score) || 85,
    is_special: Boolean(payload.is_special),
    is_featured_dish: Boolean(payload.is_featured_dish),
    is_bestseller: Boolean(payload.is_bestseller),
    is_todays_special: Boolean(payload.is_todays_special),
    seasonal_collection: payload.seasonal_collection?.trim() || null,
    is_available: payload.is_available !== false,
    sort_order: Number(payload.sort_order) || 50,
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('menu_items')
      .update(cleanPayload)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message || 'Failed to update menu item.');
    return normalizeMenuItem(data);
  }

  const items = readJson(LS_MENU_KEY, INITIAL_MENU_ITEMS.slice());
  const updated = items.map((item) => {
    if (item.id === id) {
      return { ...item, ...cleanPayload, updated_at: new Date().toISOString() };
    }
    if (cleanPayload.is_featured_dish && item.is_featured_dish) {
      return { ...item, is_featured_dish: false };
    }
    return item;
  });
  writeJson(LS_MENU_KEY, updated);
  return normalizeMenuItem(updated.find((i) => i.id === id));
}

export async function deleteMenuItem(id, imagePath = null) {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('menu_items').delete().eq('id', id);
    if (error) throw new Error(error.message || 'Failed to delete menu item.');
    if (imagePath && imagePath.startsWith('menu/')) {
      await supabase.storage.from(STORAGE_BUCKET).remove([imagePath]);
    }
    return true;
  }

  const items = readJson(LS_MENU_KEY, INITIAL_MENU_ITEMS.slice());
  writeJson(
    LS_MENU_KEY,
    items.filter((i) => i.id !== id)
  );
  return true;
}

// =============================================================================
// COUPONS API
// =============================================================================
export async function fetchCoupons({ includeInactive = false } = {}) {
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('coupons')
      .select('*')
      .order('created_at', { ascending: false });
    if (!includeInactive) query = query.eq('is_active', true);
    const { data, error } = await query;
    if (!error && data && data.length > 0) return data;
  }

  let list = readJson(LS_COUPONS_KEY, null);
  if (!list || !Array.isArray(list)) {
    list = INITIAL_COUPONS;
    writeJson(LS_COUPONS_KEY, list);
  }
  return includeInactive ? list : list.filter((c) => c.is_active !== false);
}

export async function validateCouponCode(code, subtotal) {
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) {
    return { valid: false, message: 'Enter a coupon code.' };
  }

  // Prefer Express server-side authoritative validation when reachable
  try {
    const res = await fetch(`${API_BASE}/api/coupons/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: cleanCode, subtotal }),
    });
    if (res.headers.get('content-type')?.includes('application/json')) {
      const data = await res.json();
      return data;
    }
  } catch {
    // Fall back to Supabase/local validation below when Express isn't running
  }

  const coupons = await fetchCoupons({ includeInactive: true });
  const match = coupons.find((c) => c.code.toUpperCase() === cleanCode);
  return evaluateCouponLocally(match, subtotal);
}

export async function saveCoupon(payload, id = null) {
  const record = {
    code: payload.code.trim().toUpperCase(),
    description: payload.description?.trim() || '',
    discount_type: payload.discount_type === 'fixed' ? 'fixed' : 'percentage',
    discount_value: Number(payload.discount_value),
    min_order_amount: Number(payload.min_order_amount || 0),
    max_discount: payload.max_discount ? Number(payload.max_discount) : null,
    expires_at: payload.expires_at || null,
    usage_limit: payload.usage_limit ? Number(payload.usage_limit) : null,
    is_active: payload.is_active !== false,
  };

  if (isSupabaseConfigured && supabase) {
    const q = id
      ? supabase.from('coupons').update(record).eq('id', id)
      : supabase.from('coupons').insert([{ ...record, used_count: 0 }]);
    const { data, error } = await q.select().single();
    if (error) throw new Error(error.message);
    return data;
  }

  const list = readJson(LS_COUPONS_KEY, INITIAL_COUPONS.slice());
  if (id) {
    const next = list.map((c) => (c.id === id ? { ...c, ...record } : c));
    writeJson(LS_COUPONS_KEY, next);
    return next.find((c) => c.id === id);
  }
  if (list.some((c) => c.code.toUpperCase() === record.code)) {
    throw new Error(`Coupon code ${record.code} already exists.`);
  }
  const saved = { ...record, id: `cpn-${Date.now()}`, used_count: 0 };
  writeJson(LS_COUPONS_KEY, [saved, ...list]);
  return saved;
}

export async function deleteCoupon(id) {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('coupons').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return true;
  }
  const list = readJson(LS_COUPONS_KEY, INITIAL_COUPONS.slice());
  writeJson(LS_COUPONS_KEY, list.filter((c) => c.id !== id));
  return true;
}

// =============================================================================
// ORDERS & RAZORPAY PAYMENT API
// =============================================================================
export async function createServerRazorpayOrder(payload) {
  const res = await fetch(`${API_BASE}/api/payments/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw Object.assign(new Error('Backend payment server is offline.'), {
      serverUnavailable: true,
    });
  }
  const data = await res.json();
  if (!res.ok) {
    throw Object.assign(new Error(data.error || 'Could not create payment order.'), {
      notConfigured: data.configured === false,
    });
  }
  return data;
}

export async function verifyServerRazorpayPayment(payload) {
  const res = await fetch(`${API_BASE}/api/payments/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.verified) {
    throw new Error(data.error || 'Payment signature verification failed.');
  }
  return data;
}

export async function recordPaymentFailure(razorpayOrderId) {
  try {
    await fetch(`${API_BASE}/api/payments/fail`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ razorpay_order_id: razorpayOrderId }),
    });
  } catch {
    // ignore offline error
  }
}

export async function saveDemoOrder(orderPayload) {
  const orderNumber = orderPayload.order_number || generateOrderNumber();
  const record = {
    ...orderPayload,
    id: `ord-${Date.now()}`,
    order_number: orderNumber,
    status: orderPayload.status || 'confirmed',
    status_history: orderPayload.status_history || [
      {
        stage: 'placed',
        label: 'Order Placed',
        timestamp: new Date().toISOString(),
        note: 'Order received in Aurelia Demo Sandbox.',
      },
      {
        stage: 'confirmed',
        label: 'Order Confirmed',
        timestamp: new Date().toISOString(),
        note:
          orderPayload.payment_status === 'paid'
            ? 'Payment completed (Sandbox Preview).'
            : 'Awaiting payment confirmation.',
      },
    ],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const list = readJson(LS_ORDERS_KEY, INITIAL_DEMO_ORDERS.slice());
  writeJson(LS_ORDERS_KEY, [record, ...list]);
  saveRecentOrderNumber(orderNumber);

  // Increment demo coupon usage count
  if (record.coupon_code) {
    const coupons = readJson(LS_COUPONS_KEY, INITIAL_COUPONS.slice());
    writeJson(
      LS_COUPONS_KEY,
      coupons.map((c) =>
        c.code === record.coupon_code
          ? { ...c, used_count: Number(c.used_count || 0) + 1 }
          : c
      )
    );
  }
  return record;
}

export async function fetchOrderByNumber(orderNumber) {
  const clean = String(orderNumber || '').trim().toUpperCase();
  if (!clean) throw new Error('Enter an order number.');

  // Try Express server / Supabase live lookup first
  try {
    const res = await fetch(`${API_BASE}/api/orders/${encodeURIComponent(clean)}`);
    if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
      return await res.json();
    }
  } catch {
    // Fall back to local storage lookup below
  }

  const list = readJson(LS_ORDERS_KEY, INITIAL_DEMO_ORDERS);
  const found = list.find((o) => o.order_number?.toUpperCase() === clean);
  if (!found) {
    throw new Error(`Order "${clean}" was not found. Check your order number and try again.`);
  }
  return found;
}

export async function fetchMyOrders({ userId, email }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (isSupabaseConfigured && supabase && (userId || cleanEmail)) {
    let query = supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });
    if (userId && cleanEmail) {
      query = query.or(`user_id.eq.${userId},customer_email.eq.${cleanEmail}`);
    } else if (userId) {
      query = query.eq('user_id', userId);
    } else {
      query = query.eq('customer_email', cleanEmail);
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data || [];
  }

  const list = readJson(LS_ORDERS_KEY, INITIAL_DEMO_ORDERS);
  return list.filter(
    (o) =>
      (userId && o.user_id === userId) ||
      (cleanEmail && String(o.customer_email || '').toLowerCase() === cleanEmail)
  );
}

export async function fetchMyReservations({ userId, email }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (isSupabaseConfigured && supabase && (userId || cleanEmail)) {
    let query = supabase
      .from('reservations')
      .select('*')
      .order('created_at', { ascending: false });
    if (userId && cleanEmail) {
      query = query.or(`user_id.eq.${userId},email.eq.${cleanEmail}`);
    } else if (userId) {
      query = query.eq('user_id', userId);
    } else {
      query = query.eq('email', cleanEmail);
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data || [];
  }

  const list = readJson(LS_RES_KEY, INITIAL_DEMO_RESERVATIONS);
  return list.filter(
    (r) =>
      (userId && r.user_id === userId) ||
      (cleanEmail && String(r.email || '').toLowerCase() === cleanEmail)
  );
}

export async function fetchAllOrders() {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message || 'Unable to load orders.');
    return data || [];
  }

  const list = readJson(LS_ORDERS_KEY, null);
  if (!list || !Array.isArray(list)) {
    writeJson(LS_ORDERS_KEY, INITIAL_DEMO_ORDERS);
    return INITIAL_DEMO_ORDERS;
  }
  return list;
}

export async function updateOrderStatus(order, nextStatus) {
  const stageMeta = ORDER_STAGES.find((s) => s.key === nextStatus);
  const history = [
    ...(Array.isArray(order.status_history) ? order.status_history : []),
    {
      stage: nextStatus,
      label: stageMeta?.label || nextStatus,
      timestamp: new Date().toISOString(),
      note:
        nextStatus === 'cancelled'
          ? 'Order was cancelled by administrator.'
          : stageMeta?.desc || 'Status updated.',
    },
  ];

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('orders')
      .update({ status: nextStatus, status_history: history })
      .eq('id', order.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  const list = readJson(LS_ORDERS_KEY, INITIAL_DEMO_ORDERS.slice());
  const next = list.map((o) =>
    o.id === order.id
      ? { ...o, status: nextStatus, status_history: history, updated_at: new Date().toISOString() }
      : o
  );
  writeJson(LS_ORDERS_KEY, next);
  return next.find((o) => o.id === order.id);
}

// =============================================================================
// SUPABASE STORAGE IMAGE UPLOAD
// =============================================================================
export async function uploadFoodImage(file) {
  const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
  if (!validTypes.includes(file.type)) {
    throw new Error('Please upload a JPG, PNG, WebP, or AVIF image.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image size must be under 5 MB.');
  }

  if (isSupabaseConfigured && supabase) {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const safeName = file.name
      .replace(/\.[^/.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 40);
    const filePath = `menu/${Date.now()}-${safeName}.${ext}`;

    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false,
      });

    if (error) {
      throw new Error(error.message || 'Image upload to Supabase Storage failed.');
    }

    const { data } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(filePath);

    return { publicUrl: data.publicUrl, storagePath: filePath };
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        publicUrl: reader.result,
        storagePath: `demo/${Date.now()}-${file.name}`,
      });
    };
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

// =============================================================================
// RESERVATIONS & EMAIL NOTIFICATION API
// =============================================================================
export async function notifyReservationEmail(reservation) {
  try {
    const res = await fetch(`${API_BASE}/api/reservations/notify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reservation),
    });
    if (!res.ok) return { emailSent: false, reason: 'Notification server returned error.' };
    return await res.json();
  } catch {
    return { emailSent: false, reason: 'Email server not running.' };
  }
}

export async function createReservation(payload) {
  const record = {
    user_id: payload.userId || null,
    confirmation_code: generateConfirmationCode(),
    name: payload.name.trim(),
    phone: payload.phone.trim(),
    email: payload.email.trim().toLowerCase(),
    reservation_date: payload.date,
    reservation_time: payload.time,
    guests: Number(payload.guests),
    seating: payload.seating || 'Main Dining',
    special_requests: payload.specialRequests?.trim() || '',
    booking_channel: payload.bookingChannel || 'web',
    status: 'pending',
    email_sent: false,
  };

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('reservations').insert([record]);
    if (error) {
      throw new Error(error.message || 'Could not submit reservation. Please try again.');
    }
    const emailRes = await notifyReservationEmail(record);
    return {
      ...record,
      email_sent: Boolean(emailRes?.emailSent),
      email_note: emailRes?.reason || '',
      id: `pending-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
  }

  const list = readJson(LS_RES_KEY, INITIAL_DEMO_RESERVATIONS.slice());
  const saved = {
    ...record,
    id: `demo-res-${Date.now()}`,
    created_at: new Date().toISOString(),
  };
  writeJson(LS_RES_KEY, [saved, ...list]);
  const emailRes = await notifyReservationEmail(saved);
  return {
    ...saved,
    email_sent: Boolean(emailRes?.emailSent),
    email_note: emailRes?.reason || '',
  };
}

export async function fetchReservations() {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('reservations')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message || 'Unable to load reservations.');
    return data || [];
  }

  const list = readJson(LS_RES_KEY, null);
  if (!list || !Array.isArray(list)) {
    writeJson(LS_RES_KEY, INITIAL_DEMO_RESERVATIONS);
    return INITIAL_DEMO_RESERVATIONS;
  }
  return list;
}

export async function updateReservationStatus(id, status) {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('reservations')
      .update({ status })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message || 'Failed to update reservation.');
    return data;
  }

  const list = readJson(LS_RES_KEY, INITIAL_DEMO_RESERVATIONS.slice());
  const updated = list.map((r) =>
    r.id === id ? { ...r, status, updated_at: new Date().toISOString() } : r
  );
  writeJson(LS_RES_KEY, updated);
  return updated.find((r) => r.id === id);
}

export async function deleteReservation(id) {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('reservations').delete().eq('id', id);
    if (error) throw new Error(error.message || 'Failed to delete reservation.');
    return true;
  }

  const list = readJson(LS_RES_KEY, INITIAL_DEMO_RESERVATIONS.slice());
  writeJson(LS_RES_KEY, list.filter((r) => r.id !== id));
  return true;
}

// =============================================================================
// NEWSLETTER API
// =============================================================================
export async function subscribeNewsletter(email) {
  const cleanEmail = email.trim().toLowerCase();

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('newsletter_subscribers')
      .insert([{ email: cleanEmail }]);
    if (error) {
      if (error.code === '23505') {
        return { alreadySubscribed: true, email: cleanEmail };
      }
      throw new Error(error.message || 'Subscription failed. Please try again.');
    }
    return { alreadySubscribed: false, email: cleanEmail };
  }

  const list = readJson(LS_NEWSLETTER_KEY, [
    { id: 'sub-1', email: 'elena.v@example.com', created_at: '2026-12-20T18:00:00Z' },
  ]);
  if (list.some((s) => s.email === cleanEmail)) {
    return { alreadySubscribed: true, email: cleanEmail };
  }
  writeJson(LS_NEWSLETTER_KEY, [
    { id: `sub-${Date.now()}`, email: cleanEmail, created_at: new Date().toISOString() },
    ...list,
  ]);
  return { alreadySubscribed: false, email: cleanEmail };
}

export async function fetchNewsletterSubscribers() {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('newsletter_subscribers')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message || 'Failed to load subscribers.');
    return data || [];
  }
  return readJson(LS_NEWSLETTER_KEY, [
    { id: 'sub-1', email: 'elena.v@example.com', created_at: '2026-12-20T18:00:00Z' },
  ]);
}

export async function deleteNewsletterSubscriber(id) {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('newsletter_subscribers')
      .delete()
      .eq('id', id);
    if (error) throw new Error(error.message);
    return true;
  }
  const list = readJson(LS_NEWSLETTER_KEY, []);
  writeJson(LS_NEWSLETTER_KEY, list.filter((s) => s.id !== id));
  return true;
}

// =============================================================================
// DEMO DATA RESET
// =============================================================================
export function resetDemoData() {
  if (!isSupabaseConfigured) {
    writeJson(LS_MENU_KEY, INITIAL_MENU_ITEMS);
    writeJson(LS_CATS_KEY, INITIAL_CATEGORIES);
    writeJson(LS_COUPONS_KEY, INITIAL_COUPONS);
    writeJson(LS_ORDERS_KEY, INITIAL_DEMO_ORDERS);
    writeJson(LS_RES_KEY, INITIAL_DEMO_RESERVATIONS);
  }
}
