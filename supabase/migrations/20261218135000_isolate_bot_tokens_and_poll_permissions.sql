-- Restrict poll edits, backfill aggregates, and isolate bot credentials.
ALTER TABLE public.poll_option_results DROP COLUMN IF EXISTS voters_count;
CREATE OR REPLACE FUNCTION private.refresh_poll_option_result()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_poll_id uuid; v_option_id uuid;
BEGIN
 IF TG_TABLE_NAME='poll_options' THEN
  IF TG_OP='INSERT' THEN
   INSERT INTO public.poll_option_results(poll_id,option_id,vote_count,updated_at)
   VALUES(NEW.poll_id,NEW.id,0,now()) ON CONFLICT(option_id) DO NOTHING;
  END IF;
  RETURN NULL;
 END IF;
 IF TG_OP='INSERT' THEN
  v_poll_id:=NEW.poll_id; v_option_id:=NEW.option_id;
  UPDATE public.poll_option_results SET vote_count=vote_count+1,updated_at=now()
   WHERE poll_id=v_poll_id AND option_id=v_option_id;
 ELSIF TG_OP='DELETE' THEN
  v_poll_id:=OLD.poll_id; v_option_id:=OLD.option_id;
  UPDATE public.poll_option_results SET vote_count=GREATEST(0,vote_count-1),updated_at=now()
   WHERE poll_id=v_poll_id AND option_id=v_option_id;
 END IF;
 RETURN NULL;
END; $$;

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
 created_at timestamptz NOT NULL DEFAULT now(), rotated_at timestamptz, revoked_at timestamptz
);
ALTER TABLE private.bot_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.bot_tokens FROM PUBLIC,anon,authenticated,service_role;
GRANT ALL ON private.bot_tokens TO service_role;
CREATE POLICY bot_tokens_service_all ON private.bot_tokens FOR ALL TO service_role USING(true) WITH CHECK(true);
