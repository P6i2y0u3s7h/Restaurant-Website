import React, { useEffect, useState } from 'react';
import {
  Mail,
  MapPin,
  ArrowUp,
  CheckCircle2,
  Loader2,
  ExternalLink,
  Instagram,
  Facebook,
  Twitter,
  Youtube,
} from 'lucide-react';
import { RESTAURANT_INFO } from '../../data/restaurantData';
import { subscribeNewsletter } from '../../services/api';
import { Logo } from '../ui/Logo';
import { DiamondDivider } from '../ui/Ornament';

const SOCIAL_ICONS = {
  Instagram,
  Facebook,
  'X / Twitter': Twitter,
  YouTube: Youtube,
  'Google Maps': MapPin,
};

export function Footer({ onNavigateAccount, onNavigateTrack }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState({ state: 'idle', message: '' });
  const [showTopBtn, setShowTopBtn] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setStatus({ state: 'error', message: 'Please enter a valid email address.' });
      return;
    }

    setStatus({ state: 'loading', message: '' });
    try {
      const res = await subscribeNewsletter(email);
      setStatus({
        state: 'success',
        message: res.alreadySubscribed
          ? 'You are already on our private cellar list.'
          : 'Welcome to Aurelia — watch your inbox for seasonal menus & offers.',
      });
      setEmail('');
    } catch (err) {
      setStatus({
        state: 'error',
        message: err.message || 'Subscription failed. Please try again.',
      });
    }
  };

  return (
    <footer
      id="contact"
      className="relative overflow-hidden bg-obsidian-deep pt-24 pb-10 border-t border-gold/15"
    >
      {/* Subtle atmospheric backdrop */}
      <div className="pointer-events-none absolute inset-0 opacity-20">
        <img
          src="/images/hero-interior.jpg"
          alt=""
          loading="lazy"
          className="h-full w-full object-cover"
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-obsidian-deep via-obsidian-deep/92 to-obsidian-deep" />
      </div>

      <div className="container-luxury relative z-10">
        {/* Main 3-column Grilli-inspired luxury footer */}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 items-start">
          {/* Left Navigation */}
          <div className="flex flex-col items-center text-center lg:col-span-3 lg:pt-8">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold mb-5">
              Navigation
            </h3>
            <ul className="space-y-3.5">
              {[
                { label: 'Home', id: 'home' },
                { label: 'Menu', id: 'menu' },
                { label: 'About Us', id: 'about' },
                { label: 'Our Chefs', id: 'chefs' },
                { label: 'Events', id: 'events' },
                { label: 'Reservations', id: 'reservation' },
              ].map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => scrollTo(link.id)}
                    className="text-xs font-semibold uppercase tracking-[0.22em] text-silver transition-colors hover:text-gold"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={onNavigateTrack}
                  className="text-xs font-semibold uppercase tracking-[0.22em] text-silver transition-colors hover:text-gold"
                >
                  Track Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigateAccount}
                  className="text-xs font-semibold uppercase tracking-[0.22em] text-gold/80 transition-colors hover:text-gold-light"
                >
                  My Account
                </button>
              </li>
            </ul>
          </div>

          {/* Center Contact + Newsletter Box */}
          <div className="pattern-gold relative overflow-hidden border border-gold/25 bg-[#12110E] p-8 sm:p-12 text-center lg:col-span-6">
            <div className="absolute inset-0 bg-[#12110E]/88" aria-hidden="true" />
            <div className="relative z-10 flex flex-col items-center">
              <Logo onClick={() => scrollTo('home')} />

              <div className="mt-7 space-y-2 text-sm text-silver">
                <p>{RESTAURANT_INFO.fullAddress}</p>
                <p>
                  <a
                    href={RESTAURANT_INFO.emailHref}
                    className="transition-colors hover:text-gold"
                  >
                    {RESTAURANT_INFO.email}
                  </a>
                </p>
                <p>
                  Booking Request:{' '}
                  <a
                    href={RESTAURANT_INFO.phoneHref}
                    className="text-gold transition-colors hover:text-gold-light"
                  >
                    {RESTAURANT_INFO.phone}
                  </a>
                </p>
                <p className="pt-1 text-cream-muted/85">
                  Breakfast {RESTAURANT_INFO.hours.breakfast} · Dinner{' '}
                  {RESTAURANT_INFO.hours.dinner}
                </p>
              </div>

              <DiamondDivider className="my-7" />

              <h3 className="font-serif text-3xl sm:text-4xl text-cream">
                Get News &amp; Offers
              </h3>
              <p className="mt-1.5 text-sm text-silver">
                Subscribe &amp; receive <span className="text-gold">15% off</span>{' '}
                your first cellar tasting invitation.
              </p>

              <form
                onSubmit={handleSubscribe}
                noValidate
                className="mt-6 flex w-full max-w-md flex-col sm:flex-row"
              >
                <div className="relative flex-1">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/75" />
                  <input
                    type="email"
                    aria-label="Email address for newsletter"
                    placeholder="Your email address"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (status.state !== 'idle') setStatus({ state: 'idle', message: '' });
                    }}
                    className="input-luxury !pl-10 sm:!border-r-0"
                  />
                </div>
                <button
                  type="submit"
                  disabled={status.state === 'loading'}
                  className="btn-luxury-solid !py-3.5 !px-6 shrink-0 disabled:opacity-70"
                >
                  {status.state === 'loading' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    'Subscribe'
                  )}
                </button>
              </form>

              {status.state === 'success' && (
                <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {status.message}
                </p>
              )}
              {status.state === 'error' && (
                <p className="mt-3 text-xs text-red-300">{status.message}</p>
              )}
            </div>
          </div>

          {/* Right Socials & Opening Hours */}
          <div className="flex flex-col items-center text-center lg:col-span-3 lg:pt-8">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold mb-5">
              Connect With Us
            </h3>
            <ul className="space-y-3.5">
              {RESTAURANT_INFO.socials.map((soc) => {
                const Icon = SOCIAL_ICONS[soc.label] || ExternalLink;
                return (
                  <li key={soc.label}>
                    <a
                      href={soc.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.22em] text-silver transition-colors hover:text-gold"
                    >
                      <Icon className="h-3.5 w-3.5 text-gold/80" />
                      {soc.label}
                    </a>
                  </li>
                );
              })}
            </ul>

            <div className="mt-8 border-t border-white/10 pt-6 text-xs text-silver space-y-1.5">
              <p className="uppercase tracking-[0.22em] text-gold/85 mb-2">
                Hours
              </p>
              <p>Mon – Sun: 8:00 AM – 11:00 PM</p>
              <p>Valet parking available evenings</p>
            </div>
          </div>
        </div>

        {/* Dark-styled Google Maps Embed */}
        <div className="mt-16 overflow-hidden border border-gold/20 bg-obsidian-card">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gold/15 px-5 py-3.5">
            <div className="flex items-center gap-2.5 text-xs uppercase tracking-[0.22em] text-cream">
              <MapPin className="h-4 w-4 text-gold" />
              Find Us in SoHo, New York
            </div>
            <a
              href={RESTAURANT_INFO.mapsExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold hover:text-gold-light"
            >
              Open in Google Maps
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="relative h-64 sm:h-72 w-full bg-[#151411]">
            <iframe
              title="Aurelia Restaurant Location Map"
              src={RESTAURANT_INFO.mapsEmbedUrl}
              className="google-map-dark h-full w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/10 pt-7 text-xs text-silver">
          <p>
            © {new Date().getFullYear()} Aurelia Hearth &amp; Table. All rights reserved.
          </p>
          <p className="text-silver/75">
            Original Luxury Dining Experience · Crafted with React, Tailwind &amp; Supabase
          </p>
        </div>
      </div>

      {/* Back to top floating button */}
      <button
        type="button"
        onClick={() => scrollTo('home')}
        aria-label="Back to top"
        className={`fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-gold/60 bg-obsidian/90 text-gold shadow-lg backdrop-blur-sm transition-all duration-300 hover:bg-gold hover:text-obsidian ${
          showTopBtn
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <ArrowUp className="h-4 w-4" />
      </button>
    </footer>
  );
}
