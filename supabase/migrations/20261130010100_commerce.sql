create function commerce_private.phone_digits(value text) returns text language sql immutable set search_path = '' as $$
 select case when d ~ '^0[0-9]{10}$' then '234'||substr(d,2) else d end from (select regexp_replace(coalesce(value,''),'[^0-9]','','g') d) s;
$$;
create function public.delivery_quote(p_state text,p_city text) returns jsonb language sql stable security invoker set search_path = '' as $$
 select coalesce((
  select jsonb_build_object('fee',fee,'zone',name) from public.delivery_zones
  where active and lower(btrim(state)) = lower(btrim(p_state)) and lower(btrim(city)) in ('',lower(btrim(p_city)))
  order by (btrim(city) <> '') desc limit 1
 ),'{"fee":null,"zone":null}'::jsonb);
$$;
create function commerce_private.coupon_percent(p_code text) returns integer language sql stable security definer set search_path = '' as $$
 select percent from public.coupons where code = upper(btrim(p_code)) and active
 and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now());
$$;
create function public.coupon_quote(p_code text) returns integer language sql stable security invoker set search_path = '' as $$
 select commerce_private.coupon_percent(p_code);
$$;

create function commerce_private.stock_log() returns trigger language plpgsql security definer set search_path = '' as $$
declare change_amount integer;
begin
 if tg_op = 'INSERT' then change_amount := new.stock; else change_amount := new.stock - old.stock; end if;
 if change_amount <> 0 then
  insert into public.inventory_movements(variant_id,sku,change,stock_after,reason,actor_id)
  values(new.id,new.sku,change_amount,new.stock,coalesce(nullif(current_setting('gadgets.stock_reason',true),''),'Catalogue stock adjustment'),auth.uid());
 end if;
 return new;
end $$;
create trigger gadgets_stock_log after insert or update of stock on public.product_variants
 for each row execute function commerce_private.stock_log();

create function commerce_private.order_receipt(p_order uuid) returns jsonb language sql stable security definer set search_path = '' as $$
 select (to_jsonb(o) - 'request_id' - 'user_id') || jsonb_build_object(
 'order_items',(select coalesce(jsonb_agg(to_jsonb(i) order by i.name,i.sku),'[]') from public.order_items i where i.order_id=o.id),
 'order_status_history',(select coalesce(jsonb_agg(jsonb_build_object('status',h.status,'created_at',h.created_at) order by h.created_at,h.id),'[]') from public.order_status_history h where h.order_id=o.id))
 from public.orders o where id=p_order;
$$;

create function commerce_private.place_order(p_request uuid,p_details jsonb,p_lines jsonb,p_coupon text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
 uid uuid := auth.uid(); existing public.orders%rowtype; order_id_new uuid; subtotal_now bigint := 0; row_data record;
 order_lines jsonb := '[]'; expected_count integer; actual_count integer := 0; delivery integer; discount_now bigint := 0;
 shop_currency text; discount_percent integer; contact_phone text := commerce_private.phone_digits(p_details->>'phone');
 whatsapp_phone text := commerce_private.phone_digits(coalesce(nullif(p_details->>'whatsapp',''),p_details->>'phone'));
begin
 if p_request is null or jsonb_typeof(p_details) is distinct from 'object' or jsonb_typeof(p_lines) is distinct from 'array' then
  raise exception 'Invalid checkout request.' using errcode='22023'; end if;
 if jsonb_array_length(p_lines) not between 1 and 50
 or coalesce(length(btrim(p_details->>'name')),0) not between 2 and 120
 or coalesce(p_details->>'email','') !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
 or length(p_details->>'email') > 254
 or contact_phone !~ '^[1-9][0-9]{9,14}$' or whatsapp_phone !~ '^[1-9][0-9]{9,14}$'
 or coalesce(length(btrim(p_details->>'state')),0) not between 2 and 100
 or coalesce(length(btrim(p_details->>'city')),0) not between 2 and 100
 or coalesce(length(btrim(p_details->>'address')),0) not between 6 and 500
 or coalesce(length(p_details->>'instructions'),0) > 1000 then
  raise exception 'Check your items and delivery details.' using errcode='22023'; end if;
 if exists(select 1 from jsonb_array_elements(p_lines) as line
  where coalesce(line->>'variant_id','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  or coalesce(line->>'quantity','') !~ '^([1-9]|1[0-9]|20)$') then
  raise exception 'Invalid item or quantity.' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_request::text,0));
 select * into existing from public.orders where request_id=p_request;
 if found then
  if existing.user_id is distinct from uid or existing.phone <> contact_phone or existing.email <> lower(btrim(p_details->>'email')) then
   raise exception 'Invalid checkout request.' using errcode='22023'; end if;
  return commerce_private.order_receipt(existing.id);
 end if;
 select count(distinct lower(line->>'variant_id')) into expected_count from jsonb_array_elements(p_lines) as line;
 for row_data in
  select v.id,v.sku,v.price,v.stock,v.options,v.condition,v.image_url,p.id product_id,p.name,p.cover_url,requested.quantity
  from public.product_variants v join public.products p on p.id=v.product_id
  join (select (line->>'variant_id')::uuid id,sum((line->>'quantity')::integer) quantity from jsonb_array_elements(p_lines) as line group by 1) requested on requested.id=v.id
  where p.published and not p.demo and v.active order by v.id for share of p for update of v
 loop
  if row_data.quantity > 20 or row_data.stock < row_data.quantity then
   raise exception 'Stock changed for %. Update your cart and try again.',row_data.name using errcode='P0001';
  end if;
  actual_count := actual_count + 1;
  subtotal_now := subtotal_now + row_data.price::bigint * row_data.quantity;
  order_lines := order_lines || jsonb_build_object('variant_id',row_data.id,'product_id',row_data.product_id,'sku',row_data.sku,'name',row_data.name,
    'options',row_data.options || jsonb_build_object('condition',case row_data.condition when 'new' then 'Brand New' when 'uk-used' then 'UK Used' else 'Used' end),
    'image_url',coalesce(row_data.image_url,row_data.cover_url),'quantity',row_data.quantity,'unit_price',row_data.price);
 end loop;
 if actual_count <> expected_count then raise exception 'An item is no longer available.' using errcode='P0001'; end if;
 delivery := (public.delivery_quote(p_details->>'state',p_details->>'city')->>'fee')::integer;
 if nullif(btrim(p_coupon),'') is not null then
  discount_percent := commerce_private.coupon_percent(p_coupon);
  if discount_percent is null then raise exception 'This coupon is unavailable.' using errcode='22023'; end if;
  discount_now := subtotal_now * discount_percent / 100;
 end if;
 select currency into shop_currency from public.site_settings where id;
 insert into public.orders(reference,request_id,user_id,customer_name,email,phone,whatsapp,state,city,address,instructions,currency,subtotal,delivery_fee,coupon_code,discount)
 values('CG-'||extract(year from now())::int||'-'||upper(replace(gen_random_uuid()::text,'-','')),p_request,uid,btrim(p_details->>'name'),
  lower(btrim(p_details->>'email')),contact_phone,whatsapp_phone,btrim(p_details->>'state'),btrim(p_details->>'city'),btrim(p_details->>'address'),
  coalesce(p_details->>'instructions',''),coalesce(shop_currency,'NGN'),subtotal_now,delivery,nullif(upper(btrim(p_coupon)),''),discount_now)
 returning id into order_id_new;
 insert into public.order_items(order_id,variant_id,product_id,name,sku,options,image_url,quantity,unit_price)
 select order_id_new,i.variant_id,i.product_id,i.name,i.sku,i.options,i.image_url,i.quantity,i.unit_price
 from jsonb_to_recordset(order_lines) i(variant_id uuid,product_id uuid,name text,sku text,options jsonb,image_url text,quantity integer,unit_price integer);
 perform set_config('gadgets.stock_reason','Order reservation',true);
 update public.product_variants v set stock = v.stock-i.quantity from public.order_items i
 where i.order_id=order_id_new and i.variant_id=v.id;
 insert into public.order_status_history(order_id,status) values(order_id_new,'pending');
 return commerce_private.order_receipt(order_id_new);
end $$;
create function public.place_order(p_request uuid,p_details jsonb,p_lines jsonb,p_coupon text default '') returns jsonb
language sql security invoker set search_path = '' as $$ select commerce_private.place_order(p_request,p_details,p_lines,p_coupon); $$;

create function commerce_private.track_order(p_reference text,p_phone text) returns jsonb language sql stable security definer set search_path = '' as $$
 select jsonb_build_object('reference',o.reference,'status',o.status,'order_status_history',
 (select jsonb_agg(jsonb_build_object('status',h.status,'created_at',h.created_at) order by h.created_at,h.id) from public.order_status_history h where h.order_id=o.id))
 from public.orders o where o.reference=upper(btrim(p_reference)) and o.phone=commerce_private.phone_digits(p_phone);
$$;
create function public.track_order(p_reference text,p_phone text) returns jsonb language sql stable security invoker set search_path = '' as $$
 select commerce_private.track_order(p_reference,p_phone);
$$;

create function commerce_private.set_order_status(p_id uuid,p_status public.order_status) returns void language plpgsql security definer set search_path = '' as $$
declare current_status public.order_status;
begin
 if not commerce_private.is_admin() then raise exception 'Administrator access required.' using errcode='42501'; end if;
 select status into strict current_status from public.orders where id=p_id for update;
 if p_status = current_status then return; end if;
 if current_status in ('cancelled','delivered') or p_status <> 'cancelled' and p_status < current_status then
  raise exception 'This status transition is unavailable.' using errcode='22023'; end if;
 if p_status = 'cancelled' then
  perform 1 from public.product_variants v join public.order_items i on i.variant_id=v.id where i.order_id=p_id order by v.id for update of v;
  perform set_config('gadgets.stock_reason','Order cancellation',true);
  update public.product_variants v set stock=v.stock+i.quantity from public.order_items i where i.order_id=p_id and i.variant_id=v.id;
 end if;
 update public.orders set status=p_status where id=p_id;
 insert into public.order_status_history(order_id,status) values(p_id,p_status);
end $$;
create function public.set_order_status(p_id uuid,p_status public.order_status) returns void language sql security invoker set search_path = '' as $$
 select commerce_private.set_order_status(p_id,p_status);
$$;
create function commerce_private.adjust_stock(p_variant uuid,p_delta integer,p_reason text) returns void language plpgsql security definer set search_path = '' as $$
begin
 if not commerce_private.is_admin() then raise exception 'Administrator access required.' using errcode='42501'; end if;
 if coalesce(length(btrim(p_reason)),0) not between 2 and 240 or coalesce(p_delta,0)=0 then
  raise exception 'Enter a stock change and reason.' using errcode='22023'; end if;
 perform set_config('gadgets.stock_reason',btrim(p_reason),true);
 update public.product_variants set stock=stock+p_delta where id=p_variant and stock+p_delta>=0;
 if not found then raise exception 'The adjustment exceeds available stock or the variant was removed.' using errcode='22023'; end if;
end $$;
create function public.adjust_stock(p_variant uuid,p_delta integer,p_reason text) returns void language sql security invoker set search_path = '' as $$
 select commerce_private.adjust_stock(p_variant,p_delta,p_reason);
$$;

create function commerce_private.submit_review(p_product uuid,p_rating integer,p_body text) returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
 if uid is null or not exists(select 1 from public.orders o join public.order_items i on i.order_id=o.id where o.user_id=uid and o.status='delivered' and i.product_id=p_product) then
  raise exception 'Reviews require a delivered purchase on this account.' using errcode='42501'; end if;
 insert into public.reviews(product_id,user_id,display_name,rating,body)
 values(p_product,uid,coalesce((select nullif(btrim(full_name),'') from public.profiles where id=uid),'Verified customer'),p_rating,btrim(p_body))
 on conflict(product_id,user_id) do update set rating=excluded.rating,body=excluded.body,approved=false;
end $$;
create function public.submit_review(p_product uuid,p_rating integer,p_body text) returns void language sql security invoker set search_path = '' as $$
 select commerce_private.submit_review(p_product,p_rating,p_body);
$$;
create function commerce_private.subscribe(p_email text) returns void language plpgsql security definer set search_path = '' as $$
begin
 if coalesce(p_email,'') !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' or length(p_email)>254 then
  raise exception 'Enter a valid email.' using errcode='22023'; end if;
 insert into public.newsletter_subscribers(email) values(lower(p_email)) on conflict do nothing;
end $$;
create function public.subscribe(p_email text) returns void language sql security invoker set search_path = '' as $$
 select commerce_private.subscribe(p_email);
$$;
create function commerce_private.contact_store(p_name text,p_email text,p_message text) returns void language plpgsql security definer set search_path = '' as $$
begin
 if coalesce(length(btrim(p_name)),0) not between 2 and 120 or coalesce(p_email,'') !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
 or length(p_email)>254 or coalesce(length(btrim(p_message)),0) not between 10 and 3000 then
  raise exception 'Check your contact details and message.' using errcode='22023'; end if;
 insert into public.contact_messages(name,email,message) values(btrim(p_name),lower(p_email),btrim(p_message));
end $$;
create function public.contact_store(p_name text,p_email text,p_message text) returns void language sql security invoker set search_path = '' as $$
 select commerce_private.contact_store(p_name,p_email,p_message);
$$;

create function public.catalogue(
 p_category text default '',p_brand text default '',p_condition text default '',p_search text default '',
 p_min integer default null,p_max integer default null,p_storage text default '',p_ram text default '',p_color text default '',
 p_availability text default '',p_sort text default 'featured',p_section text default '',p_page integer default 0,p_limit integer default 12
) returns jsonb language sql stable security invoker set search_path = '' as $$
 with filtered as (
  select p.*,c.name category_name,b.name brand_name, matched.price min_price
  from public.products p join public.categories c on c.id=p.category_id join public.brands b on b.id=p.brand_id
  join lateral (
   select min(v.price) price from public.product_variants v where v.product_id=p.id and v.active
    and (p_condition='' or v.condition=p_condition) and (p_min is null or v.price>=p_min) and (p_max is null or v.price<=p_max)
    and (p_storage='' or lower(v.options->>'storage')=lower(p_storage)) and (p_ram='' or lower(v.options->>'ram')=lower(p_ram))
    and (p_color='' or lower(v.options->>'colour')=lower(p_color)) and (p_availability='' or (p_availability='in' and v.stock>0) or (p_availability='out' and v.stock=0))
    and (p_section not in ('deals','uk-used') or (p_section='uk-used' and v.condition='uk-used') or (p_section='deals' and (v.previous_price is not null or v.condition='uk-used')))
    and (p_search='' or strpos(lower(concat_ws(' ',p.name,p.slug,p.description,p.specifications::text,c.name,b.name,v.sku,v.options::text)),lower(left(p_search,120)))>0)
  ) matched on matched.price is not null
  where p.published and (p_category='' or c.slug=p_category) and (p_brand='' or b.slug=p_brand)
   and (p_section<>'featured' or p.featured) and (p_section<>'bestsellers' or p.bestseller)
 ), paged as (
  select id,row_number() over(order by
   case when p_sort='price-asc' then min_price end asc,
   case when p_sort='price-desc' then min_price end desc,
   case when p_sort in ('bestsellers','popular') then bestseller end desc,
   case when p_sort in ('featured','popular') then featured end desc,
   created_at desc,id) position
  from filtered
  order by position offset (greatest(0,least(p_page,10000))*greatest(1,least(p_limit,48))) limit greatest(1,least(p_limit,48))
 )
 select jsonb_build_object('ids',coalesce((select jsonb_agg(id order by position) from paged),'[]'::jsonb),'total',(select count(*) from filtered));
$$;

revoke all on all functions in schema commerce_private from public,anon,authenticated;
grant execute on function commerce_private.is_admin() to anon,authenticated;
grant execute on function commerce_private.place_order(uuid,jsonb,jsonb,text), commerce_private.track_order(text,text),
 commerce_private.coupon_percent(text), commerce_private.subscribe(text), commerce_private.contact_store(text,text,text) to anon,authenticated;
grant execute on function commerce_private.set_order_status(uuid,public.order_status), commerce_private.adjust_stock(uuid,integer,text),
 commerce_private.submit_review(uuid,integer,text) to authenticated;
revoke all on function public.place_order(uuid,jsonb,jsonb,text),public.track_order(text,text),public.coupon_quote(text),public.subscribe(text),
 public.contact_store(text,text,text),public.delivery_quote(text,text),public.catalogue(text,text,text,text,integer,integer,text,text,text,text,text,text,integer,integer),
 public.set_order_status(uuid,public.order_status),public.adjust_stock(uuid,integer,text),public.submit_review(uuid,integer,text) from public,anon,authenticated;
grant execute on function public.place_order(uuid,jsonb,jsonb,text),public.track_order(text,text),public.coupon_quote(text),public.subscribe(text),
 public.contact_store(text,text,text),public.delivery_quote(text,text),public.catalogue(text,text,text,text,integer,integer,text,text,text,text,text,text,integer,integer) to anon,authenticated;
grant execute on function public.set_order_status(uuid,public.order_status),public.adjust_stock(uuid,integer,text),public.submit_review(uuid,integer,text) to authenticated;
