create policy profiles_admin_update
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.get_admin_dashboard()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'total_users', (select count(*) from public.profiles),
    'total_advertisers', (
      select count(*) from public.profiles
      where account_type in ('individual', 'business')
    ),
    'total_advertisements', (select count(*) from public.advertisements),
    'pending_advertisements', (
      select count(*) from public.advertisements where status = 'pending_review'
    ),
    'approved_advertisements', (
      select count(*) from public.advertisements where status = 'approved'
    ),
    'rejected_advertisements', (
      select count(*) from public.advertisements where status = 'rejected'
    ),
    'reported_advertisements', (
      select count(distinct advertisement_id) from public.reports
      where status in ('open', 'investigating')
    ),
    'open_reports', (
      select count(*) from public.reports where status in ('open', 'investigating')
    ),
    'total_likes', (select count(*) from public.ad_likes),
    'total_views', (select count(*) from public.ad_views)
  );
$$;

revoke all on function public.get_admin_dashboard() from public;
grant execute on function public.get_admin_dashboard() to authenticated;

create or replace function public.admin_upsert_category(
  p_category_id uuid default null,
  p_name text default null,
  p_slug text default null,
  p_description text default null,
  p_icon text default null,
  p_is_active boolean default true,
  p_display_order integer default 0
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_slug text;
begin
  if not public.is_admin() then
    raise exception 'Only administrators may manage categories';
  end if;
  if char_length(trim(coalesce(p_name, ''))) not between 1 and 80 then
    raise exception 'Category name must contain 1 to 80 characters';
  end if;

  v_slug := trim(coalesce(p_slug, ''));
  if v_slug = '' then
    v_slug := lower(regexp_replace(trim(p_name), '[^a-zA-Z0-9]+', '-', 'g'));
  end if;
  v_slug := trim(both '-' from v_slug);
  if v_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'Category slug is invalid';
  end if;

  if p_category_id is null then
    insert into public.categories (
      name, slug, description, icon, is_active, display_order
    ) values (
      trim(p_name), v_slug, nullif(trim(coalesce(p_description, '')), ''),
      nullif(trim(coalesce(p_icon, '')), ''), p_is_active,
      greatest(p_display_order, 0)
    ) returning id into v_id;
  else
    update public.categories
    set
      name = trim(p_name),
      slug = v_slug,
      description = nullif(trim(coalesce(p_description, '')), ''),
      icon = nullif(trim(coalesce(p_icon, '')), ''),
      is_active = p_is_active,
      display_order = greatest(p_display_order, 0)
    where id = p_category_id
    returning id into v_id;
    if v_id is null then raise exception 'Category not found'; end if;
  end if;

  insert into public.admin_activity_logs (
    admin_id, action, target_type, target_id, metadata
  ) values (
    auth.uid(),
    case when p_category_id is null then 'category_created' else 'category_updated' end,
    'category',
    v_id,
    jsonb_build_object('name', trim(p_name), 'slug', v_slug)
  );

  return v_id;
end;
$$;

revoke all on function public.admin_upsert_category(uuid, text, text, text, text, boolean, integer) from public;
grant execute on function public.admin_upsert_category(uuid, text, text, text, text, boolean, integer) to authenticated;

create or replace function public.admin_delete_category(p_category_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only administrators may manage categories';
  end if;
  if not exists (select 1 from public.categories where id = p_category_id) then
    raise exception 'Category not found';
  end if;
  delete from public.categories where id = p_category_id;
  insert into public.admin_activity_logs (
    admin_id, action, target_type, target_id
  ) values (
    auth.uid(), 'category_deleted', 'category', p_category_id
  );
end;
$$;

revoke all on function public.admin_delete_category(uuid) from public;
grant execute on function public.admin_delete_category(uuid) to authenticated;

create or replace function public.admin_resolve_report(
  p_report_id uuid,
  p_status public.report_status,
  p_resolution_note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only administrators may resolve reports';
  end if;
  if p_status not in ('investigating', 'resolved', 'dismissed') then
    raise exception 'Invalid report status';
  end if;
  if not exists (select 1 from public.reports where id = p_report_id) then
    raise exception 'Report not found';
  end if;

  update public.reports
  set
    status = p_status,
    resolution_note = nullif(trim(coalesce(p_resolution_note, '')), ''),
    resolved_by = case when p_status in ('resolved', 'dismissed') then auth.uid() else resolved_by end,
    resolved_at = case when p_status in ('resolved', 'dismissed') then timezone('utc', now()) else null end
  where id = p_report_id;

  insert into public.admin_activity_logs (
    admin_id, action, target_type, target_id, metadata
  ) values (
    auth.uid(), 'report_' || p_status::text, 'report', p_report_id,
    jsonb_build_object('status', p_status)
  );
end;
$$;

revoke all on function public.admin_resolve_report(uuid, public.report_status, text) from public;
grant execute on function public.admin_resolve_report(uuid, public.report_status, text) to authenticated;

create or replace function public.admin_set_profile_suspended(
  p_user_id uuid,
  p_is_suspended boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only administrators may manage user accounts';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'User not found';
  end if;
  update public.profiles
  set is_suspended = p_is_suspended,
      updated_at = timezone('utc', now())
  where id = p_user_id;

  insert into public.admin_activity_logs (
    admin_id, action, target_type, target_id, metadata
  ) values (
    auth.uid(),
    case when p_is_suspended then 'user_suspended' else 'user_restored' end,
    'user',
    p_user_id,
    jsonb_build_object('is_suspended', p_is_suspended)
  );
end;
$$;

revoke all on function public.admin_set_profile_suspended(uuid, boolean) from public;
grant execute on function public.admin_set_profile_suspended(uuid, boolean) to authenticated;

create or replace function public.admin_set_business_verification(
  p_business_id uuid,
  p_status public.verification_status
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only administrators may manage verification';
  end if;
  if p_status not in ('unverified', 'pending', 'verified', 'rejected', 'suspended') then
    raise exception 'Invalid verification status';
  end if;
  if not exists (select 1 from public.business_profiles where id = p_business_id) then
    raise exception 'Business profile not found';
  end if;
  update public.business_profiles
  set verification_status = p_status,
      updated_at = timezone('utc', now())
  where id = p_business_id;

  insert into public.admin_activity_logs (
    admin_id, action, target_type, target_id, metadata
  ) values (
    auth.uid(), 'business_verification_updated', 'business_profile',
    p_business_id, jsonb_build_object('status', p_status)
  );
end;
$$;

revoke all on function public.admin_set_business_verification(uuid, public.verification_status) from public;
grant execute on function public.admin_set_business_verification(uuid, public.verification_status) to authenticated;
