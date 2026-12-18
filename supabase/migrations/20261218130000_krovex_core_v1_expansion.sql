-- KROVEX Core v1 expansion. Apply once to a fresh copy of the current foundation.
-- Fix malformed predicates first.
DROP POLICY IF EXISTS attachments_sender_insert ON public.message_attachments;
CREATE POLICY attachments_sender_insert ON public.message_attachments FOR INSERT TO authenticated
WITH CHECK (uploaded_by=(SELECT auth.uid()) AND private.is_conversation_member(conversation_id)
AND EXISTS (SELECT 1 FROM public.messages m WHERE m.id=message_attachments.message_id
AND m.conversation_id=message_attachments.conversation_id AND m.sender_id=(SELECT auth.uid())));
DROP POLICY IF EXISTS conversations_owner_delete_empty ON public.conversations;
CREATE POLICY conversations_owner_delete_empty ON public.conversations FOR DELETE TO authenticated USING (
created_by=(SELECT auth.uid())
AND EXISTS (SELECT 1 FROM public.conversation_members cm WHERE cm.conversation_id=conversations.id AND cm.user_id=(SELECT auth.uid()) AND cm.role='owner')
AND NOT EXISTS (SELECT 1 FROM public.conversation_members cm WHERE cm.conversation_id=conversations.id AND cm.user_id<>(SELECT auth.uid()))
AND NOT EXISTS (SELECT 1 FROM public.messages m WHERE m.conversation_id=conversations.id));
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY profiles_authenticated_directory_read ON public.profiles FOR SELECT TO authenticated USING (true);
ALTER TABLE public.messages DROP CONSTRAINT IF EXISTS messages_kind_check;
ALTER TABLE public.messages ADD CONSTRAINT messages_kind_check CHECK (kind=ANY(ARRAY['text','image','file','audio','video','system','poll','bot']));

CREATE TABLE public.polls (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), message_id uuid NOT NULL UNIQUE REFERENCES public.messages(id) ON DELETE CASCADE,
 conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
 question text NOT NULL CHECK(char_length(question) BETWEEN 1 AND 500),
 allows_multiple boolean NOT NULL DEFAULT false, is_anonymous boolean NOT NULL DEFAULT true,
 closes_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(id,conversation_id));
CREATE INDEX polls_conversation_created_idx ON public.polls(conversation_id,created_at DESC);
CREATE TABLE public.poll_options (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), poll_id uuid NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
 option_text text NOT NULL CHECK(char_length(option_text) BETWEEN 1 AND 200),
 position smallint NOT NULL CHECK(position BETWEEN 0 AND 19), UNIQUE(poll_id,position), UNIQUE(id,poll_id));
CREATE TABLE public.poll_votes (
 poll_id uuid NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE, option_id uuid NOT NULL,
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(poll_id,option_id,user_id), FOREIGN KEY(option_id,poll_id) REFERENCES public.poll_options(id,poll_id));
CREATE INDEX poll_votes_option_idx ON public.poll_votes(option_id);
ALTER TABLE public.polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.polls,public.poll_options,public.poll_votes TO authenticated;
GRANT ALL ON public.polls,public.poll_options,public.poll_votes TO service_role;
CREATE POLICY polls_member_read ON public.polls FOR SELECT TO authenticated USING(private.is_conversation_member(conversation_id));
CREATE POLICY polls_creator_insert ON public.polls FOR INSERT TO authenticated WITH CHECK (
private.is_conversation_member(conversation_id) AND EXISTS(SELECT 1 FROM public.messages m WHERE m.id=polls.message_id
AND m.conversation_id=polls.conversation_id AND m.sender_id=(SELECT auth.uid()) AND m.kind='poll'));
CREATE POLICY polls_creator_update ON public.polls FOR UPDATE TO authenticated
USING(EXISTS(SELECT 1 FROM public.messages m WHERE m.id=polls.message_id AND m.sender_id=(SELECT auth.uid())))
WITH CHECK(EXISTS(SELECT 1 FROM public.messages m WHERE m.id=polls.message_id AND m.sender_id=(SELECT auth.uid())));
CREATE POLICY poll_options_member_read ON public.poll_options FOR SELECT TO authenticated USING(
EXISTS(SELECT 1 FROM public.polls p WHERE p.id=poll_options.poll_id AND private.is_conversation_member(p.conversation_id)));
CREATE POLICY poll_options_creator_insert ON public.poll_options FOR INSERT TO authenticated WITH CHECK(
EXISTS(SELECT 1 FROM public.polls p JOIN public.messages m ON m.id=p.message_id WHERE p.id=poll_options.poll_id AND m.sender_id=(SELECT auth.uid())));
CREATE POLICY poll_votes_self_read ON public.poll_votes FOR SELECT TO authenticated USING(user_id=(SELECT auth.uid()));
CREATE POLICY poll_votes_self_insert ON public.poll_votes FOR INSERT TO authenticated WITH CHECK(
user_id=(SELECT auth.uid()) AND EXISTS(SELECT 1 FROM public.polls p WHERE p.id=poll_votes.poll_id
AND (p.closes_at IS NULL OR p.closes_at>now()) AND private.is_conversation_member(p.conversation_id)));
CREATE POLICY poll_votes_self_delete ON public.poll_votes FOR DELETE TO authenticated USING(
user_id=(SELECT auth.uid()) AND EXISTS(SELECT 1 FROM public.polls p WHERE p.id=poll_votes.poll_id AND (p.closes_at IS NULL OR p.closes_at>now())));
CREATE OR REPLACE FUNCTION private.enforce_poll_vote_mode() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_multiple boolean;
BEGIN
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(NEW.poll_id::text||':'||NEW.user_id::text,0));
 SELECT p.allows_multiple INTO v_multiple FROM public.polls p WHERE p.id=NEW.poll_id;
 IF v_multiple IS DISTINCT FROM true AND EXISTS(SELECT 1 FROM public.poll_votes v WHERE v.poll_id=NEW.poll_id AND v.user_id=NEW.user_id)
 THEN RAISE EXCEPTION 'This poll accepts only one choice'; END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION private.enforce_poll_vote_mode() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER poll_votes_enforce_mode BEFORE INSERT ON public.poll_votes FOR EACH ROW EXECUTE FUNCTION private.enforce_poll_vote_mode();

CREATE TABLE public.user_settings (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 locale text NOT NULL DEFAULT 'fa' CHECK(locale~'^[a-z]{2,3}([_-][A-Za-z0-9]{2,8})*$'),
 theme text NOT NULL DEFAULT 'system' CHECK(theme IN('light','dark','system')),
 accent_color text NOT NULL DEFAULT 'emerald' CHECK(accent_color IN('emerald','blue','custom')),
 font_scale numeric(3,2) NOT NULL DEFAULT 1.00 CHECK(font_scale BETWEEN 0.80 AND 1.50),
 font_family text NOT NULL DEFAULT 'system' CHECK(char_length(font_family) BETWEEN 1 AND 60),
 notification_preferences jsonb NOT NULL DEFAULT '{}'::jsonb CHECK(jsonb_typeof(notification_preferences)='object'),
 privacy_preferences jsonb NOT NULL DEFAULT '{}'::jsonb CHECK(jsonb_typeof(privacy_preferences)='object'),
 updated_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.user_settings TO authenticated;
GRANT ALL ON public.user_settings TO service_role;
CREATE POLICY user_settings_self_all ON public.user_settings FOR ALL TO authenticated
USING(user_id=(SELECT auth.uid())) WITH CHECK(user_id=(SELECT auth.uid()));

CREATE TABLE public.push_devices (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 platform text NOT NULL CHECK(platform IN('android','ios','web')),
 push_token text NOT NULL CHECK(char_length(push_token) BETWEEN 10 AND 4096),
 device_label text CHECK(device_label IS NULL OR char_length(device_label)<=100),
 created_at timestamptz NOT NULL DEFAULT now(), last_seen_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,push_token));
ALTER TABLE public.push_devices ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.push_devices TO authenticated;
GRANT ALL ON public.push_devices TO service_role;
CREATE POLICY push_devices_self_all ON public.push_devices FOR ALL TO authenticated
USING(user_id=(SELECT auth.uid())) WITH CHECK(user_id=(SELECT auth.uid()));

CREATE TABLE public.bots (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 username text NOT NULL UNIQUE CHECK(username~'^[a-z][a-z0-9_]{3,31}_bot$'),
 display_name text NOT NULL CHECK(char_length(display_name) BETWEEN 1 AND 80),
 description text NOT NULL DEFAULT '' CHECK(char_length(description)<=500),
 about text NOT NULL DEFAULT '' CHECK(char_length(about)<=120), avatar_url text,
 is_active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX bots_owner_created_idx ON public.bots(owner_id,created_at DESC);
ALTER TABLE public.bots ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.bots TO authenticated;
GRANT ALL ON public.bots TO service_role;
CREATE POLICY bots_owner_all ON public.bots FOR ALL TO authenticated
USING(owner_id=(SELECT auth.uid())) WITH CHECK(owner_id=(SELECT auth.uid()));
CREATE TABLE public.bot_commands (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), bot_id uuid NOT NULL REFERENCES public.bots(id) ON DELETE CASCADE,
 command text NOT NULL CHECK(command~'^[a-z][a-z0-9_]{0,31}$'),
 description text NOT NULL CHECK(char_length(description) BETWEEN 1 AND 200),
 position smallint NOT NULL DEFAULT 0 CHECK(position BETWEEN 0 AND 100), UNIQUE(bot_id,command));
ALTER TABLE public.bot_commands ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.bot_commands TO authenticated;
GRANT ALL ON public.bot_commands TO service_role;
CREATE POLICY bot_commands_owner_all ON public.bot_commands FOR ALL TO authenticated
USING(EXISTS(SELECT 1 FROM public.bots b WHERE b.id=bot_commands.bot_id AND b.owner_id=(SELECT auth.uid())))
WITH CHECK(EXISTS(SELECT 1 FROM public.bots b WHERE b.id=bot_commands.bot_id AND b.owner_id=(SELECT auth.uid())));

CREATE TABLE public.official_operators (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 operator_key text NOT NULL UNIQUE CHECK(char_length(operator_key) BETWEEN 3 AND 64),
 display_label text NOT NULL CHECK(char_length(display_label) BETWEEN 1 AND 80), created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.official_operators ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.official_operators FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.official_operators TO service_role;
CREATE TABLE public.premium_entitlements (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 plan text NOT NULL CHECK(plan IN('monthly','yearly','gift','trial')),
 status text NOT NULL CHECK(status IN('active','expired','revoked')),
 starts_at timestamptz NOT NULL DEFAULT now(), ends_at timestamptz,
 source text NOT NULL CHECK(source IN('trial','gift_code','admin','payment')),
 created_at timestamptz NOT NULL DEFAULT now(), CHECK(ends_at IS NULL OR ends_at>starts_at));
CREATE INDEX premium_entitlements_user_status_idx ON public.premium_entitlements(user_id,status,ends_at DESC);
ALTER TABLE public.premium_entitlements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.premium_entitlements FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.premium_entitlements TO service_role;

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false,
 ADD COLUMN IF NOT EXISTS account_type text NOT NULL DEFAULT 'user' CHECK(account_type IN('user','official_operator','bot')),
 ADD COLUMN IF NOT EXISTS bio text NOT NULL DEFAULT '' CHECK(char_length(bio)<=500),
 ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
REVOKE INSERT,UPDATE ON public.profiles FROM authenticated;
GRANT INSERT(id,username,full_name,avatar_url,bio) ON public.profiles TO authenticated;
GRANT UPDATE(username,full_name,avatar_url,bio,updated_at) ON public.profiles TO authenticated;
