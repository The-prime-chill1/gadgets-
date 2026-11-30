create function commerce_private.duplicate_product(p_id uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare duplicate_id uuid; suffix text := left(replace(gen_random_uuid()::text,'-',''),12);
begin
 if not commerce_private.is_admin() then raise exception 'Administrator access required.' using errcode='42501'; end if;
 insert into public.products(slug,name,category_id,brand_id,description,featured,bestseller,published,demo,cover_url,model_url,warranty,delivery_info,specifications)
 select slug||'-copy-'||suffix,name||' (copy)',category_id,brand_id,description,false,false,false,demo,cover_url,model_url,warranty,delivery_info,specifications
 from public.products where id=p_id returning id into duplicate_id;
 if duplicate_id is null then raise exception 'Product unavailable.'; end if;
 insert into public.product_variants(product_id,sku,price,previous_price,stock,low_stock_at,condition,active,options,color_hex,image_url,model_url)
 select duplicate_id,sku||'-COPY-'||upper(suffix),price,previous_price,0,low_stock_at,condition,active,options,color_hex,image_url,model_url
 from public.product_variants where product_id=p_id;
 insert into public.product_images(product_id,url,alt,label,position) select duplicate_id,url,alt,label,position from public.product_images where product_id=p_id;
 return duplicate_id;
end $$;
create function public.duplicate_product(p_id uuid) returns uuid language sql security invoker set search_path = '' as $$ select commerce_private.duplicate_product(p_id); $$;
revoke all on function commerce_private.duplicate_product(uuid),public.duplicate_product(uuid) from public,anon,authenticated;
grant execute on function commerce_private.duplicate_product(uuid),public.duplicate_product(uuid) to authenticated;

create function public.admin_overview() returns jsonb language plpgsql stable security invoker set search_path = '' as $$
begin
 if not commerce_private.is_admin() then raise exception 'Administrator access required.' using errcode='42501'; end if;
 return jsonb_build_object(
  'products',(select count(*) from public.products where not demo),
  'customers',(select count(*) from public.profiles p where not exists(select 1 from public.user_roles r where r.user_id=p.id)),
  'orders',(select count(*) from public.orders),
  'pending',(select count(*) from public.orders where status='pending'),
  'completed',(select count(*) from public.orders where status='delivered'),
  'low',(select count(*) from public.product_variants v join public.products p on p.id=v.product_id where not p.demo and v.active and v.stock > 0 and v.stock <= v.low_stock_at),
  'out',(select count(*) from public.product_variants v join public.products p on p.id=v.product_id where not p.demo and v.active and v.stock=0),
  'revenue',coalesce((select jsonb_agg(to_jsonb(r)) from (select currency,sum(total) amount from public.orders where payment_status='paid' and paid_at is not null group by currency) r),'[]'::jsonb),
  'status',coalesce((select jsonb_agg(to_jsonb(r)) from (select status name,count(*) value from public.orders group by status) r),'[]'::jsonb),
  'trend',coalesce((select jsonb_agg(to_jsonb(r) order by r.date) from (
   select to_char(paid_at at time zone 'Africa/Lagos','YYYY-MM') date,sum(total) amount,currency
   from public.orders where payment_status='paid' and paid_at >= now()-interval '12 months' group by 1,3
  ) r),'[]'::jsonb),
  'best',coalesce((select jsonb_agg(to_jsonb(r) order by r.units desc) from (
   select i.name,sum(i.quantity) units from public.order_items i join public.orders o on o.id=i.order_id
   where o.status='delivered' group by i.name order by units desc,i.name limit 8
  ) r),'[]'::jsonb),
  'categories',coalesce((select jsonb_agg(to_jsonb(r) order by r.units desc) from (
   select c.name,sum(i.quantity) units from public.order_items i join public.orders o on o.id=i.order_id
   join public.products p on p.id=i.product_id join public.categories c on c.id=p.category_id
   where o.status='delivered' group by c.name order by units desc,c.name limit 8
  ) r),'[]'::jsonb),
  'recent_orders',coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc) from (select id,reference,status,created_at from public.orders order by created_at desc limit 8) r),'[]'::jsonb),
  'recent_customers',coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc) from (
   select p.* from public.profiles p where not exists(select 1 from public.user_roles r where r.user_id=p.id) order by p.created_at desc limit 8
  ) r),'[]'::jsonb)
 );
end $$;
-- Role rows remain immutable through the API. The read grant supports the admin-only overview.
grant select on public.user_roles to authenticated;
create policy roles_admin_read on public.user_roles for select to authenticated using ((select commerce_private.is_admin()));
revoke all on function public.admin_overview() from public,anon,authenticated;
grant execute on function public.admin_overview() to authenticated;

insert into public.faqs(question,answer,position) values
 ('What is the difference between brand new, UK-used and used?', 'Brand new describes unused stock. UK-used describes a device previously used in the UK. Used describes other pre-owned stock. Check the listing for the specific condition.',10),
 ('Where can I check battery health?', 'When the store has recorded battery health, it appears with the selected used-device configuration.',20),
 ('Where do I find the warranty details?', 'Check the product details for any warranty information and contact the store for confirmation before ordering.',30),
 ('How are delivery fees calculated?', 'Enter your state and city at checkout. The store confirms delivery arrangements for locations without a listed fee.',40),
 ('How do I pay?', 'Place your order first and save your order reference. Confirm payment and delivery arrangements with the store.',50),
 ('How do I ask about returns?', 'Contact the store with your order reference and the item details for the current returns information.',60),
 ('How can I confirm product authenticity?', 'Ask the store for any item-specific verification details you need before ordering.',70),
 ('How do I track an order?', 'Enter your order reference and checkout phone number on the Track Order page. Signed-in customers can also open orders in their account.',80),
 ('How do I check accessory compatibility?', 'Check the listed compatibility against your device model. Contact the store if the model is missing.',90);
