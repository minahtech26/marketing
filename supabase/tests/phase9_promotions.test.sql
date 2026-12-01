begin;

select plan(9);

select has_table('public', 'promotion_packages', 'promotion packages table exists');
select has_table('public', 'promotions', 'promotions table exists');
select has_table('public', 'payments', 'payments table exists');
select has_column('public', 'payments', 'provider_payment_id', 'payments retain provider identifiers');
select has_function('public', 'create_promotion_payment', 'server promotion preparation RPC exists');
select has_function('public', 'activate_verified_promotion', 'verified promotion activation RPC exists');
select has_function('public', 'expire_promotions', 'promotion expiration RPC exists');
select has_policy('public', 'promotion_packages', 'promotion_packages_public_select', 'active package prices are public');
select has_policy('public', 'promotions', 'promotions_owner_select', 'advertisers can only read own promotions');

select * from finish();
rollback;
