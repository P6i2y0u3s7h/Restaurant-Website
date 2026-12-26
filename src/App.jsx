import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig, motion, AnimatePresence } from 'framer-motion';
import { ToastProvider } from './components/ui/ToastProvider';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { CartDrawer } from './components/order/CartDrawer';
import { CheckoutPage } from './components/order/CheckoutPage';
import { OrderTrackingPage } from './components/order/OrderTrackingPage';
import { AuthPage } from './components/auth/AuthPage';
import { ProfilePage } from './components/account/ProfilePage';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { Hero } from './components/sections/Hero';
import { Services } from './components/sections/Services';
import { About } from './components/sections/About';
import { SpecialDish } from './components/sections/SpecialDish';
import { SeasonalOffersSection } from './components/sections/SeasonalOffersSection';
import { MenuSection } from './components/sections/MenuSection';
import { OurChefs } from './components/sections/OurChefs';
import { Testimonials } from './components/sections/Testimonials';
import { Reservation } from './components/sections/Reservation';
import { WhyChooseUs } from './components/sections/WhyChooseUs';
import { EventsOffers } from './components/sections/EventsOffers';
import { AdminPortal } from './components/admin/AdminPortal';
import { fetchMenuItems, fetchCategories } from './services/api';
import { formatPrice } from './lib/format';
import { Logo } from './components/ui/Logo';

function parseRoute() {
  const hash = window.location.hash || '';
  const path = window.location.pathname || '';
  if (hash.startsWith('#/login') || path === '/login') {
    return { page: 'login', param: '' };
  }
  if (hash.startsWith('#/profile') || path === '/profile') {
    return { page: 'profile', param: '' };
  }
  if (hash.startsWith('#/admin') || path === '/admin') {
    return { page: 'admin', param: '' };
  }
  if (hash.startsWith('#/checkout') || path === '/checkout') {
    return { page: 'checkout', param: '' };
  }
  if (hash.startsWith('#/track')) {
    const parts = hash.split('/');
    return { page: 'track', param: parts[2] || '' };
  }
  return { page: 'home', param: '' };
}

function AppShell() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [route, setRoute] = useState(parseRoute);
  const [preloaderDone, setPreloaderDone] = useState(false);

  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeCollection, setActiveCollection] = useState('');
  const [reservationPrefill, setReservationPrefill] = useState('');

  const loadCatalog = useCallback(async () => {
    setMenuLoading(true);
    setMenuError('');
    try {
      const [itemsData, catsData] = await Promise.all([
        fetchMenuItems({ includeUnavailable: false }),
        fetchCategories({ includeInactive: false }),
      ]);
      setMenuItems(itemsData);
      setCategories(catsData);
    } catch (err) {
      setMenuError(err.message || 'Could not load menu items.');
    } finally {
      setMenuLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    const timer = window.setTimeout(() => setPreloaderDone(true), 800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onRouteChange = () => setRoute(parseRoute());
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
    return () => {
      window.removeEventListener('hashchange', onRouteChange);
      window.removeEventListener('popstate', onRouteChange);
    };
  }, []);

  const navigateTo = useCallback((page, param = '') => {
    if (page === 'login') {
      window.location.hash = '#/login';
    } else if (page === 'profile') {
      window.location.hash = '#/profile';
    } else if (page === 'admin') {
      window.location.hash = '#/admin';
    } else if (page === 'checkout') {
      window.location.hash = '#/checkout';
    } else if (page === 'track') {
      window.location.hash = param ? `#/track/${encodeURIComponent(param)}` : '#/track';
    } else {
      if (window.location.hash.startsWith('#/')) {
        window.location.hash = '#home';
      } else if (window.location.pathname !== '/') {
        window.history.pushState({}, '', '/');
      }
    }
    setRoute({ page, param });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  // Protect #/profile for signed-in users only
  useEffect(() => {
    if (!authLoading && route.page === 'profile' && !isAuthenticated) {
      navigateTo('login');
    }
  }, [authLoading, route.page, isAuthenticated, navigateTo]);

  // Unified post-login redirect based purely on DB role
  const handleAuthenticated = useCallback(
    (userRole) => {
      if (userRole === 'admin') {
        navigateTo('admin');
      } else {
        navigateTo('home');
      }
    },
    [navigateTo]
  );

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectServiceCategory = (category) => {
    setActiveCollection('');
    setActiveCategory(category);
    scrollToSection('menu');
  };

  const handleSelectCollection = (collectionName) => {
    setActiveCategory('All');
    setActiveCollection(collectionName);
    scrollToSection('menu');
  };

  const handleReserveDish = (dish) => {
    setReservationPrefill(
      `Interested in ordering: ${dish.name} (${formatPrice(dish.price)}).`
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
      menuItems.find((item) => item.is_todays_special) ||
      menuItems[0] ||
      null
    );
  }, [menuItems]);

  return (
    <>
      <AnimatePresence>
        {!preloaderDone && (
          <motion.div
            key="preloader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.5, ease: 'easeInOut' } }}
            className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-obsidian-deep"
          >
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col items-center gap-6"
            >
              <Logo />
              <div className="h-[1px] w-36 overflow-hidden bg-gold/20">
                <motion.div
                  initial={{ x: '-100%' }}
                  animate={{ x: '100%' }}
                  transition={{ duration: 0.8, ease: 'easeInOut' }}
                  className="h-full w-full bg-gold"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {route.page === 'login' ? (
        <AuthPage
          onBackHome={() => navigateTo('home')}
          onAuthenticated={handleAuthenticated}
        />
      ) : route.page === 'profile' ? (
        <ProfilePage
          onBackHome={() => navigateTo('home')}
          onTrackOrder={(orderNo) => navigateTo('track', orderNo)}
          onCheckout={() => navigateTo('checkout')}
          onOpenAdmin={() => navigateTo('admin')}
        />
      ) : route.page === 'admin' ? (
        <AdminPortal
          onBackHome={() => navigateTo('home')}
          onRedirectLogin={() => navigateTo('login')}
          onDataChanged={loadCatalog}
        />
      ) : route.page === 'checkout' ? (
        <CheckoutPage
          onBackHome={() => navigateTo('home')}
          onTrackOrder={(orderNo) => navigateTo('track', orderNo)}
        />
      ) : route.page === 'track' ? (
        <OrderTrackingPage
          initialOrderNumber={route.param}
          onBackHome={() => navigateTo('home')}
        />
      ) : (
        <div className="min-h-screen bg-obsidian text-white">
          <Navbar
            onNavigateLogin={() => navigateTo('login')}
            onNavigateProfile={() => navigateTo('profile')}
            onNavigateAdmin={() => navigateTo('admin')}
            onNavigateTrack={() => navigateTo('track')}
          />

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
                setActiveCollection('');
                setActiveCategory('All');
                scrollToSection('menu');
              }}
              onReserveDish={handleReserveDish}
            />
            <SeasonalOffersSection onSelectCollection={handleSelectCollection} />
            <MenuSection
              items={menuItems}
              categories={categories}
              loading={menuLoading}
              error={menuError}
              onRetry={loadCatalog}
              activeCategory={activeCategory}
              onCategoryChange={setActiveCategory}
              activeCollection={activeCollection}
              onCollectionChange={setActiveCollection}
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

          <Footer
            onNavigateAccount={() =>
              navigateTo(isAuthenticated ? 'profile' : 'login')
            }
            onNavigateTrack={() => navigateTo('track')}
          />
        </div>
      )}

      <CartDrawer onProceedCheckout={() => navigateTo('checkout')} />
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <AppShell />
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </MotionConfig>
  );
}
