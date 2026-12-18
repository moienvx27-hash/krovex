-- KROVEX Core v1.2: tighten poll edits, maintain aggregate counts and isolate bot credentials.
REVOKE UPDATE ON public.polls FROM authenticated;
GRANT UPDATE(question,allows_multiple,is_anonymous,closes_at) ON public.polls TO authenticated;

INSERT INTO public.poll_option_results(poll_id,option_id,vote_count)
SELECT o.poll_id,o.id,count(v.user_id)::bigint FROM public.poll_options o
LEFT JOIN public.poll_votes v ON v.option_id=o.id AND v.poll_id=o.poll_id
GROUP BY o.poll_id,o.id
ON CONFLICT(option_id) DO UPDATE SET vote_count=EXCLUDED.vote_count,updated_at=now();

CREATE TABLE IF NOT EXISTS private.bot_tokens (
 bot_id uuid PRIMARY KEY REFERENCES public.bots(id) ON DELETE CASCADE,
 token_hash text NOT NULL UNIQUE CHECK(token_hash~'^[0-9a-f]{64}$'),
 token_prefix text NOT NULL CHECK(char_length(token_prefix) BETWEEN 4 AND 16),
 created_at timestamptz NOT NULL DEFAULT now(),
 rotated_at timestamptz,
 revoked_at timestamptz
);
ALTER TABLE private.bot_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.bot_tokens FROM PUBLIC,anon,authenticated,service_role;
GRANT ALL ON private.bot_tokens TO service_role;
CREATE POLICY bot_tokens_service_all ON private.bot_tokens FOR ALL TO service_role USING(true) WITH CHECK(true);
