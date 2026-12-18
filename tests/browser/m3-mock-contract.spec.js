import { test, expect } from '@playwright/test';

const validMessage = body => ({
  conversation_id: 'conv-1',
  sender_id: 'user-1',
  body,
  kind: 'text'
});

test('M3 mock contract — insert return modes and unique primary keys', async () => {
  globalThis.__KROVEX_MOCK_SEED__ = {
    messages: [{
      id: 'mock-message-1',
      conversation_id: 'conv-1',
      sender_id: 'user-1',
      body: 'seed',
      created_at: '2026-01-01T00:00:00.000Z',
      kind: 'text',
      metadata: null,
      deleted_at: null
    }]
  };
  const { createClient } = await import('./supabase-mock.mjs?m3-insert-contract');
  const db = createClient();

  const noReturning = await db.from('messages').insert(validMessage('no returning'));
  expect(noReturning).toEqual({ data: null, error: null });
  expect(globalThis.__KROVEX_MOCK_STATE__.messages).toHaveLength(2);
  expect(globalThis.__KROVEX_MOCK_STATE__.messages[1].id).toBe('mock-message-2');

  const arrayResult = await db.from('messages').insert(validMessage('array result')).select();
  expect(arrayResult.error).toBeNull();
  expect(arrayResult.data).toHaveLength(1);
  expect(arrayResult.data[0].body).toBe('array result');
  expect(arrayResult.data[0].id).toBe('mock-message-3');

  const singleResult = await db.from('messages').insert(validMessage('single result')).select().single();
  expect(singleResult.error).toBeNull();
  expect(singleResult.data).toMatchObject({ id: 'mock-message-4', body: 'single result' });
  expect(Array.isArray(singleResult.data)).toBe(false);

  const beforeDuplicate = globalThis.__KROVEX_MOCK_STATE__.messages.length;
  const duplicate = await db.from('messages').insert({
    ...validMessage('duplicate explicit id'),
    id: 'mock-message-1'
  }).select().single();
  expect(duplicate.data).toBeNull();
  expect(duplicate.error).toMatchObject({ code: '23505' });
  expect(globalThis.__KROVEX_MOCK_STATE__.messages).toHaveLength(beforeDuplicate);
});

test('M3 mock contract — single rejects zero or multiple rows with PGRST116', async () => {
  globalThis.__KROVEX_MOCK_SEED__ = {
    profiles: [
      { id: 'duplicate-user', full_name: 'First' },
      { id: 'duplicate-user', full_name: 'Second' }
    ]
  };
  const { createClient } = await import('./supabase-mock.mjs?m3-single-contract');
  const db = createClient();

  const zero = await db.from('profiles').eq('id', 'missing-user').single();
  expect(zero.data).toBeNull();
  expect(zero.error).toMatchObject({ code: 'PGRST116' });

  const multiple = await db.from('profiles').eq('id', 'duplicate-user').single();
  expect(multiple.data).toBeNull();
  expect(multiple.error).toMatchObject({ code: 'PGRST116' });
});
