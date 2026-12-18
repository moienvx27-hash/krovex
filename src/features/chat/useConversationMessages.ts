import { useCallback, useEffect, useRef, useState } from 'react';
import * as Crypto from 'expo-crypto';
import { supabase } from '../../lib/supabase';
import { listMessages, sendTextMessage } from './repository';
import { subscribeToConversationMessages } from './realtime';
import type { Message } from './types';

function mergeMessage(current: Message[], incoming: Message): Message[] {
  const withoutDuplicate = current.filter(
    (item) =>
      item.id !== incoming.id &&
      item.client_message_id !== incoming.client_message_id,
  );
  return [...withoutDuplicate, incoming].sort((a, b) => {
    const byTime = a.created_at.localeCompare(b.created_at);
    return byTime || a.id.localeCompare(b.id);
  });
}

export function useConversationMessages(conversationId: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    setMessages([]);
    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToConversationMessages(conversationId, (change) => {
      if (!mounted.current) return;
      if (change.type === 'DELETE') {
        setMessages((current) => current.filter((item) => item.id !== change.messageId));
      } else {
        setMessages((current) => mergeMessage(current, change.message));
      }
    });

    void listMessages(conversationId)
      .then((initial) => {
        if (mounted.current) {
          setMessages((current) =>
            initial.reduce(mergeMessage, current),
          );
        }
      })
      .catch((cause: unknown) => {
        if (mounted.current) {
          setError(cause instanceof Error ? cause.message : 'MESSAGES_LOAD_FAILED');
        }
      })
      .finally(() => {
        if (mounted.current) setLoading(false);
      });

    return () => {
      mounted.current = false;
      unsubscribe();
    };
  }, [conversationId]);

  const send = useCallback(async (body: string, replyToId?: string) => {
    const normalized = body.trim();
    if (!normalized) return;
    setError(null);

    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!authData.user) throw new Error('AUTH_REQUIRED');

    const clientMessageId = Crypto.randomUUID();
    const optimistic: Message = {
      id: clientMessageId,
      conversation_id: conversationId,
      sender_id: authData.user.id,
      client_message_id: clientMessageId,
      kind: 'text',
      body: normalized,
      reply_to_id: replyToId ?? null,
      created_at: new Date().toISOString(),
      edited_at: null,
      deleted_at: null,
      metadata: {},
    };

    setMessages((current) => mergeMessage(current, optimistic));
    try {
      const saved = await sendTextMessage(
        conversationId,
        normalized,
        replyToId,
        clientMessageId,
      );
      setMessages((current) => mergeMessage(current, saved));
      return saved;
    } catch (cause) {
      setMessages((current) =>
        current.filter((item) => item.client_message_id !== clientMessageId),
      );
      setError(cause instanceof Error ? cause.message : 'MESSAGE_SEND_FAILED');
      throw cause;
    }
  }, [conversationId]);

  return { messages, loading, error, send };
}
