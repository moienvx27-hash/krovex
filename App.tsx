import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable,
  SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './src/lib/supabase';
import ChatScreen from './src/features/chat/ChatScreen';
import SettingsScreen from './src/features/settings/SettingsScreen';
import {
  createDirectConversation, findUserByUsername, listMyConversations,
  type ConversationSummary, type PublicProfile,
} from './src/features/chat/api';

type Mode = 'login' | 'signup';
type Tab = 'chats' | 'contacts' | 'calls' | 'stories';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [tab, setTab] = useState<Tab>('chats');
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversation, setActiveConversation] = useState<{ id: string; title: string } | null>(null);
  const [searchUsername, setSearchUsername] = useState('');
  const [foundUser, setFoundUser] = useState<PublicProfile | null>(null);
  const [searchBusy, setSearchBusy] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    }).catch(() => setLoading(false));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (!next) {
        setActiveConversation(null);
        setConversations([]);
      }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    let active = true;
    setBusy(true);
    listMyConversations(session.user.id)
      .then(rows => { if (active) setConversations(rows); })
      .catch(error => { if (active) setNotice(error instanceof Error ? error.message : 'بارگذاری گفتگوها ناموفق بود.'); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [session]);

  const submitAuth = async () => {
    setNotice('');
    if (!supabase) {
      setNotice('اتصال Supabase تنظیم نشده است. فایل .env.local را تکمیل کنید.');
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || password.length < 10) {
      setNotice('ایمیل معتبر و رمز عبور حداقل ۱۰ کاراکتری وارد کنید.');
      return;
    }
    if (mode === 'signup' && !/^[a-z0-9_]{3,24}$/.test(username.trim().toLowerCase())) {
      setNotice('نام کاربری باید ۳ تا ۲۴ حرف کوچک انگلیسی، عدد یا زیرخط باشد.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { username: username.trim().toLowerCase(), full_name: fullName.trim() } },
        });
        if (error) throw error;
        setNotice(data.session ? 'حساب ساخته شد.' : 'حساب ثبت شد. اگر تأیید ایمیل فعال باشد، صندوق ورودی خود را بررسی کنید.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) throw error;
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'عملیات ورود ناموفق بود.');
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.auth.signOut();
    setBusy(false);
    setNotice(error?.message ?? 'از حساب خارج شدید.');
  };

  const searchUser = async () => {
    setSearchBusy(true);
    setFoundUser(null);
    setNotice('');
    try {
      const result = await findUserByUsername(searchUsername);
      setFoundUser(result);
      if (!result) setNotice('کاربری با این نام کاربری پیدا نشد.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'جست‌وجو ناموفق بود.');
    } finally {
      setSearchBusy(false);
    }
  };

  const openDirectChat = async (profile: PublicProfile) => {
    setBusy(true);
    setNotice('');
    try {
      const id = await createDirectConversation(profile.id);
      setActiveConversation({ id, title: profile.full_name || profile.username || 'گفتگوی خصوصی' });
      setTab('chats');
      const rows = await listMyConversations(session!.user.id);
      setConversations(rows);
      setFoundUser(null);
      setSearchUsername('');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'ساخت گفتگو ناموفق بود.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <View style={styles.splash}>
      <View style={styles.logo}><Text style={styles.logoText}>K</Text></View>
      <Text style={styles.brand}>KROVEX</Text>
      <ActivityIndicator size="large" color="#24b8d5" />
    </View>;
  }

  if (!session) {
    return <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.authWrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.authHeader}>
          <View style={styles.logo}><Text style={styles.logoText}>K</Text></View>
          <Text style={styles.brand}>KROVEX</Text>
          <Text style={styles.subtitle}>ارتباط هوشمند، ساده و امن</Text>
        </View>
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>{mode === 'login' ? 'ورود به حساب' : 'ساخت حساب جدید'}</Text>
          {mode === 'signup' && <>
            <TextInput value={fullName} onChangeText={setFullName} placeholder="نام نمایشی" placeholderTextColor="#81939b" style={styles.input} />
            <TextInput value={username} onChangeText={setUsername} autoCapitalize="none" placeholder="نام کاربری انگلیسی" placeholderTextColor="#81939b" style={styles.input} />
          </>}
          <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="ایمیل" placeholderTextColor="#81939b" style={styles.input} />
          <TextInput value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === 'signup' ? 'new-password' : 'password'} placeholder="رمز عبور (حداقل ۱۰ کاراکتر)" placeholderTextColor="#81939b" style={styles.input} />
          <Pressable disabled={busy} onPress={submitAuth} style={({ pressed }) => [styles.primary, pressed && styles.pressed, busy && styles.disabled]}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>{mode === 'login' ? 'ورود' : 'ثبت‌نام'}</Text>}
          </Pressable>
          <Pressable onPress={() => { setMode(mode === 'login' ? 'signup' : 'login'); setNotice(''); }}>
            <Text style={styles.switchText}>{mode === 'login' ? 'حساب نداری؟ ثبت‌نام کن' : 'قبلاً حساب ساخته‌ای؟ وارد شو'}</Text>
          </Pressable>
          {!!notice && <Text style={styles.notice}>{notice}</Text>}
          {!supabase && <Text style={styles.warning}>برای اتصال واقعی، متغیرهای محیطی Supabase لازم‌اند.</Text>}
        </View>
        <Text style={styles.footer}>KROVEX • نسخه توسعه</Text>
      </KeyboardAvoidingView>
    </SafeAreaView>;
  }

  if (activeConversation) {
    return <ChatScreen
      conversationId={activeConversation.id}
      userId={session.user.id}
      title={activeConversation.title}
      onBack={() => setActiveConversation(null)}
    />;
  }

  if (showSettings) {
    return <SettingsScreen userId={session.user.id} onBack={() => setShowSettings(false)} />;
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'chats', label: 'گفتگوها' },
    { key: 'contacts', label: 'مخاطبین' },
    { key: 'calls', label: 'تماس‌ها' },
    { key: 'stories', label: 'استوری' },
  ];

  return <SafeAreaView style={styles.safe}>
    <View style={styles.topbar}>
      <View><Text style={styles.topBrand}>KROVEX</Text><Text style={styles.topCaption}>پیام‌رسان</Text></View>
      <View style={styles.topActions}>
        <Pressable onPress={() => setShowSettings(true)} style={styles.exit}><Text style={styles.exitText}>تنظیمات</Text></Pressable>
        <Pressable onPress={signOut} style={styles.exit}><Text style={styles.exitText}>خروج</Text></Pressable>
      </View>
    </View>
    <ScrollView contentContainerStyle={styles.homeContent} keyboardShouldPersistTaps="handled">
      <View style={styles.tabs}>
        {tabs.map(item => <Pressable key={item.key} onPress={() => setTab(item.key)} style={[styles.tab, tab === item.key && styles.activeTab]}>
          <Text style={[styles.tabText, tab === item.key && styles.activeTabText]}>{item.label}</Text>
        </Pressable>)}
      </View>

      {tab === 'chats' && <>
        <Text style={styles.sectionTitle}>گفتگوهای شما</Text>
        {busy && <ActivityIndicator color="#087b69" />}
        {conversations.map(item => <Pressable key={item.id} onPress={() => setActiveConversation({
          id: item.id, title: item.title || (item.kind === 'direct' ? 'گفتگوی خصوصی' : item.kind === 'group' ? 'گروه KROVEX' : 'کانال KROVEX'),
        })} style={styles.conversation}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{item.kind === 'direct' ? '↔' : item.kind === 'group' ? 'G' : 'C'}</Text></View>
          <View style={styles.conversationInfo}>
            <Text style={styles.conversationTitle}>{item.title || (item.kind === 'direct' ? 'گفتگوی خصوصی' : item.kind === 'group' ? 'گروه' : 'کانال')}</Text>
            <Text style={styles.conversationMeta}>{item.last_message_at ? new Date(item.last_message_at).toLocaleString() : 'گفتگوی تازه'}</Text>
          </View>
        </Pressable>)}
        {!busy && conversations.length === 0 && <View style={styles.empty}>
          <Text style={styles.emptyTitle}>هنوز گفتگویی نداری</Text>
          <Text style={styles.emptyText}>از بخش مخاطبین، نام کاربری دوستت را جست‌وجو کن و گفتگو را شروع کن.</Text>
        </View>}
      </>}

      {tab === 'contacts' && <>
        <Text style={styles.sectionTitle}>پیدا کردن کاربر</Text>
        <TextInput value={searchUsername} onChangeText={setSearchUsername} autoCapitalize="none" placeholder="نام کاربری دقیق (مثلاً krovex_user)" placeholderTextColor="#81939b" style={styles.input} />
        <Pressable onPress={searchUser} disabled={searchBusy} style={[styles.primary, searchBusy && styles.disabled]}>
          {searchBusy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>جست‌وجو</Text>}
        </Pressable>
        {foundUser && <View style={styles.profileResult}>
          <View style={styles.avatar}><Text style={styles.avatarText}>K</Text></View>
          <View style={styles.conversationInfo}>
            <Text style={styles.conversationTitle}>{foundUser.full_name || foundUser.username}</Text>
            <Text style={styles.conversationMeta}>@{foundUser.username}{foundUser.is_verified ? '  ✓' : ''}</Text>
          </View>
          <Pressable onPress={() => openDirectChat(foundUser)} style={styles.startChat}><Text style={styles.startChatText}>پیام</Text></Pressable>
        </View>}
        {!!notice && <Text style={styles.notice}>{notice}</Text>}
      </>}

      {tab === 'calls' && <View style={styles.empty}><Text style={styles.emptyTitle}>تماس‌ها</Text><Text style={styles.emptyText}>زیرساخت تماس صوتی و تصویری هنوز پیاده‌سازی نشده است.</Text></View>}
      {tab === 'stories' && <View style={styles.empty}><Text style={styles.emptyTitle}>استوری‌ها</Text><Text style={styles.emptyText}>بخش استوری در مرحله توسعه است.</Text></View>}

      <View style={styles.aiCard}>
        <Text style={styles.aiTitle}>KROVEX AI</Text>
        <Text style={styles.aiText}>اپراتور هوشمند رسمی • در مرحله پیاده‌سازی</Text>
      </View>
    </ScrollView>
    {busy && <View style={styles.busyOverlay}><ActivityIndicator color="#fff" /></View>}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f4f8f8' },
  splash: { flex: 1, backgroundColor: '#071c24', alignItems: 'center', justifyContent: 'center', gap: 18 },
  logo: { width: 82, height: 82, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: '#087b69', borderWidth: 2, borderColor: '#27b9d4' },
  logoText: { color: '#fff', fontSize: 52, fontWeight: '900' },
  brand: { color: '#fff', fontSize: 27, fontWeight: '900', letterSpacing: 2, marginBottom: 16 },
  authWrap: { flex: 1, justifyContent: 'center', padding: 22 },
  authHeader: { alignItems: 'center', marginBottom: 28 },
  subtitle: { color: '#6f858d', fontSize: 14 },
  panel: { backgroundColor: '#fff', borderRadius: 22, padding: 20, borderWidth: 1, borderColor: '#e1ecea' },
  panelTitle: { color: '#17343d', fontSize: 21, fontWeight: '800', textAlign: 'right', marginBottom: 16 },
  input: { backgroundColor: '#f4f8f8', color: '#17343d', borderWidth: 1, borderColor: '#e0eae8', borderRadius: 13, paddingHorizontal: 14, paddingVertical: 13, textAlign: 'right', marginBottom: 11 },
  primary: { backgroundColor: '#087b69', borderRadius: 13, padding: 15, alignItems: 'center', marginTop: 4 },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  pressed: { opacity: 0.82 },
  disabled: { opacity: 0.55 },
  switchText: { color: '#087b69', textAlign: 'center', fontWeight: '700', marginTop: 17 },
  notice: { color: '#42616a', textAlign: 'center', marginTop: 14, lineHeight: 22 },
  warning: { color: '#a66b12', textAlign: 'center', marginTop: 12, lineHeight: 22 },
  footer: { color: '#9aabb0', textAlign: 'center', marginTop: 24, fontSize: 12 },
  topbar: { paddingHorizontal: 20, paddingVertical: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e3ecea', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topBrand: { color: '#087b69', fontWeight: '900', fontSize: 21, letterSpacing: 1 },
  topCaption: { color: '#8a9ba1', fontSize: 11, marginTop: 2 },
  exit: { backgroundColor: '#eef7f5', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9 },
  exitText: { color: '#087b69', fontWeight: '800' },
  topActions: { flexDirection: 'row', gap: 8 },
  homeContent: { padding: 18, gap: 16, paddingBottom: 36 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  tab: { flexGrow: 1, padding: 12, borderRadius: 12, backgroundColor: '#e8f0ef', alignItems: 'center' },
  activeTab: { backgroundColor: '#087b69' },
  tabText: { color: '#42616a', fontWeight: '700' },
  activeTabText: { color: '#fff' },
  sectionTitle: { color: '#17343d', fontWeight: '900', fontSize: 20, textAlign: 'right' },
  conversation: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e3ecea' },
  avatar: { width: 46, height: 46, borderRadius: 16, backgroundColor: '#e5f5f1', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#087b69', fontWeight: '900', fontSize: 20 },
  conversationInfo: { flex: 1 },
  conversationTitle: { color: '#17343d', fontWeight: '800', textAlign: 'right', fontSize: 15 },
  conversationMeta: { color: '#82949a', textAlign: 'right', fontSize: 12, marginTop: 4 },
  empty: { backgroundColor: '#fff', borderRadius: 18, padding: 24, borderWidth: 1, borderColor: '#e3ecea', alignItems: 'center' },
  emptyTitle: { color: '#17343d', fontWeight: '800', fontSize: 18, marginBottom: 9 },
  emptyText: { color: '#758a91', textAlign: 'center', lineHeight: 23 },
  profileResult: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e3ecea', marginTop: 12 },
  startChat: { backgroundColor: '#087b69', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 11 },
  startChatText: { color: '#fff', fontWeight: '800' },
  aiCard: { backgroundColor: '#e8f5f8', borderColor: '#cdebf0', borderWidth: 1, borderRadius: 18, padding: 18 },
  aiTitle: { color: '#087b9b', fontWeight: '900', fontSize: 19, textAlign: 'right' },
  aiText: { color: '#587780', textAlign: 'right', marginTop: 5 },
  busyOverlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#0005', alignItems: 'center', justifyContent: 'center' },
});
