import {
  supabase,
  isSupabaseConfigured,
  STORAGE_BUCKET,
  resolveFoodImageUrl,
} from '../lib/supabase';
import {
  INITIAL_MENU_ITEMS,
  INITIAL_DEMO_RESERVATIONS,
} from '../data/restaurantData';

const LS_MENU_KEY = 'aurelia_demo_menu_v1';
const LS_RES_KEY = 'aurelia_demo_reservations_v1';
const LS_NEWSLETTER_KEY = 'aurelia_demo_newsletter_v1';
const LS_ADMIN_SESSION_KEY = 'aurelia_demo_admin_session_v1';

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
    // Ignore storage quota errors in demo mode
  }
}

function generateConfirmationCode() {
  const year = new Date().getFullYear();
  const num = Math.floor(1000 + Math.random() * 9000);
  return `AUR-${year}-${num}`;
}

function normalizeMenuItem(item) {
  return {
    ...item,
    price: Number(item.price),
    original_price:
      item.original_price !== null && item.original_price !== '' && item.original_price !== undefined
        ? Number(item.original_price)
        : null,
    dietary_tags: Array.isArray(item.dietary_tags) ? item.dietary_tags : [],
    image_url: resolveFoodImageUrl(item.image_url || item.image_path),
  };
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
      // If table is freshly created and not yet seeded, surface initial showcase items
      return INITIAL_MENU_ITEMS.map(normalizeMenuItem);
    }
    return data.map(normalizeMenuItem);
  }

  // Demo Mode (localStorage fallback)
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
    is_special: Boolean(payload.is_special),
    is_featured_dish: Boolean(payload.is_featured_dish),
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
    is_special: Boolean(payload.is_special),
    is_featured_dish: Boolean(payload.is_featured_dish),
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

    return {
      publicUrl: data.publicUrl,
      storagePath: filePath,
    };
  }

  // Demo Mode: convert to data URL for instant preview & localStorage persistence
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
// RESERVATIONS API
// =============================================================================
export async function createReservation(payload) {
  const record = {
    confirmation_code: generateConfirmationCode(),
    name: payload.name.trim(),
    phone: payload.phone.trim(),
    email: payload.email.trim().toLowerCase(),
    reservation_date: payload.date,
    reservation_time: payload.time,
    guests: Number(payload.guests),
    seating: payload.seating || 'Main Dining',
    special_requests: payload.specialRequests?.trim() || '',
    status: 'pending',
  };

  if (isSupabaseConfigured && supabase) {
    // Public anon insert: do not chain .select() since RLS blocks anon read on reservations
    const { error } = await supabase.from('reservations').insert([record]);
    if (error) {
      throw new Error(error.message || 'Could not submit reservation. Please try again.');
    }
    return {
      ...record,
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
  return saved;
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
  writeJson(
    LS_RES_KEY,
    list.filter((r) => r.id !== id)
  );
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

// =============================================================================
// ADMIN AUTH API
// =============================================================================
export async function getAdminSession() {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase.auth.getSession();
    return data?.session || null;
  }
  return readJson(LS_ADMIN_SESSION_KEY, null);
}

export async function signInAdmin(email, password) {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw new Error(error.message || 'Invalid credentials.');
    return data.session;
  }

  // Demo mode session
  const session = {
    user: {
      email: email || 'admin@aureliadining.com',
      role: 'demo-admin',
    },
    isDemo: true,
  };
  writeJson(LS_ADMIN_SESSION_KEY, session);
  return session;
}

export async function signOutAdmin() {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
    return;
  }
  try {
    window.localStorage.removeItem(LS_ADMIN_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function resetDemoData() {
  if (!isSupabaseConfigured) {
    writeJson(LS_MENU_KEY, INITIAL_MENU_ITEMS);
    writeJson(LS_RES_KEY, INITIAL_DEMO_RESERVATIONS);
  }
}
