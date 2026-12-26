import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarDays, X, Check, ArrowRight } from 'lucide-react';
import { EVENTS_AND_OFFERS } from '../../data/restaurantData';
import { SectionHeading, DiamondDivider } from '../ui/Ornament';
import { ScrollReveal } from '../ui/ScrollReveal';

export function EventsOffers({ onReserveEvent }) {
  const [selectedEvent, setSelectedEvent] = useState(null);

  return (
    <>
      <section
        id="events"
        className="relative overflow-hidden bg-obsidian-deep py-24 lg:py-32 border-t border-gold/10"
      >
        <div className="container-luxury">
          <ScrollReveal>
            <SectionHeading
              subtitle="Recent Updates & Offers"
              title="Upcoming Events"
              description="Intimate cellar tastings, live candlelit jazz evenings, and seasonal chef’s counter privileges curated for our guests."
            />
          </ScrollReveal>

          <div className="mt-16 grid grid-cols-1 gap-8 md:grid-cols-3">
            {EVENTS_AND_OFFERS.map((evt, idx) => (
              <ScrollReveal key={evt.id} delay={idx * 0.12}>
                <article
                  onClick={() => setSelectedEvent(evt)}
                  className="group relative flex h-[470px] cursor-pointer flex-col justify-between overflow-hidden border border-gold/15 bg-obsidian-card"
                >
                  {/* Full-bleed card image */}
                  <img
                    src={evt.image}
                    alt={evt.title}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                  />
                  {/* Gradient scrim */}
                  <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/55 to-obsidian/20 transition-opacity duration-500 group-hover:via-obsidian/65" />

                  {/* Sheen sweep */}
                  <div
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-gold/15 to-transparent transition-transform duration-1000 group-hover:translate-x-full"
                    aria-hidden="true"
                  />

                  {/* Top date badge */}
                  <div className="relative z-10 p-6">
                    <span className="inline-flex items-center gap-1.5 bg-obsidian/90 border border-gold/40 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-gold backdrop-blur-sm">
                      <CalendarDays className="h-3 w-3" />
                      {evt.dateBadge}
                    </span>
                  </div>

                  {/* Bottom editorial copy */}
                  <div className="relative z-10 p-6 sm:p-7 text-center">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.28em] text-gold">
                      {evt.category}
                    </span>
                    <h3 className="mt-2 font-serif text-[1.85rem] leading-[1.18] text-cream transition-colors group-hover:text-gold-light">
                      {evt.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-cream-muted/80 line-clamp-2">
                      {evt.shortDesc}
                    </p>
                    <span className="link-underline mt-5 inline-flex">
                      View Details
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </article>
              </ScrollReveal>
            ))}
          </div>

          <ScrollReveal delay={0.1} className="mt-14 text-center">
            <button
              type="button"
              onClick={() => onReserveEvent({ title: 'Private Event / Special Offer Inquiry' })}
              className="btn-luxury"
            >
              Inquire About Private Events
            </button>
          </ScrollReveal>
        </div>
      </section>

      {/* Event / Offer Details Modal */}
      <AnimatePresence>
        {selectedEvent && (
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-modal-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedEvent(null)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 max-h-[88vh] w-full max-w-2xl overflow-y-auto border border-gold/30 bg-obsidian-soft shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Close event details"
                className="absolute top-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-obsidian/80 text-cream hover:border-gold hover:text-gold transition-colors"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="relative h-60 sm:h-72 overflow-hidden bg-obsidian-card">
                <img
                  src={selectedEvent.image}
                  alt={selectedEvent.title}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian-soft via-obsidian/30 to-transparent" />
                <span className="absolute bottom-4 left-6 bg-gold px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-obsidian">
                  {selectedEvent.dateBadge}
                </span>
              </div>

              <div className="p-6 sm:p-9">
                <span className="section-subtitle">{selectedEvent.category}</span>
                <h3
                  id="event-modal-title"
                  className="mt-2 font-serif text-3xl sm:text-4xl text-cream"
                >
                  {selectedEvent.title}
                </h3>
                <p className="mt-2 text-xs uppercase tracking-[0.2em] text-gold/90">
                  {selectedEvent.time} · {selectedEvent.price}
                </p>
                <DiamondDivider align="left" className="my-5" />

                <p className="text-sm leading-relaxed text-cream-muted/85">
                  {selectedEvent.fullDesc}
                </p>

                <ul className="mt-6 space-y-2.5 border-t border-white/10 pt-5">
                  {selectedEvent.highlights.map((hl) => (
                    <li
                      key={hl}
                      className="flex items-start gap-2.5 text-sm text-cream-muted/90"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                      <span>{hl}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-5">
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(null)}
                    className="btn-luxury !py-2.5 !px-5 !text-[10.5px]"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const evt = selectedEvent;
                      setSelectedEvent(null);
                      onReserveEvent(evt);
                    }}
                    className="btn-luxury-solid !py-2.5 !px-6 !text-[10.5px]"
                  >
                    Reserve Spot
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
