import React from 'react';
import { motion } from 'framer-motion';
import { Star, Plus, Minus, ShoppingBag, Sparkles, Flame } from 'lucide-react';
import { formatPrice } from '../../lib/format';
import { useCart } from '../../context/CartContext';
import { useToast } from '../ui/ToastProvider';

export function FoodCard({ item, onInspect, index = 0 }) {
  const { addItem, updateQuantity, getItemQuantity } = useCart();
  const { showToast } = useToast();
  const qty = getItemQuantity(item.id);

  const hasDiscount =
    item.original_price && Number(item.original_price) > Number(item.price);
  const discountPct = hasDiscount
    ? Math.round(
        ((Number(item.original_price) - Number(item.price)) /
          Number(item.original_price)) *
          100
      )
    : 0;

  const handleAdd = (e) => {
    e.stopPropagation();
    addItem(item, 1);
    showToast(`Added ${item.name} to your bag.`);
  };

  const handleStep = (e, nextQty) => {
    e.stopPropagation();
    updateQuantity(item.id, nextQty);
    if (nextQty === 0) {
      showToast(`Removed ${item.name} from bag.`, 'info', 2200);
    }
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{
        duration: 0.42,
        delay: Math.min(index * 0.04, 0.24),
        ease: [0.22, 1, 0.36, 1],
      }}
      onClick={() => onInspect?.(item)}
      className="group relative flex h-full cursor-pointer flex-col overflow-hidden border border-gold/15 bg-obsidian-card/90 transition-all duration-500 hover:-translate-y-1 hover:border-gold/50 hover:shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
    >
      {/* Image showcase */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-obsidian-soft">
        <img
          src={item.image_url}
          alt={item.name}
          loading="lazy"
          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-110"
        />
        {/* Luxury sheen sweep */}
        <div
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-gold/18 to-transparent transition-transform duration-1000 group-hover:translate-x-full"
          aria-hidden="true"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian-card via-transparent to-obsidian/30" />

        {/* Badges row */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 max-w-[85%]">
          {item.is_todays_special && (
            <span className="inline-flex items-center gap-1 bg-gold px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.16em] text-obsidian shadow">
              <Sparkles className="h-2.5 w-2.5" />
              Today’s Special
            </span>
          )}
          {item.is_bestseller && !item.is_todays_special && (
            <span className="inline-flex items-center gap-1 bg-gold px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.16em] text-obsidian shadow">
              <Flame className="h-2.5 w-2.5" />
              Bestseller
            </span>
          )}
          {item.badge &&
            !item.badge.toUpperCase().includes('TODAY') &&
            !item.badge.toUpperCase().includes('BESTSELLER') && (
              <span className="border border-gold/45 bg-obsidian/85 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-gold backdrop-blur-sm">
                {item.badge}
              </span>
            )}
          {hasDiscount && (
            <span className="bg-emerald-950/90 border border-emerald-400/45 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-emerald-200">
              {discountPct}% OFF
            </span>
          )}
        </div>

        {/* Rating pill */}
        <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-sm border border-gold/30 bg-obsidian/85 px-2 py-1 text-xs backdrop-blur-sm">
          <Star className="h-3 w-3 fill-gold text-gold" />
          <span className="font-semibold text-cream">
            {Number(item.rating || 4.8).toFixed(1)}
          </span>
          <span className="text-[10px] text-silver">
            ({item.review_count || 64})
          </span>
        </div>

        {/* Category tag */}
        <span className="absolute bottom-3 left-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-light/90 drop-shadow">
          {item.category}
        </span>
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-serif text-[1.45rem] leading-[1.18] text-cream transition-colors group-hover:text-gold-light">
            {item.name}
          </h3>
        </div>

        <p className="mt-2 text-[0.82rem] leading-relaxed text-silver line-clamp-2">
          {item.description}
        </p>

        {/* Dietary tags */}
        {item.dietary_tags?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {item.dietary_tags.map((tag) => (
              <span
                key={tag}
                className="border border-white/15 px-1.5 py-0.5 text-[9.5px] font-medium uppercase tracking-wider text-cream-muted/80"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Price + Add to Cart footer */}
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/10 pt-4 mt-5">
          <div className="flex items-baseline gap-2">
            <span className="font-serif text-2xl text-gold">
              {formatPrice(item.price)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-silver/70 line-through">
                {formatPrice(item.original_price)}
              </span>
            )}
          </div>

          {qty > 0 ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center border border-gold bg-obsidian text-gold"
            >
              <button
                type="button"
                aria-label={`Decrease quantity of ${item.name}`}
                onClick={(e) => handleStep(e, qty - 1)}
                className="flex h-9 w-8 items-center justify-center transition-colors hover:bg-gold hover:text-obsidian"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[26px] text-center text-xs font-bold text-cream">
                {qty}
              </span>
              <button
                type="button"
                aria-label={`Increase quantity of ${item.name}`}
                onClick={(e) => handleStep(e, qty + 1)}
                className="flex h-9 w-8 items-center justify-center transition-colors hover:bg-gold hover:text-obsidian"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex items-center gap-1.5 border border-gold/65 bg-gold/10 px-3.5 py-2 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold transition-all duration-300 hover:bg-gold hover:text-obsidian"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Add
            </button>
          )}
        </div>
      </div>
    </motion.article>
  );
}
