import React from 'react';
import { Award } from 'lucide-react';
import { CHEFS } from '../../data/restaurantData';
import { SectionHeading } from '../ui/Ornament';
import { ScrollReveal } from '../ui/ScrollReveal';

export function OurChefs() {
  return (
    <section
      id="chefs"
      className="relative overflow-hidden bg-obsidian-deep py-24 lg:py-32 border-t border-gold/10"
    >
      <div
        className="pointer-events-none absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-gold/[0.04] blur-3xl"
        aria-hidden="true"
      />

      <div className="container-luxury relative z-10">
        <ScrollReveal>
          <SectionHeading
            subtitle="Culinary Masters"
            title="Meet Our Chefs"
            description="Behind every glowing ember, delicate sauce, and rare vintage pour stands a dedicated team of artisans committed to quiet perfection."
          />
        </ScrollReveal>

        <div className="mt-16 grid grid-cols-1 gap-8 md:grid-cols-3 lg:gap-10">
          {CHEFS.map((chef, idx) => (
            <ScrollReveal key={chef.id} delay={idx * 0.12}>
              <article className="group flex h-full flex-col border border-gold/15 bg-obsidian-card/70 transition-all duration-500 hover:border-gold/45">
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-obsidian-soft">
                  <img
                    src={chef.image}
                    alt={`${chef.name} — ${chef.role}`}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian-card via-obsidian/20 to-transparent" />

                  <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 border border-gold/40 bg-obsidian/80 px-3 py-1 backdrop-blur-sm">
                    <Award className="h-3 w-3 text-gold" />
                    <span className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-gold">
                      {chef.accolade}
                    </span>
                  </div>

                  {/* Craft monogram watermark */}
                  <div className="absolute bottom-4 right-5 flex h-11 w-11 items-center justify-center rounded-full border border-gold/40 bg-obsidian/80 font-serif text-lg text-gold backdrop-blur-sm">
                    {chef.initials}
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-6 sm:p-7 text-center">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.26em] text-gold">
                    {chef.role}
                  </span>
                  <h3 className="mt-2 font-serif text-3xl text-cream transition-colors group-hover:text-gold-light">
                    {chef.name}
                  </h3>
                  <p className="mt-2 text-xs font-medium uppercase tracking-[0.18em] text-silver/80">
                    {chef.specialty}
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-cream-muted/75">
                    {chef.bio}
                  </p>
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
