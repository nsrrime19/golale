-- Administrator-managed allowlist. Signing up does not grant access to academy data.
create table public.academy_owners (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.academy_owners enable row level security;
create policy owner_reads_membership on public.academy_owners for select to authenticated using (user_id = (select auth.uid()));
grant select on public.academy_owners to authenticated;
revoke all on public.academy_owners from anon;

create table public.academy_cloud_state (
  user_id uuid primary key references public.academy_owners(user_id),
  revision bigint not null check (revision > 0),
  payload jsonb not null,
  updated_at timestamptz not null default now()
);
create table public.academy_cloud_history (
  user_id uuid not null references public.academy_owners(user_id),
  revision bigint not null,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, revision)
);
alter table public.academy_cloud_state enable row level security;
alter table public.academy_cloud_history enable row level security;
create policy owner_reads_state on public.academy_cloud_state for select to authenticated using (user_id = (select auth.uid()));
create policy owner_reads_history on public.academy_cloud_history for select to authenticated using (user_id = (select auth.uid()));
-- Clients cannot bypass revision checks with a direct insert, update or delete.
revoke all on public.academy_cloud_state, public.academy_cloud_history from anon, authenticated;
grant select on public.academy_cloud_state, public.academy_cloud_history to authenticated;

create function public.read_academy() returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare result jsonb;
begin
  if auth.uid() is null or not exists(select 1 from public.academy_owners where user_id = auth.uid()) then
    raise exception 'Owner approval required' using errcode = '42501';
  end if;
  select jsonb_build_object('revision', revision, 'payload', payload, 'updated_at', updated_at)
    into result from public.academy_cloud_state where user_id = auth.uid();
  return result;
end;
$$;
create function public.write_academy(expected_revision bigint, data_payload jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare current_revision bigint; next_revision bigint; stamp timestamptz := now();
begin
  if auth.uid() is null or not exists(select 1 from public.academy_owners where user_id = auth.uid()) then
    raise exception 'Owner approval required' using errcode = '42501';
  end if;
  if expected_revision is null or expected_revision < 0 or data_payload is null
      or data_payload->>'version' is distinct from '2'
      or jsonb_typeof(data_payload->'students') is distinct from 'array'
      or octet_length(data_payload::text) > 10000000 then
    raise exception 'Invalid snapshot' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  select revision into current_revision from public.academy_cloud_state where user_id = auth.uid();
  if coalesce(current_revision,0) <> expected_revision then
    raise exception 'Cloud revision changed' using errcode = '40001';
  end if;
  next_revision := coalesce(current_revision,0) + 1;
  insert into public.academy_cloud_state(user_id,revision,payload,updated_at)
    values(auth.uid(),next_revision,data_payload,stamp)
    on conflict(user_id) do update set revision=excluded.revision,payload=excluded.payload,updated_at=excluded.updated_at;
  insert into public.academy_cloud_history(user_id,revision,payload,created_at)
    values(auth.uid(),next_revision,data_payload,stamp);
  delete from public.academy_cloud_history where user_id=auth.uid() and revision <= next_revision - 20;
  return jsonb_build_object('revision',next_revision,'updated_at',stamp);
end;
$$;
revoke all on function public.read_academy() from public, anon;
revoke all on function public.write_academy(bigint,jsonb) from public, anon;
grant execute on function public.read_academy() to authenticated;
grant execute on function public.write_academy(bigint,jsonb) to authenticated;
