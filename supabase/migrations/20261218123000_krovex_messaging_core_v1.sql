-- KROVEX messaging core v1
-- Applied to project idptmiyntxcleikqtswp on 2026-12-18.
-- Every exposed table has RLS; private helper functions are scoped to authenticated users.

begin;

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('direct','group','channel')),
  title text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_message_at timestamptz,
  is_archived boolean not null default false,
  constraint conversations_title_length check (title is null or char_length(title) between 1 and 120),
  constraint conversations_group_title check (kind = 'direct' or title is not null)
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member')),
  joined_at timestamptz not null default now(),
  muted_until timestamptz,
  primary key (conversation_id,user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete restrict,
  client_message_id uuid not null default gen_random_uuid(),
  kind text not null default 'text' check (kind in ('text','image','file','audio','video','system')),
  body text not null default '',
  reply_to_id uuid,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  constraint messages_body_length check (char_length(body) <= 20000),
  constraint messages_reply_same_conversation_fk
    foreign key (reply_to_id,conversation_id)
    references public.messages(id,conversation_id) on delete set null (reply_to_id),
  constraint messages_id_conversation_unique unique (id,conversation_id),
  constraint messages_sender_client_id_unique unique (sender_id,client_message_id)
);

create table if not exists public.message_receipts (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  delivered_at timestamptz,
  read_at timestamptz,
  primary key (message_id,user_id),
  constraint message_receipts_read_after_delivery
    check (read_at is null or delivered_at is not null)
);

create table if not exists public.message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null,
  conversation_id uuid not null,
  uploaded_by uuid not null references auth.users(id) on delete restrict,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  byte_size bigint not null check (byte_size > 0 and byte_size <= 52428800),
  created_at timestamptz not null default now(),
  constraint message_attachments_message_fk
    foreign key (message_id,conversation_id)
    references public.messages(id,conversation_id) on delete cascade,
  constraint message_attachments_name_length check (char_length(file_name) between 1 and 255),
  constraint message_attachments_mime_length check (char_length(mime_type) between 3 and 120),
  constraint message_attachments_path_scope_check
    check (storage_path like conversation_id::text || '/' || uploaded_by::text || '/%')
);

create index if not exists conversation_members_user_conversation_idx on public.conversation_members(user_id,conversation_id);
create index if not exists conversations_last_message_idx on public.conversations(last_message_at desc nulls last,id);
create index if not exists conversations_created_by_idx on public.conversations(created_by);
create index if not exists messages_conversation_timeline_idx on public.messages(conversation_id,created_at desc,id desc);
create index if not exists messages_sender_created_idx on public.messages(sender_id,created_at desc);
create index if not exists messages_reply_to_fk_idx on public.messages(reply_to_id,conversation_id) where reply_to_id is not null;
create index if not exists message_receipts_user_read_idx on public.message_receipts(user_id,read_at);
create index if not exists message_attachments_conversation_idx on public.message_attachments(conversation_id,created_at desc);
create index if not exists message_attachments_message_fk_idx on public.message_attachments(message_id,conversation_id);
create index if not exists message_attachments_uploaded_by_idx on public.message_attachments(uploaded_by);

create or replace function private.is_conversation_member(p_conversation_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id = p_conversation_id and cm.user_id = auth.uid()
  );
$$;

create or replace function private.is_conversation_admin(p_conversation_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id = p_conversation_id
      and cm.user_id = auth.uid() and cm.role in ('owner','admin')
  );
$$;

create or replace function private.add_conversation_creator()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is not null and auth.uid() <> new.created_by then
    raise exception 'creator_must_match_authenticated_user' using errcode = '42501';
  end if;
  insert into public.conversation_members(conversation_id,user_id,role)
  values (new.id,new.created_by,'owner')
  on conflict (conversation_id,user_id) do nothing;
  return new;
end;
$$;

create or replace function private.touch_conversation_after_message()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  update public.conversations
     set last_message_at = greatest(coalesce(last_message_at,new.created_at),new.created_at),
         updated_at = now()
   where id = new.conversation_id;
  return new;
end;
$$;

create or replace function private.protect_conversation_identity()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.created_by is distinct from old.created_by or new.kind is distinct from old.kind then
    raise exception 'conversation_identity_is_immutable' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function private.protect_message_identity()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.id is distinct from old.id
     or new.conversation_id is distinct from old.conversation_id
     or new.sender_id is distinct from old.sender_id
     or new.client_message_id is distinct from old.client_message_id
     or new.created_at is distinct from old.created_at
     or new.kind is distinct from old.kind then
    raise exception 'message_identity_is_immutable' using errcode = '42501';
  end if;
  if new.body is distinct from old.body and new.edited_at is null then
    new.edited_at := now();
  end if;
  return new;
end;
$$;

create or replace function private.stamp_conversation()
returns trigger language plpgsql set search_path = ''
as $
begin
  if auth.uid() is not null then
    if new.created_by is distinct from auth.uid() then
      raise exception 'creator_must_match_authenticated_user' using errcode = '42501';
    end if;
    new.created_at := now(); new.updated_at := now();
    new.last_message_at := null; new.is_archived := false;
  end if;
  return new;
end;
$;

create or replace function private.stamp_message()
returns trigger language plpgsql set search_path = ''
as $
begin
  if auth.uid() is not null then
    new.sender_id := auth.uid(); new.created_at := now();
    new.edited_at := null; new.deleted_at := null;
  end if;
  return new;
end;
$;

create or replace function private.stamp_membership()
returns trigger language plpgsql set search_path = ''
as $
begin
  if auth.uid() is not null then new.joined_at := now(); end if;
  return new;
end;
$;

create or replace function private.stamp_attachment()
returns trigger language plpgsql set search_path = ''
as $
begin
  if auth.uid() is not null then
    new.uploaded_by := auth.uid(); new.created_at := now();
  end if;
  return new;
end;
$;

create or replace function private.normalize_message_receipt_timestamps()
returns trigger language plpgsql set search_path = ''
as $
begin
  if tg_op = 'INSERT' then
    if new.delivered_at is not null then new.delivered_at := now(); end if;
    if new.read_at is not null then
      new.read_at := now(); new.delivered_at := coalesce(new.delivered_at,new.read_at);
    end if;
  else
    if old.delivered_at is not null then new.delivered_at := old.delivered_at;
    elsif new.delivered_at is not null then new.delivered_at := now(); end if;
    if old.read_at is not null then new.read_at := old.read_at;
    elsif new.read_at is not null then
      new.read_at := now(); new.delivered_at := coalesce(new.delivered_at,new.read_at);
    end if;
  end if;
  return new;
end;
$;

drop trigger if exists conversations_add_creator on public.conversations;
create trigger conversations_add_creator after insert on public.conversations
for each row execute function private.add_conversation_creator();

drop trigger if exists conversations_protect_identity on public.conversations;
create trigger conversations_protect_identity before update on public.conversations
for each row execute function private.protect_conversation_identity();

drop trigger if exists messages_touch_conversation on public.messages;
create trigger messages_touch_conversation after insert on public.messages
for each row execute function private.touch_conversation_after_message();

drop trigger if exists messages_protect_identity on public.messages;
create trigger messages_protect_identity before update on public.messages
for each row execute function private.protect_message_identity();

drop trigger if exists conversations_stamp on public.conversations;
create trigger conversations_stamp before insert on public.conversations
for each row execute function private.stamp_conversation();

drop trigger if exists messages_stamp on public.messages;
create trigger messages_stamp before insert on public.messages
for each row execute function private.stamp_message();

drop trigger if exists conversation_members_stamp on public.conversation_members;
create trigger conversation_members_stamp before insert on public.conversation_members
for each row execute function private.stamp_membership();

drop trigger if exists message_attachments_stamp on public.message_attachments;
create trigger message_attachments_stamp before insert on public.message_attachments
for each row execute function private.stamp_attachment();

drop trigger if exists message_receipts_normalize_timestamps on public.message_receipts;
create trigger message_receipts_normalize_timestamps before insert or update on public.message_receipts
for each row execute function private.normalize_message_receipt_timestamps();

alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.message_receipts enable row level security;
alter table public.message_attachments enable row level security;

revoke all on public.conversations,public.conversation_members,public.messages,public.message_receipts,public.message_attachments from public,anon,authenticated;
grant select,insert,delete on public.conversations to authenticated;
grant update(title,is_archived) on public.conversations to authenticated;
grant select,insert,delete on public.conversation_members to authenticated;
grant select,insert on public.messages to authenticated;
grant update(body,deleted_at) on public.messages to authenticated;
grant select,insert on public.message_receipts to authenticated;
grant update(delivered_at,read_at) on public.message_receipts to authenticated;
grant select,insert,delete on public.message_attachments to authenticated;
grant all on public.conversations,public.conversation_members,public.messages,public.message_receipts,public.message_attachments to service_role;
grant usage on schema private to authenticated;

revoke all on function private.is_conversation_member(uuid) from public,anon;
revoke all on function private.is_conversation_admin(uuid) from public,anon;
revoke all on function private.add_conversation_creator() from public,anon,authenticated,service_role;
revoke all on function private.touch_conversation_after_message() from public,anon,authenticated,service_role;
revoke all on function private.protect_conversation_identity() from public,anon,authenticated,service_role;
revoke all on function private.protect_message_identity() from public,anon,authenticated,service_role;
revoke all on function private.stamp_conversation() from public,anon,authenticated,service_role;
revoke all on function private.stamp_message() from public,anon,authenticated,service_role;
revoke all on function private.stamp_membership() from public,anon,authenticated,service_role;
revoke all on function private.stamp_attachment() from public,anon,authenticated,service_role;
revoke all on function private.normalize_message_receipt_timestamps() from public,anon,authenticated,service_role;
grant execute on function private.is_conversation_member(uuid) to authenticated,service_role;
grant execute on function private.is_conversation_admin(uuid) to authenticated,service_role;

drop policy if exists conversations_member_select on public.conversations;
create policy conversations_member_select on public.conversations for select to authenticated
using (private.is_conversation_member(id));
drop policy if exists conversations_create_self on public.conversations;
create policy conversations_create_self on public.conversations for insert to authenticated
with check (created_by = (select auth.uid()));
drop policy if exists conversations_owner_delete_empty on public.conversations;
create policy conversations_owner_delete_empty on public.conversations for delete to authenticated
using (
  created_by = (select auth.uid())
  and exists (select 1 from public.conversation_members cm where cm.conversation_id = id and cm.user_id = (select auth.uid()) and cm.role = 'owner')
  and not exists (select 1 from public.conversation_members cm where cm.conversation_id = id and cm.user_id <> (select auth.uid()))
  and not exists (select 1 from public.messages m where m.conversation_id = id)
);

drop policy if exists conversations_admin_update on public.conversations;
create policy conversations_admin_update on public.conversations for update to authenticated
using (private.is_conversation_admin(id)) with check (private.is_conversation_admin(id));

drop policy if exists conversation_members_member_select on public.conversation_members;
create policy conversation_members_member_select on public.conversation_members for select to authenticated
using (private.is_conversation_member(conversation_id));
drop policy if exists conversation_members_admin_add on public.conversation_members;
create policy conversation_members_admin_add on public.conversation_members for insert to authenticated
with check (
  user_id <> (select auth.uid()) and role = 'member'
  and private.is_conversation_admin(conversation_id)
  and exists (select 1 from public.conversations c where c.id = conversation_id and c.kind <> 'direct')
);
drop policy if exists conversation_members_leave_or_admin_remove on public.conversation_members;
create policy conversation_members_leave_or_admin_remove on public.conversation_members for delete to authenticated
using (
  user_id <> (select created_by from public.conversations c where c.id = conversation_id)
  and (user_id = (select auth.uid()) or private.is_conversation_admin(conversation_id))
);

drop policy if exists messages_member_select on public.messages;
create policy messages_member_select on public.messages for select to authenticated
using (private.is_conversation_member(conversation_id));
drop policy if exists messages_member_insert on public.messages;
create policy messages_member_insert on public.messages for insert to authenticated
with check (
  sender_id = (select auth.uid()) and deleted_at is null and kind <> 'system'
  and private.is_conversation_member(conversation_id)
  and exists (select 1 from public.conversations c where c.id = conversation_id
    and (c.kind <> 'channel' or private.is_conversation_admin(c.id)))
);
drop policy if exists messages_sender_edit on public.messages;
create policy messages_sender_edit on public.messages for update to authenticated
using (sender_id = (select auth.uid()) and created_at > now() - interval '15 minutes' and private.is_conversation_member(conversation_id))
with check (sender_id = (select auth.uid()) and private.is_conversation_member(conversation_id));

drop policy if exists receipts_member_select on public.message_receipts;
create policy receipts_member_select on public.message_receipts for select to authenticated
using (exists (select 1 from public.messages m where m.id = message_id and private.is_conversation_member(m.conversation_id)));
drop policy if exists receipts_self_insert on public.message_receipts;
create policy receipts_self_insert on public.message_receipts for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.messages m where m.id = message_id and m.sender_id <> (select auth.uid()) and private.is_conversation_member(m.conversation_id))
);
drop policy if exists receipts_self_update on public.message_receipts;
create policy receipts_self_update on public.message_receipts for update to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.messages m where m.id = message_id and private.is_conversation_member(m.conversation_id))
);

drop policy if exists attachments_member_select on public.message_attachments;
create policy attachments_member_select on public.message_attachments for select to authenticated
using (private.is_conversation_member(conversation_id));
drop policy if exists attachments_sender_insert on public.message_attachments;
create policy attachments_sender_insert on public.message_attachments for insert to authenticated
with check (
  uploaded_by = (select auth.uid())
  and private.is_conversation_member(conversation_id)
  and exists (select 1 from public.messages m where m.id = message_id and m.conversation_id = conversation_id and m.sender_id = (select auth.uid()))
);
drop policy if exists attachments_owner_delete on public.message_attachments;
create policy attachments_owner_delete on public.message_attachments for delete to authenticated
using (uploaded_by = (select auth.uid()) and private.is_conversation_member(conversation_id));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('krovex-chat-files','krovex-chat-files',false,52428800,
array['image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain','audio/mpeg','audio/mp4','audio/ogg','audio/webm','video/mp4','video/webm'])
on conflict (id) do nothing;

drop policy if exists krovex_chat_files_member_read on storage.objects;
create policy krovex_chat_files_member_read on storage.objects for select to authenticated
using (bucket_id='krovex-chat-files' and array_length(storage.foldername(name),1)>=2
and private.is_conversation_member((storage.foldername(name))[1]::uuid));
drop policy if exists krovex_chat_files_member_upload on storage.objects;
create policy krovex_chat_files_member_upload on storage.objects for insert to authenticated
with check (bucket_id='krovex-chat-files' and array_length(storage.foldername(name),1)>=2
and (storage.foldername(name))[2]=(select auth.uid())::text
and private.is_conversation_member((storage.foldername(name))[1]::uuid));
drop policy if exists krovex_chat_files_owner_delete on storage.objects;
create policy krovex_chat_files_owner_delete on storage.objects for delete to authenticated
using (bucket_id='krovex-chat-files' and array_length(storage.foldername(name),1)>=2
and (storage.foldername(name))[2]=(select auth.uid())::text
and private.is_conversation_member((storage.foldername(name))[1]::uuid));

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='conversation_members') then
    alter publication supabase_realtime add table public.conversation_members;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='message_receipts') then
    alter publication supabase_realtime add table public.message_receipts;
  end if;
end $$;

commit;
