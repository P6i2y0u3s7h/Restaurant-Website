import React from 'react';
import { ShieldCheck, Leaf, ChefHat, Sparkles } from 'lucide-react';
import { WHY_CHOOSE_US } from '../../data/restaurantData';
import { SectionHeading } from '../ui/Ornament';
import { ScrollReveal } from '../ui/ScrollReveal';

const ICON_MAP = {
  ShieldCheck,
  Leaf,
  ChefHat,
  Sparkles,
};

export function WhyChooseUs() {
  return (
    <section
      id="features"
      className="relative overflow-hidden bg-obsidian py-24 lg:py-32"
    >
      <div className="container-luxury">
        <ScrollReveal>
          <SectionHeading
            subtitle="Why Choose Us"
            title="Our Strength"
            description="Every pillar of the Aurelia experience is engineered with quiet discipline—from the purity of each morning harvest to the warmth of our lighting."
          />
        </ScrollReveal>

        <div className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_CHOOSE_US.map((item, idx) => {
            const Icon = ICON_MAP[item.icon] || Sparkles;
            const isAlt = idx % 2 === 1;
            return (
              <ScrollReveal key={item.id} delay={idx * 0.1}>
                <article
                  className={`group flex h-full flex-col items-center border px-7 py-11 text-center transition-all duration-500 hover:-translate-y-1.5 hover:border-gold/55 ${
                    isAlt
                      ? 'border-gold/15 bg-[#12110E]'
                      : 'border-white/10 bg-obsidian-card'
                  }`}
                >
                  <div className="relative mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-gold/30 bg-obsidian-deep text-gold transition-all duration-500 group-hover:rotate-[360deg] group-hover:border-gold group-hover:bg-gold group-hover:text-obsidian">
                    <Icon className="h-7 w-7" strokeWidth={1.5} />
                  </div>
                  <h3 className="font-serif text-[1.75rem] text-cream transition-colors group-hover:text-gold-light">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-silver">
                    {item.description}
                  </p>
                </article>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
