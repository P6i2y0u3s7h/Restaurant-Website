import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, AlertCircle, RefreshCw, X, UtensilsCrossed } from 'lucide-react';
import { MENU_CATEGORIES, RESTAURANT_INFO } from '../../data/restaurantData';
import { SectionHeading, DiamondDivider } from '../ui/Ornament';
import { ScrollReveal } from '../ui/ScrollReveal';

const DIETARY_LABELS = {
  GF: 'Gluten-Free',
  V: 'Vegetarian',
  VG: 'Vegan',
  Spicy: 'Spiced',
};

export function MenuSection({
  items,
  loading,
  error,
  onRetry,
  activeCategory,
  onCategoryChange,
  onReserveDish,
}) {
  const [onlySpecials, setOnlySpecials] = useState(false);
  const [selectedDish, setSelectedDish] = useState(null);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const catMatch =
        activeCategory === 'All' || item.category === activeCategory;
      const specMatch = !onlySpecials || item.is_special || Boolean(item.badge);
      return catMatch && specMatch;
    });
  }, [items, activeCategory, onlySpecials]);

  return (
    <>
      <section
        id="menu"
        className="relative overflow-hidden bg-obsidian py-24 lg:py-32"
      >
        {/* Subtle decorative corner glow */}
        <div
          className="pointer-events-none absolute top-0 left-1/2 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-gold/[0.04] blur-3xl"
          aria-hidden="true"
        />

        <div className="container-luxury relative z-10">
          <ScrollReveal>
            <SectionHeading
              subtitle="Special Selection"
              title="Delicious Menu"
              description="Curated courses prepared fresh to order. Select a category below to explore our breakfast rituals, coastal appetizers, wood-fired mains, desserts, and cellar pours."
            />
          </ScrollReveal>

          {/* Category filter tabs + Specials toggle */}
          <ScrollReveal delay={0.08} className="mt-12">
            <div className="flex flex-col items-center gap-5">
              <div
                className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 border-b border-white/10 pb-3"
                role="tablist"
                aria-label="Menu categories"
              >
                {MENU_CATEGORIES.map((category) => {
                  const isActive = activeCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => onCategoryChange(category)}
                      className={`relative px-4 py-2 text-[11.5px] font-semibold uppercase tracking-[0.22em] transition-colors cursor-pointer ${
                        isActive
                          ? 'text-gold'
                          : 'text-cream-muted/75 hover:text-cream'
                      }`}
                    >
                      {category}
                      {isActive && (
                        <motion.span
                          layoutId="menu-category-indicator"
                          transition={{
                            type: 'spring',
                            stiffness: 380,
                            damping: 32,
                          }}
                          className="absolute inset-x-2 -bottom-[13px] h-[2px] bg-gold"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setOnlySpecials((prev) => !prev)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] transition-all cursor-pointer ${
                  onlySpecials
                    ? 'border-gold bg-gold text-obsidian'
                    : 'border-gold/30 bg-obsidian-card text-gold/90 hover:border-gold'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                {onlySpecials ? 'Showing Specials Only' : "Filter: Chef's Specials"}
              </button>
            </div>
          </ScrollReveal>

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

          {/* Loading skeleton state */}
          {loading ? (
            <div className="mt-14 grid grid-cols-1 gap-x-14 gap-y-8 lg:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-start gap-5">
                  <div className="h-24 w-24 shrink-0 rounded-2xl skeleton-shimmer" />
                  <div className="flex-1 space-y-3 pt-1">
                    <div className="h-5 w-3/4 skeleton-shimmer rounded" />
                    <div className="h-3.5 w-full skeleton-shimmer rounded" />
                    <div className="h-3.5 w-2/3 skeleton-shimmer rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="mx-auto mt-16 max-w-md border border-gold/15 bg-obsidian-card/60 px-8 py-12 text-center">
              <UtensilsCrossed className="mx-auto h-8 w-8 text-gold/70 mb-3" />
              <h3 className="font-serif text-2xl text-cream">
                No dishes match this selection
              </h3>
              <p className="mt-2 text-sm text-silver">
                Try switching categories or clearing the specials filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  onCategoryChange('All');
                  setOnlySpecials(false);
                }}
                className="btn-luxury mt-6 !py-2.5 !px-6"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            /* Signature two-column fine dining menu grid */
            <motion.div
              layout
              className="mt-14 grid grid-cols-1 gap-x-14 gap-y-8 lg:grid-cols-2"
            >
              <AnimatePresence mode="popLayout">
                {filteredItems.map((item) => {
                  const hasDiscount =
                    item.original_price &&
                    Number(item.original_price) > Number(item.price);
                  return (
                    <motion.article
                      key={item.id}
                      layout
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      onClick={() => setSelectedDish(item)}
                      className="group relative flex cursor-pointer items-start gap-4 sm:gap-5 rounded-sm border border-transparent p-2.5 sm:p-3 transition-all duration-300 hover:border-gold/20 hover:bg-obsidian-card/60"
                    >
                      {/* Food thumbnail */}
                      <div className="relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-2xl border border-gold/20 bg-obsidian-soft">
                        <img
                          src={item.image_url}
                          alt={item.name}
                          loading="lazy"
                          className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-110"
                        />
                      </div>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <h3 className="font-serif text-[1.35rem] sm:text-[1.5rem] leading-tight text-cream transition-colors group-hover:text-gold">
                              {item.name}
                            </h3>
                            {item.badge && (
                              <span className="inline-block bg-gold px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.16em] text-obsidian">
                                {item.badge}
                              </span>
                            )}
                          </div>

                          {/* Dotted leader line on larger screens */}
                          <span
                            className="hidden sm:block flex-1 border-b border-dotted border-gold/30 mx-1 translate-y-[-4px]"
                            aria-hidden="true"
                          />

                          {/* Price */}
                          <div className="flex items-baseline gap-2 shrink-0">
                            {hasDiscount && (
                              <span className="text-xs text-silver/65 line-through">
                                ${Number(item.original_price).toFixed(2)}
                              </span>
                            )}
                            <span className="font-serif text-xl sm:text-2xl text-gold">
                              ${Number(item.price).toFixed(2)}
                            </span>
                          </div>
                        </div>

                        <p className="mt-1.5 text-[0.84rem] leading-relaxed text-silver line-clamp-2">
                          {item.description}
                        </p>

                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <span className="text-[10px] uppercase tracking-[0.18em] text-gold/70">
                            {item.category}
                          </span>
                          {item.dietary_tags?.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-sm border border-white/15 px-1.5 py-0.5 text-[9.5px] font-medium uppercase tracking-wider text-cream-muted/80"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}

          {/* Footer line beneath menu */}
          <ScrollReveal delay={0.1} className="mt-16 text-center">
            <p className="text-sm text-cream-muted/80">
              During evening service daily from{' '}
              <span className="text-gold">{RESTAURANT_INFO.hours.dinner}</span> ·
              Please inform your server of any dietary allergies.
            </p>
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('reservation');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="btn-luxury mt-7"
            >
              Reserve Your Table
            </button>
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
                  <span className="section-subtitle">{selectedDish.category}</span>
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

                <div className="mt-7 flex items-center justify-between gap-4 border-t border-white/10 pt-5">
                  <div className="flex items-baseline gap-2">
                    {selectedDish.original_price &&
                      Number(selectedDish.original_price) >
                        Number(selectedDish.price) && (
                        <span className="text-sm text-silver line-through">
                          ${Number(selectedDish.original_price).toFixed(2)}
                        </span>
                      )}
                    <span className="font-serif text-3xl text-gold">
                      ${Number(selectedDish.price).toFixed(2)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const dish = selectedDish;
                      setSelectedDish(null);
                      onReserveDish(dish);
                    }}
                    className="btn-luxury-solid !py-2.5 !px-5 !text-[10.5px]"
                  >
                    Reserve Table
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
