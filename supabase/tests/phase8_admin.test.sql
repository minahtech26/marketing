begin;

select plan(10);

select has_table('public', 'admin_roles', 'secure admin role table exists');
select has_table('public', 'ad_approvals', 'advertisement approval history exists');
select has_table('public', 'admin_activity_logs', 'admin activity audit log exists');
select has_table('public', 'reports', 'advertisement report table exists');
select has_function('public', 'is_admin', 'admin authorization helper exists');
select has_function('public', 'get_admin_dashboard', 'admin dashboard aggregate function exists');
select has_function('public', 'admin_moderate_advertisement', 'secure moderation RPC exists');
select has_function('public', 'admin_upsert_category', 'secure category management RPC exists');
select has_function('public', 'admin_resolve_report', 'secure report resolution RPC exists');
select has_function('public', 'admin_set_profile_suspended', 'secure account suspension RPC exists');

select * from finish();
rollback;
