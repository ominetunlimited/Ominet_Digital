-- Unsubscribe with a reason. Feedback is stored without the email address so it stays anonymous.
create table if not exists public.newsletter_unsubscribe_feedback (
  id uuid primary key default gen_random_uuid(),
  reason text not null check (reason in ('too_many','not_relevant','never_signed_up','not_useful','privacy','one_off','other')),
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now()
);
alter table public.newsletter_unsubscribe_feedback enable row level security;
create policy unsub_feedback_admin_select on public.newsletter_unsubscribe_feedback for select using (public.is_admin());

create or replace function public.unsubscribe_newsletter_with_reason(token uuid, reason text, note text default null)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $$
declare done boolean;
begin
  update newsletter_subscribers set status = 'unsubscribed'
   where unsubscribe_token = token and status = 'subscribed'
  returning true into done;
  if done then
    insert into newsletter_unsubscribe_feedback(reason, note)
    values (case when reason in ('too_many','not_relevant','never_signed_up','not_useful','privacy','one_off','other') then reason else 'other' end,
            nullif(left(btrim(coalesce(note,'')), 500), ''));
  end if;
  return coalesce(done, false);
end $$;
revoke all on function public.unsubscribe_newsletter_with_reason(uuid, text, text) from public;
grant execute on function public.unsubscribe_newsletter_with_reason(uuid, text, text) to anon, authenticated;
