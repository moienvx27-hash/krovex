import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';

export type ChatMessage = {
  id: string;
  conversation_id: string;
  sender_id: string;
  client_message_id: string;
  kind: string;
  body: string;
  created_at: string;
  edited_at: string | null;
  deleted_at: string | null;
  reply_to_id: string | null;
};

function client() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

export async function createDirectConversation(otherUserId: string): Promise<string> {
  const { data, error } = await client().rpc('create_direct_conversation', {
    p_other_user_id: otherUserId,
  });
  if (error) throw error;
  if (typeof data !== 'string') throw new Error('The server did not return a conversation id.');
  return data;
}

export type MessageCursor = { createdAt: string; id: string };

export async function listMessages(
  conversationId: string,
  before?: MessageCursor,
  pageSize = 40,
): Promise<ChatMessage[]> {
  if (!Number.isFinite(pageSize)) throw new Error('Invalid page size.');
  const boundedPageSize = Math.max(1, Math.min(Math.floor(pageSize), 100));
  if (before) {
    const validTimestamp = !Number.isNaN(Date.parse(before.createdAt)) &&
      /^\\d{4}-\\d{2}-\\d{2}T/.test(before.createdAt);
    const validId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(before.id);
    if (!validTimestamp || !validId) throw new Error('Invalid message cursor.');
  }
  let query = client()
    .from('messages')
    .select('id,conversation_id,sender_id,client_message_id,kind,body,created_at,edited_at,deleted_at,reply_to_id')
    .eq('conversation_id', conversationId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(boundedPageSize);
  if (before) {
    query = query.or(
      `created_at.lt.${before.createdAt},and(created_at.eq.${before.createdAt},id.lt.${before.id})`,
    );
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).reverse() as ChatMessage[];
}

export async function sendTextMessage(
  conversationId: string,
  clientMessageId: string,
  body: string,
): Promise<ChatMessage> {
  const cleanBody = body.trim();
  if (!cleanBody || cleanBody.length > 20000) {
    throw new Error('Message must contain between 1 and 20,000 characters.');
  }
  const db = client();
  const { data: authData, error: authError } = await db.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error('AUTH_REQUIRED');
  const senderId = authData.user.id;

  const { data, error } = await db
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_id: senderId,
      client_message_id: clientMessageId,
      kind: 'text',
      body: cleanBody,
    })
    .select('id,conversation_id,sender_id,client_message_id,kind,body,created_at,edited_at,deleted_at,reply_to_id')
    .single();

  if (!error && data) return data as ChatMessage;

  // A retry with the same idempotency key returns only this authenticated user's row.
  const { data: existing, error: lookupError } = await db
    .from('messages')
    .select('id,conversation_id,sender_id,client_message_id,kind,body,created_at,edited_at,deleted_at,reply_to_id')
    .eq('conversation_id', conversationId)
    .eq('sender_id', senderId)
    .eq('client_message_id', clientMessageId)
    .maybeSingle();
  if (!lookupError && existing) return existing as ChatMessage;
  throw error ?? lookupError ?? new Error('Message could not be sent.');
}

export async function createPoll(input: {
  conversationId: string;
  clientMessageId: string;
  question: string;
  options: string[];
  allowsMultiple?: boolean;
  anonymous?: boolean;
  closesAt?: string | null;
}): Promise<string> {
  const { data, error } = await client().rpc('create_poll', {
    p_conversation_id: input.conversationId,
    p_client_message_id: input.clientMessageId,
    p_question: input.question,
    p_options: input.options,
    p_allows_multiple: input.allowsMultiple ?? false,
    p_is_anonymous: input.anonymous ?? true,
    p_closes_at: input.closesAt ?? null,
  });
  if (error) throw error;
  if (typeof data !== 'string') throw new Error('The server did not return a poll id.');
  return data;
}

export async function voteOnPoll(pollId: string, optionId: string): Promise<void> {
  const db = client();
  const { data: authData, error: authError } = await db.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error('AUTH_REQUIRED');
  const { error } = await db.from('poll_votes').insert({
    poll_id: pollId,
    option_id: optionId,
    user_id: authData.user.id,
  });
  if (error) throw error;
}

export async function getPollResults(pollId: string) {
  const { data, error } = await client()
    .from('poll_option_results')
    .select('option_id,poll_id,vote_count,updated_at')
    .eq('poll_id', pollId)
    .order('option_id');
  if (error) throw error;
  return data ?? [];
}

export async function subscribeToConversation(
  conversationId: string,
  onChange: (event: string, payload: unknown) => void,
): Promise<() => void> {
  const db = client();
  await db.realtime.setAuth();
  const channel: RealtimeChannel = db
    .channel(`conversation:${conversationId}`, { config: { private: true } })
    .on('broadcast', { event: 'INSERT' }, payload => onChange('INSERT', payload))
    .on('broadcast', { event: 'UPDATE' }, payload => onChange('UPDATE', payload))
    .on('broadcast', { event: 'DELETE' }, payload => onChange('DELETE', payload));

  await new Promise<void>((resolve, reject) => {
    channel.subscribe(status => {
      if (status === 'SUBSCRIBED') resolve();
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        reject(new Error(`Realtime subscription failed: ${status}`));
      }
    });
  });

  return () => { void db.removeChannel(channel); };
}

export type ConversationSummary = {
  id: string;
  kind: 'direct' | 'group' | 'channel';
  title: string | null;
  last_message_at: string | null;
  updated_at: string;
};

export async function listMyConversations(): Promise<ConversationSummary[]> {
  const db = client();
  const { data: authData, error: authError } = await db.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error('AUTH_REQUIRED');
  const { data: memberships, error: membershipError } = await db
    .from('conversation_members')
    .select('conversation_id')
    .eq('user_id', authData.user.id);
  if (membershipError) throw membershipError;
  const ids = (memberships ?? []).map(row => row.conversation_id as string);
  if (ids.length === 0) return [];
  const { data, error } = await client()
    .from('conversations')
    .select('id,kind,title,last_message_at,updated_at')
    .in('id', ids)
    .order('last_message_at', { ascending: false, nullsFirst: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as ConversationSummary[];
}

export type PublicProfile = {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  is_verified: boolean;
};

export async function findUserByUsername(username: string): Promise<PublicProfile | null> {
  const clean = username.trim().toLowerCase();
  if (!/^[a-z0-9_]{3,24}$/.test(clean)) return null;
  const { data, error } = await client()
    .from('profiles')
    .select('id,username,full_name,avatar_url,is_verified')
    .eq('username', clean)
    .maybeSingle();
  if (error) throw error;
  return data as PublicProfile | null;
}
