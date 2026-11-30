-- Local-only catalogue examples. These are generic silhouettes and demo checkout is disabled.
insert into public.brands (slug,name) values ('demo','Demo collection')
on conflict(slug) do nothing;
insert into public.products (slug,name,category_id,brand_id,description,featured,bestseller,published,demo,cover_url)
select x.slug,x.name,c.id,b.id,'Illustrative inventory for local development.',true,x.slug='demo-phone',true,true,x.image
from (values ('demo-phone','Studio Phone','phones','/images/phones.webp'),('demo-laptop','Studio Laptop','laptops','/images/laptops.webp'),
 ('demo-headphones','Studio Headphones','accessories','/images/accessories.webp'),('demo-tablet','Studio Tablet','tablets','/images/uk-used.webp')) x(slug,name,category,image)
join public.categories c on c.slug=x.category cross join public.brands b where b.slug='demo' on conflict(slug) do nothing;
insert into public.product_variants(product_id,sku,price,previous_price,stock,condition,options,color_hex)
select id,upper(slug)||'-01',case slug when 'demo-laptop' then 68000000 when 'demo-phone' then 41500000 when 'demo-tablet' then 25500000 else 8500000 end,null,5,
 case when slug='demo-tablet' then 'uk-used' else 'new' end,'{"colour":"Midnight"}','#242937'
from public.products where demo on conflict(sku) do nothing;
