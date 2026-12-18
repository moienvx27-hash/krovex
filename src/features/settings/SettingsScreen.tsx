import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { getOrCreateSettings, saveSettings, type KrovexSettings } from './api';

type Props = { userId: string; onBack: () => void };

export default function SettingsScreen({ userId, onBack }: Props) {
  const [settings, setSettings] = useState<KrovexSettings | null>(null);
  const [localeInput, setLocaleInput] = useState('fa');
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    getOrCreateSettings(userId)
      .then(value => {
        if (active) {
          setSettings(value);
          setLocaleInput(value.locale);
        }
      })
      .catch(error => { if (active) setNotice(error instanceof Error ? error.message : 'تنظیمات بارگذاری نشد.'); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [userId]);

  const save = async (changes: Partial<Omit<KrovexSettings, 'user_id'>>) => {
    setSaving(true);
    setNotice('');
    try {
      const updated = await saveSettings(userId, changes);
      setSettings(updated);
      setLocaleInput(updated.locale);
      setNotice('تنظیمات ذخیره شد.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'ذخیره تنظیمات ناموفق بود.');
    } finally {
      setSaving(false);
    }
  };

  if (busy) return <View style={styles.center}><ActivityIndicator size="large" color="#087b69" /></View>;
  if (!settings) return <SafeAreaView style={styles.safe}><Text style={styles.notice}>{notice || 'تنظیمات در دسترس نیست.'}</Text></SafeAreaView>;

  return <SafeAreaView style={styles.safe}>
    <View style={styles.header}>
      <Pressable onPress={onBack} style={styles.back}><Text style={styles.backText}>بازگشت</Text></Pressable>
      <Text style={styles.title}>تنظیمات KROVEX</Text>
    </View>
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.heading}>زبان برنامه</Text>
      <TextInput value={localeInput} onChangeText={setLocaleInput} autoCapitalize="none" placeholder="کد زبان، مثل fa یا en" style={styles.input} />
      <Pressable onPress={() => save({ locale: localeInput.trim() })} style={styles.save}><Text style={styles.saveText}>ذخیره زبان</Text></Pressable>
      <Text style={styles.hint}>ساختار تنظیمات کد زبان را ذخیره می‌کند؛ ترجمه کامل همه زبان‌ها هنوز باید به برنامه اضافه شود.</Text>

      <Text style={styles.heading}>پوسته برنامه</Text>
      <View style={styles.options}>
        {(['light', 'dark', 'system'] as const).map(value => <Pressable key={value} onPress={() => save({ theme: value })} style={[styles.option, settings.theme === value && styles.selected]}>
          <Text style={[styles.optionText, settings.theme === value && styles.selectedText]}>{value === 'light' ? 'روشن' : value === 'dark' ? 'تاریک' : 'سیستم'}</Text>
        </Pressable>)}
      </View>

      <Text style={styles.heading}>رنگ تأکیدی</Text>
      <View style={styles.options}>
        {(['emerald', 'blue'] as const).map(value => <Pressable key={value} onPress={() => save({ accent_color: value })} style={[styles.option, settings.accent_color === value && styles.selected]}>
          <Text style={[styles.optionText, settings.accent_color === value && styles.selectedText]}>{value === 'emerald' ? 'سبز زمردی' : 'آبی'}</Text>
        </Pressable>)}
      </View>

      <Text style={styles.heading}>اندازه فونت</Text>
      <View style={styles.options}>
        {[0.9, 1, 1.1, 1.2, 1.3].map(value => <Pressable key={value} onPress={() => save({ font_scale: value })} style={[styles.option, settings.font_scale === value && styles.selected]}>
          <Text style={[styles.optionText, settings.font_scale === value && styles.selectedText]}>{Math.round(value * 100)}٪</Text>
        </Pressable>)}
      </View>

      <Text style={styles.heading}>اعلان‌ها و حریم خصوصی</Text>
      <Text style={styles.hint}>ساختار ذخیره ترجیحات آماده است؛ کنترل‌های کامل اعلان و حریم خصوصی در مرحله بعد متصل می‌شوند.</Text>
      {!!notice && <Text style={styles.notice}>{notice}</Text>}
      {saving && <ActivityIndicator color="#087b69" />}
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f4f8f8' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e3ecea' },
  back: { backgroundColor: '#eef7f5', padding: 9, borderRadius: 10 },
  backText: { color: '#087b69', fontWeight: '800' },
  title: { color: '#17343d', fontSize: 18, fontWeight: '900' },
  content: { padding: 18, gap: 12, paddingBottom: 36 },
  heading: { color: '#17343d', fontSize: 17, fontWeight: '900', textAlign: 'right', marginTop: 10 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0eae8', borderRadius: 13, padding: 13, textAlign: 'right', color: '#17343d' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { backgroundColor: '#e8f0ef', borderRadius: 12, paddingHorizontal: 15, paddingVertical: 11 },
  selected: { backgroundColor: '#087b69' },
  optionText: { color: '#42616a', fontWeight: '700' },
  selectedText: { color: '#fff' },
  save: { backgroundColor: '#087b69', borderRadius: 12, padding: 12, alignItems: 'center' },
  saveText: { color: '#fff', fontWeight: '800' },
  hint: { color: '#7a8d94', textAlign: 'right', lineHeight: 22 },
  notice: { color: '#42616a', textAlign: 'center', marginTop: 8 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
