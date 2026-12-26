# Aurelia — Luxury Restaurant & Online Ordering Platform

A production-ready dark-luxury fine dining website, online ordering system, live order tracker, and full admin dashboard built with **React + Vite**, **Tailwind CSS**, **Framer Motion**, **Node.js + Express**, **Supabase** (Database, Auth, Storage, Realtime), and **Razorpay Payments**.

## Features

- **Grilli-Inspired Luxury Design**: Dark obsidian (`#0E0D0B`) and brushed champagne-gold (`#E4C590`) theme pairing **Forum** serif display headings with **DM Sans** body typography.
- **Animated Food Cards & Live Search**: 7 categories (`Breakfast`, `Lunch`, `Dinner`, `Pizza`, `Burger`, `Drinks`, `Desserts`), live search, price ranges, popularity/specials toggles, sorting, star ratings, bestseller & Today's Special badges, and empty-search suggestions.
- **Special Offers & Seasonal Menus**: Today's Special hero showcase, copyable discount banner (`AURELIA20`, `WELCOME200`), and clickable Seasonal Collections.
- **Online Ordering & Cart Drawer**: Persistent bag, quantity steppers, free-delivery progress bar, percentage/fixed coupon validation (min order + expiry check), GST (5%), delivery charge calculation, and dedicated Checkout (`#/checkout`).
- **Razorpay Payment Integration (`server/index.js`)**: Secure server-side authoritative order calculation, Razorpay order creation (UPI, Cards, NetBanking, Wallets), and cryptographic **HMAC-SHA256** verification. Zero secret keys ever reach the frontend.
- **Live Order Tracking (`#/track`)**: Dynamic 5-stage progress tracker (`Order Placed → Order Confirmed → Preparing Food → Ready / Out for Delivery → Delivered`) with Supabase Realtime updates, polling, and cross-tab Demo Mode sync.
- **WhatsApp & Email Reservations**: Validated table booking form with unique reference ID (`AUR-YYYY-XXXX`), instant **`Reserve via WhatsApp`** launcher with prefilled message, and optional SMTP email notifications via Nodemailer.
- **Complete Admin Dashboard (`#/admin`)**: Protected route with **Sales Analytics** (KPIs + 7-day revenue chart + category revenue breakdown + recent orders), Menu Items CRUD with image uploads, Categories Manager, Orders live status management, Reservations Manager (`Pending / Confirmed / Completed / Cancelled`), Discount Coupons CRUD, Newsletter Subscribers, and CSV exports.

## Quick Start

```bash
npm install
# Run frontend only (Demo Mode with localStorage persistence)
npm run dev

# Or run frontend + Express API server together
npm run dev:all
```

Routes:
- Restaurant Site: `http://localhost:5173/`
- Checkout: `http://localhost:5173/#/checkout`
- Live Order Tracking: `http://localhost:5173/#/track`
- Admin Dashboard: `http://localhost:5173/#/admin`

## Environment & Supabase Setup

1. Copy `.env.example` to `.env.local` (frontend) and `.env` (backend server).
2. Run [`supabase/schema.sql`](./supabase/schema.sql) in the **Supabase SQL Editor** (creates `categories`, `menu_items`, `coupons`, `orders`, `reservations`, `newsletter_subscribers`, RLS policies, Realtime publication, and `restaurant-images` Storage bucket).
3. Create an admin user in **Supabase Auth → Users**.
4. Upload local imagery & seed menu items:
   ```bash
   npm run seed:supabase
   ```
5. Fill in `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` (and optional `SMTP_*` keys) strictly inside `.env` (never prefixed with `VITE_`).
6. Start both servers with `npm run dev:all`.
