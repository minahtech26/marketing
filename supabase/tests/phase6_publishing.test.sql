begin;

select plan(9);

select has_table('public', 'advertisements', 'advertisements table exists');
select has_table('public', 'ad_media', 'advertisement media table exists');
select has_column('public', 'advertisements', 'status', 'advertisements track moderation status');
select has_column('public', 'advertisements', 'slug', 'advertisements have SEO slugs');
select has_function('public', 'create_or_update_advertisement', 'secure publishing RPC exists');
select has_function('public', 'duplicate_advertisement', 'secure duplication RPC exists');
select has_index('public', 'advertisements', 'advertisements_public_feed_idx', 'public feed index exists');
select has_policy('public', 'advertisements', 'advertisements_advertiser_insert', 'advertisers own advertisement inserts');
select has_policy('storage.objects', 'advertisement_media_owner_insert', 'advertiser storage insert policy exists');

select * from finish();
rollback;
