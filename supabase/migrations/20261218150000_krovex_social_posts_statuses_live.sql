-- KROVEX social publishing, 24-hour statuses and live-session metadata.
-- Live media transport is a separate WebRTC/SFU deployment; no paid service is provisioned.
create table public.posts (
 id uuid primary key default gen_random_uuid(), author_id uuid not null references auth.users(id) on delete cascade,
 body text not null default '', media_path text, media_type text check(media_type is null or media_type in ('image','video','audio')),
 visibility text not null default 'public' check(visibility in ('public','followers','private')),
 comments_enabled boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 deleted_at timestamptz, check(char_length(body)<=10000), check(length(btrim(body))>0 or media_path is not null)
);
create index posts_feed_idx on public.posts(created_at desc) where deleted_at is null;
create index posts_author_idx on public.posts(author_id,created_at desc) where deleted_at is null;
create table public.post_comments (
 id uuid primary key default gen_random_uuid(), post_id uuid not null references public.posts(id) on delete cascade,
 author_id uuid not null references auth.users(id) on delete cascade, body text not null check(char_length(btrim(body)) between 1 and 3000),
 created_at timestamptz not null default now(), deleted_at timestamptz
);
create index post_comments_post_idx on public.post_comments(post_id,created_at);
create table public.post_reactions (
 post_id uuid not null references public.posts(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade,
 reaction text not null default 'like' check(reaction in ('like','love','laugh','wow','sad')), created_at timestamptz not null default now(),
 primary key(post_id,user_id)
);
create table public.user_statuses (
 id uuid primary key default gen_random_uuid(), author_id uuid not null references auth.users(id) on delete cascade,
 body text not null default '', media_path text, media_type text check(media_type is null or media_type in ('image','video')),
 audience text not null default 'contacts' check(audience in ('public','contacts','private')),
 created_at timestamptz not null default now(), expires_at timestamptz not null default(now()+interval '24 hours'),
 check(length(btrim(body))>0 or media_path is not null), check(expires_at>created_at and expires_at<=created_at+interval '24 hours')
);
create index statuses_expiry_idx on public.user_statuses(expires_at);
create table public.status_views (
 status_id uuid not null references public.user_statuses(id) on delete cascade,
 viewer_id uuid not null references auth.users(id) on delete cascade, viewed_at timestamptz not null default now(),
 primary key(status_id,viewer_id)
);
create table public.live_streams (
 id uuid primary key default gen_random_uuid(), host_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(char_length(btrim(title)) between 1 and 160), description text not null default '' check(char_length(description)<=3000),
 state text not null default 'scheduled' check(state in ('scheduled','live','ended','cancelled')),
 visibility text not null default 'public' check(visibility in ('public','followers','private')),
 scheduled_at timestamptz, started_at timestamptz, ended_at timestamptz,
 viewer_count integer not null default 0 check(viewer_count>=0), created_at timestamptz not null default now(),
 check((state='scheduled' and ended_at is null) or (state='live' and started_at is not null and ended_at is null) or (state in ('ended','cancelled') and ended_at is not null))
);
create index live_streams_discovery_idx on public.live_streams(created_at desc) where state='live' and visibility='public';
create table public.live_stream_viewers (
 stream_id uuid not null references public.live_streams(id) on delete cascade,
 viewer_id uuid not null references auth.users(id) on delete cascade, joined_at timestamptz not null default now(),
 last_seen_at timestamptz not null default now(), primary key(stream_id,viewer_id)
);
do $$
declare t text;
begin
 foreach t in array array['posts','post_comments','post_reactions','user_statuses','status_views','live_streams','live_stream_viewers'] loop
  execute format('alter table public.%I enable row level security',t);
 end loop;
end $$;
create policy krovex_posts_read on public.posts for select to authenticated using(deleted_at is null and (visibility='public' or author_id=(select auth.uid())));
create policy krovex_posts_insert on public.posts for insert to authenticated with check(author_id=(select auth.uid()));
create policy krovex_posts_update on public.posts for update to authenticated using(author_id=(select auth.uid())) with check(author_id=(select auth.uid()));
create policy krovex_posts_delete on public.posts for delete to authenticated using(author_id=(select auth.uid()));
create policy krovex_comments_read on public.post_comments for select to authenticated using(deleted_at is null and exists(select 1 from public.posts p where p.id=post_id and p.deleted_at is null and (p.visibility='public' or p.author_id=(select auth.uid()))));
create policy krovex_comments_insert on public.post_comments for insert to authenticated with check(author_id=(select auth.uid()) and exists(select 1 from public.posts p where p.id=post_id and p.comments_enabled and p.deleted_at is null and (p.visibility='public' or p.author_id=(select auth.uid()))));
create policy krovex_comments_update on public.post_comments for update to authenticated using(author_id=(select auth.uid())) with check(author_id=(select auth.uid()));
create policy krovex_comments_delete on public.post_comments for delete to authenticated using(author_id=(select auth.uid()));
create policy krovex_reactions_read on public.post_reactions for select to authenticated using(exists(select 1 from public.posts p where p.id=post_id and p.deleted_at is null and (p.visibility='public' or p.author_id=(select auth.uid()))));
create policy krovex_reactions_insert on public.post_reactions for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.posts p where p.id=post_id and p.deleted_at is null and (p.visibility='public' or p.author_id=(select auth.uid()))));
create policy krovex_reactions_delete on public.post_reactions for delete to authenticated using(user_id=(select auth.uid()));
create policy krovex_statuses_read on public.user_statuses for select to authenticated using(expires_at>now() and (audience='public' or author_id=(select auth.uid())));
create policy krovex_statuses_insert on public.user_statuses for insert to authenticated with check(author_id=(select auth.uid()) and expires_at<=now()+interval '24 hours');
create policy krovex_statuses_update on public.user_statuses for update to authenticated using(author_id=(select auth.uid())) with check(author_id=(select auth.uid()));
create policy krovex_statuses_delete on public.user_statuses for delete to authenticated using(author_id=(select auth.uid()));
create policy krovex_status_views_read on public.status_views for select to authenticated using(viewer_id=(select auth.uid()) or exists(select 1 from public.user_statuses s where s.id=status_id and s.author_id=(select auth.uid())));
create policy krovex_status_views_insert on public.status_views for insert to authenticated with check(viewer_id=(select auth.uid()) and exists(select 1 from public.user_statuses s where s.id=status_id and s.expires_at>now() and s.author_id<>(select auth.uid())));
create policy krovex_live_read on public.live_streams for select to authenticated using(visibility='public' or host_id=(select auth.uid()));
create policy krovex_live_insert on public.live_streams for insert to authenticated with check(host_id=(select auth.uid()) and state='scheduled' and viewer_count=0);
create policy krovex_live_update on public.live_streams for update to authenticated using(host_id=(select auth.uid())) with check(host_id=(select auth.uid()));
create policy krovex_live_delete on public.live_streams for delete to authenticated using(host_id=(select auth.uid()));
create policy krovex_live_viewers_read on public.live_stream_viewers for select to authenticated using(viewer_id=(select auth.uid()) or exists(select 1 from public.live_streams s where s.id=stream_id and s.host_id=(select auth.uid())));
create policy krovex_live_viewers_insert on public.live_stream_viewers for insert to authenticated with check(viewer_id=(select auth.uid()) and exists(select 1 from public.live_streams s where s.id=stream_id and s.state='live'));
create policy krovex_live_viewers_delete on public.live_stream_viewers for delete to authenticated using(viewer_id=(select auth.uid()));
grant select,insert,update,delete on public.posts,public.post_comments,public.post_reactions,public.user_statuses,public.status_views,public.live_streams,public.live_stream_viewers to authenticated;
grant all on public.posts,public.post_comments,public.post_reactions,public.user_statuses,public.status_views,public.live_streams,public.live_stream_viewers to service_role;
