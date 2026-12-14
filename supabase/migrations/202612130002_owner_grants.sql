-- Defense in depth: membership cannot be granted through the client API,
-- even if a future RLS policy is accidentally broadened.
revoke all on public.academy_owners from authenticated;
grant select on public.academy_owners to authenticated;
