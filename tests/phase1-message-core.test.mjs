import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../app.js', import.meta.url), 'utf8');
function extractFunction(name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, 'missing production function: ' + name);
  const open = source.indexOf('{', start);
  let depth = 0, quote = null, escaped = false;
  for (let i = open; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch.charCodeAt(0) === 92) escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth++;
    if (ch === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('unclosed function: ' + name);
}
const compareCode = extractFunction('compareMessages');
const upsertCode = extractFunction('upsertActiveMessage');
const idempotentInsertCode = extractFunction('insertMessageIdempotently');
function makeState() {
  const context = { activeMessages: [], messageIds: new Set() };
  vm.createContext(context);
  vm.runInContext(compareCode + String.fromCharCode(10) + upsertCode, context);
  return context;
}
const msg = (id, time, body=id) => ({ id, created_at: time, sender_id: 'u1', body, kind: 'text' });

test('T1 — five out-of-order messages are sorted deterministically', () => {
  const c=makeState();
  ['t5','t2','t4','t1','t3'].forEach(id=>c.upsertActiveMessage(msg(id,'2026-01-01T00:00:0'+Number(id.slice(1))+'Z')));
  assert.deepEqual(Array.from(c.activeMessages, x=>x.id), ['t1','t2','t3','t4','t5']);
});
test('T2 — equal timestamps use id as tie-breaker', () => {
  const c=makeState(), t='2026-01-01T00:00:00Z';
  c.upsertActiveMessage(msg('id2',t)); c.upsertActiveMessage(msg('id1',t));
  assert.deepEqual(Array.from(c.activeMessages,x=>x.id),['id1','id2']);
});
test('T3 — duplicate insert is idempotent and messageIds stays unique', () => {
  const c=makeState(), m=msg('same','2026-01-01T00:00:00Z');
  c.upsertActiveMessage(m); c.upsertActiveMessage(m);
  assert.equal(c.activeMessages.length,1); assert.equal(c.messageIds.size,1);
});
test('T4 — same id updates the stored message without duplicating it', () => {
  const c=makeState(), t='2026-01-01T00:00:00Z';
  c.upsertActiveMessage(msg('same',t,'old')); c.upsertActiveMessage(msg('same',t,'new'));
  assert.equal(c.activeMessages.length,1); assert.equal(c.activeMessages[0].body,'new');
});
test('T5 — fetched messages merge through the same upsert path', () => {
  assert.ok(source.includes('for(const message of fetchedMessages||[])upsertActiveMessage(message)'));
  assert.ok(source.includes('if(activeLoadToken!==loadToken)return'));
});
test('T6 — conversation switches invalidate stale requests', () => {
  const fn=extractFunction('openConversation');
  assert.ok(fn.includes('const switchToken=Symbol'));
  assert.ok(fn.includes('if(conversationSwitchToken!==switchToken)return'));
});
test('T7 — incremental rendering captures and restores the visible anchor', () => {
  const fn=extractFunction('renderMessageIncremental');
  assert.ok(fn.includes('captureScrollAnchor(feed)'));
  assert.ok(fn.includes('restoreScrollAnchor(feed,anchor)'));
});
test('T8 — append at bottom follows the newest message', () => {
  assert.ok(extractFunction('renderMessageIncremental').includes('if(wasNearBottom)feed.scrollTop=feed.scrollHeight'));
});
test('T9 — append away from bottom restores the previous anchor', () => {
  assert.ok(extractFunction('renderMessageIncremental').includes('else restoreScrollAnchor(feed,anchor)'));
});
test('T10 — A→B→A switch has unique token and guarded channel ownership', () => {
  const fn=extractFunction('openConversation');
  assert.ok(fn.includes("Symbol('conversation-switch')"));
  assert.ok(fn.includes('channel=newChannel'));
  assert.ok((fn.match(/conversationSwitchToken!==switchToken/g)||[]).length>=3);
});
test('T11 — delayed removeChannel completion cannot continue a stale switch', () => {
  const fn=extractFunction('openConversation');
  assert.ok(fn.includes('await db.removeChannel(oldChannel)'));
  assert.ok(fn.indexOf('await db.removeChannel(oldChannel)') < fn.indexOf('if(conversationSwitchToken!==switchToken)return'));
});
test('T12 — Realtime INSERT uses appendMessage and shared upsert', () => {
  assert.ok(extractFunction('openConversation').includes('appendMessage(payload.new)'));
  assert.ok(extractFunction('appendMessage').includes('upsertActiveMessage(message)'));
});
test('T13 — sign-out invalidates fetches and clears state and feed', () => {
  assert.ok(source.includes('conversationSwitchToken=null;activeLoadToken=null'));
  assert.ok(source.includes('activeMessages=[];messageIds.clear();conversations=[];renderConversations();$(\'feed\').innerHTML=\'\''));
});
test('T14 — refresh uses full render with scroll-anchor preservation', () => {
  const open=extractFunction('openConversation');
  assert.ok(open.includes('const sameConversation=active?.id===id'));
  assert.ok(open.includes('if(!sameConversation)'));
  assert.ok(extractFunction('loadMessages').includes('renderAllMessages()'));
  assert.ok(extractFunction('renderAllMessages').includes('captureScrollAnchor(feed)'));
  assert.ok(extractFunction('renderAllMessages').includes('restoreScrollAnchor(feed,anchor)'));
});

test('T15 — conversation list is rendered after active conversation is assigned', () => {
  const fn=extractFunction('openConversation');
  assert.ok(fn.indexOf('active=c;') < fn.indexOf('renderConversations()'));
});
test('T16 — composer and attachment controls are disabled during channel switch', () => {
  const fn=extractFunction('openConversation');
  assert.ok(fn.indexOf("$('messageInput').disabled=true") < fn.indexOf('await db.removeChannel(oldChannel)'));
  assert.ok(fn.indexOf("$('sendBtn').disabled=true") < fn.indexOf('await db.removeChannel(oldChannel)'));
  assert.ok(fn.indexOf("$('fileBtn').disabled=true") < fn.indexOf('await db.removeChannel(oldChannel)'));
});


test('T17 — sign-out clears the previous account conversation list', () => {
  assert.ok(source.includes('active=null;activeMessages=[];messageIds.clear();conversations=[];renderConversations()'));
});
test('T18 — stale conversation switches cannot update the title before ownership is confirmed', () => {
  const fn=extractFunction('openConversation');
  assert.ok(fn.indexOf('if(conversationSwitchToken!==switchToken)return') < fn.indexOf("say('chatTitle',c.title"));
  assert.ok(fn.indexOf('active=c;') < fn.indexOf("say('chatTitle',c.title"));
});


test('T19 — loadMessages shows a generic error instead of backend details', async () => {
  const fn=extractFunction('loadMessages');
  const feed={innerHTML:''};
  const context={
    active:{id:'conv1'}, activeMessages:[], messageIds:new Set(),
    conversationSwitchToken:Symbol('switch'), activeLoadToken:null,
    db:{from(){return {select(){return this},eq(){return this},is(){return this},order(){return this},limit(){return Promise.resolve({data:null,error:{message:'private_table_column_details'}})}}}},
    $(id){assert.equal(id,'feed');return feed;},
    console
  };
  vm.createContext(context);
  vm.runInContext('async '+fn,context);
  await context.loadMessages();
  assert.equal(feed.innerHTML,'<div class="empty">خطا در بارگذاری پیام‌ها. لطفاً دوباره تلاش کن.</div>');
  assert.ok(!feed.innerHTML.includes('private_table_column_details'));
});

test('T20 — stale load errors cannot overwrite the newly selected conversation', async () => {
  const fn=extractFunction('loadMessages');
  let resolveQuery;
  const pending=new Promise(resolve=>{resolveQuery=resolve});
  const feed={innerHTML:'conversation B remains visible'};
  const context={
    active:{id:'convA'}, activeMessages:[], messageIds:new Set(),
    conversationSwitchToken:Symbol('switch-A'), activeLoadToken:null,
    db:{from(){return {select(){return this},eq(){return this},is(){return this},order(){return this},limit(){return pending}}}},
    $(id){assert.equal(id,'feed');return feed;},
    console
  };
  vm.createContext(context);
  vm.runInContext('async '+fn,context);
  const task=context.loadMessages();
  context.conversationSwitchToken=Symbol('switch-B');
  context.active={id:'convB'};
  resolveQuery({data:null,error:{message:'stale backend error'}});
  await task;
  assert.equal(feed.innerHTML,'conversation B remains visible');
});


test('T21 — sign-out handler clears live account state', () => {
  const marker='db.auth.onAuthStateChange((_event,session)=>{';
  const start=source.indexOf(marker);
  assert.notEqual(start,-1,'missing auth state handler');
  const open=source.indexOf('{',start);
  let depth=0, quote=null, escaped=false, end=-1;
  for(let i=open;i<source.length;i++){
    const ch=source[i];
    if(quote){
      if(escaped)escaped=false;
      else if(ch.charCodeAt(0)===92)escaped=true;
      else if(ch===quote)quote=null;
      continue;
    }
    if(ch==='"'||ch==="'"||ch==='`'){quote=ch;continue;}
    if(ch==='{')depth++;
    if(ch==='}'&&--depth===0){end=i;break;}
  }
  assert.notEqual(end,-1,'unclosed auth state handler');
  const body=source.slice(open+1,end);
  const feed={innerHTML:'old account messages'};
  const messageInput={value:'draft',disabled:false};
  const sendBtn={disabled:false},fileBtn={disabled:false},fileInput={value:'old-file'};
  const calls=[];
  const oldChannel={old:'message-channel'},oldPresenceChannel={old:'presence-channel'};
  const context={
    user:{id:'old-user'},pendingMessageClientIds:new Map(),conversationSwitchToken:Symbol('old'),activeLoadToken:Symbol('load'),
    channel:oldChannel,presenceChannel:oldPresenceChannel,presenceUserId:'old-user',
    active:{id:'old-conversation'},activeMessages:[{id:'m1'}],messageIds:new Set(['m1']),
    conversations:[{id:'old-conversation'}],
    db:{removeChannel(ch){calls.push(ch);return Promise.resolve('ok');}},
    renderConversations(){calls.push('renderConversations');},
    $(id){return ({feed,messageInput,sendBtn,fileBtn,fileInput})[id];},
    say(id,value){calls.push([id,value]);},
    showAuth(){calls.push('showAuth');}
  };
  vm.createContext(context);
  vm.runInContext('(function(_event,session){'+body+'})',context)( 'SIGNED_OUT', null);
  assert.equal(context.user,null);
  assert.equal(context.active,null);
  assert.equal(context.activeMessages.length,0);
  assert.equal(context.messageIds.size,0);
  assert.equal(context.conversations.length,0);
  assert.equal(feed.innerHTML,'');
  assert.equal(messageInput.value,'');
  assert.equal(messageInput.disabled,true);
  assert.equal(sendBtn.disabled,true);
  assert.equal(fileBtn.disabled,true);
  assert.equal(fileInput.value,'');
  assert.equal(context.channel,null);
  assert.equal(context.presenceChannel,null);
  assert.equal(context.presenceUserId,null);
  assert.ok(calls.includes(oldChannel),'message channel cleanup must be requested');
  assert.ok(calls.includes(oldPresenceChannel),'presence channel cleanup must be requested');
  assert.ok(calls.some(call=>Array.isArray(call)&&call[0]==='chatTitle'&&call[1]==='گفتگویی انتخاب نشده'));
  assert.ok(calls.some(call=>Array.isArray(call)&&call[0]==='chatSub'&&call[1]===''));
  assert.equal(context.conversationSwitchToken,null);
  assert.equal(context.activeLoadToken,null);
  assert.ok(calls.includes('renderConversations'));
  assert.ok(calls.includes('showAuth'));
});


test('T22 — uncertain committed send retries to the original row', async () => {
  const rows=[];
  let attempts=0;
  const db={
    from(){
      return {
        insert(message){
          return {select(){return {single:async()=>{
            attempts++;
            if(attempts===1){
              rows.push({...message,id:'server-row-1'});
              return {data:null,error:{code:'FETCH_ERROR',message:'response lost'}};
            }
            if(rows.some(row=>row.sender_id===message.sender_id&&row.client_message_id===message.client_message_id)){
              return {data:null,error:{code:'23505',message:'unique violation'}};
            }
            const row={...message,id:'server-row-2'};rows.push(row);return {data:row,error:null};
          }}}};
        },
        select(){
          const filters=[];
          const query={
            eq(column,value){filters.push([column,value]);return this;},
            async maybeSingle(){
              const row=rows.find(item=>filters.every(([column,value])=>item[column]===value));
              return {data:row||null,error:null};
            }
          };
          return query;
        }
      };
    }
  };
  const context={db};
  vm.createContext(context);
  vm.runInContext('async '+idempotentInsertCode,context);
  const message={sender_id:'u1',conversation_id:'c1',client_message_id:'client-1',body:'hello',kind:'text'};
  const first=await context.insertMessageIdempotently(message);
  assert.equal(first.error.code,'FETCH_ERROR');
  const retry=await context.insertMessageIdempotently(message);
  assert.equal(retry.error,null);
  assert.equal(retry.replayed,true);
  assert.equal(retry.data.id,'server-row-1');
  assert.equal(rows.length,1);
});

test('T23 — unique conflict without exact sender/conversation/client key is not success', async () => {
  const rows=[{id:'other-row',sender_id:'u1',conversation_id:'other-conversation',client_message_id:'client-2'}];
  const db={
    from(){
      return {
        insert(){return {select(){return {single:async()=>({data:null,error:{code:'23505',message:'unique violation'}})}}};},
        select(){
          const filters=[];
          return {
            eq(column,value){filters.push([column,value]);return this;},
            async maybeSingle(){
              const row=rows.find(item=>filters.every(([column,value])=>item[column]===value));
              return {data:row||null,error:null};
            }
          };
        }
      };
    }
  };
  const context={db};
  vm.createContext(context);
  vm.runInContext('async '+idempotentInsertCode,context);
  const result=await context.insertMessageIdempotently({
    sender_id:'u1',conversation_id:'requested-conversation',client_message_id:'client-2',body:'hello',kind:'text'
  });
  assert.equal(result.data,null);
  assert.equal(result.error.code,'23505');
  assert.equal(result.replayed,false);
});
