create function public.admin_customers(p_page integer) returns jsonb language plpgsql stable security invoker set search_path = '' as $$
begin
 if not commerce_private.is_admin() then raise exception 'Administrator access required.' using errcode='42501'; end if;
 return jsonb_build_object(
  'count',(select count(*) from public.profiles p where not exists(select 1 from public.user_roles r where r.user_id=p.id)),
  'rows',coalesce((select jsonb_agg(to_jsonb(customer) order by customer.created_at desc,customer.id) from (
    select p.*,(select count(*) from public.orders o where o.user_id=p.id) order_count
    from public.profiles p where not exists(select 1 from public.user_roles r where r.user_id=p.id)
    order by created_at desc,id offset greatest(0,least(p_page,10000))*30 limit 30
  ) customer),'[]'::jsonb)
 );
end $$;
revoke all on function public.admin_customers(integer) from public,anon,authenticated;
grant execute on function public.admin_customers(integer) to authenticated;
