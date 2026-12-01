create extension if not exists pgcrypto;

create type public.account_type as enum ('individual', 'business');
create type public.verification_status as enum ('unverified', 'pending', 'verified', 'rejected', 'suspended');
create type public.advertisement_type as enum ('image', 'youtube', 'instagram', 'facebook');
create type public.advertisement_status as enum ('draft', 'pending_review', 'approved', 'rejected', 'suspended');
create type public.media_type as enum ('image', 'thumbnail', 'video');
create type public.moderation_status as enum ('pending', 'approved', 'rejected');
create type public.report_status as enum ('open', 'investigating', 'resolved', 'dismissed');
create type public.promotion_type as enum ('starter', 'growth', 'premium');
create type public.promotion_status as enum ('scheduled', 'active', 'expired', 'cancelled', 'refunded');
create type public.payment_status as enum ('created', 'pending', 'successful', 'failed', 'cancelled', 'refunded');
create type public.subscription_status as enum ('active', 'past_due', 'cancelled', 'expired');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  avatar_url text,
  account_type public.account_type not null default 'individual',
  is_suspended boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint profiles_full_name_length check (full_name is null or char_length(full_name) between 1 and 120),
  constraint profiles_email_format check (email is null or email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
);

create table public.admin_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_by uuid references auth.users(id),
  granted_at timestamptz not null default timezone('utc', now())
);

create table public.business_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  business_name text not null,
  business_logo text,
  description text,
  website_url text,
  whatsapp_number text,
  contact_email text,
  location text,
  verification_status public.verification_status not null default 'unverified',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint business_name_length check (char_length(business_name) between 1 and 160),
  constraint business_description_length check (description is null or char_length(description) <= 5000),
  constraint business_website_https check (website_url is null or website_url ~* '^https://'),
  constraint business_logo_https check (business_logo is null or business_logo ~* '^https://'),
  constraint business_contact_email_format check (
    contact_email is null or contact_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  )
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null,
  description text,
  icon text,
  is_active boolean not null default true,
  display_order integer not null default 0,
  constraint categories_name_unique unique (name),
  constraint categories_slug_unique unique (slug),
  constraint categories_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

create table public.advertisements (
  id uuid primary key default gen_random_uuid(),
  advertiser_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid references public.business_profiles(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  slug text not null,
  description text,
  advertisement_type public.advertisement_type not null,
  status public.advertisement_status not null default 'draft',
  is_featured boolean not null default false,
  destination_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  published_at timestamptz,
  constraint advertisements_slug_unique unique (slug),
  constraint advertisements_title_length check (char_length(title) between 1 and 180),
  constraint advertisements_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint advertisements_destination_https check (destination_url is null or destination_url ~* '^https://'),
  constraint advertisements_published_status check (
    (status = 'approved' and published_at is not null)
    or (status <> 'approved')
  )
);

create table public.ad_media (
  id uuid primary key default gen_random_uuid(),
  advertisement_id uuid not null references public.advertisements(id) on delete cascade,
  media_url text not null,
  thumbnail_url text,
  platform text,
  media_type public.media_type not null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint ad_media_url_https check (media_url ~* '^https://'),
  constraint ad_media_thumbnail_https check (thumbnail_url is null or thumbnail_url ~* '^https://')
);

create table public.ad_likes (
  id uuid primary key default gen_random_uuid(),
  advertisement_id uuid not null references public.advertisements(id) on delete cascade,
  anonymous_visitor_id uuid not null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint ad_likes_unique_per_visitor unique (advertisement_id, anonymous_visitor_id)
);

create table public.ad_views (
  id uuid primary key default gen_random_uuid(),
  advertisement_id uuid not null references public.advertisements(id) on delete cascade,
  anonymous_visitor_id uuid,
  session_id text,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.ad_clicks (
  id uuid primary key default gen_random_uuid(),
  advertisement_id uuid not null references public.advertisements(id) on delete cascade,
  event_type text not null,
  anonymous_visitor_id uuid,
  created_at timestamptz not null default timezone('utc', now()),
  constraint ad_click_event_supported check (event_type in ('website', 'whatsapp', 'share', 'other'))
);

create table public.ad_comments (
  id uuid primary key default gen_random_uuid(),
  advertisement_id uuid not null references public.advertisements(id) on delete cascade,
  visitor_id uuid,
  comment_text text not null,
  moderation_status public.moderation_status not null default 'pending',
  created_at timestamptz not null default timezone('utc', now()),
  constraint ad_comment_length check (char_length(comment_text) between 1 and 2000)
);

create table public.saved_ads (
  id uuid primary key default gen_random_uuid(),
  advertisement_id uuid not null references public.advertisements(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  constraint saved_ads_unique unique (advertisement_id, user_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  advertisement_id uuid not null references public.advertisements(id) on delete cascade,
  reporter_id uuid,
  reason text not null,
  description text,
  status public.report_status not null default 'open',
  resolution_note text,
  resolved_by uuid references auth.users(id),
  resolved_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  constraint report_reason_supported check (reason in ('spam', 'copyright', 'misleading', 'inappropriate', 'other')),
  constraint report_description_length check (description is null or char_length(description) <= 3000)
);

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  advertisement_id uuid not null references public.advertisements(id) on delete cascade,
  advertiser_id uuid not null references auth.users(id) on delete cascade,
  promotion_type public.promotion_type not null,
  start_date timestamptz,
  end_date timestamptz,
  amount bigint not null,
  status public.promotion_status not null default 'scheduled',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint promotion_amount_nonnegative check (amount >= 0),
  constraint promotion_dates_valid check (end_date is null or start_date is null or end_date > start_date)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  advertiser_id uuid not null references auth.users(id) on delete cascade,
  promotion_id uuid references public.promotions(id) on delete set null,
  provider text not null,
  provider_payment_id text,
  amount bigint not null,
  currency text not null default 'INR',
  status public.payment_status not null default 'created',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint payments_amount_positive check (amount > 0),
  constraint payments_currency_format check (char_length(currency) = 3),
  constraint payments_provider_payment_unique unique (provider, provider_payment_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  read_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  constraint notifications_metadata_object check (jsonb_typeof(metadata) = 'object')
);

create table public.ad_approvals (
  id uuid primary key default gen_random_uuid(),
  advertisement_id uuid not null references public.advertisements(id) on delete cascade,
  admin_id uuid not null references auth.users(id),
  previous_status public.advertisement_status,
  next_status public.advertisement_status not null,
  reason text,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references auth.users(id),
  action text not null,
  target_type text not null,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  constraint admin_activity_metadata_object check (jsonb_typeof(metadata) = 'object')
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  advertiser_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  provider_subscription_id text,
  status public.subscription_status not null default 'active',
  current_period_end timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index advertisements_public_feed_idx
  on public.advertisements (status, published_at desc)
  where status = 'approved';
create index advertisements_category_idx on public.advertisements (category_id);
create index advertisements_advertiser_idx on public.advertisements (advertiser_id);
create index advertisements_featured_idx on public.advertisements (is_featured, published_at desc);
create index advertisements_search_idx on public.advertisements
  using gin (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, '')));
create index ad_media_advertisement_idx on public.ad_media (advertisement_id);
create index ad_likes_advertisement_idx on public.ad_likes (advertisement_id);
create index ad_views_advertisement_created_idx on public.ad_views (advertisement_id, created_at desc);
create index ad_clicks_advertisement_created_idx on public.ad_clicks (advertisement_id, created_at desc);
create index reports_status_created_idx on public.reports (status, created_at desc);
create index notifications_user_unread_idx
  on public.notifications (user_id, created_at desc)
  where read_at is null;
create index payments_advertiser_created_idx on public.payments (advertiser_id, created_at desc);

insert into public.categories (name, slug, description, display_order) values
  ('Technology', 'technology', null, 10),
  ('Education', 'education', null, 20),
  ('Fashion', 'fashion', null, 30),
  ('Food', 'food', null, 40),
  ('Real Estate', 'real-estate', null, 50),
  ('Healthcare', 'healthcare', null, 60),
  ('Interior Design', 'interior-design', null, 70),
  ('Travel', 'travel', null, 80),
  ('E-commerce', 'e-commerce', null, 90),
  ('Local Businesses', 'local-businesses', null, 100),
  ('Events', 'events', null, 110),
  ('Other', 'other', null, 120)
on conflict (slug) do update set
  name = excluded.name,
  display_order = excluded.display_order;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_roles
    where user_id = auth.uid()
  );
$$;

create or replace function public.is_advertiser_advertisement(advertisement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.advertisements
    where id = advertisement_id
      and advertiser_id = auth.uid()
  );
$$;

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
for each row execute function public.handle_updated_at();
create trigger business_profiles_updated_at before update on public.business_profiles
for each row execute function public.handle_updated_at();
create trigger advertisements_updated_at before update on public.advertisements
for each row execute function public.handle_updated_at();
create trigger promotions_updated_at before update on public.promotions
for each row execute function public.handle_updated_at();
create trigger payments_updated_at before update on public.payments
for each row execute function public.handle_updated_at();
create trigger subscriptions_updated_at before update on public.subscriptions
for each row execute function public.handle_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    new.email
  )
  on conflict (id) do update set
    full_name = coalesce(profiles.full_name, excluded.full_name),
    email = excluded.email,
    updated_at = timezone('utc', now());
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.protect_advertisement_updates()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;

  if new.advertiser_id <> old.advertiser_id
    or new.business_id is distinct from old.business_id
    or new.category_id is distinct from old.category_id
  then
    raise exception 'Only platform administration may transfer or reassign advertisements';
  end if;

  if new.is_featured is distinct from old.is_featured then
    raise exception 'Advertisers cannot change featured placement';
  end if;

  if new.status not in ('draft', 'pending_review', 'rejected') then
    raise exception 'Advertisers cannot set advertisement approval status';
  end if;

  if old.status = 'approved' then
    new.status := 'pending_review';
  elsif new.status = 'approved' then
    raise exception 'Advertisers cannot approve advertisements';
  end if;

  return new;
end;
$$;

create trigger protect_advertisement_updates
  before update on public.advertisements
  for each row execute function public.protect_advertisement_updates();

create or replace function public.admin_moderate_advertisement(
  p_advertisement_id uuid,
  p_next_status public.advertisement_status,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_previous public.advertisement_status;
begin
  if not public.is_admin() then
    raise exception 'Only administrators may moderate advertisements';
  end if;

  if p_next_status not in ('approved', 'rejected', 'suspended') then
    raise exception 'Unsupported moderation status';
  end if;

  select status into v_previous
  from public.advertisements
  where id = p_advertisement_id
  for update;

  if v_previous is null then
    raise exception 'Advertisement not found';
  end if;

  update public.advertisements
  set
    status = p_next_status,
    published_at = case
      when p_next_status = 'approved' then coalesce(published_at, timezone('utc', now()))
      else published_at
    end
  where id = p_advertisement_id;

  insert into public.ad_approvals (
    advertisement_id,
    admin_id,
    previous_status,
    next_status,
    reason
  ) values (
    p_advertisement_id,
    auth.uid(),
    v_previous,
    p_next_status,
    nullif(trim(coalesce(p_reason, '')), '')
  );

  insert into public.admin_activity_logs (
    admin_id,
    action,
    target_type,
    target_id,
    metadata
  ) values (
    auth.uid(),
    'advertisement_moderated',
    'advertisement',
    p_advertisement_id,
    jsonb_build_object('previous_status', v_previous, 'next_status', p_next_status)
  );
end;
$$;

revoke all on function public.admin_moderate_advertisement(uuid, public.advertisement_status, text) from public;
grant execute on function public.admin_moderate_advertisement(uuid, public.advertisement_status, text) to authenticated;

create or replace view public.public_advertisement_metrics
with (security_invoker = false) as
select
  ad.id as advertisement_id,
  coalesce(lk.like_count, 0)::bigint as like_count,
  coalesce(vw.view_count, 0)::bigint as view_count,
  coalesce(ck.click_count, 0)::bigint as click_count
from public.advertisements ad
left join (
  select advertisement_id, count(*)::bigint as like_count
  from public.ad_likes
  group by advertisement_id
) lk on lk.advertisement_id = ad.id
left join (
  select advertisement_id, count(*)::bigint as view_count
  from public.ad_views
  group by advertisement_id
) vw on vw.advertisement_id = ad.id
left join (
  select advertisement_id, count(*)::bigint as click_count
  from public.ad_clicks
  group by advertisement_id
) ck on ck.advertisement_id = ad.id
where ad.status = 'approved' and ad.published_at is not null;

create or replace view public.public_advertisements
with (security_invoker = false) as
select
  ad.id,
  ad.slug,
  ad.title,
  ad.description,
  ad.advertisement_type,
  ad.is_featured,
  ad.destination_url,
  ad.created_at,
  ad.published_at,
  bp.business_name,
  bp.business_logo,
  bp.website_url,
  bp.whatsapp_number,
  c.id as category_id,
  c.name as category_name,
  c.slug as category_slug,
  media.media_url,
  media.thumbnail_url,
  media.platform,
  metrics.like_count,
  metrics.view_count,
  metrics.click_count
from public.advertisements ad
left join public.business_profiles bp on bp.id = ad.business_id
left join public.categories c on c.id = ad.category_id
left join lateral (
  select am.media_url, am.thumbnail_url, am.platform
  from public.ad_media am
  where am.advertisement_id = ad.id
  order by am.created_at
  limit 1
) media on true
left join public.public_advertisement_metrics metrics on metrics.advertisement_id = ad.id
where ad.status = 'approved'
  and ad.published_at is not null;

create or replace function public.search_public_advertisements(
  p_category_slug text default null,
  p_media_type text default null,
  p_query text default null,
  p_sort text default 'latest',
  p_featured boolean default null,
  p_offset integer default 0,
  p_limit integer default 12
)
returns setof public.public_advertisements
language sql
stable
security definer
set search_path = public
as $$
  select pa.*
  from public.public_advertisements pa
  where (p_category_slug is null or pa.category_slug = p_category_slug)
    and (
      p_media_type is null
      or (p_media_type = 'image' and pa.advertisement_type = 'image')
      or (p_media_type = 'video' and pa.advertisement_type in ('youtube', 'instagram', 'facebook'))
    )
    and (p_featured is null or pa.is_featured = p_featured)
    and (
      p_query is null
      or char_length(trim(p_query)) = 0
      or pa.title ilike '%' || replace(replace(replace(replace(trim(p_query), '%', '\\%'), '_', '\\_'), ',', ' '), '.', ' ') || '%'
      or coalesce(pa.description, '') ilike '%' || replace(replace(replace(replace(trim(p_query), '%', '\\%'), '_', '\\_'), ',', ' '), '.', ' ') || '%'
    )
  order by
    case when p_sort = 'trending' then
      pa.like_count * 4 + pa.click_count * 3 + pa.view_count * 0.1
    end desc nulls last,
    case when p_sort = 'most_viewed' then pa.view_count end desc nulls last,
    case when p_sort = 'most_liked' then pa.like_count end desc nulls last,
    pa.published_at desc,
    pa.id
  offset greatest(p_offset, 0)
  limit least(greatest(p_limit, 1), 48);
$$;

create or replace function public.count_public_advertisements(
  p_category_slug text default null,
  p_media_type text default null,
  p_query text default null,
  p_featured boolean default null
)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::integer
  from public.public_advertisements pa
  where (p_category_slug is null or pa.category_slug = p_category_slug)
    and (
      p_media_type is null
      or (p_media_type = 'image' and pa.advertisement_type = 'image')
      or (p_media_type = 'video' and pa.advertisement_type in ('youtube', 'instagram', 'facebook'))
    )
    and (p_featured is null or pa.is_featured = p_featured)
    and (
      p_query is null
      or char_length(trim(p_query)) = 0
      or pa.title ilike '%' || replace(replace(replace(replace(trim(p_query), '%', '\\%'), '_', '\\_'), ',', ' '), '.', ' ') || '%'
      or coalesce(pa.description, '') ilike '%' || replace(replace(replace(replace(trim(p_query), '%', '\\%'), '_', '\\_'), ',', ' '), '.', ' ') || '%'
    );
$$;

revoke all on function public.search_public_advertisements(text,text,text,text,boolean,integer,integer) from public;
revoke all on function public.count_public_advertisements(text,text,text,boolean) from public;
grant execute on function public.search_public_advertisements(text,text,text,text,boolean,integer,integer) to anon, authenticated;
grant execute on function public.count_public_advertisements(text,text,text,boolean) to anon, authenticated;
grant select on public.public_advertisements to anon, authenticated;
grant select on public.public_advertisement_metrics to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.admin_roles enable row level security;
alter table public.business_profiles enable row level security;
alter table public.categories enable row level security;
alter table public.advertisements enable row level security;
alter table public.ad_media enable row level security;
alter table public.ad_likes enable row level security;
alter table public.ad_views enable row level security;
alter table public.ad_clicks enable row level security;
alter table public.ad_comments enable row level security;
alter table public.saved_ads enable row level security;
alter table public.reports enable row level security;
alter table public.promotions enable row level security;
alter table public.payments enable row level security;
alter table public.notifications enable row level security;
alter table public.ad_approvals enable row level security;
alter table public.admin_activity_logs enable row level security;
alter table public.subscriptions enable row level security;

create policy profiles_select_own_or_admin
  on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy profiles_insert_own
  on public.profiles for insert
  with check (id = auth.uid());
create policy profiles_update_own
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

create policy admin_roles_no_client_access
  on public.admin_roles for all
  using (false)
  with check (false);

create policy business_profiles_public_select
  on public.business_profiles for select
  using (
    public.is_admin()
    or user_id = auth.uid()
    or exists (
      select 1
      from public.advertisements ad
      where ad.business_id = business_profiles.id
        and ad.status = 'approved'
        and ad.published_at is not null
    )
  );
create policy business_profiles_owner_insert
  on public.business_profiles for insert
  with check (user_id = auth.uid());
create policy business_profiles_owner_update
  on public.business_profiles for update
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());
create policy business_profiles_owner_delete
  on public.business_profiles for delete
  using (user_id = auth.uid() or public.is_admin());

create policy categories_public_select
  on public.categories for select
  using (is_active or public.is_admin());
create policy categories_admin_insert
  on public.categories for insert
  with check (public.is_admin());
create policy categories_admin_update
  on public.categories for update
  using (public.is_admin())
  with check (public.is_admin());
create policy categories_admin_delete
  on public.categories for delete
  using (public.is_admin());

create policy advertisements_public_select
  on public.advertisements for select
  using (
    (status = 'approved' and published_at is not null)
    or advertiser_id = auth.uid()
    or public.is_admin()
  );
create policy advertisements_advertiser_insert
  on public.advertisements for insert
  with check (
    advertiser_id = auth.uid()
    and status in ('draft', 'pending_review')
  );
create policy advertisements_advertiser_update
  on public.advertisements for update
  using (advertiser_id = auth.uid() or public.is_admin())
  with check (
    advertiser_id = auth.uid()
    and status in ('draft', 'pending_review', 'rejected')
  );
create policy advertisements_admin_update
  on public.advertisements for update
  using (public.is_admin())
  with check (public.is_admin());
create policy advertisements_advertiser_delete
  on public.advertisements for delete
  using (advertiser_id = auth.uid() or public.is_admin());

create policy ad_media_public_select
  on public.ad_media for select
  using (
    exists (
      select 1
      from public.advertisements ad
      where ad.id = ad_media.advertisement_id
        and (
          (ad.status = 'approved' and ad.published_at is not null)
          or ad.advertiser_id = auth.uid()
          or public.is_admin()
        )
    )
  );
create policy ad_media_owner_write
  on public.ad_media for all
  using (public.is_advertiser_advertisement(advertisement_id) or public.is_admin())
  with check (public.is_advertiser_advertisement(advertisement_id) or public.is_admin());

create policy ad_likes_owner_select
  on public.ad_likes for select
  using (
    public.is_admin()
    or exists (
      select 1
      from public.advertisements ad
      where ad.id = ad_likes.advertisement_id
        and ad.advertiser_id = auth.uid()
    )
  );
create policy ad_likes_advertiser_delete
  on public.ad_likes for delete
  using (public.is_admin());

create policy ad_likes_no_direct_insert
  on public.ad_likes for insert
  with check (false);

create policy ad_views_no_direct_read_or_write
  on public.ad_views for all
  using (public.is_admin())
  with check (public.is_admin());
create policy ad_clicks_no_direct_read_or_write
  on public.ad_clicks for all
  using (public.is_admin())
  with check (public.is_admin());

create policy ad_comments_public_select
  on public.ad_comments for select
  using (
    (moderation_status = 'approved')
    or visitor_id = auth.uid()
    or public.is_admin()
  );
create policy ad_comments_public_insert
  on public.ad_comments for insert
  with check (moderation_status = 'pending');
create policy ad_comments_admin_moderate
  on public.ad_comments for update
  using (public.is_admin())
  with check (public.is_admin());

create policy saved_ads_owner_all
  on public.saved_ads for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy reports_public_insert
  on public.reports for insert
  with check (status = 'open');
create policy reports_reporter_select
  on public.reports for select
  using (reporter_id = auth.uid() or public.is_admin());
create policy reports_admin_update
  on public.reports for update
  using (public.is_admin())
  with check (public.is_admin());

create policy promotions_owner_select
  on public.promotions for select
  using (advertiser_id = auth.uid() or public.is_admin());
create policy promotions_no_frontend_write
  on public.promotions for all
  using (public.is_admin())
  with check (public.is_admin());

create policy payments_owner_select
  on public.payments for select
  using (advertiser_id = auth.uid() or public.is_admin());
create policy payments_no_frontend_write
  on public.payments for all
  using (public.is_admin())
  with check (public.is_admin());

create policy notifications_owner_all
  on public.notifications for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy ad_approvals_admin
  on public.ad_approvals for all
  using (public.is_admin())
  with check (public.is_admin());
create policy admin_activity_admin
  on public.admin_activity_logs for all
  using (public.is_admin())
  with check (public.is_admin());

create policy subscriptions_owner_select
  on public.subscriptions for select
  using (advertiser_id = auth.uid() or public.is_admin());
create policy subscriptions_no_frontend_write
  on public.subscriptions for all
  using (public.is_admin())
  with check (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'advertisement-media',
  'advertisement-media',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
) on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy advertisement_media_owner_read
  on storage.objects for select
  using (
    bucket_id = 'advertisement-media'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );
create policy advertisement_media_owner_insert
  on storage.objects for insert
  with check (
    bucket_id = 'advertisement-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy advertisement_media_owner_update
  on storage.objects for update
  using (
    bucket_id = 'advertisement-media'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  )
  with check (
    bucket_id = 'advertisement-media'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );
create policy advertisement_media_owner_delete
  on storage.objects for delete
  using (
    bucket_id = 'advertisement-media'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );
