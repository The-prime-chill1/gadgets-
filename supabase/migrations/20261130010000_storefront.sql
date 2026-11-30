create schema commerce_private;
revoke all on schema commerce_private from public;
grant usage on schema commerce_private to anon, authenticated;

create table public.profiles (
 id uuid primary key references auth.users on delete cascade,
 full_name text not null default '', email text not null default '', phone text not null default '',
 created_at timestamptz not null default now()
);
create table public.user_roles (
 user_id uuid primary key references auth.users on delete cascade, role text not null check(role = 'admin'),
 granted_at timestamptz not null default now()
);
create function commerce_private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
 select auth.uid() is not null and exists(select 1 from public.user_roles where user_id = auth.uid() and role = 'admin');
$$;
revoke all on function commerce_private.is_admin() from public;
grant execute on function commerce_private.is_admin() to anon, authenticated;
create function public.is_admin() returns boolean language sql stable security invoker set search_path = '' as $$ select commerce_private.is_admin(); $$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create function commerce_private.new_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 insert into public.profiles(id, full_name, email, phone)
 values(new.id, left(coalesce(new.raw_user_meta_data->>'full_name',''),120), coalesce(new.email,''), left(coalesce(new.raw_user_meta_data->>'phone',''),32));
 return new;
end $$;
revoke all on function commerce_private.new_profile() from public, anon, authenticated;
create trigger gadgets_new_profile after insert on auth.users for each row execute function commerce_private.new_profile();
insert into public.profiles(id, full_name, email, phone)
select id, left(coalesce(raw_user_meta_data->>'full_name',''),120), coalesce(email,''), left(coalesce(raw_user_meta_data->>'phone',''),32) from auth.users on conflict do nothing;

create table public.addresses (
 id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade,
 label text not null, state text not null, city text not null, address text not null, created_at timestamptz not null default now()
);
create table public.categories (
 id uuid primary key default gen_random_uuid(), slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), name text not null,
 description text not null default '', image_url text, created_at timestamptz not null default now()
);
create table public.brands (
 id uuid primary key default gen_random_uuid(), slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), name text not null,
 created_at timestamptz not null default now()
);
create table public.products (
 id uuid primary key default gen_random_uuid(), slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), name text not null,
 category_id uuid not null references public.categories, brand_id uuid not null references public.brands,
 description text not null default '', featured boolean not null default false, bestseller boolean not null default false,
 published boolean not null default false, demo boolean not null default false, cover_url text, model_url text,
 warranty text not null default '', delivery_info text not null default '', specifications jsonb not null default '{}' check(jsonb_typeof(specifications) = 'object'),
 created_at timestamptz not null default now()
);
create table public.product_variants (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products on delete cascade,
 sku text not null unique, price integer not null check(price >= 0), previous_price integer check(previous_price > price),
 stock integer not null default 0 check(stock >= 0), low_stock_at integer not null default 3 check(low_stock_at >= 0),
 condition text not null check(condition in ('new','uk-used','used')), active boolean not null default true,
 options jsonb not null default '{}' check(jsonb_typeof(options) = 'object'), color_hex text check(color_hex ~ '^#[a-fA-F0-9]{6}$'),
 image_url text, model_url text, created_at timestamptz not null default now()
);
create table public.product_images (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products on delete cascade,
 url text not null, alt text not null default '', label text not null default '', position integer not null default 0
);
create table public.inventory_movements (
 id uuid primary key default gen_random_uuid(), variant_id uuid references public.product_variants on delete set null,
 sku text not null, change integer not null check(change <> 0), stock_after integer not null check(stock_after >= 0),
 reason text not null, actor_id uuid references auth.users on delete set null, created_at timestamptz not null default now()
);
create table public.cart_items (
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 variant_id uuid not null references public.product_variants on delete cascade, quantity integer not null check(quantity between 1 and 20),
 saved boolean not null default false, primary key(user_id, variant_id)
);
create table public.wishlist_items (
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 product_id uuid not null references public.products on delete cascade, primary key(user_id, product_id)
);
create table public.delivery_zones (
 id uuid primary key default gen_random_uuid(), state text not null, city text not null default '', name text not null,
 fee integer check(fee >= 0), active boolean not null default true, created_at timestamptz not null default now()
);
create unique index delivery_zone_location on public.delivery_zones(lower(btrim(state)),lower(btrim(city)));
create table public.site_settings (
 id boolean primary key default true check(id), store_name text not null default 'CHILL GADGETS', logo_url text not null default '',
 phone text not null default '', whatsapp text not null default '', email text not null default '', address text not null default '',
 hours text not null default '', instagram text not null default '', facebook text not null default '', tiktok text not null default '',
 map_url text not null default '', currency text not null default 'NGN' check(currency ~ '^[A-Z]{3}$'),
 hero_title text not null default 'THE FUTURE IN YOUR HANDS.',
 hero_description text not null default 'Experience the next level of technology. Discover premium smartphones, laptops and accessories at CHILL GADGETS.',
 hero_product_slug text not null default '', delivery_text text not null default '', returns_text text not null default '', terms_text text not null default ''
);
insert into public.site_settings default values;
create type public.order_status as enum ('pending','confirmed','processing','ready-for-delivery','shipped','delivered','cancelled');
create table public.coupons (
 id uuid primary key default gen_random_uuid(), code text not null unique check(code ~ '^[A-Z0-9-]{3,32}$'),
 percent integer not null check(percent between 1 and 100), active boolean not null default true,
 starts_at timestamptz, ends_at timestamptz, check(ends_at is null or starts_at is null or starts_at < ends_at)
);
create table public.orders (
 id uuid primary key default gen_random_uuid(), reference text not null unique,
 request_id uuid not null unique, user_id uuid references auth.users on delete set null,
 customer_name text not null, email text not null, phone text not null, whatsapp text not null, state text not null, city text not null,
 address text not null, instructions text not null default '', status public.order_status not null default 'pending',
 currency text not null, subtotal bigint not null check(subtotal >= 0), delivery_fee integer check(delivery_fee >= 0),
 coupon_code text, discount bigint not null default 0 check(discount between 0 and subtotal),
 total bigint generated always as (subtotal - discount + coalesce(delivery_fee,0)) stored,
 payment_status text not null default 'unpaid' check(payment_status in ('unpaid','pending','paid','refunded')),
 paid_at timestamptz, created_at timestamptz not null default now()
);
create table public.order_items (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders on delete cascade,
 variant_id uuid references public.product_variants on delete set null, product_id uuid references public.products on delete set null,
 name text not null, sku text not null, options jsonb not null, image_url text, quantity integer not null check(quantity between 1 and 20),
 unit_price integer not null check(unit_price >= 0)
);
create table public.order_status_history (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders on delete cascade,
 status public.order_status not null, created_at timestamptz not null default now()
);
create table public.payment_transactions (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders, provider text not null,
 reference text not null unique, amount bigint not null check(amount >= 0), currency text not null,
 status text not null default 'initialized' check(status in ('initialized','pending','verified','failed','refunded')),
 verified_at timestamptz, created_at timestamptz not null default now()
);
create table public.payment_refunds (
 id uuid primary key default gen_random_uuid(), transaction_id uuid not null references public.payment_transactions,
 reference text not null unique, amount bigint not null check(amount > 0), status text not null, created_at timestamptz not null default now()
);
create table public.reviews (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products on delete cascade,
 user_id uuid references auth.users on delete set null, display_name text not null check(length(display_name) <= 120),
 rating integer not null check(rating between 1 and 5), body text not null check(length(body) between 5 and 1500),
 approved boolean not null default false, created_at timestamptz not null default now(), unique(product_id,user_id)
);
create table public.promotions (
 id uuid primary key default gen_random_uuid(), title text not null, description text not null default '',
 image_url text not null default '', link text not null default '/deals', starts_at timestamptz, ends_at timestamptz,
 active boolean not null default false, created_at timestamptz not null default now(),
 check(ends_at is null or starts_at is null or starts_at < ends_at)
);
create table public.faqs (
 id uuid primary key default gen_random_uuid(), question text not null, answer text not null,
 position integer not null default 0, active boolean not null default true
);
create table public.newsletter_subscribers (email text primary key, created_at timestamptz not null default now());
create table public.contact_messages (
 id uuid primary key default gen_random_uuid(), name text not null, email text not null, message text not null,
 created_at timestamptz not null default now()
);
create index addresses_user on public.addresses(user_id);
create index products_category on public.products(category_id);
create index products_brand on public.products(brand_id);
create index products_published_date on public.products(created_at desc,id) where published;
create index variants_product on public.product_variants(product_id);
create index images_product_position on public.product_images(product_id,position);
create index movements_variant_date on public.inventory_movements(variant_id,created_at desc);
create index movements_actor on public.inventory_movements(actor_id);
create index cart_variant on public.cart_items(variant_id);
create index wishlist_product on public.wishlist_items(product_id);
create index orders_user_date on public.orders(user_id,created_at desc);
create index orders_status_date on public.orders(status,created_at desc);
create index items_order on public.order_items(order_id);
create index items_variant on public.order_items(variant_id);
create index items_product on public.order_items(product_id);
create index history_order_date on public.order_status_history(order_id,created_at);
create index transactions_order on public.payment_transactions(order_id);
create index refunds_transaction on public.payment_refunds(transaction_id);
create index reviews_user on public.reviews(user_id);

do $$
declare t text;
begin
 foreach t in array array['profiles','user_roles','addresses','categories','brands','products','product_variants','product_images','inventory_movements','cart_items','wishlist_items','delivery_zones','site_settings','coupons','orders','order_items','order_status_history','payment_transactions','payment_refunds','reviews','promotions','faqs','newsletter_subscribers','contact_messages'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon,authenticated',t);
 end loop;
 foreach t in array array['categories','brands','products','product_variants','product_images','delivery_zones','site_settings','promotions','faqs'] loop
  execute format('grant select on public.%I to anon,authenticated',t);
  execute format('grant insert,update,delete on public.%I to authenticated',t);
  execute format('create policy manage on public.%I for all to authenticated using ((select commerce_private.is_admin())) with check ((select commerce_private.is_admin()))',t);
 end loop;
 foreach t in array array['addresses','cart_items','wishlist_items'] loop
  execute format('grant select,insert,update,delete on public.%I to authenticated',t);
  execute format('create policy owner_access on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',t);
 end loop;
 foreach t in array array['inventory_movements','newsletter_subscribers','contact_messages','payment_transactions','payment_refunds'] loop
  execute format('grant select on public.%I to authenticated',t);
  execute format('create policy admin_read on public.%I for select to authenticated using ((select commerce_private.is_admin()))',t);
 end loop;
end $$;
grant select on public.profiles,public.orders,public.order_items,public.order_status_history to authenticated;
grant update(full_name,phone) on public.profiles to authenticated;
grant select,insert,update,delete on public.coupons to authenticated;
grant select(id,product_id,display_name,rating,body,approved,created_at) on public.reviews to anon, authenticated;
grant update(approved),delete on public.reviews to authenticated;
create policy profile_read on public.profiles for select to authenticated using (id = (select auth.uid()) or (select commerce_private.is_admin()));
create policy profile_edit on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy categories_read on public.categories for select to anon,authenticated using (true);
create policy brands_read on public.brands for select to anon,authenticated using (true);
create policy published_products on public.products for select to anon,authenticated using (published);
create policy published_variants on public.product_variants for select to anon,authenticated using (active and exists(select 1 from public.products p where p.id = product_id and p.published));
create policy published_images on public.product_images for select to anon,authenticated using (exists(select 1 from public.products p where p.id = product_id and p.published));
create policy active_zones on public.delivery_zones for select to anon,authenticated using (active);
create policy store_settings_read on public.site_settings for select to anon,authenticated using (true);
create policy active_promotions on public.promotions for select to anon,authenticated using (active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));
create policy active_faqs on public.faqs for select to anon,authenticated using (active);
create policy coupons_manage on public.coupons for all to authenticated using ((select commerce_private.is_admin())) with check ((select commerce_private.is_admin()));
create policy reviews_read on public.reviews for select to anon,authenticated using ((approved and exists(select 1 from public.products p where p.id = product_id and p.published)) or (select commerce_private.is_admin()));
create policy review_moderate on public.reviews for update to authenticated using ((select commerce_private.is_admin())) with check ((select commerce_private.is_admin()));
create policy review_delete on public.reviews for delete to authenticated using ((select commerce_private.is_admin()));
create policy order_read on public.orders for select to authenticated using (user_id = (select auth.uid()) or (select commerce_private.is_admin()));
create policy order_items_read on public.order_items for select to authenticated using (exists(select 1 from public.orders o where o.id = order_id));
create policy order_history_read on public.order_status_history for select to authenticated using (exists(select 1 from public.orders o where o.id = order_id));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('store-media','store-media',true,25165824,array['image/jpeg','image/png','image/webp','image/avif','model/gltf-binary']);
create policy gadgets_media_list on storage.objects for select to authenticated using (bucket_id = 'store-media' and (select commerce_private.is_admin()));
create policy gadgets_media_add on storage.objects for insert to authenticated with check (bucket_id = 'store-media' and (select commerce_private.is_admin()));
create policy gadgets_media_edit on storage.objects for update to authenticated using (bucket_id = 'store-media' and (select commerce_private.is_admin())) with check (bucket_id = 'store-media' and (select commerce_private.is_admin()));
create policy gadgets_media_remove on storage.objects for delete to authenticated using (bucket_id = 'store-media' and (select commerce_private.is_admin()));

insert into public.categories(slug,name,description) values
 ('phones','Phones','Premium smartphones for every need.'),('laptops','Laptops','Power for work, school and creativity.'),
 ('accessories','Accessories','Complete your technology setup.'),('tablets','Tablets','Portable screens for work and play.'),
 ('wearables','Wearables','Bring your technology with you.'),('gaming','Gaming','Gear for your next session.');
