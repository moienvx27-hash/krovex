-- Harden social visibility and server-managed live stream lifecycle fields.
-- This migration is source-only on the integration branch; do NOT apply to the live DB
-- until the migration history has been reconciled and reviewed.

-- Until a contacts/followers graph exists, non-public audiences are owner-only.
drop policy if exists krovex_statuses_read on public.user_statuses;
create policy krovex_statuses_read
on public.user_statuses
for select to authenticated
using (
  expires_at > now()
  and (audience = 'public' or author_id = (select auth.uid()))
);

-- Hosts may edit descriptive metadata, but lifecycle and viewer counters are server-managed.
create or replace function public.krovex_guard_live_stream_managed_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user not in ('service_role', 'postgres')
     and (
       new.host_id is distinct from old.host_id
       or new.state is distinct from old.state
       or new.started_at is distinct from old.started_at
       or new.ended_at is distinct from old.ended_at
       or new.viewer_count is distinct from old.viewer_count
     )
  then
    raise exception 'Live stream lifecycle fields are server-managed'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists krovex_guard_live_stream_managed_fields
on public.live_streams;
create trigger krovex_guard_live_stream_managed_fields
before update on public.live_streams
for each row
execute function public.krovex_guard_live_stream_managed_fields();

comment on function public.krovex_guard_live_stream_managed_fields() is
'Prevents non-privileged callers from forging live stream ownership, lifecycle state, timestamps, or viewer counts; permits service_role and postgres.';
