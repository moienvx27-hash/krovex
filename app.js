let createClient;
try {
  ({ createClient } = await import('https://esm.sh/@supabase/supabase-js@2.120.1'));
} catch (primaryImportError) {
  try {
    ({ createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm'));
  } catch (fallbackImportError) {
    const status = document.getElementById('authStatus');
    if (status) status.textContent = 'بارگذاری بخش ورود ناموفق بود. اتصال اینترنت یا دسترسی به سرویس را بررسی کن و صفحه را دوباره باز کن.';
    throw fallbackImportError;
  }
}
window.__krovexReady = true;
const SUPABASE_URL='https://idptmiyntxcleikqtswp.supabase.co';
const SUPABASE_KEY='sb_publishable_rJavpeh3GhCHeCSIkeJDVg_swXynLhd';
const db=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{flowType:'pkce',autoRefreshToken:true,persistSession:true,detectSessionInUrl:true}});
const authReturnUrl=window.location.origin+window.location.pathname;
const $=id=>document.getElementById(id);
let user=null, active=null, channel=null, presenceChannel=null, presenceUserId=null, conversations=[], messageIds=new Set(), signupMode=false, recoveryMode=false, resetRequestMode=false;
const say=(id,msg)=>$(id).textContent=msg;
function safeAuthError(err){
 const message=String(err?.message||'');
 if(/invalid login credentials|user already registered|already been registered|email not confirmed|user not found/i.test(message)) return 'اطلاعات ورود یا ثبت‌نام معتبر نیست یا نیاز به بررسی ایمیل دارد.';
 if(/fetch|network|timeout|failed to fetch/i.test(message)) return 'ارتباط با سرویس ورود برقرار نشد. اتصال اینترنت را بررسی و دوباره تلاش کن.';
 return 'درخواست احراز هویت انجام نشد. اطلاعات را بررسی و دوباره تلاش کن.';
}
function escapeHtml(s=''){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function showAuth(){ $('authView').classList.remove('hidden');$('appView').classList.add('hidden'); }
function showApp(){ $('authView').classList.add('hidden');$('appView').classList.remove('hidden'); }
function openDrawer(){ $('chatDrawer').classList.add('drawer-open');$('drawerScrim').classList.remove('hidden');}
function closeDrawer(){ $('chatDrawer').classList.remove('drawer-open');$('drawerScrim').classList.add('hidden');}
$('drawerToggle').addEventListener('click',openDrawer);
$('drawerScrim').addEventListener('click',closeDrawer);
function setAuthMode(mode){
 signupMode=mode==='signup'; recoveryMode=mode==='recovery'; resetRequestMode=mode==='reset';
 $('fullName').classList.toggle('hidden',!signupMode); $('username').classList.toggle('hidden',!signupMode);
 $('confirmPassword').classList.toggle('hidden',!(signupMode||recoveryMode)); $('password').classList.toggle('hidden',resetRequestMode);
 $('email').required=!recoveryMode; $('fullName').required=signupMode; $('username').required=signupMode; $('password').required=!resetRequestMode; $('confirmPassword').required=signupMode||recoveryMode;
 $('password').value=''; $('confirmPassword').value='';
 $('password').setAttribute('autocomplete',signupMode||recoveryMode?'new-password':'current-password');
 $('password').placeholder=recoveryMode?'رمز عبور جدید (حداقل ۱۰ نویسه)':'رمز عبور (حداقل ۱۰ نویسه)';
 $('loginBtn').textContent=recoveryMode?'ذخیره رمز جدید':resetRequestMode?'ارسال لینک بازیابی':signupMode?'ثبت‌نام':'ورود';
 $('signupBtn').classList.toggle('hidden',recoveryMode||resetRequestMode);
 $('forgotPasswordBtn').classList.toggle('hidden',signupMode||recoveryMode||resetRequestMode);
 $('signupBtn').textContent=signupMode?'بازگشت به ورود':'ساخت حساب'; say('authStatus','');
}
$('authForm').addEventListener('submit',async e=>{
 e.preventDefault(); const btn=$('loginBtn'); btn.disabled=true; const email=$('email').value.trim();
 try{
  let result;
  if(resetRequestMode){
   if(!email) throw new Error('ایمیل را وارد کن.');
   result=await db.auth.resetPasswordForEmail(email,{redirectTo:authReturnUrl});
   if(result.error) throw result.error;
   say('authStatus','اگر حسابی با این ایمیل وجود داشته باشد، لینک بازیابی ارسال می‌شود. پوشه هرزنامه را هم بررسی کن.'); return;
  }
  const password=$('password').value;
  if(password.length<10) throw new Error('رمز عبور باید حداقل ۱۰ نویسه داشته باشد.');
  if(recoveryMode||signupMode){
   if(password!==$('confirmPassword').value) throw new Error('تکرار رمز عبور با رمز واردشده یکسان نیست.');
  }
  if(recoveryMode){
   result=await db.auth.updateUser({password});
   if(result.error) throw result.error;
   await db.auth.signOut({scope:'local'}); setAuthMode('login');
   say('authStatus','رمز عبور تغییر کرد. اکنون با رمز جدید وارد شو.'); return;
  }
  if(signupMode){
   const username=$('username').value.trim().toLowerCase();
   if(!/^[a-z0-9_]{3,24}$/.test(username)) throw new Error('نام کاربری باید ۳ تا ۲۴ حرف کوچک انگلیسی، عدد یا زیرخط باشد.');
   if(!$('fullName').value.trim()) throw new Error('نام نمایشی را وارد کن.');
   result=await db.auth.signUp({email,password,options:{emailRedirectTo:authReturnUrl,data:{username,full_name:$('fullName').value.trim()}}});
  }else result=await db.auth.signInWithPassword({email,password});
  if(result.error) throw result.error;
  say('authStatus',signupMode?(result.data.session?'حساب ساخته شد؛ در حال ورود…':'حساب ساخته شد؛ ایمیل را برای تأیید بررسی کن.'):'ورود موفق؛ در حال بارگذاری پیام‌رسان…');
 }catch(err){const ownValidation=['نام کاربری باید','نام نمایشی را','رمز عبور باید','تکرار رمز عبور','ایمیل را وارد کن'];const message=String(err?.message||'');say('authStatus',ownValidation.some(x=>message.startsWith(x))?message:safeAuthError(err));}
 finally{btn.disabled=false;}
});
$('signupBtn').addEventListener('click',()=>setAuthMode(signupMode?'login':'signup'));
$('forgotPasswordBtn').addEventListener('click',()=>setAuthMode('reset'));
$('logoutBtn').addEventListener('click',async()=>{if(presenceChannel){await db.removeChannel(presenceChannel);presenceChannel=null;presenceUserId=null;}await db.auth.signOut({scope:'local'});});
$('logoutAllBtn').addEventListener('click',async()=>{if(!window.confirm('از همه دستگاه‌ها و مرورگرهایی که با این حساب وارد شده‌ای خارج شوی؟'))return;const {error}=await db.auth.signOut({scope:'global'});if(error){alert(safeAuthError(error));return;}alert('درخواست خروج از همه نشست‌ها انجام شد.');});
$('refreshBtn').addEventListener('click',loadConversations);
$('searchBox').addEventListener('input',renderConversations);
async function createChat(){const handle=$('usernameInput').value.trim().replace(/^@/,'').toLowerCase();if(!handle||!user)return;const btn=$('newChatBtn');btn.disabled=true;try{const {data:person,error:pe}=await db.from('profiles').select('id,username,full_name').eq('username',handle).maybeSingle();if(pe||!person){alert(pe?.message||'این نام کاربری پیدا نشد.');return;}if(person.id===user.id){alert('نمی‌توانی با خودت گفتگو بسازی.');return;}const {data,error}=await db.rpc('create_direct_conversation',{p_other_user_id:person.id});if(error){alert(error.message);return;}$('usernameInput').value='';await loadConversations();if(data)await openConversation(data);}catch(err){console.error(err);alert('خطا در ساخت گفتگو؛ دوباره تلاش کن.');}finally{btn.disabled=false;}}$('newChatBtn').addEventListener('click',createChat);$('usernameInput').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();createChat();}});
async function createRoom(kind){if(!user)return;const title=prompt(kind==='group'?'نام گروه را وارد کن:':'نام کانال را وارد کن:');if(!title?.trim())return;const clean=title.trim().slice(0,120);try{const {data,error}=await db.rpc('create_krovex_conversation',{p_kind:kind,p_title:clean,p_other_user_id:null});if(error)throw error;await loadConversations();if(data)await openConversation(data);}catch(err){console.error(err);alert('ساخت '+(kind==='group'?'گروه':'کانال')+' انجام نشد: '+(err.message||'خطای اتصال'));}}
$('newGroupBtn').addEventListener('click',()=>createRoom('group'));$('newChannelBtn').addEventListener('click',()=>createRoom('channel'));
$('addMemberBtn').addEventListener('click',async()=>{if(!active||active.kind==='direct'){alert('ابتدا یک گروه یا کانال را باز کن.');return;}const handle=$('usernameInput').value.trim().replace(/^@/,'').toLowerCase();if(!handle)return;try{const {data:p,error:pe}=await db.from('profiles').select('id,username').eq('username',handle).maybeSingle();if(pe||!p)throw pe||new Error('کاربر پیدا نشد.');const {error}=await db.from('conversation_members').insert({conversation_id:active.id,user_id:p.id,role:'member'});if(error)throw error;$('usernameInput').value='';alert('عضو با موفقیت اضافه شد.');}catch(err){console.error(err);alert('افزودن عضو ناموفق بود: '+(err.message||''));}});
function renderConversations(){const q=$('searchBox').value.trim().toLowerCase();const rows=conversations.filter(c=>(c.title||c.peer?.full_name||c.peer?.username||'گفتگو').toLowerCase().includes(q));$('conversationList').innerHTML=rows.length?rows.map(c=>'<button class="conv '+(active?.id===c.id?'active':'')+'" data-id="'+c.id+'"><div class="avatar">'+escapeHtml((c.title||c.peer?.full_name||c.peer?.username||'K').slice(0,1).toUpperCase())+'</div><div><b>'+escapeHtml(c.title||c.peer?.full_name||c.peer?.username||'گفتگوی خصوصی')+'</b><small>'+(c.kind==='direct'?'گفتگوی خصوصی':escapeHtml(c.kind))+'</small></div></button>').join(''):'<div class="empty">گفتگویی پیدا نشد.</div>';document.querySelectorAll('.conv').forEach(b=>b.addEventListener('click',()=>openConversation(b.dataset.id)));}
async function loadConversations(){if(!user)return;const {data:members,error}=await db.from('conversation_members').select('conversation_id,role').eq('user_id',user.id);if(error){console.error(error);say('chatSub','خطا در دریافت گفتگوها: '+error.message);return;}const ids=(members||[]).map(x=>x.conversation_id);if(!ids.length){conversations=[];renderConversations();return;}const {data:cs,error:ce}=await db.from('conversations').select('id,kind,title,last_message_at').in('id',ids).order('last_message_at',{ascending:false,nullsFirst:false});if(ce){console.error(ce);return;}const result=[];for(const c of cs||[]){let peer=null;if(c.kind==='direct'){const {data:ms}=await db.from('conversation_members').select('user_id').eq('conversation_id',c.id).neq('user_id',user.id).limit(1);if(ms?.[0]){const {data:p}=await db.from('profiles').select('username,full_name').eq('id',ms[0].user_id).maybeSingle();peer=p;}}result.push({...c,peer});}conversations=result;renderConversations();}
async function openConversation(id){const c=conversations.find(x=>x.id===id);if(!c)return;closeDrawer();active=c;messageIds.clear();$('feed').innerHTML='';say('chatTitle',c.title||c.peer?.full_name||c.peer?.username||'گفتگوی خصوصی');say('chatSub','در حال اتصال…');$('messageInput').disabled=false;$('sendBtn').disabled=false;$('fileBtn').disabled=false;$('fileBtn').disabled=false;renderConversations();if(channel)await db.removeChannel(channel);channel=db.channel('messages-'+id).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'conversation_id=eq.'+id},payload=>{if(active?.id===id)appendMessage(payload.new);}).subscribe(status=>{if(active?.id===id)say('chatSub',status==='SUBSCRIBED'?'اتصال زنده':'در انتظار اتصال…');});await loadMessages();}
function appendMessage(m){if(!m?.id||messageIds.has(m.id))return;messageIds.add(m.id);const node=document.createElement('div');node.className='bubble '+(m.sender_id===user.id?'mine':'');const filePath=m.metadata?.storage_path;const isFile=m.kind==='file'||m.kind==='image';node.innerHTML=escapeHtml(m.body||'')+(isFile&&filePath?'<button type=\"button\" class=\"filelink\" data-file-path=\"'+escapeHtml(filePath)+'\">دریافت فایل</button>':'')+'<small>'+new Date(m.created_at).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'})+'</small>';const fileButton=node.querySelector('[data-file-path]');if(fileButton)fileButton.addEventListener('click',async()=>{fileButton.disabled=true;try{const {data,error}=await db.storage.from('krovex-chat-files').createSignedUrl(filePath,60);if(error)throw error;window.open(data.signedUrl,'_blank','noopener');}catch(err){alert('دریافت فایل ممکن نشد: '+(err.message||''));}finally{fileButton.disabled=false;}});$('feed').appendChild(node);$('feed').scrollTop=$('feed').scrollHeight;}
$('fileBtn').addEventListener('click',()=>$('fileInput').click());$('fileInput').addEventListener('change',async()=>{const file=$('fileInput').files?.[0],conversationId=active?.id;if(!file||!conversationId||!user)return;const allowedTypes=new Set(['image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain','audio/mpeg','audio/mp4','audio/ogg','audio/webm','video/mp4','video/webm']);if(!allowedTypes.has(file.type)){alert('این نوع فایل پشتیبانی نمی‌شود. تصویر، PDF، متن، صدا یا ویدیوی مجاز انتخاب کن.');$('fileInput').value='';return;}if(file.size>50*1024*1024){alert('حداکثر حجم فایل ۵۰ مگابایت است.');$('fileInput').value='';return;}const btn=$('fileBtn');btn.disabled=true;btn.textContent='در حال ارسال…';let path=null;try{const safeName=file.name.replace(/[^\p{L}\p{N}._-]/gu,'_').slice(0,180)||'file';path=conversationId+'/'+user.id+'/'+crypto.randomUUID()+'-'+safeName;const {error:uploadError}=await db.storage.from('krovex-chat-files').upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});if(uploadError)throw uploadError;const kind=file.type.startsWith('image/')?'image':'file';const {data:msg,error:messageError}=await db.from('messages').insert({conversation_id:conversationId,sender_id:user.id,kind,body:file.name,metadata:{storage_path:path,file_name:file.name,mime_type:file.type||'application/octet-stream',byte_size:file.size}}).select('id').single();if(messageError)throw messageError;const {error:attachmentError}=await db.from('message_attachments').insert({message_id:msg.id,conversation_id:conversationId,uploaded_by:user.id,storage_path:path,file_name:file.name,mime_type:file.type||'application/octet-stream',byte_size:file.size});if(attachmentError)console.warn('Attachment index insert failed:',attachmentError);if(active?.id===conversationId)await loadMessages();}catch(err){console.error(err);if(path)await db.storage.from('krovex-chat-files').remove([path]);alert('ارسال فایل انجام نشد: '+(err.message||'خطای اتصال'));}finally{btn.disabled=!active;btn.textContent='پیوست';$('fileInput').value='';}});
async function loadMessages(){const conversationId=active?.id;if(!conversationId)return;const {data,error}=await db.from('messages').select('id,sender_id,body,created_at,kind,metadata').eq('conversation_id',conversationId).is('deleted_at',null).order('created_at',{ascending:true}).limit(100);if(active?.id!==conversationId)return;if(error){$('feed').innerHTML='<div class="empty">'+escapeHtml(error.message)+'</div>';return;}messageIds.clear();$('feed').innerHTML='';(data||[]).forEach(appendMessage);}
$('composer').addEventListener('submit',async e=>{e.preventDefault();const body=$('messageInput').value.trim(),conversationId=active?.id;if(!body||!conversationId||!user)return;$('sendBtn').disabled=true;try{const {error}=await db.from('messages').insert({conversation_id:conversationId,sender_id:user.id,body,kind:'text'});if(error){alert(error.message);return;}$('messageInput').value='';if(active?.id===conversationId)await loadMessages();}catch(err){console.error(err);alert('ارسال پیام انجام نشد؛ اتصال را بررسی کن.');}finally{$('sendBtn').disabled=!active;}});
async function start(){const {data:{user:verifiedUser},error:verifyError}=await db.auth.getUser();if(verifyError){showAuth();say('authStatus','اعتبار نشست در حال حاضر تأیید نشد. اتصال را بررسی و دوباره وارد شو.');return;}user=verifiedUser||null;if(!user){showAuth();return;}showApp();const {data:profile}=await db.from('profiles').select('username,full_name').eq('id',user.id).maybeSingle();const displayName=profile?.full_name||profile?.username||user.email||'کاربر';say('myName',displayName);if(presenceUserId!==user.id){if(presenceChannel)await db.removeChannel(presenceChannel);presenceUserId=user.id;presenceChannel=db.channel('krovex-presence',{config:{presence:{key:user.id}}}).on('presence',{event:'sync'},()=>{const state=presenceChannel.presenceState();const online=Object.keys(state).length;say('onlineState','● '+online+' آنلاین');}).subscribe(async status=>{if(status==='SUBSCRIBED'&&presenceChannel&&presenceUserId===user.id){await presenceChannel.track({user_id:user.id,name:displayName,online_at:new Date().toISOString()});}});}await loadConversations();}
db.auth.onAuthStateChange((event,session)=>{
 user=session?.user||null;
 if(event==='PASSWORD_RECOVERY'){setAuthMode('recovery');showAuth();say('authStatus','لینک معتبر است. رمز عبور جدید را دو بار وارد کن.');return;}
 if(user&&(event==='INITIAL_SESSION'||event==='SIGNED_IN')){
  setTimeout(()=>start().catch(err=>{console.error(err);showAuth();say('authStatus','ورود انجام شد، اما بارگذاری پیام‌رسان با خطا روبه‌رو شد.');}),0);
 }else if(event==='SIGNED_OUT'){
  if(channel)db.removeChannel(channel);channel=null;
  if(presenceChannel)db.removeChannel(presenceChannel);presenceChannel=null;presenceUserId=null;
  active=null;messageIds.clear();showAuth();
 }
});
// INITIAL_SESSION and SIGNED_IN events start the app; avoid a duplicate parallel session bootstrap.
