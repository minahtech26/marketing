create table if not exists public.notification_email_jobs (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid references public.notifications(id) on delete set null,
  recipient_email text not null,
  subject text not null,
  body text not null,
  status text not null default 'pending',
  attempts integer not null default 0,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  constraint notification_email_status_supported
    check (status in ('pending', 'processing', 'sent', 'failed')),
  constraint notification_email_recipient_format
    check (recipient_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
);

create index notification_email_pending_idx
  on public.notification_email_jobs (status, created_at);

alter table public.notification_email_jobs enable row level security;

create policy notification_email_jobs_no_client_access
  on public.notification_email_jobs for all
  using (false)
  with check (false);

create or replace function public.create_user_notification(
  p_user_id uuid,
  p_type text,
  p_title text,
  p_body text,
  p_metadata jsonb default '{}'::jsonb,
  p_email_subject text default null,
  p_email_body text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_notification_id uuid;
  v_email text;
begin
  if p_user_id is null then
    raise exception 'User identifier is required';
  end if;
  if char_length(trim(coalesce(p_title, ''))) < 1 then
    raise exception 'Notification title is required';
  end if;

  insert into public.notifications (
    user_id,
    type,
    title,
    body,
    metadata
  ) values (
    p_user_id,
    p_type,
    trim(p_title),
    nullif(trim(coalesce(p_body, '')), ''),
    coalesce(p_metadata, '{}'::jsonb)
  ) returning id into v_notification_id;

  if p_email_subject is not null then
    select email into v_email
    from auth.users
    where id = p_user_id;
    if v_email is not null then
      insert into public.notification_email_jobs (
        notification_id,
        recipient_email,
        subject,
        body
      ) values (
        v_notification_id,
        v_email,
        trim(p_email_subject),
        coalesce(p_email_body, p_body, p_title)
      );
    end if;
  end if;

  return v_notification_id;
end;
$$;

revoke all on function public.create_user_notification(uuid, text, text, text, jsonb, text, text) from public;
grant execute on function public.create_user_notification(uuid, text, text, text, jsonb, text, text) to service_role;

create or replace function public.advertisement_notification_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_title text;
  v_body text;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if new.status = 'approved' then
    v_title := 'Advertisement approved';
    v_body := '“' || new.title || '” is now published on Marketly.';
  elsif new.status = 'rejected' then
    v_title := 'Advertisement needs modification';
    v_body := '“' || new.title || '” was rejected and needs review.';
  elsif new.status = 'pending_review' then
    v_title := 'Advertisement submitted';
    v_body := '“' || new.title || '” is waiting for moderation.';
  elsif new.status = 'suspended' then
    v_title := 'Advertisement suspended';
    v_body := '“' || new.title || '” has been suspended.';
  else
    return new;
  end if;

  perform public.create_user_notification(
    new.advertiser_id,
    'advertisement_' || new.status::text,
    v_title,
    v_body,
    jsonb_build_object('advertisement_id', new.id, 'status', new.status),
    v_title,
    v_body
  );
  return new;
end;
$$;

create trigger advertisement_notification_after_status
  after update of status on public.advertisements
  for each row execute function public.advertisement_notification_trigger();

create or replace function public.payment_notification_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_title text;
  v_body text;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if new.status = 'successful' then
    v_title := 'Payment successful';
    v_body := 'Your promotion payment of ₹' || round(new.amount::numeric / 100, 2)::text || ' was successful.';
  elsif new.status = 'failed' then
    v_title := 'Payment failed';
    v_body := 'Your promotion payment could not be completed.';
  elsif new.status = 'cancelled' then
    v_title := 'Payment cancelled';
    v_body := 'Your promotion payment was cancelled.';
  elsif new.status = 'refunded' then
    v_title := 'Payment refunded';
    v_body := 'Your promotion payment was refunded.';
  else
    return new;
  end if;

  perform public.create_user_notification(
    new.advertiser_id,
    'payment_' || new.status::text,
    v_title,
    v_body,
    jsonb_build_object('payment_id', new.id, 'promotion_id', new.promotion_id, 'status', new.status),
    v_title,
    v_body
  );
  return new;
end;
$$;

create trigger payment_notification_after_status
  after update of status on public.payments
  for each row execute function public.payment_notification_trigger();

create or replace function public.promotion_notification_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_title text;
  v_body text;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if new.status = 'active' then
    v_title := 'Promotion activated';
    v_body := 'Your featured promotion is now active.';
  elsif new.status = 'expired' then
    v_title := 'Promotion ended';
    v_body := 'Your featured promotion has ended.';
  elsif new.status = 'cancelled' then
    v_title := 'Promotion cancelled';
    v_body := 'Your featured promotion was cancelled.';
  elsif new.status = 'refunded' then
    v_title := 'Promotion refunded';
    v_body := 'Your promotion was refunded and removed from featured placement.';
  else
    return new;
  end if;

  perform public.create_user_notification(
    new.advertiser_id,
    'promotion_' || new.status::text,
    v_title,
    v_body,
    jsonb_build_object('promotion_id', new.id, 'advertisement_id', new.advertisement_id, 'status', new.status),
    v_title,
    v_body
  );
  return new;
end;
$$;

create trigger promotion_notification_after_status
  after update of status on public.promotions
  for each row execute function public.promotion_notification_trigger();

create or replace function public.mark_notification_read(p_notification_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required';
  end if;
  update public.notifications
  set read_at = timezone('utc', now())
  where id = p_notification_id
    and user_id = auth.uid()
    and read_at is null;
  get diagnostics v_count = row_count;
  return v_count > 0;
end;
$$;

revoke all on function public.mark_notification_read(uuid) from public;
grant execute on function public.mark_notification_read(uuid) to authenticated;

create or replace function public.mark_all_notifications_read()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required';
  end if;
  update public.notifications
  set read_at = timezone('utc', now())
  where user_id = auth.uid()
    and read_at is null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.mark_all_notifications_read() from public;
grant execute on function public.mark_all_notifications_read() to authenticated;
