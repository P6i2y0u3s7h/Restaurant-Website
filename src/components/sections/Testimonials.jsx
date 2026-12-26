import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import { TESTIMONIALS } from '../../data/restaurantData';
import { DiamondDivider } from '../ui/Ornament';
import { ScrollReveal } from '../ui/ScrollReveal';

export function Testimonials() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return undefined;
    const timer = window.setInterval(() => {
      setActive((prev) => (prev + 1) % TESTIMONIALS.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused]);

  const prev = () =>
    setActive((i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length);
  const next = () => setActive((i) => (i + 1) % TESTIMONIALS.length);

  const review = TESTIMONIALS[active];

  return (
    <section
      id="testimonials"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden bg-obsidian py-24 sm:py-28 lg:pb-52"
      aria-label="Guest Testimonials"
    >
      {/* Atmospheric dining room background */}
      <div className="absolute inset-0 z-0">
        <img
          src="/images/hero-interior.jpg"
          alt="Aurelia candlelit dining room"
          loading="lazy"
          className="h-full w-full object-cover object-center opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-obsidian via-obsidian/80 to-obsidian" />
      </div>

      <div className="container-luxury relative z-10 max-w-4xl text-center">
        <ScrollReveal>
          <span className="section-subtitle">Guest Voices</span>
          <div className="mx-auto mt-5 mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-gold/35 bg-obsidian/70 text-gold">
            <Quote className="h-5 w-5" />
          </div>
        </ScrollReveal>

        <div className="relative min-h-[290px] sm:min-h-[260px] flex flex-col justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={review.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center"
            >
              {/* Star ratings */}
              <div
                className="mb-6 flex items-center gap-1.5"
                aria-label={`${review.rating} out of 5 stars`}
              >
                {Array.from({ length: review.rating }).map((_, idx) => (
                  <Star
                    key={idx}
                    className="h-4 w-4 fill-gold text-gold"
                    aria-hidden="true"
                  />
                ))}
              </div>

              <blockquote className="font-serif text-[1.65rem] sm:text-[2.25rem] lg:text-[2.65rem] leading-[1.32] text-cream font-normal">
                “{review.quote}”
              </blockquote>

              <DiamondDivider className="my-7" />

              {/* Customer monogram avatar + name */}
              <div className="flex flex-col items-center gap-3">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-gold/60 bg-gradient-to-br from-[#2C261B] via-obsidian-card to-obsidian shadow-[0_10px_30px_rgba(0,0,0,0.6)] ring-4 ring-gold/10">
                  <span className="font-serif text-xl tracking-wider text-gold">
                    {review.avatarInitials}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.28em] text-gold">
                    {review.author}
                  </p>
                  <p className="mt-1 text-xs text-silver">{review.role}</p>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Carousel navigation */}
        <div className="mt-10 flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous testimonial"
            className="flex h-10 w-10 rotate-45 items-center justify-center border border-gold/35 text-gold transition-colors hover:border-gold hover:bg-gold hover:text-obsidian"
          >
            <ChevronLeft className="h-4 w-4 -rotate-45" />
          </button>

          <div className="flex items-center gap-2.5">
            {TESTIMONIALS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActive(idx)}
                aria-label={`View review by ${item.author}`}
                className={`h-2.5 w-2.5 rotate-45 border border-gold transition-all duration-300 ${
                  idx === active ? 'bg-gold scale-110' : 'bg-transparent opacity-60 hover:opacity-100'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={next}
            aria-label="Next testimonial"
            className="flex h-10 w-10 rotate-45 items-center justify-center border border-gold/35 text-gold transition-colors hover:border-gold hover:bg-gold hover:text-obsidian"
          >
            <ChevronRight className="h-4 w-4 -rotate-45" />
          </button>
        </div>
      </div>
    </section>
  );
}
