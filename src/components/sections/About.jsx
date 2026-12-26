import React, { useRef, useState } from 'react';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { Phone, X, Flame, Award, Wine } from 'lucide-react';
import { RESTAURANT_INFO } from '../../data/restaurantData';
import { SectionHeading, CircularSeal, DiamondDivider } from '../ui/Ornament';
import { ScrollReveal } from '../ui/ScrollReveal';

const MILESTONES = [
  {
    year: '2014',
    title: 'The First Hearth Opens',
    detail:
      'Marcus Sterling ignites Aurelia’s custom white-oak hearth in a restored 19th-century SoHo cast-iron loft.',
  },
  {
    year: '2017',
    title: 'Underground Wine Cellar',
    detail:
      'Julian Mercer expands the limestone vault to over 1,400 grower-Champagne, Burgundy, and library Bordeaux bottles.',
  },
  {
    year: '2021',
    title: 'Patisserie & Tasting Counter',
    detail:
      'Elena Rostova joins to launch the architectural dessert salon and four-seat limestone Chef’s Counter.',
  },
  {
    year: '2026',
    title: 'A New Chapter in Fire',
    detail:
      'Celebrating twelve years of seasonal tasting menus sourced directly from Hudson Valley regenerative farms.',
  },
];

export function About({ onBookTable }) {
  const sectionRef = useRef(null);
  const [storyOpen, setStoryOpen] = useState(false);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const mainParallaxY = useTransform(scrollYProgress, [0, 1], [28, -28]);
  const insetParallaxY = useTransform(scrollYProgress, [0, 1], [-18, 34]);

  return (
    <>
      <section
        id="about"
        ref={sectionRef}
        className="relative overflow-hidden bg-obsidian py-24 lg:py-32"
      >
        <div className="container-luxury grid grid-cols-1 items-center gap-16 lg:grid-cols-12 lg:gap-12">
          {/* Editorial story column */}
          <ScrollReveal
            direction="left"
            className="flex flex-col items-center text-center lg:col-span-5 lg:items-center"
          >
            <SectionHeading
              subtitle="Our Story"
              title="Every Flavor Tells a Story"
              description="Since opening on Mercer Street in 2014, Aurelia has pursued a singular promise: honest seasonal produce refined over glowing white-oak embers, poured alongside storied old-world wines, and served in quiet candlelit serenity."
            />

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-silver">
              Our kitchen works directly with day-boat fishermen, heritage grain
              millers, and small family estates—turning simple moments at the
              table into lasting memories.
            </p>

            {/* Quick pillars row */}
            <div className="mt-8 grid w-full max-w-md grid-cols-3 gap-4 border-y border-gold/15 py-5">
              <div className="flex flex-col items-center gap-1.5">
                <span className="font-serif text-3xl text-gold">12+</span>
                <span className="text-[10px] uppercase tracking-[0.22em] text-silver">
                  Years
                </span>
              </div>
              <div className="flex flex-col items-center gap-1.5 border-x border-gold/15">
                <span className="font-serif text-3xl text-gold">1,400</span>
                <span className="text-[10px] uppercase tracking-[0.22em] text-silver">
                  Cellar Labels
                </span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <span className="font-serif text-3xl text-gold">48</span>
                <span className="text-[10px] uppercase tracking-[0.22em] text-silver">
                  Intimate Seats
                </span>
              </div>
            </div>

            <div className="mt-8 flex flex-col items-center gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-[0.28em] text-cream-muted">
                Book Through Call
              </span>
              <a
                href={RESTAURANT_INFO.phoneHref}
                className="inline-flex items-center gap-2 font-serif text-2xl sm:text-3xl text-gold transition-colors hover:text-gold-light"
              >
                <Phone className="h-4 w-4" />
                {RESTAURANT_INFO.phone}
              </a>
            </div>

            <button
              type="button"
              onClick={() => setStoryOpen(true)}
              className="btn-luxury mt-8"
            >
              Discover More
            </button>
          </ScrollReveal>

          {/* Layered dual food & dining photography */}
          <div className="relative lg:col-span-7 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[580px] pb-16 sm:pb-24 sm:pl-16">
              {/* Primary vertical chef image */}
              <motion.div
                style={{ y: mainParallaxY }}
                className="relative aspect-[4/5] w-full overflow-hidden border border-gold/25 bg-obsidian-card shadow-[0_32px_90px_rgba(0,0,0,0.65)]"
              >
                <img
                  src="/images/about-chef.jpg"
                  alt="Executive Chef plating a signature dish with brass tweezers in Aurelia's wood-fired kitchen"
                  loading="lazy"
                  className="h-full w-full object-cover object-top transition-transform duration-1000 hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/45 via-transparent to-transparent" />
              </motion.div>

              {/* Rotating Since 2014 gold seal */}
              <div className="absolute -top-6 -right-4 sm:-top-8 sm:-right-8 z-20">
                <CircularSeal
                  size={122}
                  text="SINCE 2014 • AURELIA • SOHO NYC • "
                  centerContent={
                    <div className="flex flex-col items-center leading-none">
                      <span className="font-serif text-2xl text-gold-light">
                        2014
                      </span>
                      <span className="mt-1 text-[8px] uppercase tracking-[0.26em] text-gold/80">
                        Est.
                      </span>
                    </div>
                  }
                />
              </div>

              {/* Overlapping secondary candlelit dining table photograph */}
              <motion.div
                style={{ y: insetParallaxY }}
                className="absolute bottom-0 left-0 z-10 w-[56%] sm:w-[54%] max-w-[300px]"
              >
                <div className="pattern-gold absolute -bottom-4 -left-4 -z-10 h-full w-full border border-gold/15" />
                <div className="aspect-[4/3] w-full overflow-hidden border-2 border-obsidian shadow-[0_24px_60px_rgba(0,0,0,0.75)] ring-1 ring-gold/30">
                  <img
                    src="/images/about-table.jpg"
                    alt="Intimate candlelit table dressed in dark linen, brass flatware, and Burgundy wine glasses"
                    loading="lazy"
                    className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-110"
                  />
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Discover More — Story & Heritage Modal */}
      <AnimatePresence>
        {storyOpen && (
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="story-modal-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setStoryOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 max-h-[88vh] w-full max-w-3xl overflow-y-auto border border-gold/30 bg-obsidian-soft p-6 sm:p-10 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setStoryOpen(false)}
                aria-label="Close story modal"
                className="absolute top-5 right-5 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-cream hover:border-gold hover:text-gold transition-colors"
              >
                <X className="h-4 w-4" />
              </button>

              <span className="section-subtitle">The Aurelia Philosophy</span>
              <h3
                id="story-modal-title"
                className="mt-2 font-serif text-4xl sm:text-5xl text-cream"
              >
                Fire, Patience &amp; Hospitality
              </h3>
              <DiamondDivider align="left" className="my-5" />

              <p className="text-sm sm:text-base leading-relaxed text-cream-muted/90">
                Founded as a sanctuary from hurried city dining, Aurelia honors
                slow craft. Our meats rest up to 45 days in Himalayan salt
                chambers, stocks simmer quietly overnight over receding hearth
                coals, and every menu transitions gracefully alongside the
                Northeast growing calendar.
              </p>

              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                  {
                    icon: Flame,
                    label: 'Live-Fire Hearth',
                    text: 'Seasoned white oak and cherrywood embers.',
                  },
                  {
                    icon: Wine,
                    label: 'Biodynamic Cellar',
                    text: 'Small-production vintages from historic estates.',
                  },
                  {
                    icon: Award,
                    label: 'Quiet Luxury',
                    text: 'Warm unhurried service tailored to every table.',
                  },
                ].map(({ icon: Icon, label, text }) => (
                  <div
                    key={label}
                    className="border border-gold/15 bg-obsidian-card/80 p-4"
                  >
                    <Icon className="h-5 w-5 text-gold mb-2.5" />
                    <h4 className="font-serif text-xl text-cream">{label}</h4>
                    <p className="mt-1 text-xs leading-relaxed text-silver">
                      {text}
                    </p>
                  </div>
                ))}
              </div>

              <h4 className="mt-9 mb-4 font-serif text-2xl text-gold">
                Our Journey
              </h4>
              <div className="space-y-4 border-l border-gold/25 pl-5">
                {MILESTONES.map((m) => (
                  <div key={m.year} className="relative">
                    <span className="absolute -left-[25px] top-1.5 h-2 w-2 rotate-45 bg-gold" />
                    <span className="text-xs font-semibold tracking-[0.22em] text-gold">
                      {m.year}
                    </span>
                    <h5 className="font-serif text-xl text-cream">{m.title}</h5>
                    <p className="text-xs sm:text-sm text-silver">{m.detail}</p>
                  </div>
                ))}
              </div>

              <div className="mt-9 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
                <p className="font-serif italic text-lg text-cream-muted">
                  “Cook with reverence for the flame and generosity for the guest.”
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStoryOpen(false);
                    onBookTable();
                  }}
                  className="btn-luxury-solid !py-3 !px-6"
                >
                  Reserve Your Evening
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
