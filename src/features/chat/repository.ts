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

export interface MessageCursor { createdAt: string; id: string; }

export async function listMessages(
  conversationId: string,
  before?: MessageCursor,
): Promise<Message[]> {
  const query = supabase
    .from('messages')
    .select('id,conversation_id,sender_id,client_message_id,kind,body,reply_to_id,created_at,edited_at,deleted_at,metadata')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(PAGE_SIZE);

  const { data, error } = before
    ? await query.or(`created_at.lt.${before.createdAt},and(created_at.eq.${before.createdAt},id.lt.${before.id})`)
    : await query;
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

export async function markMessageRead(messageId: string): Promise<void> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error('AUTH_REQUIRED');

  const now = new Date().toISOString();
  const { error } = await supabase
    .from('message_receipts')
    .upsert(
      { message_id: messageId, user_id: authData.user.id, delivered_at: now, read_at: now },
      { onConflict: 'message_id,user_id' },
    );
  if (error) throw error;
}

export async function editMessage(messageId: string, body: string): Promise<void> {
  const normalized = body.trim();
  if (!normalized || normalized.length > 20000) throw new Error('MESSAGE_LENGTH_INVALID');
  const { error } = await supabase
    .from('messages')
    .update({ body: normalized })
    .eq('id', messageId);
  if (error) throw error;
}

export async function deleteMessageForEveryone(messageId: string): Promise<void> {
  const { error } = await supabase
    .from('messages')
    .update({ body: '', deleted_at: new Date().toISOString() })
    .eq('id', messageId);
  if (error) throw error;
}

export async function addConversationMembers(
  conversationId: string,
  userIds: string[],
): Promise<void> {
  const uniqueIds = [...new Set(userIds)];
  if (uniqueIds.length === 0 || uniqueIds.length > 199) {
    throw new Error('INVALID_MEMBER_COUNT');
  }
  const { error } = await supabase
    .from('conversation_members')
    .insert(uniqueIds.map((userId) => ({
      conversation_id: conversationId,
      user_id: userId,
      role: 'member',
    })));
  if (error) throw error;
}

export async function removeConversationMember(
  conversationId: string,
  userId: string,
): Promise<void> {
  const { error } = await supabase
    .from('conversation_members')
    .delete()
    .eq('conversation_id', conversationId)
    .eq('user_id', userId);
  if (error) throw error;
}
