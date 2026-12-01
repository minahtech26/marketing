begin;

select plan(8);

select has_function('public', 'get_advertiser_dashboard', 'advertiser dashboard aggregate function exists');
select has_function('public', 'get_advertiser_daily_metrics', 'advertiser time series function exists');
select has_function('public', 'get_advertiser_advertisement_metrics', 'advertisement comparison function exists');
select has_function('public', 'update_advertiser_settings', 'secure advertiser settings function exists');
select has_table('storage.objects', 'advertiser logos use storage objects');
select has_policy('storage.objects', 'advertiser_logo_owner_insert', 'advertiser logo uploads are owner-restricted');
select has_policy('storage.objects', 'advertiser_logo_owner_read', 'advertiser logo reads are public');
select has_column('public', 'profiles', 'avatar_url', 'profiles support avatar URLs');

select * from finish();
rollback;
