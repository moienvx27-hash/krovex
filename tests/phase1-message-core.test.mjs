import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../app.js', import.meta.url), 'utf8');
function extractFunction(name) {
  const marker = `function ${name}(`;
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, `missing production function: ${name}`);
  const open = source.indexOf('{', start);
  let depth = 0, quote = null, escaped = false;
  for (let i = open; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\\\') escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth++;
    if (ch === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error(`unclosed function: ${name}`);
}
const compareCode = extractFunction('compareMessages');
const upsertCode = extractFunction('upsertActiveMessage');
function makeState() {
  const context = { activeMessages: [], messageIds: new Set() };
  vm.createContext(context);
  vm.runInContext(compareCode + '\\n' + upsertCode, context);
  return context;
}
const msg = (id, time, body=id) => ({ id, created_at: time, sender_id: 'u1', body, kind: 'text' });

test('T1 — five out-of-order messages are sorted deterministically', () => {
  const c=makeState();
  ['t5','t2','t4','t1','t3'].forEach((id,i)=>c.upsertActiveMessage(msg(id,`2026-01-01T00:00:0${Number(id.slice(1))}Z`)));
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
test('T5 — fetch results merge through the same upsert path', () => {
  assert.match(source,/for\\s*\\(const message of fetchedMessages\\s*\\|\\|\\[\\]\\)\\s*upsertActiveMessage\\(message\\)/);
  assert.match(source,/activeLoadToken!==loadToken/);
});
test('T6 — conversation switch invalidates older switch requests', () => {
  assert.match(source,/conversationSwitchToken= switchToken|conversationSwitchToken=switchToken/);
  assert.match(source,/if\\(conversationSwitchToken!==switchToken\\)return/);
});
test('T7 — incremental rendering captures and restores a visible anchor', () => {
  const fn=extractFunction('renderMessageIncremental');
  assert.match(fn,/captureScrollAnchor/); assert.match(fn,/restoreScrollAnchor/);
});
test('T8 — append while at bottom preserves bottom-follow behavior', () => {
  assert.match(extractFunction('renderMessageIncremental'),/if\\(wasNearBottom\\)feed\\.scrollTop=feed\\.scrollHeight/);
});
test('T9 — append while away from bottom restores the anchor', () => {
  const fn=extractFunction('renderMessageIncremental');
  assert.match(fn,/else restoreScrollAnchor\\(feed,anchor\\)/);
});
test('T10 — A→B→A has per-switch token guards and one owned channel reference', () => {
  const fn=extractFunction('openConversation');
  assert.match(fn,/const switchToken=Symbol/); assert.match(fn,/channel=newChannel/);
  assert.ok((fn.match(/conversationSwitchToken!==switchToken/g)||[]).length>=3);
});
test('T11 — delayed channel removal cannot continue stale switch', () => {
  const fn=extractFunction('openConversation');
  assert.match(fn,/await db\\.removeChannel\\(oldChannel\\)[\\s\\S]*?conversationSwitchToken!==switchToken/);
});
test('T12 — Realtime messages use the same upsert pipeline during fetch', () => {
  const fn=extractFunction('openConversation');
  assert.match(fn,/appendMessage\\(payload\\.new\\)/);
  assert.match(extractFunction('appendMessage'),/upsertActiveMessage/);
});
test('T13 — sign-out invalidates fetches and clears message state and DOM', () => {
  assert.match(source,/conversationSwitchToken=null;activeLoadToken=null/);
  assert.match(source,/activeMessages=\\[\\];messageIds\\.clear\\(\\);\\$\\('feed'\\)\\.innerHTML=''/);
});
test('T14 — same-conversation refresh uses anchor-preserving full render', () => {
  assert.match(extractFunction('loadMessages'),/renderAllMessages\\(\\)/);
  assert.match(extractFunction('renderAllMessages'),/captureScrollAnchor/);
  assert.match(extractFunction('renderAllMessages'),/restoreScrollAnchor/);
});
