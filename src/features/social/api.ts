import { supabase } from '../../lib/supabase';

function db() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

async function authenticatedUserId(): Promise<string> {
  const { data, error } = await db().auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error('AUTH_REQUIRED');
  return data.user.id;
}

export type KrovexPost = {
  id: string; author_id: string; body: string; media_path: string | null;
  media_type: 'image' | 'video' | 'audio' | null; visibility: 'public' | 'followers' | 'private';
  created_at: string; comments_enabled: boolean;
};

export type KrovexStatus = {
  id: string; author_id: string; body: string; media_path: string | null;
  media_type: 'image' | 'video' | null; audience: 'public' | 'contacts' | 'private';
  created_at: string; expires_at: string;
};

export type LiveStream = {
  id: string; host_id: string; title: string; description: string;
  state: 'scheduled' | 'live' | 'ended' | 'cancelled';
  visibility: 'public' | 'followers' | 'private'; scheduled_at: string | null;
  started_at: string | null; ended_at: string | null; viewer_count: number;
};

export async function publishPost(input: {
  body: string; mediaPath?: string; mediaType?: KrovexPost['media_type'];
  visibility?: KrovexPost['visibility'];
}): Promise<KrovexPost> {
  const authorId = await authenticatedUserId();
  const body = input.body.trim();
  if (!body && !input.mediaPath) throw new Error('پست باید متن یا رسانه داشته باشد.');
  if (body.length > 10000) throw new Error('متن پست بیش از حد طولانی است.');
  const { data, error } = await db().from('posts').insert({
    author_id: authorId, body, media_path: input.mediaPath ?? null,
    media_type: input.mediaType ?? null, visibility: input.visibility ?? 'public',
  }).select('id,author_id,body,media_path,media_type,visibility,created_at,comments_enabled').single();
  if (error) throw error;
  return data as KrovexPost;
}

export async function getPublicFeed(limit = 30): Promise<KrovexPost[]> {
  const { data, error } = await db().from('posts')
    .select('id,author_id,body,media_path,media_type,visibility,created_at,comments_enabled')
    .eq('visibility', 'public').is('deleted_at', null)
    .order('created_at', { ascending: false }).limit(Math.max(1, Math.min(limit, 50)));
  if (error) throw error;
  return (data ?? []) as KrovexPost[];
}

export async function publishStatus(input: {
  body: string; mediaPath?: string; mediaType?: KrovexStatus['media_type'];
  audience?: KrovexStatus['audience'];
}): Promise<KrovexStatus> {
  const authorId = await authenticatedUserId();
  const body = input.body.trim();
  if (!body && !input.mediaPath) throw new Error('وضعیت باید متن یا رسانه داشته باشد.');
  if (body.length > 5000) throw new Error('متن وضعیت بیش از حد طولانی است.');
  const { data, error } = await db().from('user_statuses').insert({
    author_id: authorId, body, media_path: input.mediaPath ?? null,
    media_type: input.mediaType ?? null, audience: input.audience ?? 'public',
  }).select('id,author_id,body,media_path,media_type,audience,created_at,expires_at').single();
  if (error) throw error;
  return data as KrovexStatus;
}

export async function getActiveStatuses(limit = 100): Promise<KrovexStatus[]> {
  const { data, error } = await db().from('user_statuses')
    .select('id,author_id,body,media_path,media_type,audience,created_at,expires_at')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false }).limit(Math.max(1, Math.min(limit, 100)));
  if (error) throw error;
  return (data ?? []) as KrovexStatus[];
}

export async function createLiveStream(input: {
  title: string; description?: string; scheduledAt?: string;
}): Promise<LiveStream> {
  const hostId = await authenticatedUserId();
  const title = input.title.trim();
  if (title.length < 1 || title.length > 160) throw new Error('عنوان پخش زنده معتبر نیست.');
  const { data, error } = await db().from('live_streams').insert({
    host_id: hostId, title, description: (input.description ?? '').slice(0, 3000),
    scheduled_at: input.scheduledAt ?? null,
  }).select('id,host_id,title,description,state,visibility,scheduled_at,started_at,ended_at,viewer_count').single();
  if (error) throw error;
  return data as LiveStream;
}

export async function discoverLiveStreams(): Promise<LiveStream[]> {
  const { data, error } = await db().from('live_streams')
    .select('id,host_id,title,description,state,visibility,scheduled_at,started_at,ended_at,viewer_count')
    .eq('state', 'live').eq('visibility', 'public')
    .order('started_at', { ascending: false }).limit(50);
  if (error) throw error;
  return (data ?? []) as LiveStream[];
}
