begin;

select plan(10);

select has_table('public', 'notifications', 'in-app notifications table exists');
select has_table('public', 'notification_email_jobs', 'transactional email job table exists');
select has_function('public', 'create_user_notification', 'secure notification creation function exists');
select has_function('public', 'mark_notification_read', 'single notification read RPC exists');
select has_function('public', 'mark_all_notifications_read', 'read-all notification RPC exists');
select has_trigger('public', 'advertisements', 'advertisement_notification_after_status', 'advertisement status notification trigger exists');
select has_trigger('public', 'payments', 'payment_notification_after_status', 'payment status notification trigger exists');
select has_trigger('public', 'promotions', 'promotion_notification_after_status', 'promotion status notification trigger exists');
select has_policy('public', 'notifications', 'notifications_owner_all', 'notifications are owner-restricted');
select has_policy('public', 'notification_email_jobs', 'notification_email_jobs_no_client_access', 'email jobs are not directly accessible');

select * from finish();
rollback;
