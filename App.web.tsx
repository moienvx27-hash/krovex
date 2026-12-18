import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet,
  Text, TextInput, View,
} from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './src/lib/supabase';
import ChatScreen from './src/features/chat/ChatScreen';
import SettingsScreen from './src/features/settings/SettingsScreen';
import SocialHubScreen from './src/features/social/SocialHubScreen';
import {
  createDirectConversation, findUserByUsername, listMyConversations,
  type ConversationSummary, type PublicProfile,
} from './src/features/chat/api';

type Page = 'home' | 'chats' | 'contacts' | 'stories' | 'calls' | 'channels' | 'ai';
type AuthMode = 'login' | 'signup';

const navItems: { key: Page; title: string; icon: string; hint: string }[] = [
  { key: 'chats', title: 'گفتگوها', icon: '◉', hint: 'پیام‌های خصوصی و گروهی' },
  { key: 'contacts', title: 'مخاطبین', icon: '♙', hint: 'پیدا کردن کاربران' },
  { key: 'stories', title: 'استوری و اجتماعی', icon: '◌', hint: 'پست‌ها و وضعیت‌ها' },
  { key: 'calls', title: 'تماس‌ها', icon: '⌕', hint: 'در حال توسعه' },
  { key: 'channels', title: 'کانال‌ها', icon: '▤', hint: 'در حال توسعه' },
  { key: 'ai', title: 'KROVEX AI', icon: '✳', hint: 'دستیار هوشمند؛ به‌زودی' },
];

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState<Page>('home');
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [showAuth, setShowAuth] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversation, setActiveConversation] = useState<{ id: string; title: string } | null>(null);
  const [searchUsername, setSearchUsername] = useState('');
  const [foundUser, setFoundUser] = useState<PublicProfile | null>(null);
  const [searchBusy, setSearchBusy] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    }).catch(() => setLoading(false));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (!next) { setActiveConversation(null); setConversations([]); setPage('home'); }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    let active = true;
    setBusy(true);
    listMyConversations()
      .then(rows => { if (active) setConversations(rows); })
      .catch(error => { if (active) setNotice(error instanceof Error ? error.message : 'بارگذاری گفتگوها ناموفق بود.'); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [session]);

  const submitAuth = async () => {
    setNotice('');
    if (!supabase) { setNotice('اتصال سرور هنوز تنظیم نشده است.'); return; }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || password.length < 10) { setNotice('ایمیل معتبر و رمز عبور حداقل ۱۰ کاراکتری وارد کنید.'); return; }
    if (authMode === 'signup' && !/^[a-z0-9_]{3,24}$/.test(username.trim().toLowerCase())) {
      setNotice('نام کاربری باید ۳ تا ۲۴ حرف کوچک انگلیسی، عدد یا زیرخط باشد.'); return;
    }
    setBusy(true);
    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail, password,
          options: { data: { username: username.trim().toLowerCase(), full_name: fullName.trim() } },
        });
        if (error) throw error;
        setNotice(data.session ? 'حساب ساخته شد.' : 'ثبت‌نام انجام شد؛ در صورت درخواست سرور، ایمیل را تأیید کنید.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) throw error;
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'ورود یا ثبت‌نام ناموفق بود.');
    } finally { setBusy(false); }
  };

  const signOut = async () => {
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.auth.signOut();
    setBusy(false);
    setNotice(error?.message ?? 'از حساب خارج شدید.');
  };

  const searchUser = async () => {
    setSearchBusy(true); setFoundUser(null); setNotice('');
    try {
      const result = await findUserByUsername(searchUsername);
      setFoundUser(result);
      if (!result) setNotice('کاربری با این نام کاربری پیدا نشد.');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'جست‌وجو ناموفق بود.'); }
    finally { setSearchBusy(false); }
  };

  const openDirectChat = async (profile: PublicProfile) => {
    setBusy(true); setNotice('');
    try {
      const id = await createDirectConversation(profile.id);
      setActiveConversation({ id, title: profile.full_name || profile.username || 'گفتگوی خصوصی' });
      setPage('chats');
      setConversations(await listMyConversations());
      setFoundUser(null); setSearchUsername('');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'ساخت گفتگو ناموفق بود.'); }
    finally { setBusy(false); }
  };

  if (loading) return <SafeAreaView style={s.loading}><View style={s.brandMark}><Text style={s.brandMarkText}>K</Text></View><Text style={s.brandName}>KROVEX</Text><ActivityIndicator color="#28c8ad" /></SafeAreaView>;

  if (!session) {
    return <SafeAreaView style={s.publicRoot}>
      <View style={s.publicNav}>
        <View style={s.brandLine}><View style={s.smallMark}><Text style={s.smallMarkText}>K</Text></View><Text style={s.navBrand}>KROVEX</Text></View>
        <View style={s.navLinks}><Text style={s.navLink}>پیام‌رسان هوشمند</Text><Text style={s.navLink}>امکانات</Text><Text style={s.navLink}>درباره ما</Text></View>
        <Pressable onPress={() => { setShowAuth(true); setAuthMode('login'); }} style={s.navButton}><Text style={s.navButtonText}>ورود به وب‌اپ</Text></Pressable>
      </View>
      {!showAuth ? <ScrollView contentContainerStyle={s.landingScroll}>
        <View style={s.hero}>
          <View style={s.heroCopy}>
            <Text style={s.eyebrow}>A NEW WAY TO CONNECT</Text>
            <Text style={s.heroTitle}>ارتباطاتت،{ '\n' }یک قدم جلوتر.</Text>
            <Text style={s.heroText}>KROVEX در حال ساخت تجربه‌ای یکپارچه برای گفتگو، اشتراک‌گذاری لحظه‌ها و ابزارهای هوشمند است؛ از مرورگر و موبایل.</Text>
            <View style={s.heroActions}>
              <Pressable onPress={() => { setShowAuth(true); setAuthMode('signup'); }} style={s.heroPrimary}><Text style={s.heroPrimaryText}>ساخت حساب کاربری</Text></Pressable>
              <Pressable onPress={() => { setShowAuth(true); setAuthMode('login'); }} style={s.heroSecondary}><Text style={s.heroSecondaryText}>ورود به حساب</Text></Pressable>
            </View>
            <Text style={s.heroNote}>نسخه توسعه • امکانات به‌تدریج فعال می‌شوند</Text>
          </View>
          <View style={s.preview}>
            <View style={s.previewTop}><View style={s.previewDots}><Text style={s.previewDot}>●</Text><Text style={s.previewDot}>●</Text><Text style={s.previewDot}>●</Text></View><Text style={s.previewLabel}>KROVEX MESSENGER</Text></View>
            <View style={s.previewBody}>
              <View style={s.previewSidebar}><View style={s.previewAvatar}><Text style={s.previewAvatarText}>K</Text></View><View style={s.previewLineWide}/><View style={s.previewLine}/><View style={s.previewLine}/><View style={s.previewLine}/></View>
              <View style={s.previewChat}><Text style={s.previewChatTitle}>گفتگوهای شما</Text><View style={s.previewBubble}><Text style={s.previewBubbleText}>سلام! به کرووکس خوش اومدی 👋</Text></View><View style={s.previewBubbleMine}><Text style={s.previewBubbleText}>خوشحالم اینجام!</Text></View><View style={s.previewComposer}><Text style={s.previewComposerText}>پیام بنویس...</Text></View></View>
            </View>
            <View style={s.previewFooter}><Text style={s.previewFooterText}>PRIVATE CHATS  •  SOCIAL  •  AI</Text></View>
          </View>
        </View>
        <View style={s.featuresSection}>
          <Text style={s.sectionEyebrow}>ONE PLATFORM, MANY POSSIBILITIES</Text>
          <Text style={s.sectionTitle}>همه‌چیز برای ارتباط بهتر</Text>
          <Text style={s.sectionIntro}>قابلیت‌های اصلی KROVEX در حال توسعه و تکمیل هستند.</Text>
          <View style={s.featureGrid}>
            {[
              ['◉','گفتگوهای خصوصی','پیام‌رسانی سریع با به‌روزرسانی زنده؛ هسته چت در حال تکمیل است.'],
              ['♙','مخاطبین و شناسه','پیدا کردن کاربران با نام کاربری اختصاصی.'],
              ['▤','گروه‌ها و کانال‌ها','فضاهای جمعی و اطلاع‌رسانی؛ توسعه مرحله‌ای.'],
              ['◌','استوری و پست','اشتراک لحظه‌ها و محتوای اجتماعی؛ نسخه متنی اولیه.'],
              ['✳','KROVEX AI','دستیار هوشمند درون برنامه؛ هنوز فعال نشده است.'],
              ['◇','حریم خصوصی','طراحی با توجه به کنترل دسترسی و امنیت حساب.'],
            ].map(([icon,title,desc]) => <View key={title} style={s.featureCard}><View style={s.featureIcon}><Text style={s.featureIconText}>{icon}</Text></View><Text style={s.featureTitle}>{title}</Text><Text style={s.featureText}>{desc}</Text></View>)}
          </View>
        </View>
        <View style={s.bottomCta}><Text style={s.bottomCtaTitle}>به جمع سازندگان آینده ارتباط بپیوند.</Text><Text style={s.bottomCtaText}>KROVEX هنوز در نسخه توسعه است؛ با تکمیل هر بخش، امکانات بیشتری در دسترس قرار می‌گیرد.</Text><Pressable onPress={() => { setShowAuth(true); setAuthMode('signup'); }} style={s.heroPrimary}><Text style={s.heroPrimaryText}>شروع با KROVEX</Text></Pressable></View>
        <Text style={s.copyright}>© KROVEX • نسخه توسعه</Text>
      </ScrollView> : <View style={s.authOuter}>
        <View style={s.authCard}>
          <View style={s.authLogo}><View style={s.brandMark}><Text style={s.brandMarkText}>K</Text></View><Text style={s.authBrand}>KROVEX</Text><Text style={s.authSubtitle}>ارتباط هوشمند، ساده و امن</Text></View>
          <Text style={s.authTitle}>{authMode === 'login' ? 'به حساب خود وارد شوید' : 'حساب KROVEX بسازید'}</Text>
          {authMode === 'signup' && <>
            <TextInput value={fullName} onChangeText={setFullName} placeholder="نام نمایشی" placeholderTextColor="#82979b" style={s.field}/>
            <TextInput value={username} onChangeText={setUsername} autoCapitalize="none" placeholder="نام کاربری انگلیسی" placeholderTextColor="#82979b" style={s.field}/>
          </>}
          <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="ایمیل" placeholderTextColor="#82979b" style={s.field}/>
          <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="رمز عبور (حداقل ۱۰ کاراکتر)" placeholderTextColor="#82979b" style={s.field}/>
          <Pressable disabled={busy} onPress={submitAuth} style={[s.heroPrimary,s.authSubmit,busy && s.dim]}>{busy ? <ActivityIndicator color="#fff"/> : <Text style={s.heroPrimaryText}>{authMode === 'login' ? 'ورود' : 'ثبت‌نام'}</Text>}</Pressable>
          {!!notice && <Text style={s.notice}>{notice}</Text>}
          <Pressable onPress={() => { setAuthMode(authMode === 'login' ? 'signup' : 'login'); setNotice(''); }}><Text style={s.authSwitch}>{authMode === 'login' ? 'حساب نداری؟ ثبت‌نام کن' : 'قبلاً حساب ساخته‌ای؟ وارد شو'}</Text></Pressable>
          <Pressable onPress={() => { setShowAuth(false); setNotice(''); }}><Text style={s.backHome}>بازگشت به صفحه اصلی</Text></Pressable>
          {!supabase && <Text style={s.notice}>اتصال Supabase تنظیم نشده است.</Text>}
        </View>
      </View>}
    </SafeAreaView>;
  }

  if (activeConversation) return <ChatScreen conversationId={activeConversation.id} userId={session.user.id} title={activeConversation.title} onBack={() => setActiveConversation(null)} />;
  if (showSettings) return <SettingsScreen userId={session.user.id} onBack={() => setShowSettings(false)} />;

  return <SafeAreaView style={s.appRoot}>
    <View style={s.appTopbar}>
      <View style={s.brandLine}><View style={s.smallMark}><Text style={s.smallMarkText}>K</Text></View><View><Text style={s.navBrand}>KROVEX</Text><Text style={s.topCaption}>WEB MESSENGER</Text></View></View>
      <View style={s.topRight}><Text style={s.accountText}>{session.user.email || 'حساب KROVEX'}</Text><Pressable onPress={() => setShowSettings(true)} style={s.topAction}><Text style={s.topActionText}>تنظیمات</Text></Pressable><Pressable onPress={signOut} style={s.topAction}><Text style={s.topActionText}>خروج</Text></Pressable></View>
    </View>
    <View style={s.appLayout}>
      <View style={s.sidebar}>
        <Text style={s.sideCaption}>منوی اصلی</Text>
        {navItems.map(item => <Pressable key={item.key} onPress={() => { setPage(item.key); setNotice(''); }} style={[s.navItem,page===item.key&&s.navItemActive]}>
          <Text style={[s.navIcon,page===item.key&&s.navIconActive]}>{item.icon}</Text><View style={s.navItemCopy}><Text style={[s.navItemTitle,page===item.key&&s.navItemTitleActive]}>{item.title}</Text><Text style={s.navItemHint}>{item.hint}</Text></View>
        </Pressable>)}
        <View style={s.sideBottom}><Text style={s.sideVersion}>KROVEX WEB • 0.1.0</Text><Text style={s.sideVersion}>نسخه آزمایشی</Text></View>
      </View>
      <ScrollView style={s.mainScroll} contentContainerStyle={s.mainContent}>
        {page === 'chats' && <>
          <View style={s.pageHeading}><Text style={s.pageTitle}>گفتگوها</Text><Text style={s.pageSub}>پیام‌های خصوصی شما در یک نگاه</Text></View>
          {busy && <ActivityIndicator color="#159b83"/>}
          {conversations.map(item => <Pressable key={item.id} onPress={() => setActiveConversation({id:item.id,title:item.title || 'گفتگوی KROVEX'})} style={s.conversation}>
            <View style={s.conversationAvatar}><Text style={s.conversationAvatarText}>{item.kind==='direct'?'↔':item.kind==='group'?'G':'C'}</Text></View>
            <View style={s.conversationInfo}><Text style={s.conversationTitle}>{item.title || (item.kind==='direct'?'گفتگوی خصوصی':item.kind==='group'?'گروه':'کانال')}</Text><Text style={s.conversationMeta}>{item.last_message_at ? new Date(item.last_message_at).toLocaleString('fa-IR') : 'گفتگوی تازه'}</Text></View><Text style={s.openArrow}>‹</Text>
          </Pressable>)}
          {!busy && conversations.length===0 && <View style={s.emptyCard}><Text style={s.emptyTitle}>هنوز گفتگویی نداری</Text><Text style={s.emptyText}>از بخش مخاطبین، نام کاربری دوستت را جست‌وجو کن و اولین گفتگو را شروع کن.</Text><Pressable onPress={()=>setPage('contacts')} style={s.inlineButton}><Text style={s.inlineButtonText}>پیدا کردن مخاطب</Text></Pressable></View>}
        </>}
        {page === 'contacts' && <>
          <View style={s.pageHeading}><Text style={s.pageTitle}>مخاطبین</Text><Text style={s.pageSub}>با نام کاربری، افراد را در KROVEX پیدا کن.</Text></View>
          <View style={s.searchPanel}><Text style={s.panelTitle}>جست‌وجوی کاربر</Text><TextInput value={searchUsername} onChangeText={setSearchUsername} autoCapitalize="none" placeholder="نام کاربری، مثل krovex_user" placeholderTextColor="#82979b" style={s.field}/><Pressable onPress={searchUser} disabled={searchBusy} style={s.heroPrimary}>{searchBusy?<ActivityIndicator color="#fff"/>:<Text style={s.heroPrimaryText}>جست‌وجو</Text>}</Pressable></View>
          {foundUser && <View style={s.userResult}><View style={s.conversationAvatar}><Text style={s.conversationAvatarText}>K</Text></View><View style={s.conversationInfo}><Text style={s.conversationTitle}>{foundUser.full_name || foundUser.username}</Text><Text style={s.conversationMeta}>@{foundUser.username}{foundUser.is_verified?' ✓':''}</Text></View><Pressable onPress={()=>openDirectChat(foundUser)} style={s.inlineButton}><Text style={s.inlineButtonText}>ارسال پیام</Text></Pressable></View>}
          {!!notice && <Text style={s.notice}>{notice}</Text>}
        </>}
        {page === 'stories' && <><View style={s.pageHeading}><Text style={s.pageTitle}>فضای اجتماعی</Text><Text style={s.pageSub}>پست‌ها و استوری‌های عمومی</Text></View><SocialHubScreen/></>}
        {page === 'calls' && <FeaturePlaceholder title="تماس‌های صوتی و تصویری" description="رابط این بخش در برنامه پیش‌بینی شده است؛ تماس زنده هنوز به زیرساخت WebRTC متصل نشده."/>}
        {page === 'channels' && <FeaturePlaceholder title="کانال‌ها و گروه‌ها" description="ساختار گفتگوهای گروهی و کانال‌ها در بک‌اند در حال توسعه است؛ مدیریت کامل اعضا و انتشار هنوز آماده انتشار عمومی نیست."/>}
        {page === 'ai' && <FeaturePlaceholder title="KROVEX AI" description="دستیار هوشمند اختصاصی KROVEX در نقشه راه قرار دارد. اتصال مدل و سهمیه‌های رایگان و ویژه هنوز فعال نشده‌اند."/>}
        {!!notice && page !== 'contacts' && <Text style={s.notice}>{notice}</Text>}
      </ScrollView>
      <View style={s.rightRail}><View style={s.railCard}><Text style={s.railEyebrow}>YOUR SPACE</Text><Text style={s.railTitle}>به KROVEX خوش آمدی</Text><Text style={s.railText}>نسخه وب برای استفاده در مرورگر طراحی شده و همراه با نسخه موبایل توسعه پیدا می‌کند.</Text></View><View style={s.railCard}><Text style={s.railTitle}>وضعیت توسعه</Text><Text style={s.railText}>گفتگوی متنی و جست‌وجوی نام کاربری به سرویس متصل‌اند. برخی بخش‌ها هنوز نمایشی یا در حال توسعه‌اند.</Text></View></View>
    </View>
  </SafeAreaView>;
}

function FeaturePlaceholder({title,description}:{title:string;description:string}) {
  return <View style={s.emptyCard}><View style={s.featureIcon}><Text style={s.featureIconText}>✦</Text></View><Text style={s.emptyTitle}>{title}</Text><Text style={s.emptyText}>{description}</Text><View style={s.soonPill}><Text style={s.soonText}>در حال توسعه</Text></View></View>;
}

const s = StyleSheet.create({
  loading:{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:'#071d22',gap:14},brandMark:{width:54,height:54,borderRadius:18,backgroundColor:'#0c6257',borderWidth:1,borderColor:'#48d4b6',alignItems:'center',justifyContent:'center'},brandMarkText:{color:'#fff',fontSize:31,fontWeight:'900'},brandName:{color:'#f4fbf9',fontSize:24,fontWeight:'900',letterSpacing:4},
  publicRoot:{flex:1,backgroundColor:'#f5f8f7'},publicNav:{height:76,paddingHorizontal: '6%',backgroundColor:'#071d22',flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:'#173b3b'},brandLine:{flexDirection:'row',alignItems:'center',gap:10},smallMark:{width:38,height:38,borderRadius:13,backgroundColor:'#0e6357',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#4bd4b5'},smallMarkText:{color:'#fff',fontSize:22,fontWeight:'900'},navBrand:{color:'#f5fbf9',fontSize:18,fontWeight:'900',letterSpacing:2},navLinks:{flexDirection:'row',gap:28},navLink:{color:'#b8ceca',fontSize:13,fontWeight:'700'},navButton:{backgroundColor:'#0e806d',paddingHorizontal:18,paddingVertical:11,borderRadius:11},navButtonText:{color:'#fff',fontWeight:'800',fontSize:13},
  landingScroll:{paddingBottom:40},hero:{backgroundColor:'#081f25',paddingHorizontal:'8%',paddingVertical:72,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:44,minHeight:480},heroCopy:{flex:1,maxWidth:540},eyebrow:{color:'#58cdb2',fontSize:11,fontWeight:'900',letterSpacing:2,textAlign:'right'},heroTitle:{color:'#f4faf8',fontSize:54,fontWeight:'900',lineHeight:68,textAlign:'right',marginTop:18},heroText:{color:'#afc8c4',fontSize:16,lineHeight:30,textAlign:'right',marginTop:16},heroActions:{flexDirection:'row',justifyContent:'flex-start',gap:12,marginTop:25},heroPrimary:{backgroundColor:'#087b69',paddingHorizontal:22,paddingVertical:14,borderRadius:12,alignItems:'center',justifyContent:'center',minHeight:48},heroPrimaryText:{color:'#fff',fontWeight:'900',fontSize:14},heroSecondary:{borderWidth:1,borderColor:'#47716c',paddingHorizontal:22,paddingVertical:13,borderRadius:12,alignItems:'center',justifyContent:'center'},heroSecondaryText:{color:'#d7e8e3',fontWeight:'800',fontSize:14},heroNote:{color:'#789692',fontSize:11,textAlign:'right',marginTop:18},
  preview:{flex:1,maxWidth:520,minWidth:280,backgroundColor:'#102e32',borderRadius:22,borderWidth:1,borderColor:'#2b5553',padding:12,shadowColor:'#000',shadowOpacity:.2,shadowRadius:30,elevation:10},previewTop:{height:34,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},previewDots:{flexDirection:'row',gap:5},previewDot:{fontSize:9,color:'#5f9387'},previewLabel:{color:'#8eada5',fontSize:9,fontWeight:'900',letterSpacing:1},previewBody:{height:250,flexDirection:'row',backgroundColor:'#f3f8f6',borderRadius:13,overflow:'hidden'},previewSidebar:{width:'26%',backgroundColor:'#e4eeea',alignItems:'center',padding:12,gap:14},previewAvatar:{width:38,height:38,borderRadius:13,backgroundColor:'#0d6255',alignItems:'center',justifyContent:'center'},previewAvatarText:{color:'#fff',fontWeight:'900',fontSize:21},previewLineWide:{height:7,width:'85%',borderRadius:5,backgroundColor:'#9ab8ad'},previewLine:{height:6,width:'68%',borderRadius:5,backgroundColor:'#c0d2cb'},previewChat:{flex:1,padding:14,gap:14},previewChatTitle:{color:'#183c3a',fontWeight:'900',textAlign:'right'},previewBubble:{alignSelf:'flex-start',backgroundColor:'#fff',padding:10,borderRadius:12,maxWidth:'85%'},previewBubbleMine:{alignSelf:'flex-end',backgroundColor:'#087b69',padding:10,borderRadius:12,maxWidth:'85%'},previewBubbleText:{fontSize:10,color:'#26433e'},previewComposer:{marginTop:'auto',padding:10,backgroundColor:'#fff',borderRadius:9},previewComposerText:{color:'#8ba09a',fontSize:10,textAlign:'right'},previewFooter:{paddingTop:13,alignItems:'center'},previewFooterText:{color:'#78a59a',fontSize:9,fontWeight:'900',letterSpacing:1},
  featuresSection:{paddingHorizontal:'8%',paddingVertical:64,alignItems:'center'},sectionEyebrow:{color:'#0b927b',fontSize:10,fontWeight:'900',letterSpacing:2},sectionTitle:{color:'#143b39',fontSize:32,fontWeight:'900',marginTop:10},sectionIntro:{color:'#708681',fontSize:14,marginTop:8,textAlign:'center'},featureGrid:{width:'100%',flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:16,marginTop:32},featureCard:{width:280,minHeight:170,backgroundColor:'#fff',borderWidth:1,borderColor:'#e0eae6',borderRadius:18,padding:20,alignItems:'flex-end'},featureIcon:{width:42,height:42,borderRadius:13,backgroundColor:'#e5f4ef',alignItems:'center',justifyContent:'center'},featureIconText:{color:'#087b69',fontSize:20,fontWeight:'900'},featureTitle:{color:'#193c3a',fontSize:16,fontWeight:'900',marginTop:13,textAlign:'right'},featureText:{color:'#718681',fontSize:12,lineHeight:21,textAlign:'right',marginTop:7},bottomCta:{marginHorizontal:'8%',padding:34,borderRadius:20,backgroundColor:'#0a2d2c',alignItems:'center',gap:12},bottomCtaTitle:{color:'#f3faf7',fontSize:24,fontWeight:'900',textAlign:'center'},bottomCtaText:{color:'#b4ccc3',fontSize:13,textAlign:'center',lineHeight:24},copyright:{textAlign:'center',color:'#8a9b96',fontSize:11,padding:24},
  authOuter:{flex:1,alignItems:'center',justifyContent:'center',padding:24,backgroundColor:'#edf4f1'},authCard:{width:'100%',maxWidth:450,backgroundColor:'#fff',borderRadius:22,borderWidth:1,borderColor:'#dce9e4',padding:28,gap:13},authLogo:{alignItems:'center',gap:8},authBrand:{color:'#153c38',fontSize:21,fontWeight:'900',letterSpacing:3},authSubtitle:{color:'#82958e',fontSize:12},authTitle:{color:'#183c39',fontSize:21,fontWeight:'900',textAlign:'right',marginTop:10},field:{width:'100%',minHeight:48,backgroundColor:'#f6f9f8',borderWidth:1,borderColor:'#e0eae6',borderRadius:11,paddingHorizontal:14,paddingVertical:12,color:'#173d39',textAlign:'right',marginTop:8},authSubmit:{marginTop:8},notice:{color:'#a24b43',fontSize:12,lineHeight:20,textAlign:'right',marginTop:8},authSwitch:{color:'#087b69',fontWeight:'800',textAlign:'center',padding:9},backHome:{color:'#7b918a',fontSize:12,textAlign:'center',padding:5},
  appRoot:{flex:1,backgroundColor:'#f2f6f4'},appTopbar:{height:70,backgroundColor:'#071d22',paddingHorizontal:26,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:'#1c4141'},topCaption:{color:'#75a49a',fontSize:9,letterSpacing:1,fontWeight:'800'},topRight:{flexDirection:'row',alignItems:'center',gap:12},accountText:{color:'#b8ccc7',fontSize:12},topAction:{paddingHorizontal:13,paddingVertical:9,borderRadius:9,backgroundColor:'#123b39'},topActionText:{color:'#d8e9e3',fontSize:12,fontWeight:'800'},
  appLayout:{flex:1,flexDirection:'row'},sidebar:{width:250,backgroundColor:'#0a2529',padding:18,borderRightWidth:1,borderRightColor:'#1b4240'},sideCaption:{color:'#6f9d92',fontSize:10,fontWeight:'900',textAlign:'right',marginBottom:14,letterSpacing:1},navItem:{flexDirection:'row',alignItems:'center',gap:12,padding:12,borderRadius:12,marginBottom:6},navItemActive:{backgroundColor:'#16433e',borderWidth:1,borderColor:'#27685a'},navIcon:{color:'#82a9a0',fontSize:19,width:25,textAlign:'center'},navIconActive:{color:'#5de0bc'},navItemCopy:{flex:1},navItemTitle:{color:'#d0e0db',fontSize:13,fontWeight:'800',textAlign:'right'},navItemTitleActive:{color:'#fff'},navItemHint:{color:'#78948c',fontSize:10,textAlign:'right',marginTop:3},sideBottom:{marginTop:'auto',paddingTop:20},sideVersion:{color:'#63857e',fontSize:10,textAlign:'right',marginTop:4},
  mainScroll:{flex:1},mainContent:{width:'100%',maxWidth:900,alignSelf:'center',padding:28,gap:14},pageHeading:{marginBottom:10},pageTitle:{color:'#173c38',fontSize:27,fontWeight:'900',textAlign:'right'},pageSub:{color:'#82958e',fontSize:12,textAlign:'right',marginTop:6},conversation:{flexDirection:'row',alignItems:'center',gap:13,padding:14,backgroundColor:'#fff',borderRadius:14,borderWidth:1,borderColor:'#e1ebe6'},conversationAvatar:{width:46,height:46,borderRadius:15,backgroundColor:'#e2f3ed',alignItems:'center',justifyContent:'center'},conversationAvatarText:{color:'#087b69',fontSize:20,fontWeight:'900'},conversationInfo:{flex:1},conversationTitle:{color:'#183e39',fontSize:14,fontWeight:'900',textAlign:'right'},conversationMeta:{color:'#84968f',fontSize:11,textAlign:'right',marginTop:5},openArrow:{fontSize:24,color:'#8ca29a'},emptyCard:{backgroundColor:'#fff',borderWidth:1,borderColor:'#e0eae5',borderRadius:18,padding:30,alignItems:'center',gap:12,marginTop:20},emptyTitle:{color:'#173d38',fontSize:20,fontWeight:'900',textAlign:'center'},emptyText:{color:'#7b9088',fontSize:13,lineHeight:23,textAlign:'center',maxWidth:440},inlineButton:{backgroundColor:'#e5f4ee',paddingHorizontal:16,paddingVertical:11,borderRadius:10,marginTop:6},inlineButtonText:{color:'#087b69',fontSize:12,fontWeight:'900'},searchPanel:{backgroundColor:'#fff',padding:20,borderRadius:17,borderWidth:1,borderColor:'#e0eae5',gap:10},panelTitle:{color:'#173d38',fontSize:16,fontWeight:'900',textAlign:'right'},userResult:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:'#fff',padding:15,borderRadius:14,borderWidth:1,borderColor:'#dce9e3'},rightRail:{width:270,backgroundColor:'#eaf1ed',padding:16,gap:14,borderLeftWidth:1,borderLeftColor:'#dce7e1'},railCard:{backgroundColor:'#fff',padding:16,borderRadius:15,borderWidth:1,borderColor:'#dfe9e3',gap:8},railEyebrow:{color:'#0b927b',fontSize:9,fontWeight:'900',letterSpacing:1},railTitle:{color:'#173d38',fontSize:14,fontWeight:'900',textAlign:'right'},railText:{color:'#7a8f87',fontSize:11,lineHeight:20,textAlign:'right'},dim:{opacity:.5},soonPill:{backgroundColor:'#fff4dd',paddingHorizontal:12,paddingVertical:7,borderRadius:20},soonText:{color:'#9a6b24',fontSize:11,fontWeight:'900'}
});
