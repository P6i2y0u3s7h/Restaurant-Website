import React from 'react';
import { Tag, Copy, Check, ArrowRight, Sparkles } from 'lucide-react';
import { SEASONAL_COLLECTIONS } from '../../data/restaurantData';
import { SectionHeading } from '../ui/Ornament';
import { ScrollReveal } from '../ui/ScrollReveal';
import { useCart } from '../../context/CartContext';
import { useToast } from '../ui/ToastProvider';

export function SeasonalOffersSection({ onSelectCollection }) {
  const [copiedCode, setCopiedCode] = React.useState('');
  const { applyCoupon, openCart, items } = useCart();
  const { showToast } = useToast();

  const handleCopyCoupon = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // ignore clipboard restrictions
    }
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(''), 2200);

    if (items.length > 0) {
      const res = await applyCoupon(code);
      if (res.valid) {
        showToast(res.message);
        openCart();
        return;
      }
      showToast(`Code ${code} copied! ${res.message}`, 'info', 3600);
      return;
    }
    showToast(`Coupon ${code} copied! Apply it in your bag at checkout.`, 'success');
  };

  return (
    <section className="relative overflow-hidden bg-obsidian-deep py-20 lg:py-24 border-y border-gold/10">
      <div className="container-luxury">
        {/* Luxury limited-time discount banner */}
        <ScrollReveal>
          <div className="pattern-gold relative mb-16 overflow-hidden border border-gold/30 bg-[#14120F] px-6 py-8 sm:px-10 sm:py-9">
            <div className="absolute inset-0 bg-[#14120F]/88" aria-hidden="true" />
            <div className="relative z-10 flex flex-col items-center justify-between gap-6 text-center lg:flex-row lg:text-left">
              <div className="max-w-xl">
                <span className="inline-flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.28em] text-gold">
                  <Sparkles className="h-3.5 w-3.5" />
                  Limited-Time Privilege · Online Ordering
                </span>
                <h3 className="mt-2 font-serif text-3xl sm:text-4xl text-cream">
                  Enjoy <span className="italic text-gold">20% Off</span> Your Winter Feast
                </h3>
                <p className="mt-1.5 text-sm text-silver">
                  Save up to ₹600 on orders above ₹1,500 — or use{' '}
                  <button
                    type="button"
                    onClick={() => handleCopyCoupon('WELCOME200')}
                    className="font-mono text-gold underline decoration-gold/50 underline-offset-4 hover:text-gold-light"
                  >
                    WELCOME200
                  </button>{' '}
                  for flat ₹200 off orders above ₹900.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleCopyCoupon('AURELIA20')}
                  className="inline-flex items-center gap-3 border border-dashed border-gold bg-obsidian/80 px-5 py-3 text-sm transition-colors hover:bg-gold/10"
                >
                  <Tag className="h-4 w-4 text-gold" />
                  <span className="font-mono font-semibold tracking-[0.22em] text-gold-light">
                    AURELIA20
                  </span>
                  {copiedCode === 'AURELIA20' ? (
                    <Check className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Copy className="h-4 w-4 text-gold/80" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* Seasonal Collections */}
        <ScrollReveal>
          <SectionHeading
            subtitle="Seasonal Collections"
            title="Curated Tasting Editions"
            description="Explore limited-edition culinary chapters crafted around winter black truffles, dry-aged white-oak cuts, and artisanal patisserie."
          />
        </ScrollReveal>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {SEASONAL_COLLECTIONS.map((col, idx) => (
            <ScrollReveal key={col.id} delay={idx * 0.1}>
              <article
                onClick={() => onSelectCollection(col.filterName)}
                className="group relative flex h-[320px] cursor-pointer flex-col justify-end overflow-hidden border border-gold/20 bg-obsidian-card p-6 sm:p-7"
              >
                <img
                  src={col.image}
                  alt={col.title}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/60 to-obsidian/20 transition-opacity duration-500 group-hover:via-obsidian/70" />
                <div className="relative z-10">
                  <span className="inline-block border border-gold/45 bg-obsidian/80 px-2.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.22em] text-gold">
                    {col.tag}
                  </span>
                  <h4 className="mt-2.5 font-serif text-3xl leading-tight text-cream transition-colors group-hover:text-gold-light">
                    {col.title}
                  </h4>
                  <p className="mt-2 text-xs leading-relaxed text-cream-muted/85 line-clamp-2">
                    {col.subtitle}
                  </p>
                  <span className="link-underline mt-4 inline-flex !text-[10.5px]">
                    Explore Collection
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
