-- Allow ConnectedParty as a record kind
ALTER TABLE public.records DROP CONSTRAINT IF EXISTS records_kind_check;
ALTER TABLE public.records ADD CONSTRAINT records_kind_check
  CHECK (kind IN ('Trust', 'Company', 'Foundation', 'Partnership', 'Individual', 'ConnectedParty'));

-- Update submit function to accept ConnectedParty
CREATE OR REPLACE FUNCTION public.submit_entity_change(p_entity_id text, p_operation text, p_changes jsonb, p_reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  change_id uuid;
  old_data jsonb := '{}'::jsonb;
  field text;
  actor text;
  event text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF p_operation NOT IN ('create', 'update') THEN RAISE EXCEPTION 'Invalid entity operation'; END IF;
  IF nullif(trim(p_reason), '') IS NULL THEN RAISE EXCEPTION 'A reason for change is required'; END IF;
  IF p_changes IS NULL OR p_changes = '{}'::jsonb OR jsonb_typeof(p_changes) <> 'object' THEN RAISE EXCEPTION 'No changes supplied'; END IF;
  IF p_changes ? 'name' AND nullif(trim(p_changes ->> 'name'), '') IS NULL THEN RAISE EXCEPTION 'Name is required'; END IF;
  IF p_changes ? 'kind' AND p_changes ->> 'kind' NOT IN ('Trust', 'Company', 'Foundation', 'Partnership', 'Individual', 'ConnectedParty') THEN RAISE EXCEPTION 'Invalid record type'; END IF;
  IF p_operation = 'create' AND (nullif(trim(p_changes ->> 'name'), '') IS NULL OR p_changes ->> 'kind' IS NULL) THEN RAISE EXCEPTION 'Name and record type are required'; END IF;
  IF p_operation = 'create' AND EXISTS (SELECT 1 FROM public.records WHERE id = p_entity_id) THEN RAISE EXCEPTION 'This record already exists'; END IF;
  IF p_operation = 'update' THEN
    SELECT data INTO old_data FROM public.records WHERE id = p_entity_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Record not found'; END IF;
  END IF;
  actor := coalesce((SELECT display_name FROM public.profiles WHERE id = auth.uid()), auth.jwt() ->> 'email', 'Unknown user');
  INSERT INTO public.change_requests (target_type, operation, entity_id, proposed_data, reason, submitted_by, submitted_by_name)
  VALUES ('entity', p_operation, p_entity_id, p_changes, trim(p_reason), auth.uid(), actor) RETURNING id INTO change_id;
  FOR field IN SELECT jsonb_object_keys(p_changes) LOOP
    event := CASE WHEN field = 'documents' THEN 'document_uploaded' WHEN field = 'reviews' THEN 'review_completed' ELSE 'change' END;
    INSERT INTO public.audit_entries (entity_id, change_request_id, event_type, field_name, old_value, new_value, reason, actor_id, actor_name)
    VALUES (p_entity_id, change_id, event, field, coalesce(old_data ->> field, '—'), coalesce(p_changes ->> field, '—'), trim(p_reason), auth.uid(), actor);
  END LOOP;
  RETURN change_id;
END;
$$;
