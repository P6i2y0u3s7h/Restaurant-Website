/**
 * Aurelia Restaurant — Supabase Storage Uploader & Database Seeder
 *
 * Usage:
 *   1. Run `supabase/schema.sql` inside your Supabase Dashboard SQL Editor.
 *   2. Copy `.env.example` to `.env.local` and set:
 *      - VITE_SUPABASE_URL
 *      - VITE_SUPABASE_STORAGE_BUCKET (default: restaurant-images)
 *      - SUPABASE_SERVICE_ROLE_KEY
 *   3. Run: `npm run seed:supabase`
 *
 * This script uploads all images from `public/images/` to the `restaurant-images`
 * Supabase Storage bucket, resolves their public URLs, and seeds `menu_items`
 * with real Supabase Storage URLs (idempotent by item name).
 */

import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { INITIAL_MENU_ITEMS } from '../src/data/restaurantData.js';

function loadEnvFile(filename) {
  const fullPath = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(fullPath)) return;
  const content = fs.readFileSync(fullPath, 'utf-8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line.slice(eqIndex + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile('.env.local');
loadEnvFile('.env');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucket = process.env.VITE_SUPABASE_STORAGE_BUCKET || 'restaurant-images';

if (!supabaseUrl || !serviceKey || supabaseUrl.includes('YOUR_PROJECT_REF')) {
  console.error(
    'Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local.'
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const MIME_MAP = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
};

async function uploadImages() {
  const imgDir = path.resolve(process.cwd(), 'public', 'images');
  if (!fs.existsSync(imgDir)) {
    throw new Error(`Image directory not found: ${imgDir}`);
  }

  const files = fs
    .readdirSync(imgDir)
    .filter((file) => MIME_MAP[path.extname(file).toLowerCase()]);

  const urlMap = {};
  for (const file of files) {
    const filePath = path.join(imgDir, file);
    const ext = path.extname(file).toLowerCase();
    const storagePath = `gallery/${file}`;
    const fileBuffer = fs.readFileSync(filePath);

    const { error } = await supabase.storage
      .from(bucket)
      .upload(storagePath, fileBuffer, {
        contentType: MIME_MAP[ext],
        upsert: true,
      });

    if (error) {
      throw new Error(`Failed uploading ${file}: ${error.message}`);
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath);
    urlMap[`/images/${file}`] = {
      publicUrl: data.publicUrl,
      storagePath,
    };
    console.log(`Uploaded ${file} -> ${data.publicUrl}`);
  }
  return urlMap;
}

async function seedMenu(urlMap) {
  const { data: existing, error: fetchErr } = await supabase
    .from('menu_items')
    .select('name');

  if (fetchErr) throw fetchErr;
  const existingNames = new Set((existing || []).map((row) => row.name));

  const payload = INITIAL_MENU_ITEMS.filter(
    (item) => !existingNames.has(item.name)
  ).map((item, idx) => {
    const uploaded = urlMap[item.image_url];
    return {
      name: item.name,
      category: item.category,
      description: item.description,
      price: item.price,
      original_price: item.original_price ?? null,
      badge: item.badge ?? null,
      image_url: uploaded ? uploaded.publicUrl : item.image_url,
      image_path: uploaded ? uploaded.storagePath : null,
      dietary_tags: item.dietary_tags ?? [],
      pairing_note: item.pairing_note ?? null,
      rating: item.rating ?? 4.8,
      review_count: item.review_count ?? 0,
      popularity_score: item.popularity_score ?? 80,
      is_special: Boolean(item.is_special),
      is_featured_dish: Boolean(item.is_featured_dish),
      is_bestseller: Boolean(item.is_bestseller),
      is_todays_special: Boolean(item.is_todays_special),
      seasonal_collection: item.seasonal_collection ?? null,
      is_available: true,
      sort_order: item.sort_order ?? idx + 1,
    };
  });

  if (payload.length === 0) {
    console.log('All menu items already exist — nothing to insert.');
    return;
  }

  const { error: insertErr } = await supabase.from('menu_items').insert(payload);
  if (insertErr) throw insertErr;
  console.log(`Seeded ${payload.length} menu items successfully.`);
}

async function main() {
  console.log(`Seeding Aurelia assets to bucket "${bucket}"...`);
  const urlMap = await uploadImages();
  await seedMenu(urlMap);
  console.log('Done!');
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
