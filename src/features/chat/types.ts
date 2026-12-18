export type ConversationKind = 'direct' | 'group' | 'channel';
export type ConversationRole = 'owner' | 'admin' | 'member';
export type MessageKind = 'text' | 'image' | 'file' | 'audio' | 'video' | 'system';

export interface Conversation {
  id: string;
  kind: ConversationKind;
  title: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  last_message_at: string | null;
}

export interface ConversationMember {
  conversation_id: string;
  user_id: string;
  role: ConversationRole;
  joined_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  client_message_id: string;
  kind: MessageKind;
  body: string;
  reply_to_id: string | null;
  created_at: string;
  edited_at: string | null;
  deleted_at: string | null;
  metadata: Record<string, unknown>;
}

export interface MessageAttachment {
  id: string;
  message_id: string;
  conversation_id: string;
  uploaded_by: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  byte_size: number;
  created_at: string;
}
