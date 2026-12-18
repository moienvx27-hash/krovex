-- Private conversation-scoped Broadcast and Presence.
CREATE POLICY krovex_conversation_broadcast_read ON realtime.messages
FOR SELECT TO authenticated USING (
 extension IN('broadcast','presence') AND CASE
  WHEN realtime.topic()~'^conversation:[0-9a-fA-F-]{36}$'
  THEN private.is_conversation_member(substring(realtime.topic() FROM 14)::uuid)
  ELSE false END);
CREATE POLICY krovex_conversation_presence_write ON realtime.messages
FOR INSERT TO authenticated WITH CHECK (
 extension='presence' AND CASE
  WHEN realtime.topic()~'^conversation:[0-9a-fA-F-]{36}$'
  THEN private.is_conversation_member(substring(realtime.topic() FROM 14)::uuid)
  ELSE false END);

CREATE OR REPLACE FUNCTION private.broadcast_conversation_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_conversation_id uuid;
BEGIN
 IF TG_TABLE_NAME='messages' THEN
  IF TG_OP='DELETE' THEN v_conversation_id:=OLD.conversation_id; ELSE v_conversation_id:=NEW.conversation_id; END IF;
 ELSIF TG_TABLE_NAME='conversation_members' THEN
  IF TG_OP='DELETE' THEN v_conversation_id:=OLD.conversation_id; ELSE v_conversation_id:=NEW.conversation_id; END IF;
 ELSIF TG_TABLE_NAME='message_receipts' THEN
  IF TG_OP='DELETE' THEN SELECT m.conversation_id INTO v_conversation_id FROM public.messages m WHERE m.id=OLD.message_id;
  ELSE SELECT m.conversation_id INTO v_conversation_id FROM public.messages m WHERE m.id=NEW.message_id; END IF;
 ELSE RETURN NULL;
 END IF;
 IF v_conversation_id IS NOT NULL THEN
  PERFORM realtime.broadcast_changes('conversation:'||v_conversation_id::text,TG_OP,TG_OP,TG_TABLE_NAME,TG_TABLE_SCHEMA,NEW,OLD);
 END IF;
 RETURN NULL;
END; $$;
REVOKE ALL ON FUNCTION private.broadcast_conversation_change() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER messages_private_broadcast AFTER INSERT OR UPDATE OR DELETE ON public.messages
FOR EACH ROW EXECUTE FUNCTION private.broadcast_conversation_change();
CREATE TRIGGER members_private_broadcast AFTER INSERT OR DELETE ON public.conversation_members
FOR EACH ROW EXECUTE FUNCTION private.broadcast_conversation_change();
CREATE TRIGGER receipts_private_broadcast AFTER INSERT OR UPDATE ON public.message_receipts
FOR EACH ROW EXECUTE FUNCTION private.broadcast_conversation_change();
