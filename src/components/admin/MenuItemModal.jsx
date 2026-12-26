import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Upload, Loader2, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { uploadFoodImage } from '../../services/api';
import { isSupabaseConfigured } from '../../lib/supabase';

const DIETARY_OPTIONS = ['GF', 'V', 'VG', 'Spicy'];
const GALLERY_PRESETS = [
  { label: 'Lobster', url: '/images/special-lobster.jpg' },
  { label: 'Ribeye', url: '/images/hero-steak.jpg' },
  { label: 'Pasta', url: '/images/hero-pasta.jpg' },
  { label: 'Scallops', url: '/images/service-appetizers.jpg' },
  { label: 'Burrata', url: '/images/dish-burrata.jpg' },
  { label: 'Duck', url: '/images/dish-duck.jpg' },
  { label: 'Dessert', url: '/images/dessert-gold.jpg' },
  { label: 'Cocktail', url: '/images/service-drinks.jpg' },
  { label: 'Breakfast', url: '/images/service-breakfast.jpg' },
];

const EMPTY_FORM = {
  name: '',
  category: 'Dinner',
  price: '',
  original_price: '',
  badge: '',
  description: '',
  pairing_note: '',
  rating: '4.8',
  review_count: '24',
  popularity_score: '85',
  seasonal_collection: '',
  image_url: '/images/hero-steak.jpg',
  image_path: null,
  dietary_tags: [],
  is_special: false,
  is_bestseller: false,
  is_todays_special: false,
  is_featured_dish: false,
  is_available: true,
  sort_order: 20,
};

export function MenuItemModal({ open, initialItem, categories, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const categoryNames =
    categories && categories.length > 0
      ? categories.map((c) => c.name)
      : ['Breakfast', 'Lunch', 'Dinner', 'Pizza', 'Burger', 'Drinks', 'Desserts'];

  useEffect(() => {
    if (open) {
      setError('');
      if (initialItem) {
        setForm({
          name: initialItem.name || '',
          category: initialItem.category || categoryNames[0],
          price: String(initialItem.price ?? ''),
          original_price: initialItem.original_price ? String(initialItem.original_price) : '',
          badge: initialItem.badge || '',
          description: initialItem.description || '',
          pairing_note: initialItem.pairing_note || '',
          rating: String(initialItem.rating ?? '4.8'),
          review_count: String(initialItem.review_count ?? '0'),
          popularity_score: String(initialItem.popularity_score ?? '80'),
          seasonal_collection: initialItem.seasonal_collection || '',
          image_url: initialItem.image_url || '/images/hero-steak.jpg',
          image_path: initialItem.image_path || null,
          dietary_tags: Array.isArray(initialItem.dietary_tags) ? initialItem.dietary_tags : [],
          is_special: Boolean(initialItem.is_special),
          is_bestseller: Boolean(initialItem.is_bestseller),
          is_todays_special: Boolean(initialItem.is_todays_special),
          is_featured_dish: Boolean(initialItem.is_featured_dish),
          is_available: initialItem.is_available !== false,
          sort_order: initialItem.sort_order ?? 20,
        });
      } else {
        setForm({ ...EMPTY_FORM, category: categoryNames[0] || 'Dinner' });
      }
    }
  }, [open, initialItem]);

  const toggleTag = (tag) => {
    setForm((prev) => ({
      ...prev,
      dietary_tags: prev.dietary_tags.includes(tag)
        ? prev.dietary_tags.filter((t) => t !== tag)
        : [...prev.dietary_tags, tag],
    }));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const { publicUrl, storagePath } = await uploadFoodImage(file);
      setForm((prev) => ({ ...prev, image_url: publicUrl, image_path: storagePath }));
    } catch (err) {
      setError(err.message || 'Image upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) return setError('Dish name is required.');
    if (!form.description.trim()) return setError('Description is required.');
    const numPrice = Number(form.price);
    if (!form.price || Number.isNaN(numPrice) || numPrice < 0) {
      return setError('Enter a valid non-negative price.');
    }
    if (form.original_price && Number(form.original_price) < numPrice) {
      return setError('Original price must be greater than or equal to current price.');
    }

    setSaving(true);
    try {
      await onSave(form, initialItem?.id || null);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save menu item.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="menu-item-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.25 }}
            className="relative z-10 max-h-[92vh] w-full max-w-2xl overflow-y-auto border border-gold/30 bg-obsidian-soft p-6 sm:p-8 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
              <div>
                <span className="section-subtitle">
                  {initialItem ? 'Edit Menu Dish' : 'New Menu Dish'}
                </span>
                <h3 id="menu-item-modal-title" className="font-serif text-3xl text-cream">
                  {initialItem ? initialItem.name : 'Create Dish Entry'}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-cream hover:border-gold hover:text-gold"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="mb-5 flex items-center gap-2.5 border border-red-500/40 bg-red-950/30 px-4 py-3 text-sm text-red-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Image preview + upload */}
              <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-4 items-start border border-gold/15 bg-obsidian-card/60 p-4">
                <div className="relative aspect-square w-full overflow-hidden border border-gold/25 bg-obsidian">
                  {form.image_url ? (
                    <img src={form.image_url} alt="Dish preview" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-silver">
                      <ImageIcon className="h-6 w-6" />
                    </div>
                  )}
                  {uploading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-obsidian/80">
                      <Loader2 className="h-6 w-6 animate-spin text-gold" />
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                    Food Photography{' '}
                    <span className="text-silver font-normal">
                      ({isSupabaseConfigured ? 'Supabase Storage' : 'Local Preview'})
                    </span>
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 border border-gold/50 bg-gold/10 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold hover:bg-gold hover:text-obsidian disabled:opacity-60"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? 'Uploading...' : 'Upload Image'}
                  </button>

                  <div className="flex flex-wrap gap-1.5">
                    {GALLERY_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, image_url: preset.url, image_path: null }))}
                        className={`px-2 py-1 text-[10px] border transition-colors ${
                          form.image_url === preset.url
                            ? 'border-gold bg-gold text-obsidian font-semibold'
                            : 'border-white/15 text-silver hover:border-gold/50 hover:text-cream'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                    Dish Name *
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., Wood-Fired Burrata Pizza"
                    className="input-luxury"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                    Category *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="input-luxury"
                  >
                    {categoryNames.map((c) => (
                      <option key={c} value={c} className="bg-obsidian-card">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                    Badge Label (optional)
                  </label>
                  <input
                    type="text"
                    value={form.badge}
                    onChange={(e) => setForm({ ...form, badge: e.target.value })}
                    placeholder="NEW, CHEF'S PICK, SIGNATURE"
                    className="input-luxury"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="890"
                    className="input-luxury"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                    Original Price (₹) (offer)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={form.original_price}
                    onChange={(e) => setForm({ ...form, original_price: e.target.value })}
                    placeholder="Optional strikethrough"
                    className="input-luxury"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                    Rating (1–5)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="5"
                    value={form.rating}
                    onChange={(e) => setForm({ ...form, rating: e.target.value })}
                    className="input-luxury"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                    Seasonal Collection
                  </label>
                  <input
                    type="text"
                    value={form.seasonal_collection}
                    onChange={(e) => setForm({ ...form, seasonal_collection: e.target.value })}
                    placeholder="Winter Truffle Collection"
                    className="input-luxury"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                    Description *
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="input-luxury resize-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                    Pairing Note (optional)
                  </label>
                  <input
                    type="text"
                    value={form.pairing_note}
                    onChange={(e) => setForm({ ...form, pairing_note: e.target.value })}
                    className="input-luxury"
                  />
                </div>
              </div>

              <div>
                <span className="mb-2 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                  Dietary Tags
                </span>
                <div className="flex flex-wrap gap-2">
                  {DIETARY_OPTIONS.map((tag) => {
                    const active = form.dietary_tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`px-3 py-1.5 text-xs uppercase tracking-wider border transition-colors ${
                          active
                            ? 'border-gold bg-gold text-obsidian font-semibold'
                            : 'border-white/15 text-silver hover:border-gold/50'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 border-t border-white/10 pt-4">
                {[
                  { key: 'is_bestseller', label: 'Bestseller Badge' },
                  { key: 'is_todays_special', label: "Today's Special" },
                  { key: 'is_featured_dish', label: 'Hero Special Dish' },
                  { key: 'is_special', label: 'Include in Specials' },
                  { key: 'is_available', label: 'Visible on Menu' },
                ].map(({ key, label }) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center gap-2 border border-white/10 bg-obsidian-card/70 px-3 py-2 text-xs text-cream-muted"
                  >
                    <input
                      type="checkbox"
                      checked={form[key]}
                      onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                      className="h-4 w-4 accent-[#E4C590]"
                    />
                    {label}
                  </label>
                ))}
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-luxury !py-2.5 !px-5 !text-[10.5px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="btn-luxury-solid !py-2.5 !px-6 !text-[10.5px] disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Saving...
                    </>
                  ) : initialItem ? (
                    'Save Changes'
                  ) : (
                    'Add Dish'
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
