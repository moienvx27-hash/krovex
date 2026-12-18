import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable,
  SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './src/lib/supabase';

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

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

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
        if (!data.session) {
          setNotice('حساب ثبت شد. اگر تأیید ایمیل فعال باشد، صندوق ورودی خود را بررسی کنید.');
        } else {
          setNotice('حساب ساخته شد.');
        }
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

  const tabs: { key: Tab; label: string }[] = [
    { key: 'chats', label: 'گفتگوها' },
    { key: 'contacts', label: 'مخاطبین' },
    { key: 'calls', label: 'تماس‌ها' },
    { key: 'stories', label: 'استوری' },
  ];

  return <SafeAreaView style={styles.safe}>
    <View style={styles.topbar}>
      <View><Text style={styles.topBrand}>KROVEX</Text><Text style={styles.topCaption}>پیام‌رسان</Text></View>
      <Pressable onPress={signOut} style={styles.exit}><Text style={styles.exitText}>خروج</Text></Pressable>
    </View>
    <ScrollView contentContainerStyle={styles.homeContent}>
      <View style={styles.welcome}>
        <Text style={styles.welcomeTitle}>خوش آمدی</Text>
        <Text style={styles.welcomeText}>{session.user.email ?? 'حساب KROVEX'}</Text>
      </View>
      <View style={styles.tabs}>
        {tabs.map(item => <Pressable key={item.key} onPress={() => setTab(item.key)} style={[styles.tab, tab === item.key && styles.activeTab]}>
          <Text style={[styles.tabText, tab === item.key && styles.activeTabText]}>{item.label}</Text>
        </Pressable>)}
      </View>
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>{tabs.find(item => item.key === tab)?.label}</Text>
        <Text style={styles.emptyText}>زیرساخت این بخش در حال اتصال به هسته پیام‌رسان است. هنوز گفتگوی واقعی برای نمایش وجود ندارد.</Text>
      </View>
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
  homeContent: { padding: 18, gap: 16 },
  welcome: { backgroundColor: '#087b69', borderRadius: 18, padding: 20 },
  welcomeTitle: { color: '#fff', fontWeight: '900', fontSize: 22, textAlign: 'right' },
  welcomeText: { color: '#d8f4ed', textAlign: 'right', marginTop: 5 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  tab: { flexGrow: 1, padding: 12, borderRadius: 12, backgroundColor: '#e8f0ef', alignItems: 'center' },
  activeTab: { backgroundColor: '#087b69' },
  tabText: { color: '#42616a', fontWeight: '700' },
  activeTabText: { color: '#fff' },
  empty: { backgroundColor: '#fff', borderRadius: 18, padding: 24, borderWidth: 1, borderColor: '#e3ecea', alignItems: 'center' },
  emptyTitle: { color: '#17343d', fontWeight: '800', fontSize: 18, marginBottom: 9 },
  emptyText: { color: '#758a91', textAlign: 'center', lineHeight: 23 },
  aiCard: { backgroundColor: '#e8f5f8', borderColor: '#cdebf0', borderWidth: 1, borderRadius: 18, padding: 18 },
  aiTitle: { color: '#087b9b', fontWeight: '900', fontSize: 19, textAlign: 'right' },
  aiText: { color: '#587780', textAlign: 'right', marginTop: 5 },
  busyOverlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#0005', alignItems: 'center', justifyContent: 'center' },
});