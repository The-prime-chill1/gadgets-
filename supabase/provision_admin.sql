-- Run manually in the SQL Editor after the account verifies its email.
-- Inspect the actual Auth UUID and verified email before continuing:
select id, email, email_confirmed_at from auth.users
where lower(email) = 'lamidiabdulhameedolawale21@gmail.com';

-- Replace the placeholder with the UUID you just verified.
-- For a future second administrator, replace both the UUID and email.
do $$
declare verified_id uuid := '<replace-with-verified-auth-uuid>';
        verified_email text := 'lamidiabdulhameedolawale21@gmail.com';
begin
 if not exists (
  select 1 from auth.users
  where id = verified_id and lower(email) = lower(verified_email) and email_confirmed_at is not null
 ) then
  raise exception 'The UUID must match the verified Supabase Auth account.';
 end if;
 insert into public.user_roles(user_id,role) values(verified_id,'admin')
 on conflict (user_id) do nothing;
end $$;
