import { supabase } from '../../lib/supabase';
import type { Message } from './types';

export type MessageChange =
  | { type: 'INSERT' | 'UPDATE'; message: Message }
  | { type: 'DELETE'; messageId: string };

export function subscribeToConversationMessages(
  conversationId: string,
  onChange: (change: MessageChange) => void,
) {
  const channel = supabase
    .channel(`krovex:conversation:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          const oldRow = payload.old as Partial<Message>;
          if (oldRow.id) onChange({ type: 'DELETE', messageId: oldRow.id });
          return;
        }
        onChange({
          type: payload.eventType,
          message: payload.new as Message,
        });
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
