update storage.buckets
set public = true
where id = 'advertisement-media';

drop policy if exists advertisement_media_public_read on storage.objects;
create policy advertisement_media_public_read
  on storage.objects for select
  using (
    bucket_id = 'advertisement-media'
  );

create unique index if not exists ad_media_one_primary_per_ad
  on public.ad_media (advertisement_id);

create or replace function public.create_or_update_advertisement(
  p_advertisement_id uuid default null,
  p_business_id uuid default null,
  p_category_id uuid default null,
  p_title text default null,
  p_description text default null,
  p_advertisement_type public.advertisement_type default 'image',
  p_destination_url text default null,
  p_media_url text default null,
  p_thumbnail_url text default null,
  p_platform text default null,
  p_submit boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_id uuid;
  v_status public.advertisement_status;
  v_slug text;
  v_base_slug text;
  v_counter integer := 0;
  v_business_owner uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication is required';
  end if;
  if char_length(trim(coalesce(p_title, ''))) not between 1 and 180 then
    raise exception 'Title must contain 1 to 180 characters';
  end if;
  if char_length(coalesce(p_description, '')) > 5000 then
    raise exception 'Description is too long';
  end if;
  if p_destination_url is not null and p_destination_url !~* '^https://' then
    raise exception 'Destination URL must use HTTPS';
  end if;

  if p_business_id is not null then
    select user_id into v_business_owner
    from public.business_profiles
    where id = p_business_id;
    if v_business_owner is distinct from v_user_id then
      raise exception 'Business profile does not belong to this advertiser';
    end if;
  end if;

  v_status := case when p_submit then 'pending_review'::public.advertisement_status
                   else 'draft'::public.advertisement_status end;

  if p_advertisement_id is null then
    v_base_slug := lower(regexp_replace(trim(p_title), '[^a-zA-Z0-9]+', '-', 'g'));
    v_base_slug := trim(both '-' from v_base_slug);
    if char_length(v_base_slug) = 0 then
      v_base_slug := 'advertisement';
    end if;
    v_slug := v_base_slug;
    while exists (select 1 from public.advertisements where slug = v_slug) loop
      v_counter := v_counter + 1;
      v_slug := v_base_slug || '-' || v_counter;
    end loop;

    insert into public.advertisements (
      advertiser_id, business_id, category_id, title, slug, description,
      advertisement_type, status, destination_url
    ) values (
      v_user_id, p_business_id, p_category_id, trim(p_title), v_slug,
      nullif(trim(coalesce(p_description, '')), ''),
      p_advertisement_type, v_status, nullif(trim(coalesce(p_destination_url, '')), '')
    ) returning id into v_id;
  else
    select id into v_id
    from public.advertisements
    where id = p_advertisement_id
      and advertiser_id = v_user_id
    for update;
    if v_id is null then
      raise exception 'Advertisement not found';
    end if;

    update public.advertisements
    set
      business_id = p_business_id,
      category_id = p_category_id,
      title = trim(p_title),
      description = nullif(trim(coalesce(p_description, '')), ''),
      advertisement_type = p_advertisement_type,
      destination_url = nullif(trim(coalesce(p_destination_url, '')), ''),
      status = v_status
    where id = v_id;
  end if;

  delete from public.ad_media where advertisement_id = v_id;
  if p_media_url is not null or p_thumbnail_url is not null then
    insert into public.ad_media (
      advertisement_id,
      media_url,
      thumbnail_url,
      platform,
      media_type
    ) values (
      v_id,
      coalesce(p_media_url, p_thumbnail_url),
      p_thumbnail_url,
      p_platform,
      case
        when p_advertisement_type = 'image' then 'image'::public.media_type
        else 'thumbnail'::public.media_type
      end
    );
  end if;

  return v_id;
end;
$$;

revoke all on function public.create_or_update_advertisement(
  uuid, uuid, uuid, text, text, public.advertisement_type,
  text, text, text, text, boolean
) from public;
grant execute on function public.create_or_update_advertisement(
  uuid, uuid, uuid, text, text, public.advertisement_type,
  text, text, text, text, boolean
) to authenticated;

create or replace function public.duplicate_advertisement(p_advertisement_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_original public.advertisements%rowtype;
  v_media public.ad_media%rowtype;
  v_new_id uuid;
  v_slug text;
  v_counter integer := 0;
begin
  if v_user_id is null then raise exception 'Authentication is required'; end if;

  select * into v_original
  from public.advertisements
  where id = p_advertisement_id
    and advertiser_id = v_user_id;
  if v_original.id is null then raise exception 'Advertisement not found'; end if;

  v_slug := v_original.slug || '-copy';
  while exists (select 1 from public.advertisements where slug = v_slug) loop
    v_counter := v_counter + 1;
    v_slug := v_original.slug || '-copy-' || v_counter;
  end loop;

  insert into public.advertisements (
    advertiser_id, business_id, category_id, title, slug, description,
    advertisement_type, status, destination_url
  ) values (
    v_user_id, v_original.business_id, v_original.category_id,
    left(v_original.title, 170) || ' (Copy)', v_slug, v_original.description,
    v_original.advertisement_type, 'draft', v_original.destination_url
  ) returning id into v_new_id;

  select * into v_media
  from public.ad_media
  where advertisement_id = v_original.id
  limit 1;
  if v_media.id is not null then
    insert into public.ad_media (
      advertisement_id, media_url, thumbnail_url, platform, media_type
    ) values (
      v_new_id, v_media.media_url, v_media.thumbnail_url,
      v_media.platform, v_media.media_type
    );
  end if;

  return v_new_id;
end;
$$;

revoke all on function public.duplicate_advertisement(uuid) from public;
grant execute on function public.duplicate_advertisement(uuid) to authenticated;
