import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { HERO_SLIDES } from '../../data/restaurantData';
import { DiamondDivider, CircularSeal } from '../ui/Ornament';

const SLIDE_INTERVAL_MS = 6500;

export function Hero({ onExploreMenu, onBookTable }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return undefined;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused]);

  const goPrev = () => {
    setIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const goNext = () => {
    setIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const slide = HERO_SLIDES[index];

  return (
    <section
      id="home"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-obsidian-deep pt-24 pb-20"
      aria-label="Hero showcase"
    >
      {/* Background cross-fading photography with Ken Burns zoom */}
      <AnimatePresence mode="sync">
        <motion.div
          key={slide.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.15, ease: 'easeInOut' }}
          className="absolute inset-0 z-0"
        >
          <img
            src={slide.image}
            alt={slide.alt}
            className="h-full w-full object-cover object-center animate-ken-burns"
          />
          {/* Rich obsidian atmospheric gradient for effortless typography contrast */}
          <div className="absolute inset-0 bg-gradient-to-b from-obsidian/75 via-obsidian/55 to-obsidian" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(14,13,11,0.28)_0%,rgba(14,13,11,0.82)_100%)]" />
        </motion.div>
      </AnimatePresence>

      {/* Subtle architectural vertical framing lines */}
      <div
        className="pointer-events-none absolute inset-y-0 left-8 hidden xl:block w-px bg-gradient-to-b from-transparent via-gold/15 to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-8 hidden xl:block w-px bg-gradient-to-b from-transparent via-gold/15 to-transparent"
        aria-hidden="true"
      />

      {/* Centered editorial content */}
      <div className="container-luxury relative z-10 flex flex-col items-center text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="flex max-w-4xl flex-col items-center"
          >
            <motion.span
              initial={{ opacity: 0, letterSpacing: '0.45em' }}
              animate={{ opacity: 1, letterSpacing: '0.32em' }}
              transition={{ duration: 0.9, delay: 0.1 }}
              className="section-subtitle mb-4"
            >
              {slide.subtitle}
            </motion.span>

            <DiamondDivider className="mb-7" />

            <h1 className="font-serif text-[2.95rem] sm:text-[4.5rem] md:text-[5.5rem] lg:text-[6.25rem] font-normal leading-[1.03] tracking-[0.02em] text-cream drop-shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
              <span className="block">{slide.titleLine1}</span>
              <span className="block italic text-gold-light/95">
                {slide.titleLine2}
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base sm:text-lg leading-relaxed text-cream-muted/90 font-light">
              {slide.description}
            </p>

            <div className="mt-10 flex flex-col sm:flex-row items-center gap-4 sm:gap-5">
              <button
                type="button"
                onClick={onExploreMenu}
                className="btn-luxury w-full sm:w-auto min-w-[205px]"
              >
                Explore Menu
              </button>
              <button
                type="button"
                onClick={onBookTable}
                className="btn-luxury-solid w-full sm:w-auto min-w-[205px]"
              >
                Book a Table
              </button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Slide progress indicators */}
        <div
          className="mt-14 flex items-center gap-3"
          role="tablist"
          aria-label="Hero slides"
        >
          {HERO_SLIDES.map((s, idx) => {
            const isActive = idx === index;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Show slide ${idx + 1}: ${s.subtitle}`}
                onClick={() => setIndex(idx)}
                className="group flex items-center py-2 focus:outline-none"
              >
                <span className="relative h-[2px] w-10 sm:w-14 overflow-hidden bg-white/25">
                  {isActive && (
                    <motion.span
                      key={`bar-${index}-${paused}`}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: paused ? 1 : 1 }}
                      transition={{
                        duration: paused ? 0.2 : SLIDE_INTERVAL_MS / 1000,
                        ease: 'linear',
                      }}
                      className="absolute inset-0 origin-left bg-gold"
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Diamond prev/next slider controls */}
      <button
        type="button"
        onClick={goPrev}
        aria-label="Previous slide"
        className="hidden md:flex absolute left-7 lg:left-12 top-1/2 -translate-y-1/2 z-20 h-11 w-11 rotate-45 items-center justify-center border border-gold/45 bg-obsidian/40 text-gold backdrop-blur-sm transition-all duration-300 hover:border-gold hover:bg-gold hover:text-obsidian"
      >
        <ChevronLeft className="h-5 w-5 -rotate-45" />
      </button>

      <button
        type="button"
        onClick={goNext}
        aria-label="Next slide"
        className="hidden md:flex absolute right-7 lg:right-12 top-1/2 -translate-y-1/2 z-20 h-11 w-11 rotate-45 items-center justify-center border border-gold/45 bg-obsidian/40 text-gold backdrop-blur-sm transition-all duration-300 hover:border-gold hover:bg-gold hover:text-obsidian"
      >
        <ChevronRight className="h-5 w-5 -rotate-45" />
      </button>

      {/* Floating rotating "Book A Table" seal */}
      <div className="hidden lg:block absolute bottom-10 right-12 z-20">
        <CircularSeal
          size={118}
          text="BOOK A TABLE • AURELIA • FINE DINING • "
          onClick={onBookTable}
          centerContent={
            <div className="flex flex-col items-center gap-0.5 transition-transform duration-300 group-hover:scale-110">
              <CalendarDays className="h-5 w-5" />
              <span className="text-[8px] font-semibold uppercase tracking-[0.2em]">
                Reserve
              </span>
            </div>
          }
        />
      </div>

      {/* Subtle scroll cue */}
      <div className="hidden sm:flex absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex-col items-center gap-2 pointer-events-none">
        <span className="text-[9px] uppercase tracking-[0.3em] text-gold/70">
          Scroll
        </span>
        <motion.span
          animate={{ y: [0, 7, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className="h-7 w-px bg-gradient-to-b from-gold to-transparent"
        />
      </div>
    </section>
  );
}
