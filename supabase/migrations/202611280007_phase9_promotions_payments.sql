create table if not exists public.promotion_packages (
  id uuid primary key default gen_random_uuid(),
  key text not null,
  name text not null,
  duration_days integer not null,
  price_paise bigint not null,
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint promotion_package_key_unique unique (key),
  constraint promotion_package_duration_nonnegative check (duration_days >= 0),
  constraint promotion_package_price_positive check (price_paise >= 0),
  constraint promotion_package_key_format
    check (key ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

create index if not exists promotions_advertisement_status_idx
  on public.promotions (advertisement_id, status, end_date desc);
create index if not exists promotions_advertiser_status_idx
  on public.promotions (advertiser_id, status, end_date desc);
create index if not exists payments_promotion_idx
  on public.payments (promotion_id);
create index if not exists payments_provider_payment_idx
  on public.payments (provider, provider_payment_id);

insert into public.promotion_packages (
  key, name, duration_days, price_paise, display_order
) values
  ('free', 'Free', 0, 0, 10),
  ('starter', 'Starter', 7, 49900, 20),
  ('growth', 'Growth', 15, 89900, 30),
  ('premium', 'Premium', 30, 149900, 40)
on conflict (key) do update set
  name = excluded.name,
  duration_days = excluded.duration_days,
  price_paise = excluded.price_paise,
  display_order = excluded.display_order;

alter table public.promotion_packages enable row level security;

create policy promotion_packages_public_select
  on public.promotion_packages for select
  using (is_active or public.is_admin());

create policy promotion_packages_admin_insert
  on public.promotion_packages for insert
  with check (public.is_admin());

create policy promotion_packages_admin_update
  on public.promotion_packages for update
  using (public.is_admin())
  with check (public.is_admin());

create policy promotion_packages_admin_delete
  on public.promotion_packages for delete
  using (public.is_admin());

create trigger promotion_packages_updated_at
  before update on public.promotion_packages
  for each row execute function public.handle_updated_at();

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
  metrics.click_count,
  coalesce(active_promotion.id is not null, false) as is_sponsored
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
left join lateral (
  select pr.id
  from public.promotions pr
  where pr.advertisement_id = ad.id
    and pr.status = 'active'
    and pr.start_date <= timezone('utc', now())
    and pr.end_date > timezone('utc', now())
  order by pr.end_date desc
  limit 1
) active_promotion on true
where ad.status = 'approved'
  and ad.published_at is not null;

grant select on public.public_advertisements to anon, authenticated;

create or replace function public.create_promotion_payment(
  p_advertisement_id uuid,
  p_package_key text,
  p_provider_payment_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_ad public.advertisements%rowtype;
  v_package public.promotion_packages%rowtype;
  v_promotion public.promotions%rowtype;
  v_payment public.payments%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication is required';
  end if;
  if p_package_key = 'free' then
    raise exception 'Free listings do not require promotion payment';
  end if;

  select * into v_ad
  from public.advertisements
  where id = p_advertisement_id
    and advertiser_id = v_user_id
  for update;
  if v_ad.id is null then
    raise exception 'Advertisement not found';
  end if;
  if v_ad.status <> 'approved' or v_ad.published_at is null then
    raise exception 'Only approved advertisements can be promoted';
  end if;

  select * into v_package
  from public.promotion_packages
  where key = p_package_key
    and is_active
    and price_paise > 0;
  if v_package.id is null then
    raise exception 'Promotion package not found';
  end if;

  insert into public.promotions (
    advertisement_id,
    advertiser_id,
    promotion_type,
    amount,
    status
  ) values (
    p_advertisement_id,
    v_user_id,
    p_package_key::public.promotion_type,
    v_package.price_paise,
    'scheduled'
  ) returning * into v_promotion;

  insert into public.payments (
    advertiser_id,
    promotion_id,
    provider,
    provider_payment_id,
    amount,
    currency,
    status
  ) values (
    v_user_id,
    v_promotion.id,
    'razorpay',
    p_provider_payment_id,
    v_package.price_paise,
    'INR',
    'created'
  ) returning * into v_payment;

  return jsonb_build_object(
    'promotion_id', v_promotion.id,
    'payment_id', v_payment.id,
    'amount_paise', v_package.price_paise,
    'duration_days', v_package.duration_days,
    'currency', 'INR'
  );
end;
$$;

revoke all on function public.create_promotion_payment(uuid, text, text) from public;
grant execute on function public.create_promotion_payment(uuid, text, text) to authenticated;

create or replace function public.activate_verified_promotion(
  p_payment_id uuid,
  p_provider_payment_id text,
  p_provider_status text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment public.payments%rowtype;
  v_promotion public.promotions%rowtype;
  v_package public.promotion_packages%rowtype;
  v_end timestamptz;
begin
  select * into v_payment
  from public.payments
  where id = p_payment_id
  for update;
  if v_payment.id is null then
    raise exception 'Payment not found';
  end if;

  if p_provider_status in ('captured', 'successful', 'active') then
    if v_payment.status = 'successful' then
      select * into v_promotion
      from public.promotions
      where id = v_payment.promotion_id;
      return jsonb_build_object(
        'activated', true,
        'already_processed', true,
        'promotion_id', v_promotion.id
      );
    end if;

    select * into v_promotion
    from public.promotions
    where id = v_payment.promotion_id
    for update;
    select * into v_package
    from public.promotion_packages
    where key = v_promotion.promotion_type::text;
    v_end := timezone('utc', now()) + (v_package.duration_days || ' days')::interval;

    update public.payments
    set
      status = 'successful',
      provider_payment_id = coalesce(p_provider_payment_id, provider_payment_id),
      updated_at = timezone('utc', now())
    where id = p_payment_id;

    update public.promotions
    set
      status = 'active',
      start_date = timezone('utc', now()),
      end_date = v_end,
      updated_at = timezone('utc', now())
    where id = v_promotion.id;

    update public.advertisements
    set is_featured = true
    where id = v_promotion.advertisement_id;

    return jsonb_build_object(
      'activated', true,
      'already_processed', false,
      'promotion_id', v_promotion.id,
      'ends_at', v_end
    );
  elsif p_provider_status in ('failed', 'cancelled') then
    update public.payments
    set status = p_provider_status::public.payment_status,
        provider_payment_id = coalesce(p_provider_payment_id, provider_payment_id),
        updated_at = timezone('utc', now())
    where id = p_payment_id;
    update public.promotions
    set status = 'cancelled',
        updated_at = timezone('utc', now())
    where id = v_payment.promotion_id;
  elsif p_provider_status = 'refunded' then
    update public.payments
    set status = 'refunded',
        provider_payment_id = coalesce(p_provider_payment_id, provider_payment_id),
        updated_at = timezone('utc', now())
    where id = p_payment_id;
    update public.promotions
    set status = 'refunded',
        end_date = timezone('utc', now()),
        updated_at = timezone('utc', now())
    where id = v_payment.promotion_id;
    update public.advertisements ad
    set is_featured = false
    from public.promotions refunded_promotion
    where ad.id = refunded_promotion.advertisement_id
      and refunded_promotion.id = v_payment.promotion_id
      and not exists (
        select 1
        from public.promotions other
        where other.advertisement_id = ad.id
          and other.status = 'active'
          and other.end_date > timezone('utc', now())
      );
  end if;

  return jsonb_build_object('activated', false);
end;
$$;

revoke all on function public.activate_verified_promotion(uuid, text, text) from public;
grant execute on function public.activate_verified_promotion(uuid, text, text) to service_role;

create or replace function public.expire_promotions()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  update public.promotions
  set status = 'expired',
      updated_at = timezone('utc', now())
  where status = 'active'
    and end_date <= timezone('utc', now());
  get diagnostics v_count = row_count;

  update public.advertisements ad
  set is_featured = false
  where ad.is_featured
    and not exists (
      select 1
      from public.promotions pr
      where pr.advertisement_id = ad.id
        and pr.status = 'active'
        and pr.start_date <= timezone('utc', now())
        and pr.end_date > timezone('utc', now())
    );
  return v_count;
end;
$$;

revoke all on function public.expire_promotions() from public;
grant execute on function public.expire_promotions() to service_role;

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
    pa.is_sponsored desc,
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
