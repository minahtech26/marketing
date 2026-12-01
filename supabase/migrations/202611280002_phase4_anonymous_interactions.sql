create table if not exists public.interaction_rate_limits (
  id uuid primary key default gen_random_uuid(),
  action_type text not null,
  visitor_id uuid not null,
  window_started_at timestamptz not null,
  action_count integer not null default 0,
  constraint interaction_rate_unique unique (action_type, visitor_id, window_started_at),
  constraint interaction_action_supported
    check (action_type in ('like', 'view', 'click', 'share'))
);

create index interaction_rate_cleanup_idx
  on public.interaction_rate_limits (window_started_at);

alter table public.ad_views
  add constraint ad_views_unique_visitor_session
  unique nulls not distinct (advertisement_id, anonymous_visitor_id, session_id);

alter table public.interaction_rate_limits enable row level security;

create policy interaction_rate_limits_no_client_access
  on public.interaction_rate_limits for all
  using (false)
  with check (false);

create or replace function public.check_interaction_rate_limit(
  p_action_type text,
  p_visitor_id uuid,
  p_limit integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window timestamptz := date_trunc('minute', timezone('utc', now()));
  v_count integer;
begin
  if p_limit < 1 or p_limit > 500 then
    raise exception 'Invalid interaction rate limit';
  end if;
  if p_action_type not in ('like', 'view', 'click', 'share') then
    raise exception 'Unsupported interaction action';
  end if;

  insert into public.interaction_rate_limits (
    action_type,
    visitor_id,
    window_started_at,
    action_count
  ) values (
    p_action_type,
    p_visitor_id,
    v_window,
    1
  )
  on conflict (action_type, visitor_id, window_started_at)
  do update set action_count = public.interaction_rate_limits.action_count + 1
  returning action_count into v_count;

  delete from public.interaction_rate_limits
  where window_started_at < timezone('utc', now()) - interval '24 hours';

  return v_count <= p_limit;
end;
$$;

create or replace function public.toggle_advertisement_like(
  p_advertisement_id uuid,
  p_anonymous_visitor_id uuid
)
returns table(liked boolean, like_count bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exists boolean;
  v_count bigint;
begin
  if p_anonymous_visitor_id is null then
    raise exception 'Anonymous visitor identifier is required';
  end if;

  select exists (
    select 1
    from public.advertisements
    where id = p_advertisement_id
      and status = 'approved'
      and published_at is not null
  ) into v_exists;
  if not v_exists then
    raise exception 'Advertisement is not publicly available';
  end if;

  if not public.check_interaction_rate_limit('like', p_anonymous_visitor_id, 30) then
    raise exception 'Too many like requests';
  end if;

  if exists (
    select 1
    from public.ad_likes
    where advertisement_id = p_advertisement_id
      and anonymous_visitor_id = p_anonymous_visitor_id
  ) then
    delete from public.ad_likes
    where advertisement_id = p_advertisement_id
      and anonymous_visitor_id = p_anonymous_visitor_id;
  else
    insert into public.ad_likes (advertisement_id, anonymous_visitor_id)
    values (p_advertisement_id, p_anonymous_visitor_id)
    on conflict (advertisement_id, anonymous_visitor_id) do nothing;
  end if;

  select exists (
    select 1
    from public.ad_likes
    where advertisement_id = p_advertisement_id
      and anonymous_visitor_id = p_anonymous_visitor_id
  ) into liked;

  select count(*) into v_count
  from public.ad_likes
  where advertisement_id = p_advertisement_id;

  like_count := v_count;
  return next;
end;
$$;

create or replace function public.get_advertisement_interaction_state(
  p_advertisement_id uuid,
  p_anonymous_visitor_id uuid
)
returns table(liked boolean, like_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select
    exists (
      select 1
      from public.ad_likes lk
      where lk.advertisement_id = p_advertisement_id
        and lk.anonymous_visitor_id = p_anonymous_visitor_id
    ) as liked,
    (
      select count(*)::bigint
      from public.ad_likes lk
      where lk.advertisement_id = p_advertisement_id
    ) as like_count;
$$;

create or replace function public.record_advertisement_view(
  p_advertisement_id uuid,
  p_anonymous_visitor_id uuid,
  p_session_id text
)
returns table(viewed boolean, view_count bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exists boolean;
  v_inserted integer := 0;
begin
  if p_anonymous_visitor_id is null then
    raise exception 'Anonymous visitor identifier is required';
  end if;
  if p_session_id is null or char_length(p_session_id) < 16 or char_length(p_session_id) > 128 then
    raise exception 'Valid session identifier is required';
  end if;

  select exists (
    select 1
    from public.advertisements
    where id = p_advertisement_id
      and status = 'approved'
      and published_at is not null
  ) into v_exists;
  if not v_exists then
    raise exception 'Advertisement is not publicly available';
  end if;

  if not public.check_interaction_rate_limit('view', p_anonymous_visitor_id, 60) then
    raise exception 'Too many view requests';
  end if;

  insert into public.ad_views (
    advertisement_id,
    anonymous_visitor_id,
    session_id
  ) values (
    p_advertisement_id,
    p_anonymous_visitor_id,
    p_session_id
  )
  on conflict (advertisement_id, anonymous_visitor_id, session_id) do nothing;

  get diagnostics v_inserted = row_count;

  select count(*) into view_count
  from public.ad_views
  where advertisement_id = p_advertisement_id;

  viewed := v_inserted > 0;
  return next;
end;
$$;

create or replace function public.record_advertisement_click(
  p_advertisement_id uuid,
  p_anonymous_visitor_id uuid,
  p_event_type text
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exists boolean;
  v_count bigint;
begin
  if p_anonymous_visitor_id is null then
    raise exception 'Anonymous visitor identifier is required';
  end if;
  if p_event_type not in ('website', 'whatsapp', 'share', 'other') then
    raise exception 'Unsupported click event';
  end if;

  select exists (
    select 1
    from public.advertisements
    where id = p_advertisement_id
      and status = 'approved'
      and published_at is not null
  ) into v_exists;
  if not v_exists then
    raise exception 'Advertisement is not publicly available';
  end if;

  if not public.check_interaction_rate_limit(
    case when p_event_type = 'share' then 'share' else 'click' end,
    p_anonymous_visitor_id,
    60
  ) then
    raise exception 'Too many interaction requests';
  end if;

  insert into public.ad_clicks (
    advertisement_id,
    event_type,
    anonymous_visitor_id
  ) values (
    p_advertisement_id,
    p_event_type,
    p_anonymous_visitor_id
  );

  select count(*) into v_count
  from public.ad_clicks
  where advertisement_id = p_advertisement_id
    and event_type = p_event_type;
  return v_count;
end;
$$;

revoke all on function public.check_interaction_rate_limit(text, uuid, integer) from public;
revoke all on function public.toggle_advertisement_like(uuid, uuid) from public;
revoke all on function public.get_advertisement_interaction_state(uuid, uuid) from public;
revoke all on function public.record_advertisement_view(uuid, uuid, text) from public;
revoke all on function public.record_advertisement_click(uuid, uuid, text) from public;

grant execute on function public.toggle_advertisement_like(uuid, uuid) to anon, authenticated;
grant execute on function public.get_advertisement_interaction_state(uuid, uuid) to anon, authenticated;
grant execute on function public.record_advertisement_view(uuid, uuid, text) to anon, authenticated;
grant execute on function public.record_advertisement_click(uuid, uuid, text) to anon, authenticated;
