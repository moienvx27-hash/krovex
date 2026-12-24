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
  user_settings: clone(seed.user_settings || []),
  message_attachments: clone(seed.message_attachments || []),
  uploadedFiles: [],
  failUpload: Boolean(seed.failUpload),
  failMessageInsert: Boolean(seed.failMessageInsert),
  failAttachmentInsert: Boolean(seed.failAttachmentInsert)
};

globalThis.__KROVEX_MOCK_STATE__ = mockState;

let authListener = null;
let currentSession = null;
let mockMessageSequence = 0;
let mockClientMessageSequence = 0;
let mockConversationSequence = 0;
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

  upsert(values, options = {}) {
    this.operation = 'upsert';
    this.upsertValues = Array.isArray(values) ? values : [values];
    this.upsertConflict = options.onConflict || 'id';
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
    if (this.operation === 'upsert') {
      if (!Array.isArray(mockState[this.table])) mockState[this.table] = [];
      const saved = [];
      for (const value of this.upsertValues) {
        const keys = this.upsertConflict.split(',').map(key => key.trim());
        const existing = mockState[this.table].find(row => keys.every(key => row[key] === value[key]));
        if (existing) Object.assign(existing, clone(value));
        else mockState[this.table].push(clone(value));
        saved.push(existing || mockState[this.table][mockState[this.table].length - 1]);
      }
      return { data: this.returning ? projectRows(saved, this.selectedFields) : null, error: null };
    }
    if (this.operation === 'insert') {
      if (this.table === 'conversation_members') {
        const inserted=[];
        for (const value of this.insertValues) {
          if (!value?.conversation_id || !value?.user_id) return { data:null,error:{message:'conversation_members insert requires conversation_id and user_id.'} };
          if (mockState.conversation_members.some(row=>row.conversation_id===value.conversation_id&&row.user_id===value.user_id)) return {data:null,error:{message:'Duplicate conversation member.',code:'23505'}};
          const row={role:'member',joined_at:new Date().toISOString(),...clone(value)};
          mockState.conversation_members.push(row);inserted.push(row);
        }
        return {data:this.returning?projectRows(inserted,this.selectedFields):null,error:null};
      }
      if (this.table === 'message_attachments') {
        if (mockState.failAttachmentInsert) return { data: null, error: { message: 'Mock attachment index insert failure.' } };
        const inserted=[];
        for (const value of this.insertValues) {
          if (!value?.message_id || !value?.conversation_id || !value?.storage_path) return {data:null,error:{message:'message_attachments insert requires message, conversation, and storage path.'}};
          const row={id:`mock-attachment-${mockState.message_attachments.length+1}`,...clone(value)};
          mockState.message_attachments.push(row);inserted.push(row);
        }
        return {data:this.returning?projectRows(inserted,this.selectedFields):null,error:null};
      }
      if (this.table !== 'messages') {
        return { data: null, error: { message: 'Only message inserts are enabled in the M3 browser mock.' } };
      }
      if (mockState.failMessageInsert) return { data: null, error: { message: 'Mock message insert failure.' } };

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

    if (!Array.isArray(mockState[this.table])) mockState[this.table] = [];
    if (this.operation === 'update') {
      const changed = mockState[this.table].filter(row => this.filters.every(filter => filter(row)));
      changed.forEach(row => Object.assign(row, clone(this.updateValues)));
      return { data: this.returning ? projectRows(changed, this.selectedFields) : null, error: null };
    }
    if (this.operation === 'delete') {
      const removed = mockState[this.table].filter(row => this.filters.every(filter => filter(row)));
      mockState[this.table] = mockState[this.table].filter(row => !this.filters.every(filter => filter(row)));
      return { data: this.returning ? projectRows(removed, this.selectedFields) : null, error: null };
    }
    let rows = [...mockState[this.table]];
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
        return { data: { session: currentSession }, error: null };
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
      async setSession({ access_token, refresh_token }) {
        const user = mockState.currentUser || { id: 'mock-user-1', email: 'mock@example.test' };
        currentSession = { access_token, refresh_token, token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user };
        authListener?.('SIGNED_IN', currentSession);
        return { data: { session: currentSession, user }, error: null };
      },
      async signUp({ email }) {
        const user = { id: mockState.currentUser?.id || 'mock-user-1', email };
        return { data: { session: null, user }, error: null };
      },
      async updateUser(attributes = {}) {
        if (!currentSession?.user) return { data: null, error: { message: 'Not authenticated.' } };
        currentSession.user = { ...currentSession.user, ...attributes };
        return { data: { user: currentSession.user }, error: null };
      },
      async signOut() {
        currentSession = null;
        authListener?.('SIGNED_OUT', null);
        return { error: null };
      }
    },
    functions: {
      async invoke(name, options = {}) {
        if (name !== 'username-login' || options.body?.username !== 'browsertester' || !options.body?.password) {
          return { data: null, error: { message: 'نام کاربری یا رمز عبور صحیح نیست.' } };
        }
        return { data: { access_token: 'mock-username-access', refresh_token: 'mock-username-refresh', expires_in: 3600, token_type: 'bearer' }, error: null };
      }
    },
    async rpc(name, args = {}) {
      if (name !== 'create_krovex_conversation') {
        return { data: null, error: { message: 'RPC is not enabled in the browser mock.' } };
      }
      const kind = args.p_kind;
      const title = typeof args.p_title === 'string' ? args.p_title.trim() : '';
      if (!['group', 'channel'].includes(kind) || !title) {
        return { data: null, error: { message: 'Invalid mock conversation arguments.' } };
      }
      const id = `mock-room-${++mockConversationSequence}`;
      mockState.conversations.push({
        id,
        kind,
        title,
        last_message_at: null
      });
      mockState.conversation_members.push({
        conversation_id: id,
        user_id: mockState.currentUser?.id || 'mock-user-1',
        role: 'owner'
      });
      return { data: id, error: null };
    },
    storage: {
      from(bucket) {
        return {
          async upload(path, file, options = {}) {
            if (mockState.failUpload) return { data: null, error: { message: 'Mock storage upload failure.' } };
            if (bucket !== 'krovex-chat-files' || !path || !file || options.upsert === true) {
              return { data: null, error: { message: 'Invalid mock storage upload.' } };
            }
            mockState.uploadedFiles.push({ bucket, path, name: file.name, type: file.type, size: file.size });
            return { data: { path }, error: null };
          },
          async remove(paths = []) {
            const removed = mockState.uploadedFiles.filter(item => item.bucket === bucket && paths.includes(item.path));
            mockState.uploadedFiles = mockState.uploadedFiles.filter(item => !(item.bucket === bucket && paths.includes(item.path)));
            return { data: removed.map(item => ({ name: item.path })), error: null };
          },
          async createSignedUrl(path, expiresIn = 60) {
            if (bucket !== 'krovex-chat-files' || !path || expiresIn > 60) {
              return { data: null, error: { message: 'Invalid mock storage request.' } };
            }
            if (path.includes('signed-url-error')) {
              return { data: null, error: { message: 'Mock signed URL failure.' } };
            }
            return { data: { signedUrl: 'https://storage.example.test/signed/' + encodeURIComponent(path) }, error: null };
          }
        };
      }
    },
    from(table) {
      return new QueryBuilder(table);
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
