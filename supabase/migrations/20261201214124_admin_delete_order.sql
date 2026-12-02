begin;

create or replace function commerce_private.delete_order(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare target public.orders%rowtype;
begin
  if not coalesce(commerce_private.is_admin(), false) then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;

  select * into target from public.orders where id = p_id for update;
  if not found then
    raise exception 'Order not found.' using errcode = '22023';
  end if;
  if target.status <> 'cancelled' or target.payment_status <> 'unpaid' or target.paid_at is not null
      or exists (select 1 from public.payment_transactions where order_id = p_id) then
    raise exception 'Only cancelled orders with no payment history can be deleted (%).', target.reference using errcode = '22023';
  end if;
  if exists (select 1 from storage.objects where bucket_id = 'order-photos' and name like p_id::text || '/%') then
    raise exception 'Remove the order photos before deleting order %.', target.reference using errcode = '22023';
  end if;

  delete from public.orders where id = p_id;
end;
$$;

create or replace function commerce_private.delete_order_customer(p_email text)
returns void language plpgsql security definer set search_path = '' as $$
declare target_id uuid;
begin
  if not coalesce(commerce_private.is_admin(), false) then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;
  if p_email is null or btrim(p_email) = '' then
    raise exception 'Customer email is required.' using errcode = '22023';
  end if;

  for target_id in select id from public.orders where email = p_email order by id for update loop
    perform commerce_private.delete_order(target_id);
  end loop;
end;
$$;

create or replace function public.delete_order(p_id uuid)
returns void language sql security invoker set search_path = '' as $$
  select commerce_private.delete_order(p_id);
$$;

create or replace function public.delete_order_customer(p_email text)
returns void language sql security invoker set search_path = '' as $$
  select commerce_private.delete_order_customer(p_email);
$$;

revoke all on function public.delete_order(uuid), public.delete_order_customer(text),
  commerce_private.delete_order(uuid), commerce_private.delete_order_customer(text) from public, anon, authenticated;
grant execute on function public.delete_order(uuid), public.delete_order_customer(text),
  commerce_private.delete_order(uuid), commerce_private.delete_order_customer(text) to authenticated;

drop policy if exists gadgets_order_photo_remove on storage.objects;
create policy gadgets_order_photo_remove on storage.objects for delete to authenticated
  using (bucket_id = 'order-photos' and (select commerce_private.is_admin()));

notify pgrst, 'reload schema';
commit;
