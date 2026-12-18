-- Safe direct conversations: one owner plus one member; create-or-return is transactional and idempotent.
DROP POLICY IF EXISTS conversation_members_admin_add ON public.conversation_members;
CREATE POLICY conversation_members_add_by_admin_or_direct_creator ON public.conversation_members
FOR INSERT TO authenticated WITH CHECK (
 user_id<>(SELECT auth.uid()) AND role='member' AND (
  (private.is_conversation_admin(conversation_id) AND EXISTS(
    SELECT 1 FROM public.conversations c WHERE c.id=conversation_members.conversation_id AND c.kind<>'direct'))
  OR EXISTS(SELECT 1 FROM public.conversations c WHERE c.id=conversation_members.conversation_id
    AND c.kind='direct' AND c.created_by=(SELECT auth.uid()))
 ));

CREATE OR REPLACE FUNCTION private.enforce_direct_conversation_size()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE v_kind text; v_member_count integer;
BEGIN
 SELECT c.kind INTO v_kind FROM public.conversations c WHERE c.id=NEW.conversation_id;
 IF v_kind='direct' THEN
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(NEW.conversation_id::text,0));
  SELECT count(*)::integer INTO v_member_count FROM public.conversation_members cm WHERE cm.conversation_id=NEW.conversation_id;
  IF v_member_count>=2 THEN RAISE EXCEPTION 'A direct conversation can have only two members'; END IF;
 END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION private.enforce_direct_conversation_size() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER direct_conversation_two_member_limit BEFORE INSERT ON public.conversation_members
FOR EACH ROW EXECUTE FUNCTION private.enforce_direct_conversation_size();

CREATE OR REPLACE FUNCTION public.create_direct_conversation(p_other_user_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE v_me uuid; v_conversation_id uuid;
BEGIN
 v_me:=(SELECT auth.uid());
 IF v_me IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF p_other_user_id IS NULL OR p_other_user_id=v_me THEN RAISE EXCEPTION 'Choose another valid user'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=p_other_user_id) THEN RAISE EXCEPTION 'User not found'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
  LEAST(v_me::text,p_other_user_id::text)||':'||GREATEST(v_me::text,p_other_user_id::text),0));
 SELECT c.id INTO v_conversation_id FROM public.conversations c
 WHERE c.kind='direct'
 AND EXISTS(SELECT 1 FROM public.conversation_members a WHERE a.conversation_id=c.id AND a.user_id=v_me)
 AND EXISTS(SELECT 1 FROM public.conversation_members b WHERE b.conversation_id=c.id AND b.user_id=p_other_user_id)
 LIMIT 1;
 IF v_conversation_id IS NOT NULL THEN RETURN v_conversation_id; END IF;
 INSERT INTO public.conversations(kind,created_by) VALUES('direct',v_me) RETURNING id INTO v_conversation_id;
 INSERT INTO public.conversation_members(conversation_id,user_id,role) VALUES(v_conversation_id,p_other_user_id,'member');
 RETURN v_conversation_id;
END; $$;
REVOKE ALL ON FUNCTION public.create_direct_conversation(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_direct_conversation(uuid) TO authenticated;
