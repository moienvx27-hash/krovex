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
let loginMethod='email';
let activeMessages=[];
let activeFilter='all';
const pendingMessageClientIds=new Map();
let activeLoadToken=null;
let conversationSwitchToken=null;
let authStateVersion=0;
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
function openDrawer(){ $('chatDrawer').classList.add('drawer-open');$('drawerScrim').classList.remove('hidden');}
function closeDrawer(){ $('chatDrawer').classList.remove('drawer-open');$('drawerScrim').classList.add('hidden');}
$('drawerToggle').addEventListener('click',openDrawer);
$('drawerScrim').addEventListener('click',closeDrawer);
$('authForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const btn=$('loginBtn');
  btn.disabled=true;
  say('authStatus',signupMode?'در حال ساخت حساب…':'در حال ورود…');
  try{
    let result;
    if(signupMode){
      const username=$('username').value.trim().toLowerCase();
      if(!/^[a-z0-9_]{3,24}$/.test(username))throw new Error('نام کاربری باید ۳ تا ۲۴ حرف کوچک انگلیسی، عدد یا زیرخط باشد.');
      if(!$('fullName').value.trim())throw new Error('نام نمایشی را وارد کن.');
      result=await db.auth.signUp({email:$('email').value.trim(),password:$('password').value,options:{data:{username,full_name:$('fullName').value.trim()}}});
    }else if(loginMethod==='username'){
      const {data,error}=await db.functions.invoke('username-login',{body:{username:$('loginUsername').value.trim().toLowerCase(),password:$('password').value}});
      if(error)throw new Error('نام کاربری یا رمز عبور صحیح نیست، یا سرویس ورود در دسترس نیست.');
      if(!data?.access_token||!data?.refresh_token)throw new Error('پاسخ سرویس ورود معتبر نیست.');
      result=await db.auth.setSession({access_token:data.access_token,refresh_token:data.refresh_token});
    }else{
      result=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});
    }
    const {data,error}=result;
    if(error)throw error;
    say('authStatus',signupMode?(data.session?'حساب ساخته شد؛ در حال ورود…':'حساب ساخته شد؛ ایمیل را برای تأیید بررسی کن.'):'ورود موفق؛ در حال بارگذاری پیام‌رسان…');
  }catch(err){
    say('authStatus',err.message||'ورود یا ثبت‌نام ناموفق بود.');
    console.error(err);
  }finally{
    btn.disabled=false;
  }
});
function setLoginMethod(method){
  loginMethod=method==='username'?'username':'email';
  const usernameMode=loginMethod==='username'&&!signupMode;
  $('loginMethodSwitch').querySelectorAll('button').forEach(button=>{
    button.setAttribute('aria-pressed',String(button.id===(loginMethod==='username'?'usernameLoginMode':'emailLoginMode')));
  });
  $('email').classList.toggle('hidden',usernameMode);
  $('email').required=!usernameMode;
  $('loginUsername').classList.toggle('hidden',!usernameMode);
  $('loginUsername').required=usernameMode;
  $('loginUsername').value='';
}
$('emailLoginMode').addEventListener('click',()=>setLoginMethod('email'));
$('usernameLoginMode').addEventListener('click',()=>setLoginMethod('username'));
$('signupBtn').addEventListener('click',()=>{
  signupMode=!signupMode;
  if(signupMode)loginMethod='email';
  $('loginMethodSwitch').classList.toggle('hidden',signupMode);
  $('fullName').classList.toggle('hidden',!signupMode);
  $('username').classList.toggle('hidden',!signupMode);
  $('fullName').required=signupMode;
  $('username').required=signupMode;
  $('email').classList.remove('hidden');
  $('email').required=true;
  $('loginUsername').classList.add('hidden');
  $('loginUsername').required=false;
  $('emailLoginMode').setAttribute('aria-pressed','true');
  $('usernameLoginMode').setAttribute('aria-pressed','false');
  $('password').value='';
  $('password').setAttribute('autocomplete',signupMode?'new-password':'current-password');
  $('password').placeholder=signupMode?'رمز عبور (حداقل ۱۰ نویسه)':'رمز عبور';
  $('loginBtn').textContent=signupMode?'ثبت‌نام':'ورود';
  $('signupBtn').textContent=signupMode?'بازگشت به ورود':'ساخت حساب';
  say('authStatus',signupMode?'نام نمایشی و نام کاربری را هم وارد کن.':'');
});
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
async function createChat(){const handle=$('usernameInput').value.trim().replace(/^@/,'').toLowerCase();if(!handle||!user)return;const btn=$('newChatBtn');btn.disabled=true;try{const {data:person,error:pe}=await db.from('profiles').select('id,username,full_name').eq('username',handle).maybeSingle();if(pe||!person){alert(pe?.message||'این نام کاربری پیدا نشد.');return;}if(person.id===user.id){alert('نمی‌توانی با خودت گفتگو بسازی.');return;}const {data,error}=await db.rpc('create_direct_conversation',{p_other_user_id:person.id});if(error){alert(error.message);return;}$('usernameInput').value='';await loadConversations();if(data)await openConversation(data);}catch(err){console.error(err);alert('خطا در ساخت گفتگو؛ دوباره تلاش کن.');}finally{btn.disabled=false;}}$('newChatBtn').addEventListener('click',createChat);$('usernameInput').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();createChat();}});
async function createRoom(kind){if(!user)return;const title=prompt(kind==='group'?'نام گروه را وارد کن:':'نام کانال را وارد کن:');if(!title?.trim())return;const clean=title.trim().slice(0,120);try{const {data,error}=await db.rpc('create_krovex_conversation',{p_kind:kind,p_title:clean,p_other_user_id:null});if(error)throw error;await loadConversations();if(data)await openConversation(data);}catch(err){console.error(err);alert('ساخت '+(kind==='group'?'گروه':'کانال')+' انجام نشد: '+(err.message||'خطای اتصال'));}}
$('newGroupBtn').addEventListener('click',()=>createRoom('group'));$('newChannelBtn').addEventListener('click',()=>createRoom('channel'));
$('addMemberBtn').addEventListener('click',async()=>{if(!active||active.kind==='direct'){alert('ابتدا یک گروه یا کانال را باز کن.');return;}const handle=$('usernameInput').value.trim().replace(/^@/,'').toLowerCase();if(!handle)return;try{const {data:p,error:pe}=await db.from('profiles').select('id,username').eq('username',handle).maybeSingle();if(pe||!p)throw pe||new Error('کاربر پیدا نشد.');const {error}=await db.from('conversation_members').insert({conversation_id:active.id,user_id:p.id,role:'member'});if(error)throw error;$('usernameInput').value='';alert('عضو با موفقیت اضافه شد.');}catch(err){console.error(err);alert('افزودن عضو ناموفق بود: '+(err.message||''));}});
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
  const filePath=m.metadata?.storage_path;
  const isFile=m.kind==='file'||m.kind==='image';
  node.innerHTML=escapeHtml(m.body||'')+(isFile&&filePath?'<button type="button" class="filelink" data-file-path="'+escapeHtml(filePath)+'">دریافت فایل</button>':'')+'<small>'+new Date(m.created_at).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'})+'</small>';
  const fileButton=node.querySelector('[data-file-path]');
  if(fileButton)fileButton.addEventListener('click',async()=>{
    fileButton.disabled=true;
    try{
      const {data,error}=await db.storage.from('krovex-chat-files').createSignedUrl(filePath,60);
      if(error)throw error;
      window.open(data.signedUrl,'_blank','noopener');
    }catch(err){alert('دریافت فایل ممکن نشد: '+(err.message||''));}
    finally{fileButton.disabled=false;}
  });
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

const pendingFileAttempts=new Map();
async function getFileAttemptKey(file,conversationId){
  // Hash bounded 1 MiB slices instead of allocating one ArrayBuffer for the full file.
  // The domain separator, total size, chunk size, and ordered chunk digests make
  // the fingerprint deterministic while keeping peak input memory bounded.
  const chunkSize=1024*1024;
  const chunkCount=Math.ceil(file.size/chunkSize);
  const chunkDigests=new Uint8Array(chunkCount*32);
  for(let index=0;index<chunkCount;index++){
    const start=index*chunkSize;
    const end=Math.min(start+chunkSize,file.size);
    const digest=await crypto.subtle.digest('SHA-256',await file.slice(start,end).arrayBuffer());
    chunkDigests.set(new Uint8Array(digest),index*32);
  }
  const prefix=new TextEncoder().encode('krovex-file-attempt-v1\\0'+file.size+'\\0'+chunkSize+'\\0');
  const fingerprintInput=new Uint8Array(prefix.length+chunkDigests.length);
  fingerprintInput.set(prefix,0);
  fingerprintInput.set(chunkDigests,prefix.length);
  const fingerprintDigest=await crypto.subtle.digest('SHA-256',fingerprintInput);
  const fingerprint=[...new Uint8Array(fingerprintDigest)].map(byte=>byte.toString(16).padStart(2,'0')).join('');
  return JSON.stringify([user.id,conversationId,fingerprint]);
}
async function ensureStorageObject(bucket,path,file){
  const folder=path.slice(0,path.lastIndexOf('/'));
  const name=path.slice(path.lastIndexOf('/')+1);
  const {error}=await db.storage.from(bucket).upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});
  if(!error)return;
  // Upload may have committed even when its response was lost, or the retry may
  // encounter the already-created object. Verify the exact path before proceeding.
  const {data,error:listError}=await db.storage.from(bucket).list(folder,{search:name});
  if(listError||!data?.some(item=>item.name===name))throw error;
}
async function ensureAttachmentIndex(message,conversationId,path,file){
  const query=()=>db.from('message_attachments').select('message_id')
    .eq('message_id',message.id).eq('conversation_id',conversationId)
    .eq('storage_path',path).maybeSingle();
  const existing=await query();
  if(existing.error)throw existing.error;
  if(existing.data)return;
  const {error}=await db.from('message_attachments').insert({
    message_id:message.id,conversation_id:conversationId,uploaded_by:user.id,
    storage_path:path,file_name:file.name,mime_type:file.type||'application/octet-stream',
    byte_size:file.size
  });
  if(!error)return;
  // An insert response can be lost after commit. Confirm the exact index row.
  const recovered=await query();
  if(recovered.error||!recovered.data)throw error;
}
$('fileBtn').addEventListener('click',()=>$('fileInput').click());
$('fileInput').addEventListener('change',async()=>{
  const file=$('fileInput').files?.[0],conversationId=active?.id;
  if(!file||!conversationId||!user)return;
  if(file.size===0){
    alert('فایل خالی قابل ارسال نیست.');
    $('fileInput').value='';
    return;
  }
  const allowedTypes=new Set(['image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain','audio/mpeg','audio/mp4','audio/ogg','audio/webm','video/mp4','video/webm']);
  if(!allowedTypes.has(file.type)){
    alert('این نوع فایل پشتیبانی نمی‌شود. تصویر، PDF، متن، صدا یا ویدیوی مجاز انتخاب کن.');
    $('fileInput').value='';return;
  }
  if(file.size>50*1024*1024){
    alert('حداکثر حجم فایل ۵۰ مگابایت است.');
    $('fileInput').value='';return;
  }
  const btn=$('fileBtn');btn.disabled=true;btn.textContent='در حال ارسال…';
  try{
    const attemptKey=await getFileAttemptKey(file,conversationId);
    let attempt=pendingFileAttempts.get(attemptKey);
    if(!attempt){
      const safeName=file.name.replace(/[^\p{L}\p{N}._-]/gu,'_').slice(0,180)||'file';
      const clientMessageId=crypto.randomUUID();
      attempt={clientMessageId,path:conversationId+'/'+user.id+'/'+clientMessageId+'-'+safeName};
      pendingFileAttempts.set(attemptKey,attempt);
    }
    const bucket='krovex-chat-files';
    await ensureStorageObject(bucket,attempt.path,file);
    const kind=file.type.startsWith('image/')?'image':'file';
    const result=await insertMessageIdempotently({
      conversation_id:conversationId,sender_id:user.id,
      client_message_id:attempt.clientMessageId,kind,body:file.name,
      metadata:{storage_path:attempt.path,file_name:file.name,mime_type:file.type||'application/octet-stream',byte_size:file.size}
    });
    if(result.error)throw result.error;
    await ensureAttachmentIndex(result.data,conversationId,attempt.path,file);
    pendingFileAttempts.delete(attemptKey);
    if(active?.id===conversationId)await loadMessages();
  }catch(err){
    console.error(err);
    // Never delete an uploaded object after an ambiguous message/index outcome:
    // a committed message may already reference it. Keep the attempt identity
    // so selecting the same file again can safely recover.
    alert('ارسال یا تکمیل اطلاعات فایل انجام نشد؛ فایل را نگه داشتیم. همان فایل را دوباره انتخاب کن تا عملیات بازیابی شود. '+(err.message||''));
  }finally{
    btn.disabled=!active;btn.textContent='پیوست';$('fileInput').value='';
  }
});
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
async function start(expectedVersion=authStateVersion){
 const {data:{session}}=await db.auth.getSession();
 if(expectedVersion!==authStateVersion)return;
 user=session?.user||null;
 if(!user){showAuth();return;}
 showApp();
 const {data:profile}=await db.from('profiles').select('username,full_name').eq('id',user.id).maybeSingle();
 if(expectedVersion!==authStateVersion)return;
 const displayName=profile?.full_name||profile?.username||user.email||'کاربر';
 say('myName',displayName);say('profileName',displayName);
 say('profileHandle',profile?.username?'@'+profile.username:user.email||'');
 say('profileAvatar',(displayName.trim()[0]||'K').toUpperCase());
 setWorkspaceTab('chats');closeDrawer();
 if(presenceUserId!==user.id){
  if(presenceChannel)await db.removeChannel(presenceChannel);
  presenceUserId=user.id;
  presenceChannel=db.channel('krovex-presence',{config:{presence:{key:user.id}}})
   .on('presence',{event:'sync'},()=>{
    const state=presenceChannel.presenceState();
    const online=Object.keys(state).length;
    say('onlineState','● '+online+' آنلاین');
   }).subscribe(async status=>{
    if(status==='SUBSCRIBED'&&presenceChannel&&presenceUserId===user.id){
     await presenceChannel.track({user_id:user.id,name:displayName,online_at:new Date().toISOString()});
    }
   });
 }
 await loadConversations();
}
db.auth.onAuthStateChange((_event,session)=>{
 const version=++authStateVersion;
 user=session?.user||null;
 if(user){
  setTimeout(()=>start(version).catch(err=>{
   if(version!==authStateVersion)return;
   console.error(err);showAuth();
   say('authStatus','ورود انجام شد، اما بارگذاری پیام‌رسان با خطا روبه‌رو شد: '+(err.message||'خطای نامشخص'));
  }),0);
 }else{
  pendingMessageClientIds.clear();conversationSwitchToken=null;activeLoadToken=null;
  if(channel)db.removeChannel(channel);channel=null;
  if(presenceChannel)db.removeChannel(presenceChannel);presenceChannel=null;presenceUserId=null;
  active=null;activeMessages=[];messageIds.clear();conversations=[];renderConversations();
  $('feed').innerHTML='';$('messageInput').value='';$('messageInput').disabled=true;
  $('sendBtn').disabled=true;$('fileBtn').disabled=true;$('fileInput').value='';
  say('chatTitle','گفتگویی انتخاب نشده');say('chatSub','');showAuth();
 }
});
// Keep the visible login form inert until its handlers and auth listener are ready.
$('loginBtn').disabled=false;
start(authStateVersion).catch(err=>{
 if(authStateVersion!==0)return;
 console.error(err);showAuth();
 say('authStatus','بارگذاری پیام‌رسان ناموفق بود: '+(err.message||'خطای نامشخص'));
});
