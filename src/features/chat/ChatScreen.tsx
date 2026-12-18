import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, FlatList, Pressable, SafeAreaView, StyleSheet,
  Text, TextInput, View,
} from 'react-native';
import type { ChatMessage } from './api';
import { listMessages, sendTextMessage, subscribeToConversation } from './api';

type Props = {
  conversationId: string;
  userId: string;
  title?: string;
  onBack: () => void;
};

function newClientMessageId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, token => {
    const random = Math.floor(Math.random() * 16);
    const value = token === 'x' ? random : ((random & 0x3) | 0x8);
    return value.toString(16);
  });
}

export default function ChatScreen({ conversationId, userId, title = 'گفتگو', onBack }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    const next = await listMessages(conversationId);
    setMessages(next);
  }, [conversationId]);

  useEffect(() => {
    let active = true;
    let stop: (() => void) | undefined;

    const start = async () => {
      try {
        stop = await subscribeToConversation(conversationId, () => {
          if (active) void refresh().catch(reason => setError(
            reason instanceof Error ? reason.message : 'به‌روزرسانی گفتگو ناموفق بود.',
          ));
        });
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'اتصال زنده گفتگو ناموفق بود.');
      }
      try {
        await refresh();
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'بارگذاری پیام‌ها ناموفق بود.');
      } finally {
        if (active) setLoading(false);
        else stop?.();
      }
    };

    void start();
    return () => { active = false; stop?.(); };
  }, [conversationId, refresh]);

  const send = async () => {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError('');
    try {
      const sent = await sendTextMessage(conversationId, userId, newClientMessageId(), body);
      setMessages(current => current.some(item => item.id === sent.id) ? current : [...current, sent]);
      setDraft('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'ارسال پیام انجام نشد.');
    } finally {
      setSending(false);
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const mine = item.sender_id === userId;
    return <View style={[styles.messageRow, mine ? styles.mineRow : styles.theirRow]}>
      <View style={[styles.bubble, mine ? styles.mineBubble : styles.theirBubble]}>
        <Text style={[styles.messageText, mine && styles.mineText]}>{item.body}</Text>
        <Text style={[styles.time, mine && styles.mineTime]}>
          {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    </View>;
  };

  return <SafeAreaView style={styles.safe}>
    <View style={styles.header}>
      <Pressable onPress={onBack} style={styles.back}><Text style={styles.backText}>بازگشت</Text></Pressable>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.headerSpacer} />
    </View>
    {loading ? <View style={styles.center}><ActivityIndicator size="large" color="#087b69" /></View> :
      <FlatList
        style={styles.list}
        contentContainerStyle={styles.listContent}
        data={messages}
        keyExtractor={item => item.id}
        renderItem={renderMessage}
        ListEmptyComponent={<Text style={styles.empty}>هنوز پیامی در این گفتگو نیست.</Text>}
      />
    }
    {!!error && <Text style={styles.error}>{error}</Text>}
    <View style={styles.composer}>
      <TextInput
        value={draft}
        onChangeText={setDraft}
        placeholder="پیام بنویس..."
        placeholderTextColor="#81939b"
        multiline
        maxLength={20000}
        style={styles.input}
      />
      <Pressable onPress={send} disabled={sending || !draft.trim()} style={[styles.send, (sending || !draft.trim()) && styles.disabled]}>
        {sending ? <ActivityIndicator color="#fff" /> : <Text style={styles.sendText}>ارسال</Text>}
      </Pressable>
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f4f8f8' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e3ecea' },
  back: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, backgroundColor: '#eef7f5' },
  backText: { color: '#087b69', fontWeight: '800' },
  title: { color: '#17343d', fontSize: 17, fontWeight: '800' },
  headerSpacer: { width: 52 },
  list: { flex: 1 },
  listContent: { padding: 14, flexGrow: 1, justifyContent: 'flex-end' },
  messageRow: { width: '100%', marginVertical: 4, flexDirection: 'row' },
  mineRow: { justifyContent: 'flex-end' },
  theirRow: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '84%', paddingHorizontal: 13, paddingTop: 10, paddingBottom: 6, borderRadius: 16 },
  mineBubble: { backgroundColor: '#087b69', borderBottomRightRadius: 5 },
  theirBubble: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e1ecea', borderBottomLeftRadius: 5 },
  messageText: { color: '#17343d', fontSize: 15, lineHeight: 22, textAlign: 'right' },
  mineText: { color: '#fff' },
  time: { color: '#8a9ba1', fontSize: 10, textAlign: 'left', marginTop: 4 },
  mineTime: { color: '#d3eee7' },
  empty: { color: '#82949a', textAlign: 'center', marginVertical: 30 },
  error: { color: '#a44b43', textAlign: 'center', paddingHorizontal: 12, paddingVertical: 6 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 10, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e3ecea' },
  input: { flex: 1, maxHeight: 120, minHeight: 44, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: '#f4f8f8', borderRadius: 14, color: '#17343d', textAlign: 'right' },
  send: { backgroundColor: '#087b69', paddingHorizontal: 17, minHeight: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  sendText: { color: '#fff', fontWeight: '800' },
  disabled: { opacity: 0.5 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
