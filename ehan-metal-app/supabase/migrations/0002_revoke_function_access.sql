-- Hardening: these helper functions must not be callable through the public API.
-- (is_staff / is_owner stay executable because row-level security policies call them.)
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.current_role_name() from public, anon, authenticated;
