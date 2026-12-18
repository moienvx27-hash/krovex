-- Transactional, retry-safe poll creation. The client supplies a UUID idempotency key.
CREATE OR REPLACE FUNCTION public.create_poll(
 p_conversation_id uuid,p_client_message_id uuid,p_question text,p_options text[],
 p_allows_multiple boolean DEFAULT false,p_is_anonymous boolean DEFAULT true,p_closes_at timestamptz DEFAULT NULL
) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE v_user_id uuid; v_message_id uuid; v_poll_id uuid;
BEGIN
 v_user_id:=(SELECT auth.uid());
 IF v_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF p_client_message_id IS NULL THEN RAISE EXCEPTION 'Client message id is required'; END IF;
 IF p_question IS NULL OR char_length(pg_catalog.btrim(p_question)) NOT BETWEEN 1 AND 500
 THEN RAISE EXCEPTION 'Poll question must contain 1 to 500 characters'; END IF;
 IF p_options IS NULL OR pg_catalog.cardinality(p_options) NOT BETWEEN 2 AND 20
 THEN RAISE EXCEPTION 'A poll requires between 2 and 20 options'; END IF;
 IF EXISTS(SELECT 1 FROM pg_catalog.unnest(p_options) AS x
   WHERE x IS NULL OR char_length(pg_catalog.btrim(x)) NOT BETWEEN 1 AND 200)
 THEN RAISE EXCEPTION 'Each poll option must contain 1 to 200 characters'; END IF;
 IF (SELECT count(DISTINCT pg_catalog.lower(pg_catalog.btrim(x))) FROM pg_catalog.unnest(p_options) AS x)
   <> pg_catalog.cardinality(p_options) THEN RAISE EXCEPTION 'Poll options must be unique'; END IF;
 IF p_closes_at IS NOT NULL AND p_closes_at<=now() THEN RAISE EXCEPTION 'Poll closing time must be in the future'; END IF;
 IF NOT private.is_conversation_member(p_conversation_id) THEN RAISE EXCEPTION 'You are not a member of this conversation'; END IF;
 INSERT INTO public.messages(conversation_id,sender_id,client_message_id,kind,body)
 SELECT p_conversation_id,v_user_id,p_client_message_id,'poll',pg_catalog.btrim(p_question)
 WHERE EXISTS(SELECT 1 FROM public.conversations c WHERE c.id=p_conversation_id
   AND (c.kind<>'channel' OR private.is_conversation_admin(c.id)))
 ON CONFLICT(sender_id,conversation_id,client_message_id) DO NOTHING RETURNING id INTO v_message_id;
 IF v_message_id IS NULL THEN
  SELECT m.id INTO v_message_id FROM public.messages m WHERE m.sender_id=v_user_id
   AND m.conversation_id=p_conversation_id AND m.client_message_id=p_client_message_id AND m.kind='poll';
  IF v_message_id IS NULL THEN RAISE EXCEPTION 'Idempotency key already used for a different message'; END IF;
  SELECT p.id INTO v_poll_id FROM public.polls p WHERE p.message_id=v_message_id;
  IF v_poll_id IS NULL THEN RAISE EXCEPTION 'Existing message is not a poll'; END IF;
  RETURN v_poll_id;
 END IF;
 INSERT INTO public.polls(message_id,conversation_id,question,allows_multiple,is_anonymous,closes_at)
 VALUES(v_message_id,p_conversation_id,pg_catalog.btrim(p_question),coalesce(p_allows_multiple,false),
   coalesce(p_is_anonymous,true),p_closes_at) RETURNING id INTO v_poll_id;
 INSERT INTO public.poll_options(poll_id,option_text,position)
 SELECT v_poll_id,pg_catalog.btrim(x),(ordinality-1)::smallint
 FROM pg_catalog.unnest(p_options) WITH ORDINALITY AS options(x,ordinality);
 RETURN v_poll_id;
END; $$;
REVOKE ALL ON FUNCTION public.create_poll(uuid,uuid,text,text[],boolean,boolean,timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_poll(uuid,uuid,text,text[],boolean,boolean,timestamptz) TO authenticated;
