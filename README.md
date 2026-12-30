# Muslim Corner — Luxury Arabian Dates Flagship & Full-Stack CRUD Commerce

Interactive 3D storytelling storefront paired with a **Supabase-backed, zero-lock-in CRUD admin console**, **server-verified checkout**, **private order tracking**, and **direct WhatsApp order handoff**.

---

## 1. Key Features

- **10-Chapter Interactive 3D Experience (`/`)**
  - Scroll-choreographed PlantCatalog HD date palm (`palm_hero.glb`, Draco + WebP optimized) with `1,414` GPU-instanced siblings (`date_sibling.glb`) and hero fruit (`date_hero.glb`).
  - Scroll-driven 5-stage ripening narrative (`Hababouk → Kimri → Khalal → Rutab → Tamr`).
  - Interactive 360° cutaway date anatomy (`date_cutaway.glb`) with hyper-realistic matte woody pit and interior flesh.
  - Traveling 3D date flies smoothly into the terracotta bowl of dates in `#iftar`, shrinking and fading naturally.
  - Bilingual (`EN ↔ বাংলা`), Dawn ↔ Maghrib palette progression (strictly warm Arabian pigments — zero pure `#000000` or `#FFFFFF`).
- **WhatsApp Direct Ordering (`/checkout` & Floating Concierge)**
  - Persistent Iftar Box drawer saved in `localStorage`.
  - **Quick Order directly on WhatsApp** button inside the drawer & floating WhatsApp concierge chat widget.
  - **Full Checkout (`/checkout`)** saves the order atomically into PostgreSQL (`mc_create_order` RPC), **recomputes all prices, coupons, and Dhaka/Outside-Dhaka delivery charges server-side**, supports **COD / bKash / Nagad / Rocket**, generates a printable invoice, and opens a pre-formatted WhatsApp message automatically.
- **Privacy-Safe Order Tracking (`/track-order`)**
  - Requires **both** `Order Number` (`MC-YYYY-XXXXXX`) and mobile phone number (`mc_track_order` RPC) — prevents scraping or leaking customer records.
- **Full CRUD Admin Console (`/admin`)**
  - Real **Supabase Auth** login checked against `public.mc_admin_users` (no hardcoded passwords).
  - **Overview:** Revenue, pending/total orders, low-stock alerts, daily views & WhatsApp clicks.
  - **Orders:** Filter, search, update status (`Pending → Confirmed → Packed → Shipped → Delivered → Cancelled`), print invoice, **1-click Reply on WhatsApp**, export CSV, delete test/cancelled orders.
  - **Dates (Products CRUD):** Add, edit, toggle active/featured, update price/stock/flavor/nutrition/story, **upload photos directly to Supabase Storage (`mc-media`)**, reorder display serial (`↑/↓`), delete.
  - **Gifts & Oasis Regions:** Manage keepsake boxes and the 4 Arabian terroir cards + photos.
  - **Coupons:** Create, toggle active/paused, delete fixed or percentage promo codes.
  - **WhatsApp & Settings:** Live-update WhatsApp number, bKash/Nagad/Rocket numbers, delivery fees, free shipping threshold, announcement bar, Meta/TikTok Pixel IDs, and footer info.
  - **Backup & Recovery:** One-click **Full JSON Backup Download**, **Orders CSV Export**, and **Upload & Restore JSON Backup** onto any new Supabase project.

---

## 2. Tech Stack

- **Framework:** Next.js `15.5.31` (App Router, TypeScript), React `19.2`, Tailwind CSS v4
- **3D & Motion:** Three.js `0.175`, React Three Fiber `9.8.2`, Drei `10.7.9`, GSAP `3.15.1`, Lenis `1.3.32`
- **Backend & Storage:** Supabase (PostgreSQL 17, Auth, Row-Level Security, Storage fallback `mc-media`) + **Cloudinary CDN** (primary product image hosting & `/admin` uploads)
- **Validation & Security:** `@supabase/ssr@0.6.1`, `@supabase/supabase-js@2.50.0`, `zod@3.25.56`

> **Zero `service_role` key required:** The entire site (including admin CRUD and secure guest checkout) runs cleanly using **only** `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, protected by strict PostgreSQL Row-Level Security (RLS) and hardened server-side RPCs.

---

## 3. Database Architecture (`mc_*` Zero-Collision Prefix)

All tables use the `mc_` prefix so Muslim Corner can safely live in either a **dedicated Supabase project** or an **existing shared Supabase project** without touching any other app's tables.

| Table | Access Model | Purpose |
| :--- | :--- | :--- |
| `public.mc_products` | Public read active / Admin CRUD | Curated date varieties, prices, stock, photos, sort order |
| `public.mc_gift_presets` | Public read active / Admin CRUD | Keepsake gifting boxes |
| `public.mc_oasis_regions` | Public read / Admin CRUD | 4 historic Arabian oasis terroirs |
| `public.mc_settings` | Public read / Admin update | Single-row (`id = 1`) WhatsApp, MFS, shipping, announcement & pixels |
| `public.mc_coupons` | Admin only (`mc_validate_coupon` RPC) | Promo code engine |
| `public.mc_orders` | Admin only (`mc_create_order` & `mc_track_order` RPCs) | Verified customer orders & status history |
| `public.mc_analytics` | Admin read (`mc_increment_analytics` RPC) | Daily anonymous page views, WhatsApp clicks & order counts |
| `public.mc_admin_users` | Self-read only (`auth.uid() = user_id`) | Admin allowlist (never uses `user_metadata`) |
| Storage: `mc-media` | Public read / Admin write+upsert+delete | Product, gift box & oasis photo uploads (5 MB max) |

### Security Highlights
- Public guests **cannot** query `mc_orders` or `mc_coupons` directly.
- Prices, coupon discounts, and Dhaka/Outside-Dhaka delivery charges are **recomputed atomically inside PostgreSQL** (`public.mc_create_order`) — browser tampering cannot alter totals.
- Every admin API route verifies `supabase.auth.getUser()` AND membership in `public.mc_admin_users`.
- `.env.local` and `backups/` are strictly gitignored.

---

## 4. Local Setup Quickstart

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY_HERE
   NEXT_PUBLIC_SITE_URL=http://localhost:3055
   NEXT_PUBLIC_WHATSAPP_FALLBACK=+8801700000000
   ```

3. **Run development server**
   ```bash
   npm run dev -- -p 3055
   ```
   Open:
   - Storefront: `http://localhost:3055`
   - Checkout: `http://localhost:3055/checkout`
   - Order Tracking: `http://localhost:3055/track-order`
   - Admin Console: `http://localhost:3055/admin`

4. **Production build**
   ```bash
   npx tsc --noEmit && npm run build
   npm run start -- -p 3055
   ```

---

## 5. Disaster Recovery & Moving to a New Supabase Project (Zero Lock-In)

If you **ever lose access to your Supabase account/project**, hit quota limits, or simply want to migrate to a brand-new database, the entire backend rebuilds cleanly in **under 5 minutes**:

### Step A — Save Backups Regularly (Recommended Weekly)
1. Log into `/admin` → **Backup & Recovery**.
2. Click **Download Full JSON Backup** (`muslim-corner-backup-YYYY-MM-DD.json`) and store a copy safely in Google Drive / external disk.
3. Optional CLI catalog backup:
   ```bash
   npm run db:backup
   ```
   *(Saves a timestamped file under `backups/`.)*

### Step B — Spin Up a Brand-New Supabase Project
1. Create a new project at [supabase.com](https://supabase.com/dashboard).
2. Open **SQL Editor** → paste and run **`supabase/001_schema.sql`** (creates every `mc_*` table, index, trigger, RLS policy, RPC function, and the `mc-media` storage bucket).
3. Paste and run **`supabase/002_seed.sql`** *(skip this if restoring your own full JSON backup right after, or run it first as a clean baseline — it is 100% idempotent).*

### Step C — Create Your First Admin Account
1. Go to **Authentication → Users → Add user → Create new user** (check *Auto Confirm User*).
2. Run this in **SQL Editor** (replace the email with your new Auth user email):
   ```sql
   insert into public.mc_admin_users (user_id, email, display_name, role)
   select id, email, 'Store Owner', 'owner'
   from auth.users
   where email = 'your-email@example.com'
   on conflict (user_id) do nothing;
   ```
3. *(Recommended)* Enable **Leaked Password Protection** in **Authentication → Sign In / Security**.

### Step D — Point the App to the New Project
Update **only 2 values** in `.env.local` (locally) and in **Vercel → Project Settings → Environment Variables** (production):
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Redeploy or restart Next.js.

### Step E — Restore Your Data
1. Visit `/admin` and sign in with the new Auth user.
2. Open **Backup & Recovery** → click **Restore JSON Backup** → upload your saved `muslim-corner-backup-YYYY-MM-DD.json`.
3. All products, gifts, oasis regions, coupons, settings, orders, and analytics restore immediately!

> **Offline Safety Guarantee:** Even if Supabase is temporarily paused or unreachable, `src/lib/storefrontData.ts` automatically falls back to `src/lib/datesData.ts`, keeping the storefront online 24/7 while displaying a direct WhatsApp ordering fallback.

---

## 6. Current Admin Access (Live Project)

On the connected project (`cpmjmmixzvliqmibgcep`):
- All 8 `mc_*` tables, RLS policies, 4 RPC functions, and the `mc-media` Storage bucket are live and seeded (`10` date varieties, `2` gift boxes, `4` oasis regions, `2` starter coupons: `RAMADAN200` and `WELCOME10`).
- Initial admin row in `public.mc_admin_users`: **`ashiksiddike@gmail.com`** (`owner`). Sign in at `/admin` using that existing Supabase Auth email and password.
- Remember to update the placeholder WhatsApp number (`+8801700000000`) and bKash/Nagad/Rocket numbers inside `/admin → WhatsApp & Settings` before going live!

---

## 7. Deploying to Vercel

1. Push the repository to GitHub (confirm `.env.local` and `backups/` are NOT committed).
2. Import the repo in Vercel and add the 4 environment variables from `.env.example`.
3. Set `NEXT_PUBLIC_SITE_URL` to your live domain (e.g. `https://muslimcorner.com`) so WhatsApp order tracking links point to production.
4. In Supabase Dashboard → **Authentication → URL Configuration**, add your production domain to **Site URL** and **Redirect URLs**.

---

## 8. Key File Map

```text
supabase/
  001_schema.sql          # Portable PostgreSQL 17 DDL, RLS, RPCs & Storage policies
  002_seed.sql            # Idempotent starter seed data
scripts/
  backup-db.mjs           # CLI snapshot tool (`npm run db:backup`)
src/
  app/
    page.tsx              # Live ISR Server Component storefront (with offline fallback)
    checkout/page.tsx     # Checkout, coupon validation, MFS/COD, invoice & WhatsApp redirect
    track-order/page.tsx  # Private order tracking (`order_number` + phone)
    admin/page.tsx        # Protected Full CRUD Admin Console entry
    api/                  # Auth, products, orders, track, coupons, gifts, regions, settings, upload, analytics, backup, restore
  components/
    admin/AdminDashboard.tsx
    IftarBoxDrawer.tsx
    WhatsAppFloatingWidget.tsx
  lib/
    supabase/client.ts    # Browser client
    supabase/server.ts    # SSR cookie client + requireMcAdmin()
    storefrontData.ts     # Live loader + offline fallback mapper
    whatsapp.ts           # Phone normalizer & pre-filled WhatsApp message builders
    cartStorage.ts        # Persistent localStorage Iftar Box
    types.ts              # Shared TypeScript interfaces
```

---

## 9. Important Credits & Licensing Before Public Launch

- **3D Date Palm Model:** *“Realistic HD Date palm (27/78)”* by PlantCatalog (`https://skfb.ly/oUSTv`), licensed under [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/) (keep attribution in footer).
- **Downloaded Display Fonts:** `RamadhanMubarok-Regular.otf`, `Eid Mubarak`, and `Sacred Ramadhan` in local dev are **personal-use/demo** licensed. Purchase commercial font licenses (or swap to open-licensed `Aref Ruqaa` / `Reem Kufi` / `Amiri`) before public commercial launch.
