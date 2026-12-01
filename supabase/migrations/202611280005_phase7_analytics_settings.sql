insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'advertiser-logos',
  'advertiser-logos',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
) on conflict (id) do update set
  public = true,
  file_size_limit = 2097152,
  allowed_mime_types = excluded.allowed_mime_types;

create policy advertiser_logo_owner_read
  on storage.objects for select
  using (
    bucket_id = 'advertiser-logos'
  );
create policy advertiser_logo_owner_insert
  on storage.objects for insert
  with check (
    bucket_id = 'advertiser-logos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy advertiser_logo_owner_update
  on storage.objects for update
  using (
    bucket_id = 'advertiser-logos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'advertiser-logos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy advertiser_logo_owner_delete
  on storage.objects for delete
  using (
    bucket_id = 'advertiser-logos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create or replace function public.get_advertiser_dashboard()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_result jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication is required';
  end if;

  select jsonb_build_object(
    'total_advertisements',
      (select count(*) from public.advertisements where advertiser_id = v_user_id),
    'approved_advertisements',
      (select count(*) from public.advertisements where advertiser_id = v_user_id and status = 'approved'),
    'pending_advertisements',
      (select count(*) from public.advertisements where advertiser_id = v_user_id and status = 'pending_review'),
    'rejected_advertisements',
      (select count(*) from public.advertisements where advertiser_id = v_user_id and status = 'rejected'),
    'total_views',
      (select count(*) from public.ad_views vw
       join public.advertisements ad on ad.id = vw.advertisement_id
       where ad.advertiser_id = v_user_id),
    'unique_visitors',
      (select count(distinct vw.anonymous_visitor_id)
       from public.ad_views vw
       join public.advertisements ad on ad.id = vw.advertisement_id
       where ad.advertiser_id = v_user_id
         and vw.anonymous_visitor_id is not null),
    'total_likes',
      (select count(*) from public.ad_likes lk
       join public.advertisements ad on ad.id = lk.advertisement_id
       where ad.advertiser_id = v_user_id),
    'total_clicks',
      (select count(*) from public.ad_clicks ck
       join public.advertisements ad on ad.id = ck.advertisement_id
       where ad.advertiser_id = v_user_id)
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.get_advertiser_dashboard() from public;
grant execute on function public.get_advertiser_dashboard() to authenticated;

create or replace function public.get_advertiser_daily_metrics(p_days integer default 30)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with bounded as (
    select greatest(1, least(coalesce(p_days, 30), 365))::integer as days
  ),
  series as (
    select (timezone('utc', now())::date - (bounded.days - 1 - series_offset.day_index)::integer)
             as day
    from bounded
    cross join lateral generate_series(0, bounded.days - 1) as series_offset(day_index)
  ),
  ad_ids as (
    select ad.id
    from public.advertisements ad
    where ad.advertiser_id = auth.uid()
  ),
  metrics as (
    select
      series.day,
      (select count(*) from public.ad_views vw
       join ad_ids ai on ai.id = vw.advertisement_id
       where vw.created_at::date = series.day)::integer as views,
      (select count(*) from public.ad_likes lk
       join ad_ids ai on ai.id = lk.advertisement_id
       where lk.created_at::date = series.day)::integer as likes,
      (select count(*) from public.ad_clicks ck
       join ad_ids ai on ai.id = ck.advertisement_id
       where ck.created_at::date = series.day)::integer as clicks
    from series
  )
  select coalesce(
    jsonb_agg(jsonb_build_object(
      'date', to_char(day, 'YYYY-MM-DD'),
      'views', views,
      'likes', likes,
      'clicks', clicks
    ) order by day),
    '[]'::jsonb
  )
  from metrics;
$$;

revoke all on function public.get_advertiser_daily_metrics(integer) from public;
grant execute on function public.get_advertiser_daily_metrics(integer) to authenticated;

create or replace function public.get_advertiser_advertisement_metrics()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', ad.id,
        'title', ad.title,
        'status', ad.status,
        'views', (select count(*) from public.ad_views vw where vw.advertisement_id = ad.id),
        'likes', (select count(*) from public.ad_likes lk where lk.advertisement_id = ad.id),
        'clicks', (select count(*) from public.ad_clicks ck where ck.advertisement_id = ad.id)
      )
      order by (
        (select count(*) from public.ad_views vw where vw.advertisement_id = ad.id)
        + (select count(*) from public.ad_likes lk where lk.advertisement_id = ad.id) * 4
        + (select count(*) from public.ad_clicks ck where ck.advertisement_id = ad.id) * 3
      ) desc
    ),
    '[]'::jsonb
  )
  from public.advertisements ad
  where ad.advertiser_id = auth.uid();
$$;

revoke all on function public.get_advertiser_advertisement_metrics() from public;
grant execute on function public.get_advertiser_advertisement_metrics() to authenticated;

create or replace function public.update_advertiser_settings(
  p_full_name text,
  p_avatar_url text default null,
  p_business_name text default null,
  p_business_logo text default null,
  p_description text default null,
  p_website_url text default null,
  p_whatsapp_number text default null,
  p_contact_email text default null,
  p_location text default null,
  p_category_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication is required';
  end if;
  if char_length(trim(coalesce(p_full_name, ''))) not between 1 and 120 then
    raise exception 'Full name must contain 1 to 120 characters';
  end if;
  if p_avatar_url is not null and p_avatar_url !~* '^https://' then
    raise exception 'Avatar URL must use HTTPS';
  end if;
  if p_business_logo is not null and p_business_logo !~* '^https://' then
    raise exception 'Business logo URL must use HTTPS';
  end if;
  if p_website_url is not null and p_website_url !~* '^https://' then
    raise exception 'Website URL must use HTTPS';
  end if;
  if p_contact_email is not null and p_contact_email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Invalid contact email';
  end if;

  update public.profiles
  set
    full_name = trim(p_full_name),
    avatar_url = nullif(trim(coalesce(p_avatar_url, '')), ''),
    updated_at = timezone('utc', now())
  where id = v_user_id;

  if p_business_name is not null then
    if char_length(trim(p_business_name)) not between 1 and 160 then
      raise exception 'Business name must contain 1 to 160 characters';
    end if;
    insert into public.business_profiles (
      user_id, business_name, business_logo, description,
      website_url, whatsapp_number, contact_email, location, category_id
    ) values (
      v_user_id, trim(p_business_name),
      nullif(trim(coalesce(p_business_logo, '')), ''),
      nullif(trim(coalesce(p_description, '')), ''),
      nullif(trim(coalesce(p_website_url, '')), ''),
      nullif(trim(coalesce(p_whatsapp_number, '')), ''),
      nullif(trim(coalesce(p_contact_email, '')), ''),
      nullif(trim(coalesce(p_location, '')), ''),
      p_category_id
    )
    on conflict (user_id) do update set
      business_name = excluded.business_name,
      business_logo = excluded.business_logo,
      description = excluded.description,
      website_url = excluded.website_url,
      whatsapp_number = excluded.whatsapp_number,
      contact_email = excluded.contact_email,
      location = excluded.location,
      category_id = excluded.category_id,
      updated_at = timezone('utc', now());
  end if;
end;
$$;

revoke all on function public.update_advertiser_settings(text, text, text, text, text, text, text, text, text, uuid) from public;
grant execute on function public.update_advertiser_settings(text, text, text, text, text, text, text, text, text, uuid) to authenticated;
