import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { SERVICE_CATEGORIES } from '../../data/restaurantData';
import { SectionHeading } from '../ui/Ornament';
import { ScrollReveal } from '../ui/ScrollReveal';

export function Services({ onSelectCategory }) {
  return (
    <section
      id="services"
      className="relative overflow-hidden bg-obsidian-deep py-24 lg:py-32"
    >
      {/* Subtle ambient glows */}
      <div
        className="pointer-events-none absolute -left-32 top-20 h-96 w-96 rounded-full bg-gold/5 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-32 bottom-10 h-96 w-96 rounded-full bg-gold/5 blur-3xl"
        aria-hidden="true"
      />

      <div className="container-luxury relative z-10">
        <ScrollReveal>
          <SectionHeading
            subtitle="Flavors for Royalty"
            title="We Offer Top Notch"
            description="Every hour of the day carries its own ritual at Aurelia—from sun-warmed morning brioche to caviar starters and smoked cellar cocktails."
          />
        </ScrollReveal>

        <div className="mt-16 grid grid-cols-1 gap-12 md:grid-cols-3 md:gap-8 lg:gap-12">
          {SERVICE_CATEGORIES.map((service, idx) => (
            <ScrollReveal
              key={service.id}
              delay={idx * 0.12}
              className={idx === 1 ? 'md:mt-16' : ''}
            >
              <article className="group flex flex-col items-center text-center">
                {/* Framed portrait image with luxury lattice backdrop */}
                <button
                  type="button"
                  onClick={() => onSelectCategory(service.id)}
                  className="relative w-full max-w-[340px] cursor-pointer py-6 focus:outline-none focus-visible:ring-1 focus-visible:ring-gold"
                  aria-label={`Explore ${service.title} menu`}
                >
                  {/* Decorative gold lattice panel behind image */}
                  <div
                    className="pattern-gold absolute inset-y-0 left-1/2 w-[56%] -translate-x-1/2 border border-gold/15 transition-transform duration-700 ease-out group-hover:scale-x-110"
                    aria-hidden="true"
                  />

                  {/* Photo container */}
                  <div className="relative z-10 aspect-[3/4] w-full overflow-hidden border border-gold/20 bg-obsidian-card shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
                    <motion.img
                      src={service.image}
                      alt={service.alt}
                      loading="lazy"
                      className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-110"
                    />
                    {/* Elegant sheen sweep on hover */}
                    <div
                      className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-gold/20 to-transparent transition-transform duration-1000 ease-out group-hover:translate-x-full"
                      aria-hidden="true"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/55 via-transparent to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-40" />
                  </div>
                </button>

                <h3 className="mt-6 font-serif text-3xl tracking-wide text-cream transition-colors group-hover:text-gold-light">
                  {service.title}
                </h3>
                <p className="mt-2.5 max-w-[260px] text-sm leading-relaxed text-silver">
                  {service.description}
                </p>

                <button
                  type="button"
                  onClick={() => onSelectCategory(service.id)}
                  className="link-underline mt-5 cursor-pointer"
                >
                  Explore Menu
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </button>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
