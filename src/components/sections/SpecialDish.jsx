import React from 'react';
import { Award, Sparkles, ArrowRight, ShoppingBag } from 'lucide-react';
import { DiamondDivider } from '../ui/Ornament';
import { ScrollReveal } from '../ui/ScrollReveal';
import { formatPrice } from '../../lib/format';
import { useCart } from '../../context/CartContext';
import { useToast } from '../ui/ToastProvider';

export function SpecialDish({ dish, onViewMenu, onReserveDish }) {
  const { addItem, openCart } = useCart();
  const { showToast } = useToast();

  if (!dish) return null;

  const hasDiscount =
    dish.original_price && Number(dish.original_price) > Number(dish.price);
  const discountPercent = hasDiscount
    ? Math.round(
        ((Number(dish.original_price) - Number(dish.price)) /
          Number(dish.original_price)) *
          100
      )
    : 0;

  const handleOrderNow = () => {
    addItem(dish, 1);
    showToast(`Added ${dish.name} to your bag.`);
    openCart();
  };

  return (
    <section
      id="special-dish"
      className="relative overflow-hidden bg-obsidian-deep"
      aria-label="Today's Featured Special Dish"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2">
        {/* Dramatic full-bleed dish photograph */}
        <div className="group relative min-h-[420px] sm:min-h-[540px] lg:min-h-[680px] overflow-hidden bg-obsidian-card">
          <img
            src={dish.image_url}
            alt={dish.name}
            loading="lazy"
            className="h-full w-full object-cover object-center transition-transform duration-1000 ease-out group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/70 via-transparent to-obsidian/20 lg:bg-gradient-to-r lg:from-transparent lg:to-obsidian-deep/65" />

          {/* Floating special offer ribbon */}
          <div className="absolute top-6 left-6 sm:top-8 sm:left-8 flex items-center gap-2 border border-gold/60 bg-obsidian/85 px-4 py-2 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-gold" />
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.26em] text-gold">
              {hasDiscount
                ? `Today’s Special · ${discountPercent}% Off`
                : dish.badge || "Chef's Signature"}
            </span>
          </div>
        </div>

        {/* Luxury editorial detail panel */}
        <div className="relative flex items-center px-6 py-20 sm:px-12 lg:px-16 xl:px-24">
          <div
            className="pattern-lines pointer-events-none absolute inset-y-0 right-0 w-32 opacity-40"
            aria-hidden="true"
          />

          <ScrollReveal direction="left" className="relative z-10 max-w-xl">
            <div className="mb-4 inline-flex items-center gap-2.5 text-gold">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-gold/40 bg-gold/10 animate-float-slow">
                <Award className="h-4 w-4" />
              </span>
              <span className="section-subtitle">Today’s Special Dish</span>
            </div>

            <DiamondDivider align="left" className="mb-6" />

            <h2 className="font-serif text-4xl sm:text-5xl xl:text-[3.75rem] leading-[1.08] text-cream">
              {dish.name}
            </h2>

            <p className="mt-6 text-[0.98rem] leading-[1.85] text-cream-muted/85">
              {dish.description}
            </p>

            {dish.pairing_note && (
              <p className="mt-5 border-l-2 border-gold/50 pl-4 font-serif italic text-lg text-gold-light/90">
                Sommelier’s Note: {dish.pairing_note}
              </p>
            )}

            {/* Pricing showcase */}
            <div className="mt-8 flex flex-wrap items-baseline gap-4">
              {hasDiscount && (
                <span className="font-sans text-xl text-silver/70 line-through">
                  {formatPrice(dish.original_price)}
                </span>
              )}
              <span className="font-serif text-4xl sm:text-5xl text-gold">
                {formatPrice(dish.price)}
              </span>
              {hasDiscount && (
                <span className="rounded-sm bg-gold/15 border border-gold/40 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-light">
                  Limited-Time Offer
                </span>
              )}
            </div>

            <div className="mt-10 flex flex-col sm:flex-row flex-wrap gap-4">
              <button
                type="button"
                onClick={handleOrderNow}
                className="btn-luxury-solid"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Order Now
              </button>
              <button
                type="button"
                onClick={() => onReserveDish(dish)}
                className="btn-luxury"
              >
                Reserve Table
              </button>
              <button
                type="button"
                onClick={onViewMenu}
                className="link-underline self-center py-2"
              >
                View All Menu
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
