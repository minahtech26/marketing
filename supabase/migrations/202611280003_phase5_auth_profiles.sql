alter table public.business_profiles
  add column if not exists category_id uuid references public.categories(id) on delete set null;

alter table public.business_profiles
  add constraint business_profiles_one_profile_per_user unique (user_id);

create index if not exists business_profiles_category_idx
  on public.business_profiles (category_id);

create or replace function public.upsert_advertiser_profile(
  p_full_name text,
  p_account_type public.account_type,
  p_business_name text,
  p_business_description text default null,
  p_website_url text default null,
  p_whatsapp_number text default null,
  p_contact_email text default null,
  p_location text default null,
  p_category_id uuid default null,
  p_business_logo text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_business_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication is required';
  end if;
  if p_account_type not in ('individual', 'business') then
    raise exception 'Invalid account type';
  end if;
  if char_length(trim(coalesce(p_full_name, ''))) not between 1 and 120 then
    raise exception 'Full name must contain 1 to 120 characters';
  end if;

  update public.profiles
  set
    full_name = trim(p_full_name),
    account_type = p_account_type,
    updated_at = timezone('utc', now())
  where id = v_user_id;

  if p_account_type = 'business' then
    if char_length(trim(coalesce(p_business_name, ''))) not between 1 and 160 then
      raise exception 'Business name must contain 1 to 160 characters';
    end if;
    if p_website_url is not null and p_website_url !~* '^https://' then
      raise exception 'Website URL must use HTTPS';
    end if;
    if p_business_logo is not null and p_business_logo !~* '^https://' then
      raise exception 'Business logo URL must use HTTPS';
    end if;
    if p_contact_email is not null and p_contact_email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
      raise exception 'Invalid contact email';
    end if;

    insert into public.business_profiles (
      user_id,
      business_name,
      business_logo,
      description,
      website_url,
      whatsapp_number,
      contact_email,
      location,
      category_id
    ) values (
      v_user_id,
      trim(p_business_name),
      nullif(trim(coalesce(p_business_logo, '')), ''),
      nullif(trim(coalesce(p_business_description, '')), ''),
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
      updated_at = timezone('utc', now())
    returning id into v_business_id;
  else
    delete from public.business_profiles
    where user_id = v_user_id;
  end if;

  return v_business_id;
end;
$$;

revoke all on function public.upsert_advertiser_profile(text, public.account_type, text, text, text, text, text, text, uuid, text) from public;
grant execute on function public.upsert_advertiser_profile(text, public.account_type, text, text, text, text, text, text, uuid, text) to authenticated;
