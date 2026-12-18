# 4K STORE — Full-Stack Next.js E-Commerce

Modern full-stack e-commerce platform built with **Next.js (App Router + TypeScript / TSX)**, **Tailwind CSS**, **MySQL (`mysql2`)**, **Firebase Google Auth**, **Stripe Embedded Checkout**, **Cloudinary**, and **Telegram Bot** order notifications.

## Features

- **Storefront:** Apple HIG Liquid Glass UI (Light / Dark / System themes), Khmer & English interface, live search & category filters, responsive Desktop Navbar & Mobile 4-button iOS Tab Bar.
- **Auth & Profile:** Firebase Google Sign-In + Username/Password auth, Profile editing, Avatar & Cover uploads (Cloudinary / local fallback), Saved Visa/Mastercard (`Stripe Setup`), and Order History with delivery confirmation.
- **Payments:** Bakong KHQR with receipt upload + Stripe Embedded Checkout (`ui_mode: 'embedded_page'`).
- **Admin Portal (`/admin`):** Dashboard KPIs, Products + URL Scraper, Orders + Inline Receipt Preview + Auto User Bell Notifications + Telegram Bot integration, Inventory adjustments, Customer Accounts & Active Sessions, Reports + CSV Export, Promotions, Store/About Settings, and Database Backup.

## Getting Started

```bash
npm install
npm run db:migrate
npm run dev
```

Open `http://localhost:3000`.
