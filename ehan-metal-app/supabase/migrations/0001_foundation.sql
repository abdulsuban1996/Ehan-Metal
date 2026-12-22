-- Ehan Metal: foundation schema (PRD v1.4). Run in the Supabase SQL editor or via CLI.

create extension if not exists "pgcrypto";

-- ===== Roles & helpers =====
create type user_role as enum ('customer', 'staff', 'owner');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role user_role not null default 'customer',
  created_at timestamptz not null default now()
);

create or replace function public.current_role_name() returns user_role
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid()
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('staff','owner') from profiles where id = auth.uid()), false)
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'owner' from profiles where id = auth.uid()), false)
$$;

-- every new auth user gets a customer profile
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===== Catalogue =====
create table categories (
  id uuid primary key default gen_random_uuid(),
  name text not null, slug text not null unique,
  image_url text, sort_order int not null default 0, is_active boolean not null default true
);
create table brands (
  id uuid primary key default gen_random_uuid(),
  name text not null, slug text not null unique, logo_url text
);
create table products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references categories(id), brand_id uuid references brands(id),
  name text not null, slug text not null unique, description text,
  specs jsonb not null default '{}',
  price numeric(12,2) not null check (price >= 0),
  sale_price numeric(12,2) check (sale_price >= 0),
  cost_price numeric(12,2) not null default 0,
  sku text unique,
  stock int not null default 0,
  space text[] not null default '{}',
  is_active boolean not null default true, is_featured boolean not null default false,
  created_at timestamptz not null default now()
);
create table product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  url text not null, path text, sort_order int not null default 0
);
create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  label text not null, sku text unique,
  price numeric(12,2) not null, cost_price numeric(12,2) not null default 0,
  stock int not null default 0
);

-- ===== Customers, orders, payments =====
create table customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  name text not null, phone text, address text,
  due_limit numeric(12,2),
  created_at timestamptz not null default now()
);
create table addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, phone text not null, district text not null, area text, address_line text not null,
  is_default boolean not null default false
);

create sequence order_no_seq start 10001;
create type order_status as enum ('new','confirmed','processing','shipped','delivered','cancelled');

create table orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique default ('EM-' || nextval('order_no_seq')),
  public_token uuid not null default gen_random_uuid() unique,
  user_id uuid references auth.users(id) on delete set null,
  customer_id uuid references customers(id),
  customer_name text not null, phone text not null,
  district text, area text, address text, note text,
  subtotal numeric(12,2) not null, discount numeric(12,2) not null default 0,
  delivery_charge numeric(12,2) not null default 0, total numeric(12,2) not null,
  paid_amount numeric(12,2) not null default 0, due_amount numeric(12,2) not null default 0,
  payment_method text not null default 'cod',
  status order_status not null default 'new',
  source text not null default 'web' check (source in ('web','manual')),
  created_at timestamptz not null default now()
);
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id), variant_id uuid references product_variants(id),
  name_snapshot text not null, price_snapshot numeric(12,2) not null,
  cost_snapshot numeric(12,2) not null default 0, quantity int not null check (quantity > 0)
);
create table order_status_log (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  status order_status not null, changed_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create table payments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id),
  order_id uuid references orders(id),
  amount numeric(12,2) not null check (amount > 0),
  method text not null check (method in ('cash','bkash','bank')),
  note text, received_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create table payment_allocations (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references payments(id) on delete cascade,
  order_id uuid not null references orders(id), amount numeric(12,2) not null check (amount > 0)
);

-- ===== Suppliers & purchases =====
create table suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null, phone text, address text, note text
);
create table purchases (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references suppliers(id),
  purchase_date date not null default current_date,
  total numeric(12,2) not null, paid_amount numeric(12,2) not null default 0,
  status text not null default 'active' check (status in ('active','cancelled')),
  note text, created_by uuid references auth.users(id)
);
create table purchase_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references purchases(id) on delete cascade,
  product_id uuid not null references products(id), variant_id uuid references product_variants(id),
  quantity int not null check (quantity > 0), cost_price numeric(12,2) not null
);
create table supplier_payments (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references suppliers(id),
  purchase_id uuid references purchases(id),
  amount numeric(12,2) not null check (amount > 0),
  method text, note text, created_at timestamptz not null default now()
);
create table expenses (
  id uuid primary key default gen_random_uuid(),
  title text not null, amount numeric(12,2) not null, category text,
  expense_date date not null default current_date, created_by uuid references auth.users(id)
);
create table opening_balances (
  id uuid primary key default gen_random_uuid(),
  party_type text not null check (party_type in ('customer','supplier')),
  party_id uuid not null, amount numeric(12,2) not null, as_of_date date not null default current_date
);

-- ===== Stock audit trail =====
create table inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id), variant_id uuid references product_variants(id),
  change int not null,
  reason text not null check (reason in ('purchase','sale','damage','correction','cancel','purchase_cancel')),
  order_id uuid references orders(id), created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table settings (key text primary key, value jsonb not null);
insert into settings (key, value) values
  ('shop', '{"name":"এহান মেটাল","phone":"","whatsapp":"","address":""}'),
  ('delivery', '{"inside_city":100,"outside_city":200,"free_above":null}'),
  ('low_stock_threshold', '5'),
  ('staff_permissions', '{}');

-- ===== Computed balances (never typed by hand) =====
create view customer_balances with (security_invoker = true) as
select c.id as customer_id, c.name, c.phone,
  coalesce((select sum(amount) from opening_balances ob where ob.party_type='customer' and ob.party_id=c.id),0)
  + coalesce((select sum(total) from orders o where o.customer_id=c.id and o.status <> 'cancelled'),0)
  - coalesce((select sum(amount) from payments p where p.customer_id=c.id),0) as due
from customers c;

create view supplier_balances with (security_invoker = true) as
select s.id as supplier_id, s.name,
  coalesce((select sum(amount) from opening_balances ob where ob.party_type='supplier' and ob.party_id=s.id),0)
  + coalesce((select sum(total) from purchases p where p.supplier_id=s.id and p.status='active'),0)
  - coalesce((select sum(amount) from supplier_payments sp where sp.supplier_id=s.id),0) as payable
from suppliers s;

-- ===== Row Level Security =====
alter table profiles enable row level security;
alter table categories enable row level security;
alter table brands enable row level security;
alter table products enable row level security;
alter table product_images enable row level security;
alter table product_variants enable row level security;
alter table customers enable row level security;
alter table addresses enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table order_status_log enable row level security;
alter table payments enable row level security;
alter table payment_allocations enable row level security;
alter table suppliers enable row level security;
alter table purchases enable row level security;
alter table purchase_items enable row level security;
alter table supplier_payments enable row level security;
alter table expenses enable row level security;
alter table opening_balances enable row level security;
alter table inventory_movements enable row level security;
alter table settings enable row level security;

-- profiles: read own; staff read all; role can only be changed by owner (via server/service role)
create policy profiles_self_read on profiles for select using (id = auth.uid() or is_staff());
create policy profiles_self_update on profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from profiles where id = auth.uid()));
create policy profiles_owner_all on profiles for all using (is_owner()) with check (is_owner());

-- public catalogue
create policy cat_public on categories for select using (is_active or is_staff());
create policy brands_public on brands for select using (true);
create policy products_public on products for select using (is_active or is_staff());
create policy images_public on product_images for select using (true);
create policy variants_public on product_variants for select using (true);
create policy settings_public on settings for select using (key in ('shop','delivery'));

-- catalogue writes: staff manage stock-related reads only through server actions; owner edits catalogue
create policy cat_owner on categories for all using (is_owner()) with check (is_owner());
create policy brands_owner on brands for all using (is_owner()) with check (is_owner());
create policy products_owner on products for all using (is_owner()) with check (is_owner());
create policy images_owner on product_images for all using (is_owner()) with check (is_owner());
create policy variants_owner on product_variants for all using (is_owner()) with check (is_owner());
create policy settings_owner on settings for all using (is_owner()) with check (is_owner());

-- customers see their own data
create policy orders_own on orders for select using (user_id = auth.uid() or is_staff());
create policy order_items_own on order_items for select
  using (exists (select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or is_staff())));
create policy status_log_own on order_status_log for select
  using (exists (select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or is_staff())));
create policy addresses_own on addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy customers_own on customers for select using (user_id = auth.uid() or is_staff());

-- staff read; all writes (orders, stock, payments) go through server code with the service role
create policy payments_staff on payments for select using (is_staff());
create policy alloc_staff on payment_allocations for select using (is_staff());
create policy movements_staff on inventory_movements for select using (is_staff());

-- owner-only accounting
create policy suppliers_owner on suppliers for all using (is_owner()) with check (is_owner());
create policy purchases_owner on purchases for all using (is_owner()) with check (is_owner());
create policy purchase_items_owner on purchase_items for all using (is_owner()) with check (is_owner());
create policy supplier_pay_owner on supplier_payments for all using (is_owner()) with check (is_owner());
create policy expenses_owner on expenses for all using (is_owner()) with check (is_owner());
create policy opening_owner on opening_balances for all using (is_owner()) with check (is_owner());

create index on products (category_id);
create index on products (is_active, is_featured);
create index on order_items (order_id);
create index on orders (user_id);
create index on orders (customer_id);
create index on orders (created_at);
create index on payments (customer_id);
create index on inventory_movements (product_id);
