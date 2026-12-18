// Browser-only test double. This file is served in place of the Supabase CDN module.
// It never contacts Supabase and must not be used by production builds.
let authListener = null;
let currentSession = null;

function queryResult(table) {
  const result = table === 'profiles'
    ? { username: 'browser_tester', full_name: 'Browser Tester' }
    : [];
  return Promise.resolve({ data: result, error: null });
}

function queryBuilder(table) {
  const builder = {
    select() { return builder; },
    eq() { return builder; },
    neq() { return builder; },
    in() { return builder; },
    is() { return builder; },
    order() { return builder; },
    limit() { return builder; },
    insert() { return builder; },
    update() { return builder; },
    delete() { return builder; },
    maybeSingle() { return queryResult(table); },
    single() { return queryResult(table); },
    then(resolve, reject) { return queryResult(table).then(resolve, reject); }
  };
  return builder;
}

export function createClient() {
  return {
    auth: {
      async getSession() {
        return { data: { session: currentSession }, error: null };
      },
      onAuthStateChange(callback) {
        authListener = callback;
        return { data: { subscription: { unsubscribe() {} } } };
      },
      async signInWithPassword({ email }) {
        currentSession = {
          access_token: 'mock-access-token',
          user: { id: 'mock-user-1', email }
        };
        authListener?.('SIGNED_IN', currentSession);
        return { data: { session: currentSession, user: currentSession.user }, error: null };
      },
      async signUp({ email }) {
        return { data: { session: null, user: { id: 'mock-user-1', email } }, error: null };
      },
      async signOut() {
        currentSession = null;
        authListener?.('SIGNED_OUT', null);
        return { error: null };
      }
    },
    from(table) { return queryBuilder(table); },
    channel() {
      const channel = {
        on() { return channel; },
        subscribe(callback) {
          callback?.('SUBSCRIBED');
          return channel;
        },
        async track() {},
        presenceState() { return {}; }
      };
      return channel;
    },
    async removeChannel() { return 'ok'; }
  };
}
