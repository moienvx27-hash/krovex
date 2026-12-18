-- KROVEX Core v1.1: idempotency, privacy-preserving poll totals, Premium read path and gift-code registry.
CREATE UNIQUE INDEX IF NOT EXISTS messages_client_idempotency_uidx
ON public.messages(sender_id,conversation_id,client_message_id);

CREATE OR REPLACE FUNCTION public.get_poll_results(p_poll_id uuid)
RETURNS TABLE(option_id uuid,option_text text,vote_count bigint,total_voters bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=''
AS $$
 SELECT o.id,o.option_text,count(v.user_id)::bigint,
   (SELECT count(DISTINCT v2.user_id)::bigint FROM public.poll_votes v2 WHERE v2.poll_id=p.id)
 FROM public.polls p JOIN public.poll_options o ON o.poll_id=p.id
 LEFT JOIN public.poll_votes v ON v.option_id=o.id AND v.poll_id=p.id
 WHERE p.id=p_poll_id AND private.is_conversation_member(p.conversation_id)
 GROUP BY p.id,o.id,o.option_text,o.position ORDER BY o.position;
$$;
REVOKE ALL ON FUNCTION public.get_poll_results(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_poll_results(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_premium_status()
RETURNS TABLE(plan text,status text,starts_at timestamptz,ends_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=''
AS $$
 SELECT e.plan,e.status,e.starts_at,e.ends_at FROM public.premium_entitlements e
 WHERE e.user_id=(SELECT auth.uid()) AND e.status='active'
 AND (e.ends_at IS NULL OR e.ends_at>now()) ORDER BY e.starts_at DESC LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.get_my_premium_status() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_my_premium_status() TO authenticated;

CREATE TABLE IF NOT EXISTS public.premium_gift_codes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 code_hash text NOT NULL UNIQUE CHECK(code_hash~'^[0-9a-f]{64}$'),
 created_for text NOT NULL DEFAULT 'owner' CHECK(created_for IN('owner','public_sale','promotion')),
 created_at timestamptz NOT NULL DEFAULT now(),
 claimed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 claimed_at timestamptz,
 entitlement_id uuid REFERENCES public.premium_entitlements(id) ON DELETE SET NULL,
 CHECK((claimed_by IS NULL AND claimed_at IS NULL) OR (claimed_by IS NOT NULL AND claimed_at IS NOT NULL))
);
ALTER TABLE public.premium_gift_codes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.premium_gift_codes FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.premium_gift_codes TO service_role;
