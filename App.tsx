import { useEffect, useState } from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { isSupabaseConfigured, supabase } from './src/lib/supabase';

type BackendState = 'checking' | 'ready' | 'needs-config' | 'unavailable';

export default function App() {
  const [state, setState] = useState<BackendState>(
    isSupabaseConfigured ? 'checking' : 'needs-config',
  );

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    supabase.auth.getSession()
      .then(({ error }) => {
        if (active) setState(error ? 'unavailable' : 'ready');
      })
      .catch(() => {
        if (active) setState('unavailable');
      });
    return () => { active = false; };
  }, []);

  const message = {
    checking: 'در حال بررسی اتصال امن به زیرساخت…',
    ready: 'زیرساخت احراز هویت پاسخ می‌دهد. برای فعال‌سازی گفتگوها، ثبت‌نام و ورود باید تکمیل شود.',
    'needs-config': 'تنظیمات اتصال پروژه هنوز در فایل محیطی قرار نگرفته است.',
    unavailable: 'اتصال به زیرساخت برقرار نشد. تنظیمات و وضعیت سرویس باید بررسی شود.',
  }[state];

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.mark}><Text style={styles.markText}>K</Text></View>
        <Text style={styles.brand}>KROVEX</Text>
        <Text style={styles.heading}>هسته پیام‌رسان</Text>
        <Text style={styles.body}>{message}</Text>
        {state === 'checking' ? <ActivityIndicator size="small" /> : null}
        <Text style={styles.footer}>نسخه زیرساختی ۰.۱ · Android / Web</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f4f8f7' },
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  mark: { width: 68, height: 68, borderRadius: 20, backgroundColor: '#056653', alignItems: 'center', justifyContent: 'center' },
  markText: { color: '#fff', fontSize: 38, fontWeight: '900' },
  brand: { marginTop: 16, color: '#056653', fontSize: 26, fontWeight: '900', letterSpacing: 2 },
  heading: { marginTop: 32, color: '#172b35', fontSize: 20, fontWeight: '700' },
  body: { marginTop: 12, maxWidth: 420, color: '#5d7078', fontSize: 14, lineHeight: 25, textAlign: 'center' },
  footer: { position: 'absolute', bottom: 24, color: '#8a9a9f', fontSize: 11 },
});
