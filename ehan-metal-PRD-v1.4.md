# Ehan Metal – Product Requirements Document

Version 1.4 (gaps fixed) · Build target: Antigravity 2.0 · Stack: Next.js, Tailwind CSS, Supabase, ImageKit.io, Vercel

> **How to use this file in Antigravity:** Give it the whole document as context, then build one milestone at a time (section 14). Do not build everything in one prompt. After each milestone, run it, review it on a 360px phone width, and fix problems before moving on.

---

## 1. Overview

Ehan Metal is a sanitary ware showroom in Bangladesh (commode, basin, tap, shower, drain, bathtub and accessories). This project delivers **one web application** with two parts that share one database:

- **Storefront** (public): customers browse products, sign in, add to cart and place orders.
- **Admin panel** (`/admin`): the owner and staff manage products, stock, orders, customers and reports. This is the "software" that runs the website.

The admin side also covers the shop's daily accounts: counter sales and memos, customer dues (বাকি), supplier purchases and payables, and daily and monthly reports.

Whatever the admin changes (price, stock, product, order status) appears on the storefront immediately. Whatever a customer does (order, sign up) appears in the admin panel immediately.

## 2. Goals and non-goals

**Goals**
- A customer can find a product, trust its price and stock, and order in under two minutes on a phone.
- The owner has one place to see new orders, update their status and keep stock accurate.
- The site feels like a real premium showroom brand, not a generic template or demo.

**Non-goals for v1**
- Online payment gateways (bKash, Nagad, card). v1 is Cash on Delivery only.
- Multi-branch inventory and full double-entry accounting. (A simple customer due ledger and supplier purchase records ARE in scope, see section 8.)
- Native mobile apps. The site must be mobile-first and installable as a PWA later.

## 3. Users and roles

- **Visitor**: browses without an account.
- **Customer**: signed in; places and tracks orders; saves addresses.
- **Staff**: admin access to orders and stock; no access to settings or roles.
- **Owner**: full access, including staff management, prices, reports and settings.

Role is stored in `profiles.role` with values `customer`, `staff`, `owner`.

**Staff permissions (default):** Orders (view, change status), New sale/memo, Stock (view, adjust), Customers and dues (view, record payment). Staff **cannot**: edit product prices or cost prices, see profit, open Suppliers and purchases, expenses, Reports, or Settings, or delete anything. The owner can grant extra permissions per staff member in Settings.

**Guests:** an order placed without an account is viewable only through its `public_token` link.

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

**Reference:** https://rosa.com.bd/ (a leading Bangladeshi sanitaryware brand). Take its *feel and structure* as inspiration: a dark, luxury, editorial look where large photography does the selling. Do **not** copy its photos, text, logo or exact layout. Ehan Metal needs its own identity.

The products and their photographs are the design. Avoid anything that looks like a default admin template or a children's app.

### 6.1 What to learn from the reference

- **Confident hero:** one big headline on a full-width photograph (bathroom with commode and basin), one button. Short supporting sentence. Optionally a small set of numbered photo tiles beside or below it.
- **Big category blocks:** each main category (commode, basin, tap and shower, bathtub, accessories) gets a large image section with a short line of copy and an "Explore" link, not a tiny icon grid.
- **Shop by space:** besides categories, let visitors browse by space (Washroom, Kitchen, Commercial). This suits showroom customers who think in rooms.
- **Calm, sparse copy:** very few words, short benefit lines (genuine products, warranty, delivery), generous whitespace.
- **Simple navigation:** logo, Products, About, Contact, search, cart, and a clear "Where to find us / Showroom" link. Dark footer with logo, quick links, phone, address and social links.
- **Premium consistency:** every image has the same treatment (same crop ratio, same lighting feel). No clip-art, no emoji.

Ehan Metal differs from the reference in one important way: the reference is a brand showcase, while Ehan Metal is a **shop**, so product pages, prices, cart and checkout must be as polished as the hero.

### 6.2 Colour tokens (luxury dark and warm neutral)

| Token | Value | Use |
|---|---|---|
| `--ink` | `#0c0f0f` | Header, footer, admin sidebar, dark sections, main text on light |
| `--ink-soft` | `#1a1f1f` | Cards on dark sections |
| `--paper` | `#faf9f7` | Main page background (warm white) |
| `--surface` | `#ffffff` | Product cards, panels |
| `--stone` | `#e7e3dc` | Borders, dividers, subtle fills |
| `--muted` | `#6b6f6e` | Secondary text |
| `--accent` | `#b08d57` | Brass accent: primary buttons on light, price highlights, active states |
| `--success` / `--warning` / `--danger` | `#15803d` / `#b45309` / `#b91c1c` | Status only |

Rules: black, warm white and one brass accent. No gradients, no rainbow cards. Accent used sparingly. The earlier teal palette is retired; if the owner prefers a water-blue brand feel, swap `--accent` only.

### 6.3 Typography

- Bangla and Latin body: Hind Siliguri, weights 400 and 500.
- Large display headings (hero, category blocks): a light-weight, widely spaced sans or an elegant serif for Latin headings (for example Cormorant Garamond or similar), paired with Hind Siliguri for Bangla. Decide one pairing and keep it everywhere.
- Scale: 14 / 16 / 18 / 24 / 32 / 56 px. Body line-height 1.6 for Bangla. Line length under 70 characters.

### 6.4 Storefront look

- **Home:** hero photo with headline and "প্রোডাক্ট দেখুন"; category blocks (large images); shop-by-space row; featured products; trust strip; showroom address, map link, phone and WhatsApp; dark footer.
- **Product cards:** large photo on white or very light grey, brand, name, price. Thin border or none, 6–8px radius, almost no shadow. Photo takes at least 70% of the card. Hover swaps to the second photo on desktop.
- **Product page:** large gallery left, details right (stacked on mobile), specifications as a clean two-column table, sticky "কার্টে রাখুন" bar on mobile, WhatsApp enquiry button.
- **Listing pages:** filter drawer on mobile, filter sidebar on desktop; sort and result count at the top.
- **Placeholders:** until real photos arrive, use neutral grey placeholders carrying the product name. Never emoji.
- **Motion:** only responses to actions (adding to cart, opening a drawer, image swap). A gentle fade on the hero image is acceptable; no entrance animation on every section.

### 6.5 Admin look

- `--ink` left sidebar (collapsible on mobile), `--paper` content area, brass active state in the sidebar.
- Dashboard: four plain summary cards (number, label), then recent orders and a low-stock list.
- Tables: clean rows, status badges (new = amber, confirmed/processing = brass, delivered = green, cancelled = red), search and filters at the top.
- Every admin table becomes stacked cards under 720px.

### 6.6 General rules

- Mobile first; verify at 360px width.
- Visible keyboard focus, touch targets at least 44px, respect reduced motion.
- All user-facing text in Bangla. Buttons say what they do, for example "অর্ডার নিশ্চিত করুন" and "প্রোডাক্ট যোগ করুন".
- Errors explain what went wrong and what to do next.

## 7. Storefront requirements

**Pages**
1. **Home**: hero, category blocks, shop-by-space row, featured products, new arrivals, a short trust strip (genuine products, warranty, delivery), showroom address and phone.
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

**Navigation (sidebar):** Dashboard, Orders, New sale (memo), Products, Categories and Brands, Stock, Customers and dues, Suppliers and purchases, Reports, Settings (owner only).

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

**New sale / memo (counter sales)**
- Fast screen for walk-in and phone sales: search product, set quantity and price, pick or add a customer, apply discount, enter amount paid now.
- Anything not paid now becomes a **due (বাকি)** on that customer.
- Generates a memo / invoice (A4 and a narrow receipt layout) and reduces stock.

**Customers and dues (বাকি)**
- Customers include both online accounts and walk-in customers added by staff (name, phone, address).
- Per customer: total orders, total purchased, total paid, **current due**, full ledger (sales, payments, adjustments).
- Record a payment received against a customer's due (cash, bKash, bank), with date and note. Payments can be allocated to specific memos or just reduce the total due.
- A "Dues" list shows all customers with an outstanding balance, sorted by amount, with a call/WhatsApp shortcut.

**Suppliers and purchases**
- Supplier list (name, phone, address, products they supply).
- Record a purchase: supplier, date, items with quantity and cost price, amount paid now. The unpaid part becomes a **payable** to that supplier.
- A purchase **increases stock** and can update the product's cost price.
- Record payments made to a supplier; per-supplier ledger showing purchases, payments and current payable.

**Reports**
- **Daily report:** total sales, cash received, new dues created, dues collected, purchases made, expenses, number of orders, low-stock items.
- **Monthly report:** the same figures per month, plus sales by day chart, top products, sales by category, estimated profit (sales minus cost price of sold items).
- Dues report (who owes how much) and supplier payable report.
- Date range picker on every report; CSV export and print view.

**Settings (owner)**
- Shop name, logo, phone, WhatsApp, address, delivery charge rules (inside city, outside city), low-stock threshold, staff accounts and roles.

## 9. Data model (Supabase / Postgres)

- `profiles`: id (= auth user id), full_name, phone, role, created_at
- `categories`: id, name, slug, image_url, sort_order, is_active
- `brands`: id, name, slug, logo_url
- `products`: id, category_id, brand_id, name, slug, description, specs (jsonb), price, sale_price, cost_price, sku, stock (int, maintained; used when the product has no variants), space (text[]: washroom, kitchen, commercial), is_active, is_featured, created_at
- `product_images`: id, product_id, url, sort_order
- `product_variants` (optional): id, product_id, label, sku, price, cost_price, stock (int, maintained)
- `inventory_movements`: id, product_id, variant_id, change (int), reason, order_id, created_by, created_at
- `customers`: id, user_id (nullable, set when the customer has an online account), name, phone, address, due_limit (nullable), created_at
- `payments`: id, customer_id, order_id (nullable; set when taken at the time of a sale), amount, method (cash/bkash/bank), note, received_by, created_at
- `payment_allocations` (optional): id, payment_id, order_id, amount. Lets one payment be split across several memos. A payment with no allocations simply reduces the total due.
- `opening_balances`: id, party_type (customer/supplier), party_id, amount, as_of_date. Used to enter dues and payables that existed before the system started.
- `suppliers`: id, name, phone, address, note
- `purchases`: id, supplier_id, purchase_date, total, paid_amount, status (`active` or `cancelled`), note, created_by
- `purchase_items`: id, purchase_id, product_id, variant_id, quantity, cost_price
- `supplier_payments`: id, supplier_id, purchase_id (nullable), amount, method, note, created_at
- `expenses` (simple): id, title, amount, category, expense_date, created_by
- `addresses`: id, user_id, name, phone, district, area, address_line, is_default
- `orders`: id, order_no (human readable sequence), user_id (nullable for guests), customer_name, phone, district, area, address, note, subtotal, delivery_charge, total, payment_method, status, source (`web` or `manual`), discount, paid_amount, due_amount, customer_id, created_at
- `order_items`: id, order_id, product_id, variant_id, name_snapshot, price_snapshot, cost_snapshot, quantity
- `order_status_log`: id, order_id, status, changed_by, created_at
- `settings`: key, value (jsonb)
- `order_lookup_token`: `orders.public_token` (random, unguessable) lets guests view their order success/status page without an account.
- `staff_permissions` live in `settings` (`staff_permissions` key); see section 3.

**Decision:** stock is a maintained `stock` column (on `products`, or on `product_variants` when variants exist), always updated in the same transaction that writes an `inventory_movements` row. Movements are the audit trail; a nightly check can compare the column with the movement sum.

## 10. Business rules

- Placing an order runs in **one database transaction**: validate stock, create the order and items, snapshot prices and names, reduce stock, write the movement rows. If any item lacks stock, the whole order fails with a clear Bangla message.
- Cancelling an order returns its quantities to stock and logs the movement.
- Prices on an order never change after placement, even if the product price changes later.
- Delivery charge comes from settings based on district (inside city versus outside).
- **Customer due** = opening balance + sum of order totals (after discount, excluding cancelled orders) minus sum of payments received. It is computed from records through a database view, never typed in by hand. `orders.paid_amount` and `orders.due_amount` are write-once snapshots of the payment taken at sale time and are NOT the source of truth for the customer's due.
- A customer's due limit is optional (`customers.due_limit`, null = no limit). Staff see a warning, and only the owner can override a sale that exceeds it.
- Cancelled purchases are never deleted: set `status = cancelled`, reverse the stock movements, and exclude the purchase from payables. Editing a purchase is done by cancelling and re-entering it.
- Cost price on a product defaults to the cost of the latest active purchase (updated when a purchase is saved, if the owner ticks "update cost price"). Profit in reports uses the cost price recorded at the time of sale: copy `cost_snapshot` onto each `order_items` row.
- **Supplier payable** = sum of purchase totals minus sum of supplier payments.
- A purchase adds quantities to stock (an `inventory_movements` row with reason `purchase`); a cancelled or deleted purchase reverses it.
- Cost price is recorded on purchase items so profit in reports can be estimated.
- Counter sales and online orders use the same `orders` and `order_items` tables, so reports and stock stay consistent.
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
4. **Operations:** admin orders (status flow, invoice print), new sale / memo screen, stock page and adjustments, dashboard.
5. **Accounts:** customers and dues ledger with payments, suppliers and purchases with payables, expenses.
6. **Polish:** daily and monthly reports, SEO, performance pass, seed data, deployment on Vercel.

## 15. Acceptance criteria (v1 is done when)

- A visitor can browse, add to cart and place a Cash on Delivery order on a phone without errors.
- The new order appears in the admin Orders list within seconds, and stock is reduced.
- The owner can change order status, print an invoice, edit a product price and stock, and see the change on the storefront.
- A customer cannot read another customer's order or open any `/admin` page.
- Cancelling an order restores stock correctly.
- Staff can make a counter sale with part payment; the unpaid amount shows as the customer's due, and recording a later payment reduces it correctly.
- Recording a supplier purchase increases stock and creates the right payable.
- The daily and monthly reports match the underlying orders, payments and purchases.
- All text is Bangla, the layout holds at 360px width, and the design tokens in section 6 are used consistently.

## 16. Open questions for the client

- Real product list with prices, brands and photos (or who will provide them)?
- Delivery areas and charges? Free delivery above some amount?
- One shop or several branches?
- Does the client want bKash/Nagad payment in a later phase?
- Logo, showroom photos, address and phone for the Home and Contact pages?
- Who will be staff users, and what should they be allowed to do? (defaults in section 3)
- Should customer dues have a limit? Do any existing dues and supplier payables need to be entered as opening balances?
- Which bKash/bank accounts does the shop use to receive payments?
- Which product spaces (Washroom, Kitchen, Commercial) is each product shown under?
