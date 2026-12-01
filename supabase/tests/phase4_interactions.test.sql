begin;

select plan(10);

select has_table('public', 'ad_likes', 'anonymous likes table exists');
select has_table('public', 'ad_views', 'anonymous views table exists');
select has_table('public', 'ad_clicks', 'anonymous clicks table exists');
select has_table('public', 'interaction_rate_limits', 'interaction rate limit table exists');
select has_function('public', 'toggle_advertisement_like', 'secure like toggle function exists');
select has_function('public', 'get_advertisement_interaction_state', 'secure interaction state function exists');
select has_function('public', 'record_advertisement_view', 'secure view recording function exists');
select has_function('public', 'record_advertisement_click', 'secure click recording function exists');
select has_function('public', 'check_interaction_rate_limit', 'database interaction rate limiter exists');
select has_policy('public', 'ad_likes', 'ad_likes_no_direct_insert', 'direct anonymous like inserts are blocked');

select * from finish();
rollback;
