import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  Clock,
  Phone,
  Mail,
  Menu,
  X,
  User,
  ArrowUpRight,
  ShoppingBag,
  Package,
  LogOut,
  LayoutDashboard,
} from 'lucide-react';
import { Logo } from '../ui/Logo';
import { DiamondDivider } from '../ui/Ornament';
import { RESTAURANT_INFO } from '../../data/restaurantData';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../ui/ToastProvider';

const NAV_LINKS = [
  { label: 'Home', href: '#home', id: 'home' },
  { label: 'Menu', href: '#menu', id: 'menu' },
  { label: 'About', href: '#about', id: 'about' },
  { label: 'Our Chefs', href: '#chefs', id: 'chefs' },
  { label: 'Contact', href: '#contact', id: 'contact' },
];

export function Navbar({
  onNavigateLogin,
  onNavigateProfile,
  onNavigateAdmin,
  onNavigateTrack,
}) {
  const { itemCount, openCart } = useCart();
  const { isAuthenticated, isAdmin, profile, signOut } = useAuth();
  const { showToast } = useToast();

  const [isScrolled, setIsScrolled] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    const handleScroll = () => {
      const currentY = window.scrollY;
      setIsScrolled(currentY > 48);
      if (currentY > 240 && currentY > lastY && !mobileOpen) {
        setIsHidden(true);
        setAccountMenuOpen(false);
      } else {
        setIsHidden(false);
      }
      lastY = currentY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [mobileOpen]);

  useEffect(() => {
    const sections = NAV_LINKS.map((link) => document.getElementById(link.id)).filter(Boolean);
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: '-38% 0px -50% 0px', threshold: 0 }
    );

    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const scrollTo = (id) => {
    setMobileOpen(false);
    setAccountMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleLogout = async () => {
    setAccountMenuOpen(false);
    setMobileOpen(false);
    await signOut();
    showToast('Signed out successfully.', 'info');
  };

  const firstName =
    profile?.full_name?.trim().split(/\s+/)[0] ||
    profile?.email?.split('@')[0] ||
    'Account';

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          isHidden ? '-translate-y-full' : 'translate-y-0'
        } ${
          isScrolled
            ? 'bg-obsidian/95 backdrop-blur-md border-b border-gold/15 shadow-[0_12px_40px_rgba(0,0,0,0.45)]'
            : 'bg-gradient-to-b from-obsidian/85 via-obsidian/45 to-transparent'
        }`}
      >
        {/* Top utility bar — NO separate admin button; unified Login link only */}
        <div
          className={`hidden lg:block border-b border-white/10 transition-all duration-500 overflow-hidden ${
            isScrolled ? 'max-h-0 opacity-0 border-b-0' : 'max-h-14 opacity-100'
          }`}
        >
          <div className="container-luxury flex items-center justify-between py-2.5 text-[12px] text-cream-muted/85">
            <div className="flex items-center gap-6">
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-gold" />
                {RESTAURANT_INFO.fullAddress}
              </span>
              <span className="h-2 w-2 rotate-45 border border-gold/60" aria-hidden="true" />
              <span className="inline-flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-gold" />
                {RESTAURANT_INFO.hours.dailyShort}
              </span>
            </div>
            <div className="flex items-center gap-5">
              <a
                href={RESTAURANT_INFO.phoneHref}
                className="inline-flex items-center gap-2 transition-colors hover:text-gold"
              >
                <Phone className="h-3.5 w-3.5 text-gold" />
                {RESTAURANT_INFO.phone}
              </a>
              <span className="h-2 w-2 rotate-45 border border-gold/60" aria-hidden="true" />
              <a
                href={RESTAURANT_INFO.emailHref}
                className="inline-flex items-center gap-2 transition-colors hover:text-gold"
              >
                <Mail className="h-3.5 w-3.5 text-gold" />
                {RESTAURANT_INFO.email}
              </a>
            </div>
          </div>
        </div>

        {/* Main navigation bar */}
        <div
          className={`container-luxury flex items-center justify-between transition-all duration-300 ${
            isScrolled ? 'py-3.5' : 'py-5'
          }`}
        >
          <Logo compact={isScrolled} onClick={() => scrollTo('home')} />

          {/* Desktop links */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Primary Navigation">
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollTo(link.id);
                  }}
                  className={`group relative py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.22em] transition-colors ${
                    isActive ? 'text-gold' : 'text-cream/90 hover:text-gold'
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute left-0 right-0 -bottom-0.5 h-[1px] bg-gold transition-transform duration-300 origin-center ${
                      isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                  {isActive && (
                    <span className="absolute left-1/2 -bottom-2 h-1 w-1 -translate-x-1/2 rotate-45 bg-gold" />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Actions: Track + Cart + Unified Sign In / Account + Book a Table */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onNavigateTrack}
              title="Track Order"
              aria-label="Track Order"
              className="hidden sm:inline-flex h-10 items-center gap-1.5 border border-gold/25 bg-obsidian/50 px-3 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-cream-muted transition-colors hover:border-gold hover:text-gold"
            >
              <Package className="h-3.5 w-3.5 text-gold" />
              <span className="hidden xl:inline">Track</span>
            </button>

            <button
              type="button"
              onClick={openCart}
              aria-label={`Open shopping bag (${itemCount} items)`}
              className="relative inline-flex h-10 w-10 items-center justify-center border border-gold/35 bg-obsidian/60 text-gold transition-colors hover:border-gold hover:bg-gold hover:text-obsidian"
            >
              <ShoppingBag className="h-4 w-4" />
              {itemCount > 0 && (
                <motion.span
                  key={itemCount}
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-obsidian shadow"
                >
                  {itemCount}
                </motion.span>
              )}
            </button>

            {/* Unified Login / Account Menu */}
            {isAuthenticated ? (
              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  className="inline-flex h-10 items-center gap-2 border border-gold/35 bg-obsidian/60 px-3 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-gold hover:border-gold"
                >
                  <User className="h-3.5 w-3.5" />
                  <span className="max-w-[92px] truncate">{firstName}</span>
                </button>
                <AnimatePresence>
                  {accountMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      className="absolute right-0 mt-2 w-48 border border-gold/30 bg-obsidian-soft shadow-2xl py-1 z-50"
                    >
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onNavigateAdmin();
                          }}
                          className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs uppercase tracking-wider text-gold hover:bg-gold/10"
                        >
                          <LayoutDashboard className="h-3.5 w-3.5" />
                          Dashboard
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          onNavigateProfile();
                        }}
                        className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs uppercase tracking-wider text-cream hover:bg-white/5 hover:text-gold"
                      >
                        <User className="h-3.5 w-3.5 text-gold" />
                        My Account
                      </button>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 border-t border-white/10 px-4 py-2.5 text-left text-xs uppercase tracking-wider text-red-200 hover:bg-red-500/15"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button
                type="button"
                onClick={onNavigateLogin}
                className="hidden sm:inline-flex h-10 items-center gap-1.5 border border-gold/35 bg-obsidian/60 px-3.5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold transition-colors hover:bg-gold hover:text-obsidian"
              >
                <User className="h-3.5 w-3.5" />
                Sign In
              </button>
            )}

            <button
              type="button"
              onClick={() => scrollTo('reservation')}
              className="hidden md:inline-flex btn-luxury-solid !py-2.5 !px-5 !text-[10.5px]"
            >
              Book a Table
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex lg:hidden h-10 w-10 items-center justify-center border border-gold/30 text-gold transition-colors hover:border-gold hover:bg-gold/10"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile slide-over navigation drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 left-0 z-[70] flex w-[86%] max-w-[360px] flex-col justify-between border-r border-gold/20 bg-obsidian-deep px-7 py-8 lg:hidden overflow-y-auto"
              aria-label="Mobile Navigation"
            >
              <div>
                <div className="flex items-center justify-between">
                  <Logo compact onClick={() => scrollTo('home')} />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation menu"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-cream transition-colors hover:border-gold hover:text-gold"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <nav className="mt-10 flex flex-col divide-y divide-white/10 border-y border-white/10">
                  {NAV_LINKS.map((link) => {
                    const isActive = activeSection === link.id;
                    return (
                      <a
                        key={link.id}
                        href={link.href}
                        onClick={(e) => {
                          e.preventDefault();
                          scrollTo(link.id);
                        }}
                        className={`flex items-center justify-between py-4 text-xs font-semibold uppercase tracking-[0.25em] transition-colors ${
                          isActive ? 'text-gold' : 'text-cream hover:text-gold'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <span
                            className={`h-1.5 w-1.5 rotate-45 border border-gold ${
                              isActive ? 'bg-gold' : 'bg-transparent'
                            }`}
                          />
                          {link.label}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                      </a>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onNavigateTrack();
                    }}
                    className="flex items-center justify-between py-4 text-xs font-semibold uppercase tracking-[0.25em] text-cream hover:text-gold"
                  >
                    <span className="flex items-center gap-3">
                      <Package className="h-3.5 w-3.5 text-gold" />
                      Track Order
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                  </button>
                  {isAuthenticated ? (
                    <>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setMobileOpen(false);
                            onNavigateAdmin();
                          }}
                          className="flex items-center justify-between py-4 text-xs font-semibold uppercase tracking-[0.25em] text-gold"
                        >
                          <span className="flex items-center gap-3">
                            <LayoutDashboard className="h-3.5 w-3.5" />
                            Dashboard
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setMobileOpen(false);
                          onNavigateProfile();
                        }}
                        className="flex items-center justify-between py-4 text-xs font-semibold uppercase tracking-[0.25em] text-cream hover:text-gold"
                      >
                        <span className="flex items-center gap-3">
                          <User className="h-3.5 w-3.5 text-gold" />
                          My Account
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                      </button>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center justify-between py-4 text-xs font-semibold uppercase tracking-[0.25em] text-red-200"
                      >
                        <span className="flex items-center gap-3">
                          <LogOut className="h-3.5 w-3.5" />
                          Sign Out
                        </span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onNavigateLogin();
                      }}
                      className="flex items-center justify-between py-4 text-xs font-semibold uppercase tracking-[0.25em] text-gold"
                    >
                      <span className="flex items-center gap-3">
                        <User className="h-3.5 w-3.5" />
                        Sign In / Register
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                    </button>
                  )}
                </nav>

                <button
                  type="button"
                  onClick={() => scrollTo('reservation')}
                  className="btn-luxury-solid mt-8 w-full"
                >
                  Book a Table
                </button>
              </div>

              <div className="mt-10 text-center">
                <h3 className="font-serif text-2xl text-cream">Visit Us</h3>
                <DiamondDivider className="my-3" />
                <p className="text-xs leading-relaxed text-cream-muted/80">
                  {RESTAURANT_INFO.addressLine1}
                  <br />
                  {RESTAURANT_INFO.addressLine2}
                </p>
                <a
                  href={RESTAURANT_INFO.phoneHref}
                  className="mt-3 block font-serif text-xl text-gold hover:text-gold-light"
                >
                  {RESTAURANT_INFO.phone}
                </a>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
