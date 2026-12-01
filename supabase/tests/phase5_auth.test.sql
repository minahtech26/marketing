begin;

select plan(8);

select has_table('public', 'profiles', 'profiles table exists');
select has_table('public', 'business_profiles', 'business profile table exists');
select has_column('public', 'profiles', 'account_type', 'profiles track account type');
select has_column('public', 'profiles', 'is_suspended', 'profiles track suspension');
select has_column('public', 'business_profiles', 'category_id', 'business profiles track categories');
select has_function('public', 'upsert_advertiser_profile', 'secure advertiser profile RPC exists');
select has_trigger('public', 'profiles', 'on_auth_user_created', 'auth profile trigger exists');
select has_policy('public', 'business_profiles', 'business_profiles_owner_insert', 'advertisers own business profile inserts');

select * from finish();
rollback;
