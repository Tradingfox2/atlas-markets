-- handle_new_user() only ever runs from the on_auth_user_created trigger.
-- Revoke EXECUTE so it cannot be called directly via the PostgREST RPC endpoint
-- (/rest/v1/rpc/handle_new_user) by anon or authenticated roles.
-- Fixes Supabase security advisors 0028 / 0029.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
