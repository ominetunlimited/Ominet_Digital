-- Double opt-in: new signups start as 'pending' and become 'subscribed' only when the emailed link is confirmed.
create or replace function public.confirm_newsletter(token uuid)
returns boolean
language sql
security definer
set search_path to 'public'
as $$
  update newsletter_subscribers
     set status = 'subscribed', subscribed_at = now()
   where unsubscribe_token = token and status = 'pending'
  returning true;
$$;
revoke all on function public.confirm_newsletter(uuid) from public;
grant execute on function public.confirm_newsletter(uuid) to anon, authenticated;
