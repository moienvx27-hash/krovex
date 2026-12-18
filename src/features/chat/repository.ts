import * as Crypto from 'expo-crypto';
import { supabase } from '../../lib/supabase';
import type { Conversation, ConversationKind, Message } from './types';

const PAGE_SIZE = 50;

export async function listMyConversations(): Promise<Conversation[]> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error('AUTH_REQUIRED');

  const { data, error } = await supabase
    .from('conversation_members')
    .select('conversation:conversations!inner(id,kind,title,created_by,created_at,updated_at,last_message_at)')
    .eq('user_id', authData.user.id);

  if (error) throw error;
  return (data ?? [])
    .map((row) => row.conversation as unknown as Conversation)
    .filter(Boolean)
    .sort((a, b) => {
      const left = a.last_message_at ?? a.created_at;
      const right = b.last_message_at ?? b.created_at;
      return right.localeCompare(left);
    });
}

export async function listMessages(
  conversationId: string,
  before?: string,
): Promise<Message[]> {
  const query = supabase
    .from('messages')
    .select('id,conversation_id,sender_id,client_message_id,kind,body,reply_to_id,created_at,edited_at,deleted_at,metadata')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(PAGE_SIZE);

  const { data, error } = before ? await query.lt('created_at', before) : await query;
  if (error) throw error;
  return (data ?? []).reverse() as Message[];
}

export async function sendTextMessage(
  conversationId: string,
  body: string,
  replyToId?: string,
  clientMessageId: string = Crypto.randomUUID(),
): Promise<Message> {
  const normalized = body.trim();
  if (!normalized || normalized.length > 20000) {
    throw new Error('MESSAGE_LENGTH_INVALID');
  }

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error('AUTH_REQUIRED');

  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_id: authData.user.id,
      client_message_id: clientMessageId,
      kind: 'text',
      body: normalized,
      reply_to_id: replyToId ?? null,
    })
    .select('id,conversation_id,sender_id,client_message_id,kind,body,reply_to_id,created_at,edited_at,deleted_at,metadata')
    .single();

  if (error) throw error;
  return data as Message;
}

export async function createConversation(
  kind: ConversationKind,
  title: string | null,
  participantIds: string[],
): Promise<string> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error('AUTH_REQUIRED');

  const cleanTitle = title?.trim() || null;
  if (kind !== 'direct' && !cleanTitle) throw new Error('CONVERSATION_TITLE_REQUIRED');
  if (participantIds.length > 199) throw new Error('TOO_MANY_PARTICIPANTS');

  const { data: conversation, error } = await supabase
    .from('conversations')
    .insert({ kind, title: cleanTitle, created_by: authData.user.id })
    .select('id')
    .single();

  if (error) throw error;

  const uniqueIds = [...new Set(participantIds)].filter((id) => id !== authData.user.id);
  if (kind === 'direct' && uniqueIds.length !== 1) {
    await supabase.from('conversations').delete().eq('id', conversation.id);
    throw new Error('DIRECT_CHAT_REQUIRES_ONE_OTHER_PARTICIPANT');
  }
  if (kind === 'group' && uniqueIds.length < 1) {
    await supabase.from('conversations').delete().eq('id', conversation.id);
    throw new Error('GROUP_REQUIRES_MEMBERS');
  }
  if (uniqueIds.length) {
    const { error: membersError } = await supabase
      .from('conversation_members')
      .insert(uniqueIds.map((userId) => ({
        conversation_id: conversation.id,
        user_id: userId,
        role: 'member',
      })));
    if (membersError) {
      await supabase.from('conversations').delete().eq('id', conversation.id);
      throw membersError;
    }
  }

  return conversation.id as string;
}
