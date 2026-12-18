import { supabase } from '../../lib/supabase';
import type { Message } from './types';

export function subscribeToConversationMessages(
  conversationId: string,
  onMessage: (message: Message) => void,
) {
  const channel = supabase
    .channel(`krovex:conversation:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => onMessage(payload.new as Message),
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
