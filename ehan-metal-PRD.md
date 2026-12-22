# Ehan Metal – Product Requirements Document

Version 1.1 · Build target: Antigravity 2.0 · Stack: Next.js, Tailwind CSS, Supabase, ImageKit.io, Vercel

> **How to use this file in Antigravity:** Give it the whole document as context, then build one milestone at a time (section 14). Do not build everything in one prompt. After each milestone, run it, review it on a 360px phone width, and fix problems before moving on.

---

## 1. Overview

Ehan Metal is a sanitary ware showroom in Bangladesh (commode, basin, tap, shower, drain, bathtub and accessories). This project delivers **one web application** with two parts that share one database:

- **Storefront** (public): customers browse products, sign in, add to cart and place orders.
- **Admin panel** (`/admin`): the owner and staff manage products, stock, orders, customers and reports. This is the "software" that runs the website.

Whatever the admin changes (price, stock, product, order status) appears on the storefront immediately. Whatever a customer does (order, sign up) appears in the admin panel immediately.

## 2. Goals and non-goals

**Goals**
- A customer can find a product, trust its price and stock, and order in under two minutes on a phone.
- The owner has one place to see new orders, update their status and keep stock accurate.
- The site feels like a real premium showroom brand, not a generic template or demo.

**Non-goals for v1**
- Online payment gateways (bKash, Nagad, card). v1 is Cash on Delivery only.
- Multi-branch inventory, accounting ledgers, supplier purchase orders.
- Native mobile apps. The site must be mobile-first and installable as a PWA later.

## 3. Users and roles

- **Visitor**: browses without an account.
- **Customer**: signed in; places and tracks orders; saves addresses.
- **Staff**: admin access to orders and stock; no access to settings or roles.
- **Owner**: full access, including staff management, prices, reports and settings.

Role is stored in `profiles.role` with values `customer`, `staff`, `owner`.

## 4. Architecture decision

Build **one Next.js project (App Router, TypeScript)**, not two separate apps.

- Route group `(shop)` for the public storefront.
- Route group `(admin)` under `/admin`, protected by middleware that checks the signed-in user's role on the server.
- One Supabase project (Postgres, Auth, Row Level Security) shared by both parts.
- All writes (especially orders and stock) go through Server Actions or route handlers. No direct client writes for orders.
- One Vercel deployment. If the client later wants `admin.ehanmetal.com`, add a domain rewrite; no code split is needed.

Reason: one codebase, one login system, one database, no sync problems between website and software.

## 5. Tech stack

- Next.js (App Router, TypeScript), Tailwind CSS
- Supabase: Postgres, Auth, Row Level Security
- ImageKit.io: product images (upload from admin, serve optimised URLs)
- Vercel for hosting, GitHub for source control
- Font: Hind Siliguri for Bangla text; Bangla digits by default. A Bangla/English toggle is a v2 item.

## 6. Design direction

The design must feel like a high-end bathroom showroom, where the **products and their photographs are the design**. Avoid anything that looks like a default admin template or a children's app.

### 6.1 Colour tokens

| Token | Value | Use |
|---|---|---|
| `--primary` | `#0f766e` | Primary actions, links, active states |
| `--primary-deep` | `#134e4a` | Admin sidebar, footer, dark sections |
| `--accent` | `#d97706` | Main call-to-action buttons, sale price, highlights (use sparingly) |
| `--bg` | `#f8fafc` | Page background |
| `--surface` | `#ffffff` | Cards, panels |
| `--border` | `#dbe5e4` | Dividers and card borders |
| `--text` | `#12302e` | Body text |
| `--muted` | `#5b7270` | Secondary text |
| `--success` / `--warning` / `--danger` | `#15803d` / `#b45309` / `#b91c1c` | Status only |

Use one primary and one accent colour. No multi-colour gradients, no rainbow card tops.

### 6.2 Typography

- One family: Hind Siliguri. Headings 600–700 weight, body 400, small labels 500.
- Type scale: 14 / 16 / 18 / 22 / 28 / 40 px. Body line-height 1.6 for Bangla.
- Keep line length under 70 characters in text blocks.

### 6.3 Storefront look

- **Home hero:** a large, full-width product or showroom photograph with a short headline and one button ("প্রোডাক্ট দেখুন"). No stock illustrations, no emoji.
- **Product cards:** big photo on a white or very light grey background, name, brand, price. Thin border, 8px radius, almost no shadow. The photo takes at least 70% of the card.
- **Product page:** large gallery on the left, details on the right (stacked on mobile). Specifications as a clean two-column table. A sticky "কার্টে রাখুন" bar on mobile.
- **Category pages:** simple grid, a filter drawer on mobile, a filter sidebar on desktop.
- **Whitespace:** generous. Sections separated by space, not by boxes around everything.
- **Placeholders:** until real photos arrive, use neutral grey placeholder images with the product name. Never use emoji as product images.

### 6.4 Admin look

- Deep teal left sidebar (collapsible on mobile), light content area.
- Dashboard: four plain summary cards (number, label, small change indicator), then recent orders and a low-stock list. No decorative gradients.
- Tables: clean rows, status badges (new = amber, confirmed/processing = teal, delivered = green, cancelled = red), search and filters at the top.
- Every admin table becomes stacked cards on screens under 720px.

### 6.5 General rules

- Mobile first; verify at 360px width.
- Visible keyboard focus, touch targets at least 44px, respect reduced motion.
- Motion only in response to actions (adding to cart, opening a drawer). No entrance animations on every section.
- All user-facing text in Bangla. Buttons say what they do, for example "অর্ডার নিশ্চিত করুন" and "প্রোডাক্ট যোগ করুন".
- Errors explain what went wrong and what to do next.

## 7. Storefront requirements

**Pages**
1. **Home**: hero, category grid, featured products, new arrivals, a short trust strip (genuine products, warranty, delivery), showroom address and phone.
2. **Category / shop listing**: filters (category, brand, price range, in stock), sort (newest, price low-high, price high-low), pagination.
3. **Product detail**: image gallery, name, brand, price, stock status, variants (size/colour) if any, specifications, description, quantity, add to cart, WhatsApp enquiry button.
4. **Cart**: line items, quantity change, remove, subtotal, delivery charge, total.
5. **Checkout**: name, phone, district and area, full address, note, payment method (Cash on Delivery). Guest checkout allowed in v1; signed-in users get saved addresses.
6. **Order success**: order number, summary, what happens next.
7. **Account**: sign up / sign in (email and Google), order history, order detail with status timeline, saved addresses.
8. **Static pages**: About, Contact (map link, phone, WhatsApp), Delivery and returns policy.

**Behaviour**
- Cart persists for visitors (local storage) and merges into the account on sign-in.
- Out-of-stock products show "স্টক শেষ" and cannot be added.
- Prices in BDT (৳) with Bangla digits.
- SEO: unique title and description per product and category, product structured data, sitemap, clean slugs.

## 8. Admin panel requirements

**Navigation (sidebar):** Dashboard, Orders, Products, Categories and Brands, Stock, Customers, Reports, Settings (owner only).

**Dashboard**
- Cards: today's orders, new (unprocessed) orders, sales this month, low-stock items.
- Recent orders table with status badges.
- Low-stock list (threshold configurable, default 5).

**Orders**
- List with search (order number, phone, name) and filters (status, date).
- Detail page: customer info, items, totals, delivery address, status timeline, internal notes.
- Status flow: `new` → `confirmed` → `processing` → `shipped` → `delivered`; also `cancelled`. Every change is logged with who and when.
- Print invoice / challan (A4, shop name and logo).
- Create an order manually (phone and walk-in sales); it also reduces stock.

**Products**
- Create, edit, archive. Fields: name, slug, category, brand, description, specifications (key-value), price, sale price, SKU, images (multiple, ImageKit upload, reorder), active flag, featured flag.
- Optional variants (size, colour), each with its own SKU, price and stock.

**Stock**
- Current quantity per product or variant, quick edit, adjustment history with a reason (purchase, sale, damage, correction).
- Low-stock alerts on the dashboard.

**Customers**
- List with total orders and total spent; order history per customer.

**Reports**
- Sales by day, week and month; top products; sales by category; CSV export.

**Settings (owner)**
- Shop name, logo, phone, WhatsApp, address, delivery charge rules (inside city, outside city), low-stock threshold, staff accounts and roles.

## 9. Data model (Supabase / Postgres)

- `profiles`: id (= auth user id), full_name, phone, role, created_at
- `categories`: id, name, slug, image_url, sort_order, is_active
- `brands`: id, name, slug, logo_url
- `products`: id, category_id, brand_id, name, slug, description, specs (jsonb), price, sale_price, sku, is_active, is_featured, created_at
- `product_images`: id, product_id, url, sort_order
- `product_variants` (optional): id, product_id, label, sku, price, stock
- `inventory_movements`: id, product_id, variant_id, change (int), reason, order_id, created_by, created_at
- `addresses`: id, user_id, name, phone, district, area, address_line, is_default
- `orders`: id, order_no (human readable sequence), user_id (nullable for guests), customer_name, phone, district, area, address, note, subtotal, delivery_charge, total, payment_method, status, source (`web` or `manual`), created_at
- `order_items`: id, order_id, product_id, variant_id, name_snapshot, price_snapshot, quantity
- `order_status_log`: id, order_id, status, changed_by, created_at
- `settings`: key, value (jsonb)

Stock quantity is the sum of `inventory_movements`, or a maintained `stock` column updated in the same transaction.

## 10. Business rules

- Placing an order runs in **one database transaction**: validate stock, create the order and items, snapshot prices and names, reduce stock, write the movement rows. If any item lacks stock, the whole order fails with a clear Bangla message.
- Cancelling an order returns its quantities to stock and logs the movement.
- Prices on an order never change after placement, even if the product price changes later.
- Delivery charge comes from settings based on district (inside city versus outside).
- Order numbers are sequential and human readable, for example `EM-10024`.

## 11. Authentication and security

- Supabase Auth with email and Google sign-in in v1. Phone OTP is a v2 item (needs an SMS provider).
- Row Level Security on every table. Customers read only their own orders and addresses. The public can read active products, categories and brands.
- Admin routes and all admin writes check `profiles.role` on the server. Never trust a role sent from the client.
- Order placement and stock changes use server-side code with the service role key, kept only in server environment variables.
- Validate all inputs on the server. Rate-limit checkout and sign-in endpoints.
- No secret keys in client bundles; use Vercel environment variables.

## 12. Images

- Admin uploads go to ImageKit through a signed upload endpoint. Store only the resulting URL and path in the database.
- Serve with ImageKit transformations (width, quality, WebP/AVIF) and the Next.js `Image` component.
- Require at least one image per active product; recommend a square 1200px original.

## 13. Non-functional requirements

- Mobile first; fast on a mid-range Android phone on a slow connection.
- Lighthouse mobile performance 85+ on Home and Product pages.
- Accessible: semantic HTML, labelled form fields, focus states, sufficient contrast.
- Error and empty states always explain what happened and what to do next.
- Daily database backup enabled in Supabase.

## 14. Milestones

1. **Foundation:** project setup, Tailwind tokens, fonts, layout shells for shop and admin, Supabase schema, RLS, auth, role middleware.
2. **Catalogue:** categories, brands, products, images, admin CRUD, storefront listing and product page.
3. **Ordering:** cart, checkout, transactional order placement, order success, customer order history.
4. **Operations:** admin orders (status flow, invoice print, manual orders), stock page and adjustments, dashboard.
5. **Polish:** reports, customers list, SEO, performance pass, seed data, deployment on Vercel.

## 15. Acceptance criteria (v1 is done when)

- A visitor can browse, add to cart and place a Cash on Delivery order on a phone without errors.
- The new order appears in the admin Orders list within seconds, and stock is reduced.
- The owner can change order status, print an invoice, edit a product price and stock, and see the change on the storefront.
- A customer cannot read another customer's order or open any `/admin` page.
- Cancelling an order restores stock correctly.
- All text is Bangla, the layout holds at 360px width, and the colour tokens above are used consistently.

## 16. Open questions for the client

- Real product list with prices, brands and photos (or who will provide them)?
- Delivery areas and charges? Free delivery above some amount?
- One shop or several branches?
- Does the client want bKash/Nagad payment in a later phase?
- Logo, showroom photos, address and phone for the Home and Contact pages?
- Who will be staff users, and what should they be allowed to do?
