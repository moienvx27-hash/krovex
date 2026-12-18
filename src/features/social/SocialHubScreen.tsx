import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  discoverLiveStreams, getActiveStatuses, getPublicFeed, publishPost, publishStatus,
  type KrovexPost, type KrovexStatus, type LiveStream,
} from './api';

type Mode = 'post' | 'status';

export default function SocialHubScreen() {
  const [mode, setMode] = useState<Mode>('post');
  const [draft, setDraft] = useState('');
  const [posts, setPosts] = useState<KrovexPost[]>([]);
  const [statuses, setStatuses] = useState<KrovexStatus[]>([]);
  const [liveStreams, setLiveStreams] = useState<LiveStream[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    const [nextPosts, nextStatuses, nextLive] = await Promise.all([
      getPublicFeed(), getActiveStatuses(), discoverLiveStreams(),
    ]);
    setPosts(nextPosts);
    setStatuses(nextStatuses);
    setLiveStreams(nextLive);
  }, []);

  useEffect(() => {
    let active = true;
    refresh().catch(error => {
      if (active) setNotice(error instanceof Error ? error.message : 'بارگذاری بخش اجتماعی انجام نشد.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refresh]);

  const publish = async () => {
    const body = draft.trim();
    if (!body || publishing) return;
    setPublishing(true);
    setNotice('');
    try {
      if (mode === 'post') await publishPost({ body, visibility: 'public' });
      else await publishStatus({ body, audience: 'public' });
      setDraft('');
      setNotice(mode === 'post' ? 'پستت منتشر شد.' : 'وضعیتت منتشر شد و پس از ۲۴ ساعت منقضی می‌شود.');
      await refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'انتشار انجام نشد.');
    } finally {
      setPublishing(false);
    }
  };

  return <View style={styles.root}>
    <View style={styles.hero}>
      <Text style={styles.eyebrow}>KROVEX / SOCIAL</Text>
      <Text style={styles.title}>فضای اجتماعی</Text>
      <Text style={styles.subtitle}>لحظه‌ها، گفتگوها و پخش‌های زنده در یک تجربه‌ی یکپارچه</Text>
    </View>

    <View style={styles.composer}>
      <View style={styles.modeRow}>
        <Pressable onPress={() => setMode('post')} style={[styles.mode, mode === 'post' && styles.modeActive]}>
          <Text style={[styles.modeText, mode === 'post' && styles.modeTextActive]}>پست عمومی</Text>
        </Pressable>
        <Pressable onPress={() => setMode('status')} style={[styles.mode, mode === 'status' && styles.modeActive]}>
          <Text style={[styles.modeText, mode === 'status' && styles.modeTextActive]}>استوری ۲۴ ساعته</Text>
        </Pressable>
      </View>
      <TextInput
        value={draft}
        onChangeText={setDraft}
        multiline
        maxLength={mode === 'post' ? 10000 : 5000}
        placeholder={mode === 'post' ? 'چه چیزی می‌خواهی با همه به اشتراک بگذاری؟' : 'یک لحظه کوتاه را ثبت کن...'}
        placeholderTextColor="#82939a"
        style={styles.input}
      />
      <View style={styles.composerFooter}>
        <Text style={styles.counter}>{draft.length.toLocaleString('fa-IR')} کاراکتر</Text>
        <Pressable onPress={publish} disabled={!draft.trim() || publishing} style={[styles.publish, (!draft.trim() || publishing) && styles.disabled]}>
          {publishing ? <ActivityIndicator color="#fff" /> : <Text style={styles.publishText}>انتشار</Text>}
        </Pressable>
      </View>
      {!!notice && <Text style={styles.notice}>{notice}</Text>}
    </View>

    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>استوری‌های فعال</Text>
      <Text style={styles.sectionMeta}>{statuses.length.toLocaleString('fa-IR')}</Text>
    </View>
    {loading ? <ActivityIndicator color="#087b69" /> : statuses.length === 0
      ? <Text style={styles.empty}>هنوز استوری عمومی فعالی وجود ندارد.</Text>
      : statuses.map(status => <View key={status.id} style={styles.statusCard}>
        <View style={styles.statusMark}><Text style={styles.statusMarkText}>K</Text></View>
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle}>استوری کاربر</Text>
          <Text style={styles.cardText}>{status.body || 'محتوای رسانه‌ای'}</Text>
          <Text style={styles.meta}>انقضا: {new Date(status.expires_at).toLocaleString('fa-IR')}</Text>
        </View>
      </View>)
    }

    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>جدیدترین پست‌ها</Text>
      <Text style={styles.sectionMeta}>{posts.length.toLocaleString('fa-IR')}</Text>
    </View>
    {posts.length === 0 && !loading
      ? <Text style={styles.empty}>هنوز پست عمومی‌ای منتشر نشده است.</Text>
      : posts.map(post => <View key={post.id} style={styles.postCard}>
        <View style={styles.postTop}>
          <View style={styles.avatar}><Text style={styles.avatarText}>K</Text></View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>عضو KROVEX</Text>
            <Text style={styles.meta}>{new Date(post.created_at).toLocaleString('fa-IR')}</Text>
          </View>
          <Text style={styles.publicTag}>عمومی</Text>
        </View>
        <Text style={styles.postBody}>{post.body || 'رسانه‌ی پیوست‌شده'}</Text>
      </View>)}

    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>پخش‌های زنده</Text>
      <Text style={styles.sectionMeta}>{liveStreams.length.toLocaleString('fa-IR')}</Text>
    </View>
    {liveStreams.length === 0
      ? <Text style={styles.empty}>در حال حاضر پخش زنده‌ی عمومی فعالی نیست.</Text>
      : liveStreams.map(stream => <View key={stream.id} style={styles.liveCard}>
        <View style={styles.liveDot} />
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle}>{stream.title}</Text>
          <Text style={styles.meta}>{stream.viewer_count.toLocaleString('fa-IR')} بیننده • {stream.description}</Text>
        </View>
        <Text style={styles.liveLabel}>LIVE</Text>
      </View>)}

    <Pressable onPress={() => { setLoading(true); refresh().catch(error => setNotice(error instanceof Error ? error.message : 'به‌روزرسانی ناموفق بود.')).finally(() => setLoading(false)); }} style={styles.refresh}>
      <Text style={styles.refreshText}>به‌روزرسانی محتوا</Text>
    </Pressable>
    <Text style={styles.disclaimer}>نکته: پخش زنده در این نسخه فقط فهرست و اطلاعات اتاق را نمایش می‌دهد؛ انتقال واقعی صدا و تصویر پس از پیاده‌سازی WebRTC اضافه می‌شود.</Text>
  </View>;
}

const styles = StyleSheet.create({
  root: { gap: 13, paddingBottom: 20 },
  hero: { backgroundColor: '#09252b', borderRadius: 22, padding: 20, borderWidth: 1, borderColor: '#17434a' },
  eyebrow: { color: '#65c8b2', fontSize: 10, fontWeight: '900', letterSpacing: 2, textAlign: 'right' },
  title: { color: '#f5fbfa', fontSize: 24, fontWeight: '900', textAlign: 'right', marginTop: 8 },
  subtitle: { color: '#a7c2c1', textAlign: 'right', lineHeight: 22, marginTop: 6 },
  composer: { backgroundColor: '#fff', borderRadius: 19, padding: 14, borderWidth: 1, borderColor: '#dfeae7', gap: 10 },
  modeRow: { flexDirection: 'row', gap: 8 },
  mode: { flex: 1, paddingVertical: 10, borderRadius: 11, backgroundColor: '#f0f5f4', alignItems: 'center' },
  modeActive: { backgroundColor: '#087b69' },
  modeText: { color: '#55716f', fontWeight: '800' },
  modeTextActive: { color: '#fff' },
  input: { minHeight: 92, maxHeight: 180, backgroundColor: '#f7faf9', borderRadius: 13, padding: 13, color: '#17343d', textAlign: 'right', textAlignVertical: 'top', borderWidth: 1, borderColor: '#e5eeec' },
  composerFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  counter: { color: '#8b9c9f', fontSize: 11 },
  publish: { backgroundColor: '#087b69', borderRadius: 11, paddingHorizontal: 22, paddingVertical: 11, minWidth: 88, alignItems: 'center' },
  publishText: { color: '#fff', fontWeight: '900' },
  disabled: { opacity: 0.45 },
  notice: { color: '#53736e', textAlign: 'right', lineHeight: 21 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 9 },
  sectionTitle: { color: '#17343d', fontSize: 17, fontWeight: '900', textAlign: 'right' },
  sectionMeta: { color: '#7e9495', fontWeight: '800' },
  empty: { backgroundColor: '#fff', borderRadius: 14, padding: 16, color: '#82949a', textAlign: 'center', borderWidth: 1, borderColor: '#e5eeec' },
  statusCard: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: '#fff', borderRadius: 15, padding: 13, borderWidth: 1, borderColor: '#dfeae7' },
  statusMark: { width: 46, height: 46, borderRadius: 16, backgroundColor: '#0b4a43', borderWidth: 2, borderColor: '#65c8b2', alignItems: 'center', justifyContent: 'center' },
  statusMarkText: { color: '#fff', fontSize: 20, fontWeight: '900' },
  cardBody: { flex: 1, gap: 4 },
  cardTitle: { color: '#17343d', textAlign: 'right', fontWeight: '900' },
  cardText: { color: '#415f63', textAlign: 'right', lineHeight: 22 },
  meta: { color: '#82949a', textAlign: 'right', fontSize: 11 },
  postCard: { backgroundColor: '#fff', borderRadius: 17, padding: 14, borderWidth: 1, borderColor: '#dfeae7', gap: 12 },
  postTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#e3f3ee', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#087b69', fontSize: 18, fontWeight: '900' },
  publicTag: { color: '#087b69', backgroundColor: '#e7f5f0', borderRadius: 9, overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 5, fontSize: 10, fontWeight: '800' },
  postBody: { color: '#29474c', textAlign: 'right', lineHeight: 24, fontSize: 15 },
  liveCard: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: '#fff', borderRadius: 15, padding: 13, borderWidth: 1, borderColor: '#eadfdf' },
  liveDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#d74e55' },
  liveLabel: { color: '#c33e4a', fontSize: 11, fontWeight: '900' },
  refresh: { alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#e7f2ef' },
  refreshText: { color: '#087b69', fontWeight: '900' },
  disclaimer: { color: '#89999d', textAlign: 'right', fontSize: 11, lineHeight: 19 },
});
