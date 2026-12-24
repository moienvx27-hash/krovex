let createClient;
try {
  ({ createClient } = await import('https://esm.sh/@supabase/supabase-js@2.57.0'));
} catch (primaryImportError) {
  try {
    ({ createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.0/+esm'));
  } catch (fallbackImportError) {
    const status = document.getElementById('authStatus');
    if (status) status.textContent = 'بارگذاری بخش ورود ناموفق بود. اتصال اینترنت یا دسترسی به سرویس را بررسی کن و صفحه را دوباره باز کن.';
    throw fallbackImportError;
  }
}
window.__krovexReady = true;
const SUPABASE_URL='https://idptmiyntxcleikqtswp.supabase.co';
const SUPABASE_KEY='sb_publishable_rJavpeh3GhCHeCSIkeJDVg_swXynLhd';
const db=createClient(SUPABASE_URL,SUPABASE_KEY);
const $=id=>document.getElementById(id);
let user=null, active=null, channel=null, presenceChannel=null, presenceUserId=null, conversations=[], messageIds=new Set(), signupMode=false;
let activeMessages=[];
let activeFilter='all';
const pendingMessageClientIds=new Map();
let activeLoadToken=null;
let conversationSwitchToken=null;
const say=(id,msg)=>$(id).textContent=msg;
function escapeHtml(s=''){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function showAuth(){ $('authView').classList.remove('hidden');$('appView').classList.add('hidden'); }
function showApp(){ $('authView').classList.add('hidden');$('appView').classList.remove('hidden'); }
function setWorkspaceTab(tab){
  document.querySelectorAll('[data-tab]').forEach(button=>{
    const selected=button.dataset.tab===tab;
    button.classList.toggle('active',selected);
    if(selected)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  });
  const chatVisible=tab==='chats';
  $('chatContent').hidden=!chatVisible;
  $('workspaceView').hidden=chatVisible;
  $('programsPanel').hidden=tab!=='programs';
  $('windowPanel').hidden=tab!=='window';
  $('settingsPanel').hidden=tab!=='settings';
  const labels={programs:['برنامه‌ها','ابزارها و قابلیت‌های KROVEX'],window:['پنجره','دسترسی سریع به امکانات'],settings:['تنظیمات','حساب کاربری و تنظیمات پیام‌رسان']};
  if(!chatVisible){
    say('workspaceTitle',labels[tab][0]);say('workspaceSubtitle',labels[tab][1]);closeDrawer();
  }else if(window.matchMedia('(max-width: 899px)').matches)openDrawer();
}

let accountSettings={theme:'dark',accent_color:'emerald',font_scale:1,font_family:'system',notification_preferences:{messages:true,groups:true,sounds:false},privacy_preferences:{}};
function applyAccountSettings(){
  const root=document.documentElement;
  root.dataset.theme=accountSettings.theme||'dark';
  root.dataset.accent=accountSettings.accent_color||'emerald';
  root.style.setProperty('--kx-font-scale',String(Number(accountSettings.font_scale)||1));
  root.style.setProperty('--kx-font-family',accountSettings.font_family==='Vazirmatn'?'Vazirmatn, Tahoma, sans-serif':accountSettings.font_family==='Inter'?'Inter, Arial, sans-serif':'Tahoma, "Segoe UI", Arial, sans-serif');
}
async function loadAccountSettings(profile=null){
  $('settingsCurrentEmail').textContent=user?.email||'—';
  if(profile){
    $('settingsFullName').value=profile.full_name||'';
    $('settingsBio').value=profile.bio||'';
  }
  const {data,error}=await db.from('user_settings').select('theme,accent_color,font_scale,font_family,notification_preferences,privacy_preferences').eq('user_id',user.id).maybeSingle();
  if(error){console.warn('Settings load failed:',error);say('appearanceStatus','تنظیمات ذخیره‌شده بارگذاری نشد؛ مقادیر پیش‌فرض فعال‌اند.');}
  else if(data){
    accountSettings={...accountSettings,...data,notification_preferences:{...accountSettings.notification_preferences,...(data.notification_preferences||{})},privacy_preferences:data.privacy_preferences||{}};
  }
  $('settingTheme').value=accountSettings.theme;
  $('settingAccent').value=accountSettings.accent_color;
  $('settingFont').value=accountSettings.font_family;
  $('settingFontScale').value=String(Math.round(Number(accountSettings.font_scale)*100));
  $('fontScaleValue').textContent=Math.round(Number(accountSettings.font_scale)*100)+'٪';
  $('notifyMessages').checked=accountSettings.notification_preferences.messages!==false;
  $('notifyGroups').checked=accountSettings.notification_preferences.groups!==false;
  $('notifySounds').checked=accountSettings.notification_preferences.sounds===true;
  applyAccountSettings();
}
let settingsSaveTimer=null;
async function saveAccountSettings(){
  if(!user)return;
  const payload={
    user_id:user.id,
    locale:'fa',
    theme:$('settingTheme').value,
    accent_color:$('settingAccent').value,
    font_scale:Number($('settingFontScale').value)/100,
    font_family:$('settingFont').value,
    notification_preferences:{messages:$('notifyMessages').checked,groups:$('notifyGroups').checked,sounds:$('notifySounds').checked},
    privacy_preferences:accountSettings.privacy_preferences||{},
    updated_at:new Date().toISOString()
  };
  accountSettings={...accountSettings,...payload};
  applyAccountSettings();
  say('appearanceStatus','در حال ذخیره تنظیمات…');
  const {error}=await db.from('user_settings').upsert(payload,{onConflict:'user_id'});
  say('appearanceStatus',error?'ذخیره تنظیمات ناموفق بود: '+error.message:'تنظیمات ذخیره شد.');
}
function scheduleSettingsSave(){
  clearTimeout(settingsSaveTimer);
  settingsSaveTimer=setTimeout(()=>saveAccountSettings().catch(error=>{console.error(error);say('appearanceStatus','ذخیره تنظیمات انجام نشد.');}),250);
}
$('settingTheme').addEventListener('change',scheduleSettingsSave);
$('settingAccent').addEventListener('change',scheduleSettingsSave);
$('settingFont').addEventListener('change',scheduleSettingsSave);
$('settingFontScale').addEventListener('input',()=>{$('fontScaleValue').textContent=$('settingFontScale').value+'٪';applyAccountSettings();});
$('settingFontScale').addEventListener('change',scheduleSettingsSave);
['notifyMessages','notifyGroups','notifySounds'].forEach(id=>$(id).addEventListener('change',scheduleSettingsSave));
$('saveProfileBtn').addEventListener('click',async()=>{
  if(!user)return;
  const full_name=$('settingsFullName').value.trim(),bio=$('settingsBio').value.trim();
  if(!full_name){say('profileSettingsStatus','نام نمایشی نمی‌تواند خالی باشد.');return;}
  const {error}=await db.from('profiles').update({full_name,bio,updated_at:new Date().toISOString()}).eq('id',user.id);
  if(error){say('profileSettingsStatus','ذخیره اطلاعات ناموفق بود: '+error.message);return;}
  say('myName',full_name);say('profileName',full_name);say('profileAvatar',(full_name[0]||'K').toUpperCase());
  say('profileSettingsStatus','اطلاعات حساب ذخیره شد.');
});
$('changeEmailBtn').addEventListener('click',async()=>{
  const email=$('settingsNewEmail').value.trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){say('emailSettingsStatus','یک نشانی ایمیل معتبر وارد کن.');return;}
  if(email===String(user?.email||'').toLowerCase()){say('emailSettingsStatus','این همان ایمیل فعلی حساب است.');return;}
  const button=$('changeEmailBtn');button.disabled=true;say('emailSettingsStatus','درخواست تغییر ایمیل در حال ارسال است…');
  try{
    const {error}=await db.auth.updateUser({email});
    if(error)throw error;
    say('emailSettingsStatus','درخواست ثبت شد. برای نهایی‌شدن تغییر، پیام تأیید ایمیل را طبق تنظیمات Supabase دنبال کن.');
  }catch(error){say('emailSettingsStatus','درخواست تغییر ایمیل ناموفق بود: '+(error.message||'خطای نامشخص'));}
  finally{button.disabled=false;}
});
$('changePasswordBtn').addEventListener('click',async()=>{
  const password=$('newPassword').value;
  if(password.length<10){say('securitySettingsStatus','رمز عبور باید حداقل ۱۰ نویسه باشد.');return;}
  const {error}=await db.auth.updateUser({password});
  if(error){say('securitySettingsStatus','به‌روزرسانی رمز عبور ناموفق بود: '+error.message);return;}
  $('newPassword').value='';say('securitySettingsStatus','رمز عبور به‌روزرسانی شد.');
});

function openDrawer(){ $('chatDrawer').classList.add('drawer-open');$('drawerScrim').classList.remove('hidden');document.querySelector('.bottom-nav')?.classList.add('hidden');}
function closeDrawer(){ $('chatDrawer').classList.remove('drawer-open');$('drawerScrim').classList.add('hidden');document.querySelector('.bottom-nav')?.classList.remove('hidden');}
$('drawerToggle').addEventListener('click',openDrawer);
$('drawerScrim').addEventListener('click',closeDrawer);
$('authForm').addEventListener('submit',async e=>{e.preventDefault();const btn=$('loginBtn');btn.disabled=true;say('authStatus',signupMode?'در حال ساخت حساب…':'در حال ورود…');try{let result;if(signupMode){const email=$('email').value.trim();const username=$('username').value.trim().toLowerCase();if(!(email.indexOf('@')>0&&email.lastIndexOf('.')>email.indexOf('@')+1&&!email.includes(' ')))throw new Error('یک ایمیل معتبر وارد کن.');if(!/^[a-z0-9_]{3,24}$/.test(username))throw new Error('نام کاربری باید ۳ تا ۲۴ حرف کوچک انگلیسی، عدد یا زیرخط باشد.');if(!$('fullName').value.trim())throw new Error('نام نمایشی را وارد کن.');result=await db.auth.signUp({email,password:$('password').value,options:{data:{username,full_name:$('fullName').value.trim()}}});const {data,error}=result;if(error)throw error;say('authStatus',data.session?'حساب ساخته شد؛ در حال ورود…':'حساب ساخته شد؛ ایمیل را برای تأیید بررسی کن.');}else{const identifier=$('email').value.trim();if(identifier.includes('@')){result=await db.auth.signInWithPassword({email:identifier,password:$('password').value});const {error}=result;if(error)throw error;}else{if(!/^[a-z0-9_]{3,24}$/i.test(identifier))throw new Error('ایمیل یا نام کاربری معتبر وارد کن.');const {data,error}=await db.functions.invoke('username-login',{body:{username:identifier,password:$('password').value}});if(error)throw error;if(!data?.access_token||!data?.refresh_token)throw new Error('پاسخ سرویس ورود معتبر نیست.');const sessionResult=await db.auth.setSession({access_token:data.access_token,refresh_token:data.refresh_token});if(sessionResult.error)throw sessionResult.error;}say('authStatus','ورود موفق؛ در حال بارگذاری پیام‌رسان…');}}catch(err){say('authStatus',err.message||'ورود یا ثبت‌نام ناموفق بود.');console.error(err);}finally{btn.disabled=false;}});
$('signupBtn').addEventListener('click',()=>{signupMode=!signupMode;$('fullName').classList.toggle('hidden',!signupMode);$('username').classList.toggle('hidden',!signupMode);$('fullName').required=signupMode;$('username').required=signupMode;$('email').placeholder=signupMode?'ایمیل برای ساخت حساب':'ایمیل یا نام کاربری';$('email').setAttribute('autocomplete',signupMode?'email':'username');$('password').value='';$('password').setAttribute('autocomplete',signupMode?'new-password':'current-password');$('password').placeholder=signupMode?'رمز عبور (حداقل ۱۰ نویسه)':'رمز عبور';$('loginBtn').textContent=signupMode?'ثبت‌نام':'ورود';$('signupBtn').textContent=signupMode?'بازگشت به ورود':'ساخت حساب';say('authStatus',signupMode?'ایمیل، نام نمایشی و نام کاربری را وارد کن.':'');});
$('logoutBtn').addEventListener('click',async()=>{if(presenceChannel){await db.removeChannel(presenceChannel);presenceChannel=null;presenceUserId=null;}await db.auth.signOut();});
$('refreshBtn').addEventListener('click',loadConversations);
$('searchBox').addEventListener('input',renderConversations);
document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
  activeFilter=button.dataset.filter;
  document.querySelectorAll('[data-filter]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
  renderConversations();
}));
$('newChatFab').addEventListener('click',()=>{
  if(window.matchMedia('(max-width: 899px)').matches)openDrawer();
  $('usernameInput').focus();
});
document.querySelectorAll('[data-tab]').forEach(button=>button.addEventListener('click',()=>setWorkspaceTab(button.dataset.tab)));
$('workspaceBack').addEventListener('click',()=>setWorkspaceTab('chats'));
$('jumpLatest').addEventListener('click',()=>{
  $('feed').scrollTop=$('feed').scrollHeight;
  $('jumpLatest').hidden=true;
});
$('feed').addEventListener('scroll',()=>{
  if(isNearBottom($('feed')))$('jumpLatest').hidden=true;
});
async function createChat(){say('memberLookupStatus','ساخت گفتگوی جدید با نام کاربری موقتاً غیرفعال است؛ ابتدا باید جست‌وجوی دقیق و امن سمت سرور آماده و بررسی شود.');}$('newChatBtn').addEventListener('click',createChat);$('usernameInput').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();createChat();}});
async function createRoom(kind){if(!user)return;const title=prompt(kind==='group'?'نام گروه را وارد کن:':'نام کانال را وارد کن:');if(!title?.trim())return;const clean=title.trim().slice(0,120);try{const {data,error}=await db.rpc('create_krovex_conversation',{p_kind:kind,p_title:clean,p_other_user_id:null});if(error)throw error;await loadConversations();if(data)await openConversation(data);}catch(err){console.error(err);alert('ساخت '+(kind==='group'?'گروه':'کانال')+' انجام نشد: '+(err.message||'خطای اتصال'));}}
$('newGroupBtn').addEventListener('click',()=>createRoom('group'));$('newChannelBtn').addEventListener('click',()=>createRoom('channel'));

let groupSettingsConversationId=null;
function setGroupSettingsStatus(message){say('groupSettingsStatus',message);}
async function openGroupSettings(){
  if(!active||active.kind==='direct')return;
  groupSettingsConversationId=active.id;
  $('groupSettingsTitle').textContent=active.kind==='channel'?'تنظیمات کانال':'تنظیمات گروه';
  $('groupTitleInput').value=active.title||'';
  $('groupSettingsModal').classList.remove('hidden');
  $('groupMembersList').innerHTML='<div class="empty">در حال بارگذاری اعضا…</div>';
  setGroupSettingsStatus('');
  $('leaveGroupBtn').textContent=active.role==='owner'?'خروج (نیازمند انتقال مالکیت)':'خروج از '+(active.kind==='channel'?'کانال':'گروه');
  try{
    const {data:members,error}=await db.from('conversation_members').select('user_id,role,joined_at').eq('conversation_id',active.id).order('joined_at',{ascending:true});
    if(error)throw error;
    $('groupMemberCount').textContent=String(members?.length||0)+' عضو';
    $('groupMembersList').innerHTML=(members||[]).map((member,index)=>{
      const isSelf=member.user_id===user.id;
      const label=isSelf?'شما':'عضو '+(index);
      const role=member.role==='owner'?'مالک':member.role==='admin'?'مدیر':'عضو';
      const canRemove=['owner','admin'].includes(active.role)&&member.role!=='owner'&&!isSelf;
      return '<div class="group-member-row"><span class="group-member-avatar">'+(isSelf?'ش':'ک')+'</span><span class="group-member-copy"><b>'+label+'</b><small>'+role+'</small></span>'+(canRemove?'<button type="button" class="btn danger member-remove" data-member-id="'+escapeHtml(member.user_id)+'">حذف</button>':'')+'</div>';
    }).join('')||'<div class="empty">هنوز عضوی ثبت نشده است.</div>';
    $('groupMembersList').querySelectorAll('[data-member-id]').forEach(button=>button.addEventListener('click',()=>removeGroupMember(button.dataset.memberId,button)));
    $('groupAddMemberBtn').disabled=true;
    $('groupMemberUsername').disabled=true;
    setGroupSettingsStatus('افزودن با نام کاربری موقتاً غیرفعال است؛ ابتدا باید خطای حریم خصوصی فهرست پروفایل‌ها رفع و جست‌وجوی امن نام کاربری آماده شود.');
  }catch(error){console.error(error);$('groupMembersList').innerHTML='<div class="empty">دریافت اعضا ناموفق بود: '+escapeHtml(error.message||'خطای نامشخص')+'</div>';}
}
async function removeGroupMember(memberId,button){
  if(!groupSettingsConversationId||!['owner','admin'].includes(active?.role))return;
  if(!confirm('این عضو از گفتگو حذف شود؟'))return;
  button.disabled=true;
  const {error}=await db.from('conversation_members').delete().eq('conversation_id',groupSettingsConversationId).eq('user_id',memberId);
  if(error){setGroupSettingsStatus('حذف عضو ناموفق بود: '+error.message);button.disabled=false;return;}
  setGroupSettingsStatus('عضو حذف شد.');await openGroupSettings();await loadConversations();
}
$('conversationSettingsBtn').addEventListener('click',openGroupSettings);
$('closeGroupSettings').addEventListener('click',()=>$('groupSettingsModal').classList.add('hidden'));
$('groupSettingsModal').addEventListener('click',event=>{if(event.target===$('groupSettingsModal'))$('groupSettingsModal').classList.add('hidden');});
$('saveGroupTitleBtn').addEventListener('click',async()=>{
  const title=$('groupTitleInput').value.trim();
  if(!active||!groupSettingsConversationId||!['owner','admin'].includes(active.role)){setGroupSettingsStatus('فقط مالک یا مدیر می‌تواند نام را تغییر دهد.');return;}
  if(!title||title.length>120){setGroupSettingsStatus('نام باید بین ۱ تا ۱۲۰ نویسه باشد.');return;}
  const {error}=await db.from('conversations').update({title,updated_at:new Date().toISOString()}).eq('id',groupSettingsConversationId);
  if(error){setGroupSettingsStatus('ذخیره نام ناموفق بود: '+error.message);return;}
  active.title=title;say('chatTitle',title);await loadConversations();setGroupSettingsStatus('نام گفتگو ذخیره شد.');
});
$('groupAddMemberBtn').addEventListener('click',()=>setGroupSettingsStatus('افزودن عضو تا تکمیل جست‌وجوی امن نام کاربری غیرفعال است.'));
$('leaveGroupBtn').addEventListener('click',async()=>{
  if(!active||!groupSettingsConversationId)return;
  if(active.role==='owner'){setGroupSettingsStatus('مالک گروه فعلاً نمی‌تواند خارج شود؛ انتقال مالکیت هنوز پیاده‌سازی نشده است.');return;}
  if(!confirm('از این گفتگو خارج می‌شوی. ادامه می‌دهی؟'))return;
  const {error}=await db.from('conversation_members').delete().eq('conversation_id',groupSettingsConversationId).eq('user_id',user.id);
  if(error){setGroupSettingsStatus('خروج ناموفق بود: '+error.message);return;}
  $('groupSettingsModal').classList.add('hidden');active=null;await loadConversations();$('feed').innerHTML='<div class="welcome">از گفتگوها یک مورد را انتخاب کن.</div>';$('messageInput').disabled=true;$('sendBtn').disabled=true;$('fileBtn').disabled=true;
});

$('addMemberBtn').addEventListener('click',()=>{say('memberLookupStatus','افزودن عضو موقتاً غیرفعال است؛ جست‌وجوی امن نام کاربری هنوز تأیید نشده است.');});
function renderConversations(){
  const q=$('searchBox').value.trim().toLowerCase();
  const counts={all:conversations.length,direct:0,channel:0,group:0,manager:0};
  for(const c of conversations){
    if(counts[c.kind]!==undefined)counts[c.kind]++;
    if(['owner','admin','manager'].includes(String(c.role||'').toLowerCase()))counts.manager++;
  }
  document.querySelectorAll('[data-count]').forEach(node=>{node.textContent=String(counts[node.dataset.count]||0);});
  const rows=conversations.filter(c=>{
    const title=(c.title||c.peer?.full_name||c.peer?.username||'گفتگو').toLowerCase();
    const matchesText=title.includes(q);
    const matchesFilter=activeFilter==='all'||(activeFilter==='manager'
      ?['owner','admin','manager'].includes(String(c.role||'').toLowerCase())
      :c.kind===activeFilter);
    return matchesText&&matchesFilter;
  });
  $('conversationList').innerHTML=rows.length?rows.map(c=>{
    const title=c.title||c.peer?.full_name||c.peer?.username||'گفتگوی خصوصی';
    const time=c.last_message_at?new Date(c.last_message_at).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'}):'';
    const kindLabel=c.kind==='direct'?'شخصی':c.kind==='channel'?'کانال':c.kind==='group'?'گروه':escapeHtml(c.kind||'گفتگو');
    return '<button class="conv '+(active?.id===c.id?'active':'')+'" data-id="'+escapeHtml(String(c.id))+'"><div class="avatar">'+escapeHtml(title.slice(0,1).toUpperCase())+'</div><div><b>'+escapeHtml(title)+'</b><small>'+kindLabel+'</small></div><div class="conv-meta"><span>'+escapeHtml(time)+'</span></div></button>';
  }).join(''):'<div class="empty">گفتگویی در این دسته پیدا نشد.</div>';
  $('conversationList').querySelectorAll('.conv').forEach(b=>b.addEventListener('click',()=>openConversation(b.dataset.id)));
}
async function loadConversations(){if(!user)return;const {data:members,error}=await db.from('conversation_members').select('conversation_id,role').eq('user_id',user.id);if(error){console.error(error);say('chatSub','خطا در دریافت گفتگوها: '+error.message);return;}const memberRoleByConversation=new Map((members||[]).map(x=>[x.conversation_id,x.role]));const ids=(members||[]).map(x=>x.conversation_id);if(!ids.length){conversations=[];renderConversations();return;}const {data:cs,error:ce}=await db.from('conversations').select('id,kind,title,last_message_at').in('id',ids).order('last_message_at',{ascending:false,nullsFirst:false});if(ce){console.error(ce);return;}const result=[];for(const c of cs||[]){let peer=null;if(c.kind==='direct'){const {data:ms}=await db.from('conversation_members').select('user_id').eq('conversation_id',c.id).neq('user_id',user.id).limit(1);if(ms?.[0]){const {data:p}=await db.from('profiles').select('username,full_name').eq('id',ms[0].user_id).maybeSingle();peer=p;}}result.push({...c,peer,role:memberRoleByConversation.get(c.id)||'member'});}conversations=result;renderConversations();}
async function openConversation(id){
  const c=conversations.find(x=>x.id===id);
  if(!c)return;
  const switchToken=Symbol('conversation-switch');
  conversationSwitchToken=switchToken;
  const sameConversation=active?.id===id;
  closeDrawer();
  // Prevent sending into the previous conversation while its channel is being switched.
  $('messageInput').disabled=true;
  $('sendBtn').disabled=true;
  $('fileBtn').disabled=true;

  // Detach the old channel before awaiting removal so a newer switch owns channel.
  const oldChannel=channel;
  channel=null;
  if(oldChannel){
    try{await db.removeChannel(oldChannel);}
    catch(removeError){console.warn('Previous Realtime channel cleanup failed:',removeError);}
    if(conversationSwitchToken!==switchToken)return;
  }
  if(conversationSwitchToken!==switchToken)return;
  active=c;
  $('jumpCount').textContent='0';
  $('jumpLatest').hidden=true;
  activeLoadToken=null;
  say('chatTitle',c.title||c.peer?.full_name||c.peer?.username||'گفتگوی خصوصی');
  say('chatSub','در حال اتصال…');
  if(!sameConversation){
    activeMessages=[];
    messageIds.clear();
    $('feed').innerHTML='';
  }
  renderConversations();
  $('messageInput').disabled=false;
  $('sendBtn').disabled=false;
  $('fileBtn').disabled=false;
  $('conversationSettingsBtn').hidden=c.kind==='direct';

  const newChannel=db.channel('messages-'+id)
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'conversation_id=eq.'+id},payload=>{
      if(active?.id!==id||conversationSwitchToken!==switchToken)return;
      appendMessage(payload.new);
    })
    .subscribe(status=>{
      if(active?.id===id&&conversationSwitchToken===switchToken)
        say('chatSub',status==='SUBSCRIBED'?'اتصال زنده':'در انتظار اتصال…');
    });

  if(conversationSwitchToken!==switchToken){
    try{await db.removeChannel(newChannel);}catch(err){console.warn('Stale channel cleanup failed:',err);}
    return;
  }
  channel=newChannel;
  await loadMessages();
}

function compareMessages(a,b){
  const at=Date.parse(a?.created_at||'')||0;
  const bt=Date.parse(b?.created_at||'')||0;
  if(at!==bt)return at-bt;
  return String(a?.id??'').localeCompare(String(b?.id??''));
}

function upsertActiveMessage(message){
  if(!message?.id)return {inserted:false,updated:false,message:null};
  const index=activeMessages.findIndex(item=>item.id===message.id);
  if(index<0){
    activeMessages.push(message);
    messageIds.add(message.id);
    activeMessages.sort(compareMessages);
    return {inserted:true,updated:false,message};
  }
  const previous=activeMessages[index];
  const merged={...previous,...message};
  activeMessages[index]=merged;
  messageIds.add(message.id);
  activeMessages.sort(compareMessages);
  return {inserted:false,updated:true,message:merged,previous};
}

function buildMessageElement(m){
  const node=document.createElement('div');
  node.className='bubble '+(m.sender_id===user.id?'mine':'');
  node.dataset.messageId=String(m.id);
  const body=document.createElement('span');
  body.textContent=m.body||'';
  node.appendChild(body);
  const filePath=m.metadata?.storage_path;
  const mime=String(m.metadata?.mime_type||'').toLowerCase();
  const isMedia=Boolean(filePath)&&(m.kind==='image'||m.kind==='file');
  if(isMedia){
    const button=document.createElement('button');
    button.type='button';
    button.className='filelink';
    button.textContent=m.kind==='image'?'نمایش تصویر / GIF':mime.startsWith('video/')?'پخش ویدیو':mime.startsWith('audio/')?'پخش صدا':'دریافت فایل';
    button.addEventListener('click',async()=>{
      if(button.disabled)return;
      button.disabled=true;
      try{
        const {data,error}=await db.storage.from('krovex-chat-files').createSignedUrl(filePath,60);
        if(error)throw error;
        const url=data?.signedUrl;
        if(!url)throw new Error('لینک امن فایل ساخته نشد.');
        if(mime.startsWith('image/')){
          const media=document.createElement('img');
          media.className='message-media';
          media.alt=m.metadata?.file_name||'تصویر پیوست';
          media.loading='lazy';
          media.src=url;
          button.replaceWith(media);
        }else if(mime.startsWith('video/')||mime.startsWith('audio/')){
          const media=document.createElement(mime.startsWith('video/')?'video':'audio');
          media.className='message-media';
          media.controls=true;
          media.preload='metadata';
          if(mime.startsWith('video/'))media.playsInline=true;
          media.src=url;
          button.replaceWith(media);
        }else{
          const link=document.createElement('a');
          link.className='filelink';
          link.href=url;
          link.target='_blank';
          link.rel='noopener noreferrer';
          link.textContent='باز کردن فایل';
          button.replaceWith(link);
        }
      }catch(err){
        alert('دریافت یا پخش فایل ممکن نشد: '+(err.message||''));
        button.disabled=false;
      }
    });
    node.appendChild(button);
  }
  const time=document.createElement('small');
  time.textContent=new Date(m.created_at).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'});
  node.appendChild(time);
  return node;
}
function isNearBottom(feed){
  return feed.scrollHeight-feed.scrollTop-feed.clientHeight<=80;
}

function captureScrollAnchor(feed){
  const items=[...feed.querySelectorAll('.bubble[data-message-id]')];
  const top=feed.getBoundingClientRect().top;
  const visible=items.find(el=>el.getBoundingClientRect().bottom>top);
  return visible?{id:visible.dataset.messageId,offset:visible.getBoundingClientRect().top-top}:null;
}

function restoreScrollAnchor(feed,anchor){
  if(!anchor)return;
  const el=[...feed.querySelectorAll('.bubble[data-message-id]')].find(item=>item.dataset.messageId===anchor.id);
  if(!el)return;
  const top=feed.getBoundingClientRect().top;
  feed.scrollTop+=el.getBoundingClientRect().top-top-anchor.offset;
}

function findNextSibling(feed,message){
  const nodes=[...feed.querySelectorAll('.bubble[data-message-id]')];
  return nodes.find(node=>{
    const existing=activeMessages.find(item=>String(item.id)===node.dataset.messageId);
    return existing&&compareMessages(existing,message)>0;
  })||null;
}

function repositionElement(feed,el,message){
  const next=findNextSibling(feed,message);
  if(next!==el)feed.insertBefore(el,next);
}

function renderAllMessages(){
  const feed=$('feed');
  const wasNearBottom=isNearBottom(feed);
  const anchor=captureScrollAnchor(feed);
  const fragment=document.createDocumentFragment();
  for(const message of activeMessages)fragment.appendChild(buildMessageElement(message));
  feed.replaceChildren(fragment);
  if(wasNearBottom)feed.scrollTop=feed.scrollHeight;
  else restoreScrollAnchor(feed,anchor);
}

function renderMessageIncremental(message,result){
  const feed=$('feed');
  const wasNearBottom=isNearBottom(feed);
  const anchor=captureScrollAnchor(feed);
  const id=String(message.id);
  let el=[...feed.querySelectorAll('.bubble[data-message-id]')].find(item=>item.dataset.messageId===id);
  const fresh=buildMessageElement(message);
  if(el)el.replaceWith(fresh);
  else{
    const next=findNextSibling(feed,message);
    feed.insertBefore(fresh,next);
  }
  repositionElement(feed,fresh,message);
  if(wasNearBottom)feed.scrollTop=feed.scrollHeight;
  else restoreScrollAnchor(feed,anchor);
}

function appendMessage(message){
  const wasNearBottom=isNearBottom($('feed'));
  const result=upsertActiveMessage(message);
  if(result.message)renderMessageIncremental(result.message,result);
  if(!wasNearBottom&&message.sender_id!==user.id){
    $('jumpCount').textContent=String((Number($('jumpCount').textContent)||0)+1);
    $('jumpLatest').hidden=false;
  }
}

$('fileBtn').addEventListener('click',()=>$('fileInput').click());$('fileInput').addEventListener('change',async()=>{const file=$('fileInput').files?.[0],conversationId=active?.id;if(!file||!conversationId||!user)return;const allowedTypes=new Set(['image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain','audio/mpeg','audio/mp4','audio/ogg','audio/webm','video/mp4','video/webm']);if(!allowedTypes.has(file.type)){alert('این نوع فایل پشتیبانی نمی‌شود. تصویر، PDF، متن، صدا یا ویدیوی مجاز انتخاب کن.');$('fileInput').value='';return;}if(file.size>50*1024*1024){alert('حداکثر حجم فایل ۵۰ مگابایت است.');$('fileInput').value='';return;}const btn=$('fileBtn');btn.disabled=true;btn.textContent='در حال ارسال…';let path=null;let messagePersisted=false;try{const safeName=file.name.replace(/[^\p{L}\p{N}._-]/gu,'_').slice(0,180)||'file';path=conversationId+'/'+user.id+'/'+crypto.randomUUID()+'-'+safeName;const {error:uploadError}=await db.storage.from('krovex-chat-files').upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});if(uploadError)throw uploadError;const kind=file.type.startsWith('image/')?'image':'file';const {data:msg,error:messageError}=await db.from('messages').insert({conversation_id:conversationId,sender_id:user.id,kind,body:file.name,metadata:{storage_path:path,file_name:file.name,mime_type:file.type||'application/octet-stream',byte_size:file.size}}).select('id').single();if(messageError)throw messageError;messagePersisted=true;const {error:attachmentError}=await db.from('message_attachments').insert({message_id:msg.id,conversation_id:conversationId,uploaded_by:user.id,storage_path:path,file_name:file.name,mime_type:file.type||'application/octet-stream',byte_size:file.size});if(attachmentError)console.warn('Attachment index insert failed:',attachmentError);if(active?.id===conversationId)await loadMessages();}catch(err){console.error(err);if(path&&!messagePersisted){const {error:cleanupError}=await db.storage.from('krovex-chat-files').remove([path]);if(cleanupError)console.error('Uploaded file cleanup failed:',cleanupError);}alert(messagePersisted?'فایل ارسال شد، اما تازه‌سازی گفتگو ناموفق بود. گفتگو را دوباره باز کن.':'ارسال فایل انجام نشد: '+(err.message||'خطای اتصال'));}finally{btn.disabled=!active;btn.textContent='پیوست';$('fileInput').value='';}});
async function loadMessages(){
  const conversationId=active?.id;
  if(!conversationId)return;
  const loadToken=Symbol('message-load');
  activeLoadToken=loadToken;
  const switchTokenAtStart=conversationSwitchToken;
  const {data:fetchedMessages,error}=await db.from('messages')
    .select('id,sender_id,body,created_at,kind,metadata')
    .eq('conversation_id',conversationId)
    .is('deleted_at',null)
    .order('created_at',{ascending:true})
    .order('id',{ascending:true})
    .limit(100);

  if(activeLoadToken!==loadToken)return;
  if(conversationSwitchToken!==switchTokenAtStart)return;
  if(active?.id!==conversationId)return;
  if(error){
    if(!activeMessages.length)$('feed').innerHTML='<div class="empty">خطا در بارگذاری پیام‌ها. لطفاً دوباره تلاش کن.</div>';
    else console.error('Message refresh failed; retaining Realtime messages:',error);
    return;
  }
  for(const message of fetchedMessages||[])upsertActiveMessage(message);
  renderAllMessages();
}
async function insertMessageIdempotently(message){
  const columns='id,conversation_id,sender_id,client_message_id,body,created_at,kind,metadata';
  const inserted=await db.from('messages').insert(message).select(columns).single();
  if(!inserted.error)return {data:inserted.data,error:null,replayed:false};
  if(inserted.error.code!=='23505')return {data:null,error:inserted.error,replayed:false};

  const existing=await db.from('messages').select(columns)
    .eq('sender_id',message.sender_id)
    .eq('conversation_id',message.conversation_id)
    .eq('client_message_id',message.client_message_id)
    .maybeSingle();
  if(existing.error||!existing.data)return {data:null,error:existing.error||inserted.error,replayed:false};
  return {data:existing.data,error:null,replayed:true};
}

$('composer').addEventListener('submit',async e=>{
  e.preventDefault();
  const body=$('messageInput').value.trim(),conversationId=active?.id;
  if(!body||!conversationId||!user)return;
  const pendingKey=JSON.stringify([user.id,conversationId,body]);
  let clientMessageId=pendingMessageClientIds.get(pendingKey);
  if(!clientMessageId){
    clientMessageId=crypto.randomUUID();
    pendingMessageClientIds.set(pendingKey,clientMessageId);
  }
  $('sendBtn').disabled=true;
  try{
    const result=await insertMessageIdempotently({
      conversation_id:conversationId,
      sender_id:user.id,
      client_message_id:clientMessageId,
      body,
      kind:'text'
    });
    if(result.error){
      alert('ارسال پیام انجام نشد؛ متن را نگه داشتیم تا پس از بررسی اتصال دوباره تلاش کنی.');
      return;
    }
    if(active?.id===conversationId){
      appendMessage(result.data);
      await loadMessages();
    }
    if($('messageInput').value.trim()===body)$('messageInput').value='';
    pendingMessageClientIds.delete(pendingKey);
  }catch(err){
    console.error(err);
    alert('ارسال پیام انجام نشد؛ متن را نگه داشتیم تا پس از بررسی اتصال دوباره تلاش کنی.');
  }finally{
    $('sendBtn').disabled=!active;
  }
});
async function start(){const {data:{session}}=await db.auth.getSession();user=session?.user||null;if(!user){showAuth();return;}showApp();const {data:profile}=await db.from('profiles').select('username,full_name,bio').eq('id',user.id).maybeSingle();const displayName=profile?.full_name||profile?.username||user.email||'کاربر';say('myName',displayName);say('profileName',displayName);say('profileHandle',profile?.username?'@'+profile.username:user.email||'');say('profileAvatar',(displayName.trim()[0]||'K').toUpperCase());await loadAccountSettings(profile);setWorkspaceTab('chats');if(presenceUserId!==user.id){if(presenceChannel)await db.removeChannel(presenceChannel);presenceUserId=user.id;presenceChannel=db.channel('krovex-presence',{config:{presence:{key:user.id}}}).on('presence',{event:'sync'},()=>{const state=presenceChannel.presenceState();const online=Object.keys(state).length;say('onlineState','● '+online+' آنلاین');}).subscribe(async status=>{if(status==='SUBSCRIBED'&&presenceChannel&&presenceUserId===user.id){await presenceChannel.track({user_id:user.id,name:displayName,online_at:new Date().toISOString()});}});}await loadConversations();}
db.auth.onAuthStateChange((_event,session)=>{user=session?.user||null;if(user){setTimeout(()=>start().catch(err=>{console.error(err);showAuth();say('authStatus','ورود انجام شد، اما بارگذاری پیام‌رسان با خطا روبه‌رو شد: '+(err.message||'خطای نامشخص'));}),0);}else{pendingMessageClientIds.clear();conversationSwitchToken=null;activeLoadToken=null;if(channel)db.removeChannel(channel);channel=null;if(presenceChannel)db.removeChannel(presenceChannel);presenceChannel=null;presenceUserId=null;active=null;activeMessages=[];messageIds.clear();conversations=[];renderConversations();$('feed').innerHTML='';$('messageInput').value='';$('messageInput').disabled=true;$('sendBtn').disabled=true;$('fileBtn').disabled=true;$('fileInput').value='';say('chatTitle','گفتگویی انتخاب نشده');say('chatSub','');$('conversationSettingsBtn').hidden=true;showAuth();}});
// Keep login disabled until all form handlers and the auth listener are registered.
$('loginBtn').disabled=false;
start().catch(err=>{console.error(err);showAuth();say('authStatus','بارگذاری پیام‌رسان ناموفق بود: '+(err.message||'خطای نامشخص'));});
