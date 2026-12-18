-- Replace exposed SECURITY DEFINER RPCs with RLS-scoped reads and trigger-maintained aggregates.
DROP FUNCTION IF EXISTS public.get_poll_results(uuid);
DROP FUNCTION IF EXISTS public.get_my_premium_status();

CREATE TABLE IF NOT EXISTS public.poll_option_results (
 poll_id uuid NOT NULL, option_id uuid NOT NULL PRIMARY KEY,
 vote_count bigint NOT NULL DEFAULT 0 CHECK(vote_count>=0),
 updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(option_id,poll_id) REFERENCES public.poll_options(id,poll_id) ON DELETE CASCADE
);
ALTER TABLE public.poll_option_results ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.poll_option_results TO authenticated;
GRANT ALL ON public.poll_option_results TO service_role;
CREATE POLICY poll_option_results_member_read ON public.poll_option_results FOR SELECT TO authenticated
USING(EXISTS(SELECT 1 FROM public.polls p WHERE p.id=poll_option_results.poll_id AND private.is_conversation_member(p.conversation_id)));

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
REVOKE ALL ON FUNCTION private.refresh_poll_option_result() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER poll_options_seed_result AFTER INSERT ON public.poll_options
FOR EACH ROW EXECUTE FUNCTION private.refresh_poll_option_result();
CREATE TRIGGER poll_votes_refresh_result AFTER INSERT OR DELETE ON public.poll_votes
FOR EACH ROW EXECUTE FUNCTION private.refresh_poll_option_result();

GRANT SELECT ON public.premium_entitlements TO authenticated;
CREATE POLICY premium_entitlements_owner_read ON public.premium_entitlements
FOR SELECT TO authenticated USING(user_id=(SELECT auth.uid()));
CREATE POLICY official_operators_service_all ON public.official_operators
FOR ALL TO service_role USING(true) WITH CHECK(true);
CREATE POLICY premium_entitlements_service_all ON public.premium_entitlements
FOR ALL TO service_role USING(true) WITH CHECK(true);
CREATE POLICY premium_gift_codes_service_all ON public.premium_gift_codes
FOR ALL TO service_role USING(true) WITH CHECK(true);
CREATE INDEX IF NOT EXISTS poll_votes_user_idx ON public.poll_votes(user_id);
CREATE INDEX IF NOT EXISTS premium_gift_codes_claimed_by_idx ON public.premium_gift_codes(claimed_by);
CREATE INDEX IF NOT EXISTS premium_gift_codes_entitlement_idx ON public.premium_gift_codes(entitlement_id);
