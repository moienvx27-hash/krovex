// Browser-only Supabase test double. Never used by production builds.
// Seed this module before navigation with:
//   window.__KROVEX_MOCK_SEED__ = { currentUser, profiles, conversations, conversation_members, messages }
// This is an in-memory SDK substitute, not a PostgREST/Realtime emulator.

const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
const seed = typeof globalThis.__KROVEX_MOCK_SEED__ === 'object'
  ? globalThis.__KROVEX_MOCK_SEED__
  : {};

export const mockState = {
  currentUser: clone(seed.currentUser || null),
  profiles: clone(seed.profiles || []),
  conversations: clone(seed.conversations || []),
  conversation_members: clone(seed.conversation_members || []),
  messages: clone(seed.messages || []),
  message_attachments: clone(seed.message_attachments || []),
  storage_objects: clone(seed.storage_objects || [])
};

globalThis.__KROVEX_MOCK_STATE__ = mockState;

let authListener = null;
let currentSession = null;
let mockMessageSequence = 0;
let mockClientMessageSequence = 0;
const mockChannels = [];
globalThis.__KROVEX_MOCK_CHANNELS__ = mockChannels;

function projectRows(rows, fields) {
  if (!fields || fields.trim() === '*') return rows.map(row => ({ ...row }));
  const columns = fields.split(',').map(field => field.trim()).filter(Boolean);
  return rows.map(row => Object.fromEntries(columns.filter(column => Object.hasOwn(row, column)).map(column => [column, row[column]])));
}

class QueryBuilder {
  constructor(table) {
    this.table = table;
    this.operation = 'select';
    this.filters = [];
    this.ordering = [];
    this.limitCount = null;
    this.selectedFields = '*';
    this.returning = false;
  }

  select(fields = '*') {
    this.selectedFields = fields;
    if (this.operation === 'insert') this.returning = true;
    return this;
  }

  eq(column, value) {
    this.filters.push(row => row[column] === value);
    return this;
  }

  neq(column, value) {
    this.filters.push(row => row[column] !== value);
    return this;
  }

  in(column, values) {
    this.filters.push(row => Array.isArray(values) && values.includes(row[column]));
    return this;
  }

  is(column, value) {
    this.filters.push(row => value === null ? row[column] == null : row[column] === value);
    return this;
  }

  order(column, options = {}) {
    this.ordering.push({ column, ascending: options.ascending !== false, nullsFirst: options.nullsFirst });
    return this;
  }

  limit(count) {
    if (!Number.isInteger(count) || count < 0) throw new TypeError('Mock query limit must be a non-negative integer.');
    this.limitCount = count;
    return this;
  }

  insert(values) {
    this.operation = 'insert';
    this.insertValues = Array.isArray(values) ? values : [values];
    this.returning = false;
    return this;
  }

  update(values) {
    this.operation = 'update';
    this.updateValues = values;
    return this;
  }

  delete() {
    this.operation = 'delete';
    return this;
  }

  async execute(singleMode = null) {
    if (this.operation === 'insert') {
      if (this.table === 'message_attachments') {
        if (globalThis.__KROVEX_MOCK_ATTACHMENT_INSERT_ERROR) {
          return { data: null, error: { message: 'Simulated attachment index failure.', code: 'MOCK_ATTACHMENT_ERROR' } };
        }
        const inserted = [];
        for (const value of this.insertValues) {
          if (!value?.message_id || !value?.conversation_id || !value?.storage_path) {
            return { data: null, error: { message: 'Mock attachment insert requires message_id, conversation_id, and storage_path.' } };
          }
          if (mockState.message_attachments.some(row => row.message_id === value.message_id)) {
            return { data: null, error: { message: 'Duplicate attachment message_id.', code: '23505' } };
          }
          const row = { id: value.id || `mock-attachment-${mockState.message_attachments.length + inserted.length + 1}`, ...clone(value) };
          inserted.push(row);
        }
        mockState.message_attachments.push(...inserted);
        if (globalThis.__KROVEX_MOCK_DROP_NEXT_ATTACHMENT_RESPONSE) {
          globalThis.__KROVEX_MOCK_DROP_NEXT_ATTACHMENT_RESPONSE = false;
          return { data: null, error: { message: 'Simulated attachment response loss after commit.', code: 'FETCH_ERROR' } };
        }
        if (!this.returning) return { data: null, error: null };
        const projected = projectRows(inserted, this.selectedFields);
        return singleMode === 'single' ? { data: projected[0] || null, error: projected.length === 1 ? null : { message: 'Expected one row.', code: 'PGRST116' } } : { data: projected, error: null };
      }
      if (this.table !== 'messages') {
        return { data: null, error: { message: 'This table is not enabled in the browser mock.' } };
      }

      const reservedIds = new Set(mockState.messages.map(existing => existing.id));
      const reservedClientKeys = new Set(mockState.messages
        .filter(existing => existing.client_message_id)
        .map(existing => `${existing.sender_id}:${existing.client_message_id}`));
      const insertedRows = [];
      for (const value of this.insertValues) {
        if (!value || typeof value !== 'object' || Array.isArray(value)) {
          throw new TypeError('Mock message insert expects an object or an array of objects.');
        }
        if (!value.conversation_id || !value.sender_id || typeof value.body !== 'string') {
          throw new TypeError('Mock message insert requires conversation_id, sender_id, and body.');
        }

        let id = value.id;
        if (!id) {
          do {
            id = `mock-message-${++mockMessageSequence}`;
          } while (reservedIds.has(id));
        }
        if (reservedIds.has(id)) {
          return {
            data: null,
            error: { message: 'Duplicate message primary key in M3 browser mock.', code: '23505' }
          };
        }

        const clientMessageId = value.client_message_id || `mock-client-message-${++mockClientMessageSequence}`;
        const clientKey = `${value.sender_id}:${clientMessageId}`;
        if (reservedClientKeys.has(clientKey)) {
          return {
            data: null,
            error: { message: 'Duplicate client message ID in M4 browser mock.', code: '23505' }
          };
        }

        reservedIds.add(id);
        reservedClientKeys.add(clientKey);
        insertedRows.push({
          id,
          created_at: value.created_at || new Date().toISOString(),
          kind: value.kind || 'text',
          metadata: value.metadata ?? null,
          deleted_at: value.deleted_at ?? null,
          ...clone(value),
          id,
          client_message_id: clientMessageId
        });
      }
      mockState.messages.push(...insertedRows);

      if (globalThis.__KROVEX_MOCK_DROP_NEXT_INSERT_RESPONSE) {
        globalThis.__KROVEX_MOCK_DROP_NEXT_INSERT_RESPONSE = false;
        return { data: null, error: { message: 'Simulated response loss after commit.', code: 'FETCH_ERROR' } };
      }
      if (!this.returning) return { data: null, error: null };
      const projectedInserted = projectRows(insertedRows, this.selectedFields);
      if (singleMode === 'single') {
        if (projectedInserted.length !== 1) {
          return { data: null, error: { message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116' } };
        }
        return { data: projectedInserted[0], error: null };
      }
      if (singleMode === 'maybeSingle') {
        if (projectedInserted.length > 1) {
          return { data: null, error: { message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116' } };
        }
        return { data: projectedInserted[0] || null, error: null };
      }
      return { data: projectedInserted, error: null };
    }

    if (this.operation !== 'select') {
      return { data: null, error: { message: 'Update and delete operations are not enabled in the M3 browser mock.' } };
    }

    let rows = Array.isArray(mockState[this.table]) ? [...mockState[this.table]] : [];
    for (const filter of this.filters) rows = rows.filter(filter);

    if (this.ordering.length) {
      rows.sort((a, b) => {
        for (const rule of this.ordering) {
          const av = a[rule.column];
          const bv = b[rule.column];
          if (av == null || bv == null) {
            if (av == null && bv == null) continue;
            const nullsFirst = rule.nullsFirst ?? !rule.ascending;
            return (av == null ? -1 : 1) * (nullsFirst ? 1 : -1);
          }
          if (av === bv) continue;
          const comparison = av < bv ? -1 : 1;
          return comparison * (rule.ascending ? 1 : -1);
        }
        return 0;
      });
    }

    if (this.limitCount !== null) rows = rows.slice(0, this.limitCount);
    const projected = projectRows(rows, this.selectedFields);

    if (singleMode === 'maybeSingle') {
      if (projected.length > 1) {
        return {
          data: null,
          error: {
            message: 'JSON object requested, multiple (or no) rows returned',
            code: 'PGRST116',
            details: `Results contain ${projected.length} rows, application/vnd.pgrst.object+json requires 1 row`
          }
        };
      }
      return { data: projected[0] || null, error: null };
    }
    if (singleMode === 'single') {
      if (projected.length !== 1) {
        return { data: null, error: { message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116' } };
      }
      return { data: projected[0], error: null };
    }
    return { data: projected, error: null };
  }

  maybeSingle() {
    return this.execute('maybeSingle');
  }

  single() {
    return this.execute('single');
  }

  then(resolve, reject) {
    return this.execute().then(resolve, reject);
  }
}

export function createClient() {
  return {
    auth: {
      async getSession() {
        const sessionAtCall = currentSession;
        const delayMs = Number(globalThis.__KROVEX_MOCK_DELAY_FIRST_GET_SESSION_MS || 0);
        if (!globalThis.__KROVEX_MOCK_GET_SESSION_CALLS) globalThis.__KROVEX_MOCK_GET_SESSION_CALLS = 0;
        globalThis.__KROVEX_MOCK_GET_SESSION_CALLS += 1;
        if (globalThis.__KROVEX_MOCK_GET_SESSION_CALLS === 1 && delayMs > 0) {
          await new Promise(resolve => setTimeout(resolve, delayMs));
        }
        return { data: { session: sessionAtCall }, error: null };
      },
      onAuthStateChange(callback) {
        authListener = callback;
        return { data: { subscription: { unsubscribe() { if (authListener === callback) authListener = null; } } } };
      },
      async signInWithPassword({ email }) {
        const user = mockState.currentUser || { id: 'mock-user-1', email };
        currentSession = {
          access_token: 'mock-access-token',
          refresh_token: 'mock-refresh-token',
          token_type: 'bearer',
          expires_in: 3600,
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          user: { ...user, email: user.email || email }
        };
        authListener?.('SIGNED_IN', currentSession);
        return { data: { session: currentSession, user: currentSession.user }, error: null };
      },
      async signUp({ email, password, options }) {
        const calls = globalThis.__KROVEX_MOCK_SIGNUP_CALLS__ || [];
        calls.push({ email, password, options: clone(options || {}) });
        globalThis.__KROVEX_MOCK_SIGNUP_CALLS__ = calls;
        const user = { id: mockState.currentUser?.id || 'mock-user-1', email };
        return { data: { session: null, user }, error: null };
      },
      async setSession({ access_token, refresh_token }) {
        currentSession = {
          access_token,
          refresh_token,
          token_type: 'bearer',
          expires_in: 3600,
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          user: clone(mockState.currentUser || { id: 'mock-user-1', email: 'browser@example.test' })
        };
        authListener?.('SIGNED_IN', currentSession);
        return { data: { session: currentSession, user: currentSession.user }, error: null };
      },
      async signOut() {
        currentSession = null;
        authListener?.('SIGNED_OUT', null);
        return { error: null };
      }
    },
    functions: {
      async invoke(name, { body } = {}) {
        const calls = globalThis.__KROVEX_MOCK_FUNCTION_CALLS__ || [];
        calls.push({ name, username: body?.username });
        globalThis.__KROVEX_MOCK_FUNCTION_CALLS__ = calls;
        if (name !== 'username-login') return { data: null, error: { message: 'Unknown mock function.' } };
        return {
          data: {
            access_token: 'mock-username-access-token',
            refresh_token: 'mock-username-refresh-token',
            expires_in: 3600,
            expires_at: Math.floor(Date.now() / 1000) + 3600,
            token_type: 'bearer'
          },
          error: null
        };
      }
    },
    from(table) {
      return new QueryBuilder(table);
    },
    storage: {
      from(bucket) {
        return {
          async upload(path, file, options = {}) {
            if (globalThis.__KROVEX_MOCK_STORAGE_UPLOAD_ERROR) return { data: null, error: { message: 'Simulated Storage upload failure.', code: 'MOCK_STORAGE_ERROR' } };
            if (mockState.storage_objects.some(object => object.bucket === bucket && object.path === path)) return { data: null, error: { message: 'Object already exists.', code: 'Duplicate' } };
            mockState.storage_objects.push({ bucket, path, name: path.split('/').pop(), size: file.size, type: options.contentType || file.type || 'application/octet-stream' });
            if (globalThis.__KROVEX_MOCK_DROP_NEXT_STORAGE_RESPONSE) {
              globalThis.__KROVEX_MOCK_DROP_NEXT_STORAGE_RESPONSE = false;
              return { data: null, error: { message: 'Simulated Storage response loss after commit.', code: 'FETCH_ERROR' } };
            }
            return { data: { path }, error: null };
          },
          async list(prefix = '') {
            const normalized = prefix.replace(/\/$/, '');
            const entries = mockState.storage_objects.filter(object => object.bucket === bucket && object.path.startsWith(normalized ? normalized + '/' : '')).map(object => ({ name: object.name }));
            return { data: entries, error: null };
          },
          async remove(paths) {
            globalThis.__KROVEX_MOCK_REMOVED_PATHS__ = [...(globalThis.__KROVEX_MOCK_REMOVED_PATHS__ || []), ...paths];
            mockState.storage_objects = mockState.storage_objects.filter(object => object.bucket !== bucket || !paths.includes(object.path));
            return { data: paths.map(path => ({ name: path.split('/').pop() })), error: null };
          },
          async createSignedUrl(path) {
            const exists = mockState.storage_objects.some(object => object.bucket === bucket && object.path === path);
            return exists ? { data: { signedUrl: 'https://storage.example.test/' + encodeURIComponent(path) }, error: null } : { data: null, error: { message: 'Object not found.' } };
          }
        };
      }
    },
    channel(name) {
      const handlers = [];
      const channel = {
        name,
        on(_type, _filter, callback) {
          if (typeof callback === 'function') handlers.push(callback);
          return channel;
        },
        subscribe(callback) {
          callback?.('SUBSCRIBED');
          return channel;
        },
        async track() {},
        presenceState() { return {}; },
        // Explicit helper for future isolated Realtime tests; no automatic events in M2.
        __emit(payload) { for (const handler of handlers) handler(payload); }
      };
      mockChannels.push(channel);
      return channel;
    },
    async removeChannel() {
      return 'ok';
    }
  };
}
