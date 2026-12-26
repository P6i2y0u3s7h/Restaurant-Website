# Aurelia — Fine Dining & Wood-Fired Kitchen

A fully responsive dark-luxury restaurant website built with **React + Vite**, **Tailwind CSS**, **Framer Motion**, **Lucide React**, and **Supabase** (Database, Auth, and Storage).

> Original brand (`Aurelia — Hearth & Table`) designed with a dark obsidian (`#0E0D0B`) and brushed champagne-gold (`#E4C590`) palette, pairing **Forum** serif display headings with **DM Sans** body typography.

## Features

- **11 Full Landing Sections**: Top Utility Bar & Sticky Scroll-Aware Header, 3-Slide Ken Burns Hero Slider, Services (`Breakfast`, `Appetizers`, `Drinks`), About Story with Parallax & Heritage Modal, Featured Special Dish Showcase, Dynamic Filterable Menu with Detail Modal, Our Chefs, Animated Guest Testimonials Carousel, Validated Table Reservation Form with Confirmation Code, Why Choose Us, Events & Offers with Modals, and Footer with Dark-Styled Google Maps & Newsletter Subscription.
- **Full Admin Portal (`#/admin`)**: Manage Menu Items (Create / Edit / Delete / Toggle Availability / Feature Hero Dish), upload food photos directly to **Supabase Storage**, manage Table Reservations (Search, Filter, Confirm / Cancel / Delete, CSV Export), and inspect Newsletter Subscribers.
- **Seamless Dual Mode**:
  - **Demo Mode (out of the box)**: Works immediately with local editorial photography and `localStorage` persistence when Supabase credentials are omitted.
  - **Live Supabase Mode**: Automatically switches to live PostgreSQL tables, Supabase Auth, and Supabase Storage once `.env.local` is configured.

## Quick Start

```bash
npm install
npm run dev
```

Visit `http://localhost:5173` for the restaurant site and `http://localhost:5173/#/admin` for the Admin Portal.

## Connecting Supabase (Database + Auth + Storage)

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard and execute [`supabase/schema.sql`](./supabase/schema.sql). This creates:
   - Tables: `menu_items`, `reservations`, `newsletter_subscribers`
   - Row-Level Security (RLS) policies
   - Public Storage bucket: `restaurant-images`
3. Create an admin user under **Authentication → Users → Add user**.
4. Copy `.env.example` to `.env.local` and fill in your credentials:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   VITE_SUPABASE_STORAGE_BUCKET=restaurant-images
   SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
   ```
5. Upload all images from `public/images/` into Supabase Storage and seed `menu_items`:
   ```bash
   npm run seed:supabase
   ```
6. Restart `npm run dev` — the app now loads food photography from Supabase Storage, stores reservations and newsletter signups in Supabase PostgreSQL, and authenticates admins via Supabase Auth.

## Production Build

```bash
npm run build
npm run preview
```
