-- Order Nest v1 schema + RLS
-- Scope: multi-tenant food ordering platform, web-only MVP (PRD §6, v1 tables only).
-- business_whatsapp_accounts is v1.1 and intentionally omitted here.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  contact_phone text,
  created_at timestamptz not null default now()
);

create table business_admins (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  admin_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'staff')),
  unique (business_id, admin_id)
);

create table customers (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text not null unique,
  name text,
  created_at timestamptz not null default now()
);

create table categories (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  name text not null,
  sort_order int not null default 0
);

create table menu_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  category_id uuid references categories(id) on delete set null,
  name text not null,
  description text,
  price numeric(10, 2) not null check (price >= 0),
  cost numeric(10, 2) check (cost is null or cost >= 0),
  active boolean not null default true,
  image_url text,
  created_at timestamptz not null default now()
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  customer_id uuid references customers(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  status text not null default 'pending'
    check (status in ('pending', 'preparing', 'out_for_delivery', 'delivered', 'cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid')),
  notes text,
  total numeric(10, 2) not null check (total >= 0),
  created_at timestamptz not null default now(),
  source text not null default 'customer_app'
    check (source in ('customer_app', 'admin_manual', 'whatsapp_parsed')),
  payment_link_url text
);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  menu_item_id uuid references menu_items(id) on delete set null,
  name_snapshot text not null,
  qty int not null check (qty > 0),
  price_snapshot numeric(10, 2) not null check (price_snapshot >= 0)
);

create table expenses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  date date not null,
  category text not null,
  amount numeric(10, 2) not null check (amount >= 0),
  note text,
  created_at timestamptz not null default now()
);

create table customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  label text,
  address_text text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index idx_business_admins_admin_id on business_admins(admin_id);
create index idx_categories_business_id on categories(business_id);
create index idx_menu_items_business_id on menu_items(business_id);
create index idx_menu_items_category_id on menu_items(category_id);
create index idx_orders_business_id on orders(business_id);
create index idx_orders_customer_id on orders(customer_id);
create index idx_order_items_order_id on order_items(order_id);
create index idx_expenses_business_id on expenses(business_id);
create index idx_customer_addresses_customer_id on customer_addresses(customer_id);

-- ---------------------------------------------------------------------------
-- Helper: does the current user administer this business?
-- ---------------------------------------------------------------------------

create or replace function is_business_admin(target_business_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from business_admins
    where business_id = target_business_id
      and admin_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table businesses enable row level security;
alter table business_admins enable row level security;
alter table customers enable row level security;
alter table categories enable row level security;
alter table menu_items enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table expenses enable row level security;
alter table customer_addresses enable row level security;

-- businesses: name/slug/contact_phone are needed to resolve a storefront link,
-- so basic fields are publicly readable; only admins of that business can write.
create policy "businesses are publicly readable"
  on businesses for select
  using (true);

create policy "admins can update their own business"
  on businesses for update
  using (is_business_admin(id));

create policy "authenticated users can create a business"
  on businesses for insert
  to authenticated
  with check (true);

-- business_admins: an admin can see their own membership rows; membership is
-- created via the business creation flow (the creator becomes 'owner').
create policy "admins can view their own memberships"
  on business_admins for select
  using (admin_id = auth.uid());

create policy "authenticated users can create their own admin membership"
  on business_admins for insert
  to authenticated
  with check (admin_id = auth.uid());

-- customers: a customer can read/write only their own row.
create policy "customers can view their own record"
  on customers for select
  using (id = auth.uid());

create policy "customers can insert their own record"
  on customers for insert
  to authenticated
  with check (id = auth.uid());

create policy "customers can update their own record"
  on customers for update
  using (id = auth.uid());

-- categories: publicly readable per business, writable only by that business's admins.
create policy "categories are publicly readable"
  on categories for select
  using (true);

create policy "admins can manage their business categories"
  on categories for all
  using (is_business_admin(business_id))
  with check (is_business_admin(business_id));

-- menu_items: publicly readable per business, writable only by that business's admins.
create policy "menu items are publicly readable"
  on menu_items for select
  using (true);

create policy "admins can manage their business menu items"
  on menu_items for all
  using (is_business_admin(business_id))
  with check (is_business_admin(business_id));

-- orders: admins see/manage all orders for their business; customers see/create
-- only their own orders.
create policy "admins can view their business orders"
  on orders for select
  using (is_business_admin(business_id) or customer_id = auth.uid());

create policy "admins can manage their business orders"
  on orders for update
  using (is_business_admin(business_id));

create policy "customers and admins can create orders"
  on orders for insert
  to authenticated
  with check (is_business_admin(business_id) or customer_id = auth.uid());

-- order_items: visibility follows the parent order.
create policy "order items follow parent order visibility"
  on order_items for select
  using (
    exists (
      select 1 from orders o
      where o.id = order_id
        and (is_business_admin(o.business_id) or o.customer_id = auth.uid())
    )
  );

create policy "order items can be created with their parent order"
  on order_items for insert
  to authenticated
  with check (
    exists (
      select 1 from orders o
      where o.id = order_id
        and (is_business_admin(o.business_id) or o.customer_id = auth.uid())
    )
  );

-- expenses: admin-only for that business, never customer-visible.
create policy "admins can manage their business expenses"
  on expenses for all
  using (is_business_admin(business_id))
  with check (is_business_admin(business_id));

-- customer_addresses: a customer can read/write only their own rows.
create policy "customers can manage their own addresses"
  on customer_addresses for all
  using (customer_id = auth.uid())
  with check (customer_id = auth.uid());
