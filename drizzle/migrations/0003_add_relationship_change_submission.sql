CREATE OR REPLACE FUNCTION public.submit_relationship_change(p_relationship_id text, p_operation text, p_changes jsonb, p_reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  change_id uuid;
  old_relationship public.relationships%ROWTYPE;
  old_data jsonb := '{}'::jsonb;
  field text;
  actor text;
  event text;
  history_entities text[];
  history_entity text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF p_operation NOT IN ('create', 'update', 'remove') THEN RAISE EXCEPTION 'Invalid relationship operation'; END IF;
  IF nullif(trim(p_reason), '') IS NULL THEN RAISE EXCEPTION 'A reason for change is required'; END IF;
  IF p_operation = 'create' THEN
    IF p_changes IS NULL OR jsonb_typeof(p_changes) <> 'object' OR nullif(p_changes ->> 'from', '') IS NULL OR nullif(p_changes ->> 'to', '') IS NULL OR nullif(p_changes ->> 'role', '') IS NULL THEN RAISE EXCEPTION 'From, to and role are required'; END IF;
    IF p_changes ->> 'from' = p_changes ->> 'to' THEN RAISE EXCEPTION 'A record cannot relate to itself'; END IF;
    IF NOT EXISTS (SELECT 1 FROM public.records WHERE id = p_changes ->> 'from') OR NOT EXISTS (SELECT 1 FROM public.records WHERE id = p_changes ->> 'to') THEN RAISE EXCEPTION 'Both records must exist'; END IF;
    history_entities := ARRAY[p_changes ->> 'from', p_changes ->> 'to'];
  ELSE
    SELECT * INTO old_relationship FROM public.relationships WHERE id = p_relationship_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Relationship not found'; END IF;
    old_data := jsonb_build_object('from', old_relationship.from_entity, 'to', old_relationship.to_entity, 'role', old_relationship.role, 'detail', old_relationship.detail);
    history_entities := ARRAY[old_relationship.from_entity, old_relationship.to_entity];
  END IF;
  actor := coalesce((SELECT display_name FROM public.profiles WHERE id = auth.uid()), auth.jwt() ->> 'email', 'Unknown user');
  INSERT INTO public.change_requests (target_type莞, operation, entity_id, relationship_id, proposed_data, reason, submitted_by, submitted_by_name)
  VALUES ('relationship', p_operation, coalesce(p_changes ->> 'from', old_relationship.from_entity), p_relationship_id, coalesce(p_changes, '{}'::jsonb), trim(p_reason), auth.uid(), actor) RETURNING id INTO change_id;
  IF p_operation = 'remove' THEN
    FOREACH history_entity IN ARRAY history_entities LOOP
      INSERT INTO public.audit_entries (entity_id, change_request_id, event_type, field_name, old_value, new_value, reason, actor_id, actor_name)
      VALUES (history_entity, change_id, 'relationship_removed', 'relationship', old_data::text, '—', trim(p_reason), auth.uid(), actor);
    END LOOP;
  ELSE
    event := CASE WHEN p_operation = 'create' THEN 'relationship_added' ELSE 'relationship_changed' END;
    FOR field IN SELECT jsonb_object_keys(p_changes) LOOP
      FOREACH history_entity IN ARRAY history_entities LOOP
        INSERT INTO public.audit_entries (entity_id, change_request_id, event_type, field_name, old_value, new_value, reason, actor_id, actor_name)
        VALUES (history_entity, change_id, event, field, coalesce(old_data ->> field, '—'), coalesce(p_changes ->> field, '—'), trim(p_reason), auth.uid(), actor);
      END LOOP;
    END LOOP;
  END IF;
  RETURN change_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.submit_relationship_change(text, text, jsonb, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.submit_relationship_change(text, text, jsonb, text) TO authenticated;
