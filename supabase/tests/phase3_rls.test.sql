begin;

select plan(12);

select has_table('public', 'profiles', 'profiles table exists');
select has_table('public', 'business_profiles', 'business_profiles table exists');
select has_table('public', 'advertisements', 'advertisements table exists');
select has_table('public', 'ad_likes', 'ad_likes table exists');
select has_table('public', 'ad_views', 'ad_views table exists');
select has_table('public', 'ad_clicks', 'ad_clicks table exists');
select has_table('public', 'payments', 'payments table exists');
select has_table('public', 'promotions', 'promotions table exists');
select has_table('public', 'admin_roles', 'admin_roles table exists');
select has_view('public', 'public_advertisements', 'public advertisement view exists');
select has_function('public', 'search_public_advertisements', 'database ranking function exists');
select has_function('public', 'admin_moderate_advertisement', 'secure moderation function exists');

select * from finish();
rollback;
