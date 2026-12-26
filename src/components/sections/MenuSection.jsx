import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Sparkles,
  AlertCircle,
  RefreshCw,
  X,
  UtensilsCrossed,
  Star,
  ShoppingBag,
  SlidersHorizontal,
  Flame,
} from 'lucide-react';
import { RESTAURANT_INFO } from '../../data/restaurantData';
import { SectionHeading, DiamondDivider } from '../ui/Ornament';
import { ScrollReveal } from '../ui/ScrollReveal';
import { FoodCard } from '../menu/FoodCard';
import { formatPrice } from '../../lib/format';
import { useCart } from '../../context/CartContext';
import { useToast } from '../ui/ToastProvider';

const DIETARY_LABELS = {
  GF: 'Gluten-Free',
  V: 'Vegetarian',
  VG: 'Vegan',
  Spicy: 'Spiced',
};

const PRICE_RANGES = [
  { id: 'all', label: 'All Prices' },
  { id: 'under700', label: 'Under ₹700' },
  { id: '700to1200', label: '₹700 – ₹1,200' },
  { id: 'over1200', label: '₹1,200+' },
];

const SORT_OPTIONS = [
  { id: 'featured', label: 'Sort: Featured' },
  { id: 'popular', label: 'Most Popular' },
  { id: 'rating', label: 'Highest Rated' },
  { id: 'price_asc', label: 'Price: Low to High' },
  { id: 'price_desc', label: 'Price: High to Low' },
];

export function MenuSection({
  items,
  categories,
  loading,
  error,
  onRetry,
  activeCategory,
  onCategoryChange,
  activeCollection,
  onCollectionChange,
  onReserveDish,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [priceRange, setPriceRange] = useState('all');
  const [sortBy, setSortBy] = useState('featured');
  const [onlySpecials, setOnlySpecials] = useState(false);
  const [onlyPopular, setOnlyPopular] = useState(false);
  const [selectedDish, setSelectedDish] = useState(null);

  const { addItem, openCart } = useCart();
  const { showToast } = useToast();

  const categoryTabs = useMemo(() => {
    const names = (categories || []).map((c) => c.name);
    return ['All', ...names.filter((n) => n !== 'All')];
  }, [categories]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = items.filter((item) => {
      const catMatch =
        activeCategory === 'All' || item.category === activeCategory;
      const colMatch =
        !activeCollection || item.seasonal_collection === activeCollection;
      const specMatch =
        !onlySpecials ||
        item.is_special ||
        item.is_todays_special ||
        Boolean(item.badge);
      const popMatch =
        !onlyPopular || item.is_bestseller || Number(item.popularity_score) >= 90;

      const price = Number(item.price);
      const priceMatch =
        priceRange === 'all' ||
        (priceRange === 'under700' && price < 700) ||
        (priceRange === '700to1200' && price >= 700 && price <= 1200) ||
        (priceRange === 'over1200' && price > 1200);

      const searchMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.seasonal_collection || '').toLowerCase().includes(q) ||
        (item.dietary_tags || []).some((t) => t.toLowerCase().includes(q));

      return catMatch && colMatch && specMatch && popMatch && priceMatch && searchMatch;
    });

    const sorted = list.slice();
    if (sortBy === 'price_asc') {
      sorted.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => Number(b.rating) - Number(a.rating));
    } else if (sortBy === 'popular') {
      sorted.sort(
        (a, b) => Number(b.popularity_score) - Number(a.popularity_score)
      );
    }
    return sorted;
  }, [
    items,
    activeCategory,
    activeCollection,
    searchQuery,
    priceRange,
    sortBy,
    onlySpecials,
    onlyPopular,
  ]);

  const resetAllFilters = () => {
    setSearchQuery('');
    setPriceRange('all');
    setSortBy('featured');
    setOnlySpecials(false);
    setOnlyPopular(false);
    onCategoryChange('All');
    onCollectionChange?.('');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    priceRange !== 'all' ||
    sortBy !== 'featured' ||
    onlySpecials ||
    onlyPopular ||
    activeCategory !== 'All' ||
    Boolean(activeCollection);

  return (
    <>
      <section
        id="menu"
        className="relative overflow-hidden bg-obsidian py-24 lg:py-32"
      >
        <div
          className="pointer-events-none absolute top-0 left-1/2 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-gold/[0.04] blur-3xl"
          aria-hidden="true"
        />

        <div className="container-luxury relative z-10">
          <ScrollReveal>
            <SectionHeading
              subtitle="Order Online & Dine In"
              title="Delicious Menu"
              description="Search, filter, and order wood-fired signatures, artisan pizzas, gourmet burgers, breakfast rituals, cocktails, and patisserie straight to your table."
            />
          </ScrollReveal>

          {/* Search + Sort + Filter Controls Bar */}
          <ScrollReveal delay={0.06} className="mt-12 space-y-6">
            {/* Search & Sort Row */}
            <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/80" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search dishes, pizza, burger, truffle, GF..."
                  aria-label="Search menu dishes"
                  className="input-luxury !pl-11 !pr-10"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-silver hover:text-gold"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="relative sm:w-52">
                <SlidersHorizontal className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/80" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort menu items"
                  className="input-luxury !pl-10 appearance-none cursor-pointer"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-obsidian-card">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Category filter tabs */}
            <div
              className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2.5 border-b border-white/10 pb-3"
              role="tablist"
              aria-label="Menu categories"
            >
              {categoryTabs.map((category) => {
                const isActive = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      onCategoryChange(category);
                      if (activeCollection) onCollectionChange?.('');
                    }}
                    className={`relative px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors cursor-pointer ${
                      isActive
                        ? 'text-gold'
                        : 'text-cream-muted/75 hover:text-cream'
                    }`}
                  >
                    {category}
                    {isActive && (
                      <motion.span
                        layoutId="menu-category-indicator"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute inset-x-2 -bottom-[13px] h-[2px] bg-gold"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Price & Badge Filter Chips */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {PRICE_RANGES.map((range) => (
                <button
                  key={range.id}
                  type="button"
                  onClick={() => setPriceRange(range.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-all ${
                    priceRange === range.id
                      ? 'border-gold bg-gold text-obsidian'
                      : 'border-white/15 bg-obsidian-card text-silver hover:border-gold/50 hover:text-cream'
                  }`}
                >
                  {range.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setOnlyPopular((p) => !p)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-all ${
                  onlyPopular
                    ? 'border-gold bg-gold text-obsidian'
                    : 'border-gold/30 bg-obsidian-card text-gold/90 hover:border-gold'
                }`}
              >
                <Flame className="h-3 w-3" />
                Popular
              </button>

              <button
                type="button"
                onClick={() => setOnlySpecials((p) => !p)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-all ${
                  onlySpecials
                    ? 'border-gold bg-gold text-obsidian'
                    : 'border-gold/30 bg-obsidian-card text-gold/90 hover:border-gold'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                Specials
              </button>

              {activeCollection && (
                <button
                  type="button"
                  onClick={() => onCollectionChange?.('')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gold bg-gold/15 px-3.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.15em] text-gold-light"
                >
                  {activeCollection}
                  <X className="h-3 w-3" />
                </button>
              )}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-2.5 py-1 text-[10.5px] uppercase tracking-[0.18em] text-silver underline underline-offset-4 hover:text-gold"
                >
                  Clear All
                </button>
              )}
            </div>
          </ScrollReveal>

          {/* Count line */}
          {!loading && !error && (
            <p className="mt-8 text-center text-xs uppercase tracking-[0.22em] text-silver">
              Showing <span className="text-gold">{filteredItems.length}</span>{' '}
              {filteredItems.length === 1 ? 'dish' : 'dishes'}
            </p>
          )}

          {/* Error state */}
          {error && (
            <div className="mx-auto mt-10 flex max-w-xl items-center justify-between gap-4 border border-red-500/35 bg-red-950/25 px-5 py-4 text-sm text-red-200">
              <div className="flex items-center gap-3">
                <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex shrink-0 items-center gap-1.5 border border-red-400/50 px-3 py-1.5 text-xs uppercase tracking-wider hover:bg-red-500/20"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          )}

          {/* Loading skeletons */}
          {loading ? (
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="border border-white/10 bg-obsidian-card overflow-hidden">
                  <div className="aspect-[4/3] skeleton-shimmer" />
                  <div className="p-5 space-y-3">
                    <div className="h-5 w-3/4 skeleton-shimmer rounded" />
                    <div className="h-3.5 w-full skeleton-shimmer rounded" />
                    <div className="h-8 w-1/2 skeleton-shimmer rounded mt-4" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            /* Empty Search Results UI */
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="mx-auto mt-12 max-w-2xl border border-gold/20 bg-obsidian-card/75 px-8 py-14 text-center"
            >
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-gold/30 bg-obsidian text-gold">
                <UtensilsCrossed className="h-7 w-7" />
              </div>
              <h3 className="font-serif text-3xl text-cream">
                No culinary matches found
              </h3>
              <p className="mx-auto mt-2.5 max-w-md text-sm text-silver">
                We couldn’t find any dishes matching{' '}
                {searchQuery ? (
                  <span className="text-gold">“{searchQuery}”</span>
                ) : (
                  'your selected filters'
                )}
                . Try clearing a filter or exploring our chef’s bestsellers below.
              </p>

              <div className="mt-7 flex flex-wrap justify-center gap-2">
                {['Truffle', 'Pizza', 'Burger', 'Ribeye', 'Cocktail', 'Chocolate'].map(
                  (hint) => (
                    <button
                      key={hint}
                      type="button"
                      onClick={() => {
                        setPriceRange('all');
                        onCategoryChange('All');
                        setSearchQuery(hint);
                      }}
                      className="border border-white/15 px-3 py-1.5 text-xs text-cream-muted hover:border-gold hover:text-gold transition-colors"
                    >
                      Try “{hint}”
                    </button>
                  )
                )}
              </div>

              <button
                type="button"
                onClick={resetAllFilters}
                className="btn-luxury mt-8"
              >
                Reset All Filters
              </button>
            </motion.div>
          ) : (
            /* Animated Food Cards Grid */
            <motion.div
              layout
              className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              <AnimatePresence mode="popLayout">
                {filteredItems.map((item, idx) => (
                  <FoodCard
                    key={item.id}
                    item={item}
                    index={idx}
                    onInspect={setSelectedDish}
                  />
                ))}
              </AnimatePresence>
            </motion.div>
          )}

          {/* Footer line beneath menu */}
          <ScrollReveal delay={0.1} className="mt-16 text-center">
            <p className="text-sm text-cream-muted/80">
              Free delivery on orders above <span className="text-gold">₹1,500</span> ·
              Evening dining {RESTAURANT_INFO.hours.dinner}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-4">
              <button
                type="button"
                onClick={openCart}
                className="btn-luxury-solid"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Open Your Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('reservation');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="btn-luxury"
              >
                Reserve a Table
              </button>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Dish Detail Quick-View Modal */}
      <AnimatePresence>
        {selectedDish && (
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dish-modal-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedDish(null)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 grid w-full max-w-2xl grid-cols-1 overflow-hidden border border-gold/30 bg-obsidian-soft shadow-2xl sm:grid-cols-2"
            >
              <button
                type="button"
                onClick={() => setSelectedDish(null)}
                aria-label="Close dish details"
                className="absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-obsidian/80 text-cream hover:border-gold hover:text-gold transition-colors"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="relative aspect-[4/3] sm:aspect-auto bg-obsidian-card">
                <img
                  src={selectedDish.image_url}
                  alt={selectedDish.name}
                  className="h-full w-full object-cover"
                />
                {selectedDish.badge && (
                  <span className="absolute top-4 left-4 bg-gold px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-obsidian">
                    {selectedDish.badge}
                  </span>
                )}
              </div>

              <div className="flex flex-col justify-between p-6 sm:p-8">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="section-subtitle">{selectedDish.category}</span>
                    <span className="inline-flex items-center gap-1 text-xs text-gold">
                      <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                      {Number(selectedDish.rating || 4.8).toFixed(1)} (
                      {selectedDish.review_count || 64})
                    </span>
                  </div>
                  <h3
                    id="dish-modal-title"
                    className="mt-2 font-serif text-3xl leading-tight text-cream"
                  >
                    {selectedDish.name}
                  </h3>
                  <DiamondDivider align="left" className="my-4" />

                  <p className="text-sm leading-relaxed text-cream-muted/85">
                    {selectedDish.description}
                  </p>

                  {selectedDish.pairing_note && (
                    <div className="mt-5 border border-gold/20 bg-obsidian-card/70 p-3.5">
                      <span className="text-[10px] uppercase tracking-[0.22em] text-gold">
                        Sommelier Pairing
                      </span>
                      <p className="mt-1 font-serif italic text-base text-cream/90">
                        {selectedDish.pairing_note}
                      </p>
                    </div>
                  )}

                  {selectedDish.dietary_tags?.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {selectedDish.dietary_tags.map((tag) => (
                        <span
                          key={tag}
                          className="border border-gold/30 px-2 py-0.5 text-[10px] uppercase tracking-wider text-gold-light"
                        >
                          {DIETARY_LABELS[tag] || tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-7 space-y-3 border-t border-white/10 pt-5">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-serif text-3xl text-gold">
                      {formatPrice(selectedDish.price)}
                    </span>
                    {selectedDish.original_price &&
                      Number(selectedDish.original_price) >
                        Number(selectedDish.price) && (
                        <span className="text-sm text-silver line-through">
                          {formatPrice(selectedDish.original_price)}
                        </span>
                      )}
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        addItem(selectedDish, 1);
                        showToast(`Added ${selectedDish.name} to your bag.`);
                        setSelectedDish(null);
                      }}
                      className="btn-luxury-solid flex-1 !py-2.5 !px-4 !text-[10.5px]"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Add to Bag
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const dish = selectedDish;
                        setSelectedDish(null);
                        onReserveDish(dish);
                      }}
                      className="btn-luxury !py-2.5 !px-4 !text-[10.5px]"
                    >
                      Book Table
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
