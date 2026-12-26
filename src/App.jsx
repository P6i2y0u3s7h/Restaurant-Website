import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig, motion, AnimatePresence } from 'framer-motion';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { Hero } from './components/sections/Hero';
import { Services } from './components/sections/Services';
import { About } from './components/sections/About';
import { SpecialDish } from './components/sections/SpecialDish';
import { MenuSection } from './components/sections/MenuSection';
import { OurChefs } from './components/sections/OurChefs';
import { Testimonials } from './components/sections/Testimonials';
import { Reservation } from './components/sections/Reservation';
import { WhyChooseUs } from './components/sections/WhyChooseUs';
import { EventsOffers } from './components/sections/EventsOffers';
import { AdminPortal } from './components/admin/AdminPortal';
import { fetchMenuItems } from './services/api';
import { Logo } from './components/ui/Logo';

function getRouteFromLocation() {
  if (window.location.hash.startsWith('#/admin') || window.location.pathname === '/admin') {
    return 'admin';
  }
  return 'home';
}

export default function App() {
  const [route, setRoute] = useState(getRouteFromLocation);
  const [preloaderDone, setPreloaderDone] = useState(false);

  const [menuItems, setMenuItems] = useState([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [reservationPrefill, setReservationPrefill] = useState('');

  const loadMenu = useCallback(async () => {
    setMenuLoading(true);
    setMenuError('');
    try {
      const data = await fetchMenuItems({ includeUnavailable: false });
      setMenuItems(data);
    } catch (err) {
      setMenuError(err.message || 'Could not load menu items.');
    } finally {
      setMenuLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  // Brief luxury preloader curtain on initial load
  useEffect(() => {
    const timer = window.setTimeout(() => setPreloaderDone(true), 850);
    return () => window.clearTimeout(timer);
  }, []);

  // Listen to browser hash/history changes
  useEffect(() => {
    const onRouteChange = () => setRoute(getRouteFromLocation());
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
    return () => {
      window.removeEventListener('hashchange', onRouteChange);
      window.removeEventListener('popstate', onRouteChange);
    };
  }, []);

  const navigateTo = (target) => {
    if (target === 'admin') {
      window.location.hash = '#/admin';
      setRoute('admin');
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      if (window.location.hash.startsWith('#/admin')) {
        window.location.hash = '#home';
      } else if (window.location.pathname === '/admin') {
        window.history.pushState({}, '', '/');
      }
      setRoute('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectServiceCategory = (category) => {
    setActiveCategory(category);
    scrollToSection('menu');
  };

  const handleReserveDish = (dish) => {
    setReservationPrefill(
      `Interested in ordering: ${dish.name} ($${Number(dish.price).toFixed(2)}).`
    );
    scrollToSection('reservation');
  };

  const handleReserveEvent = (evt) => {
    setReservationPrefill(`Inquiry / Reservation for event: ${evt.title}`);
    scrollToSection('reservation');
  };

  const featuredDish = useMemo(() => {
    return (
      menuItems.find((item) => item.is_featured_dish) ||
      menuItems.find((item) => item.original_price && item.original_price > item.price) ||
      menuItems[0] ||
      null
    );
  }, [menuItems]);

  return (
    <MotionConfig reducedMotion="user">
      {/* Brief Luxury Preloader Curtain */}
      <AnimatePresence>
        {!preloaderDone && (
          <motion.div
            key="preloader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.55, ease: 'easeInOut' } }}
            className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-obsidian-deep"
          >
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="flex flex-col items-center gap-6"
            >
              <Logo />
              <div className="h-[1px] w-36 overflow-hidden bg-gold/20">
                <motion.div
                  initial={{ x: '-100%' }}
                  animate={{ x: '100%' }}
                  transition={{ duration: 0.85, ease: 'easeInOut' }}
                  className="h-full w-full bg-gold"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {route === 'admin' ? (
        <AdminPortal
          onBackHome={() => navigateTo('home')}
          onMenuChanged={loadMenu}
        />
      ) : (
        <div className="min-h-screen bg-obsidian text-white">
          <Navbar onNavigateAdmin={() => navigateTo('admin')} />

          <main>
            <Hero
              onExploreMenu={() => scrollToSection('menu')}
              onBookTable={() => scrollToSection('reservation')}
            />
            <Services onSelectCategory={handleSelectServiceCategory} />
            <About onBookTable={() => scrollToSection('reservation')} />
            <SpecialDish
              dish={featuredDish}
              onViewMenu={() => {
                setActiveCategory('All');
                scrollToSection('menu');
              }}
              onReserveDish={handleReserveDish}
            />
            <MenuSection
              items={menuItems}
              loading={menuLoading}
              error={menuError}
              onRetry={loadMenu}
              activeCategory={activeCategory}
              onCategoryChange={setActiveCategory}
              onReserveDish={handleReserveDish}
            />
            <OurChefs />
            <Testimonials />
            <Reservation
              prefillNote={reservationPrefill}
              onClearPrefill={() => setReservationPrefill('')}
            />
            <WhyChooseUs />
            <EventsOffers onReserveEvent={handleReserveEvent} />
          </main>

          <Footer onNavigateAdmin={() => navigateTo('admin')} />
        </div>
      )}
    </MotionConfig>
  );
}
