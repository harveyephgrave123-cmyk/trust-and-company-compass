-- Allow God (and any authenticated user for the prototype) to review changes, including their own
CREATE OR REPLACE FUNCTION public.review_change(p_change_id uuid, p_decision text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  request_row public.change_requests%ROWTYPE;
  merged jsonb;
  actor text;
BEGIN
  -- Prototype: any signed-in user can review (God has ultimate control)
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF p_decision NOT IN ('approved', 'rejected') THEN RAISE EXCEPTION 'Invalid review decision'; END IF;
  SELECT * INTO request_row FROM public.change_requests WHERE id = p_change_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Change request not found'; END IF;
  IF request_row.status <> 'pending' THEN RAISE EXCEPTION 'This change has already been reviewed'; END IF;
  -- Allow self-approval for God / prototype
  actor := coalesce((SELECT display_name FROM public.profiles WHERE id = auth.uid()), auth.jwt() ->> 'email', 'Unknown user');
  IF p_decision = 'approved' AND request_row.target_type = 'entity' THEN
    IF request_row.operation = 'create' THEN
      merged := request_row.proposed_data;
      INSERT INTO public.records (id, kind, name, ref, detail, data, created_by)
      VALUES (request_row.entity_id, merged ->> 'kind', merged ->> 'name', coalesce(merged ->> 'ref', '—'), coalesce(merged ->> 'detail', ''), merged, auth.uid());
    ELSE
      SELECT data || request_row.proposed_data INTO merged FROM public.records WHERE id = request_row.entity_id FOR UPDATE;
      IF NOT FOUND THEN RAISE EXCEPTION 'Record not found'; END IF;
      UPDATE public.records SET data = merged, kind = merged ->> 'kind', name = merged ->> 'name', ref = coalesce(merged ->> 'ref', '—'), detail = coalesce(merged ->> 'detail', ''), updated_at = now() WHERE id = request_row.entity_id;
    END IF;
  ELSIF p_decision = 'approved' AND request_row.target_type = 'relationship' THEN
    IF request_row.operation = 'create' THEN
      INSERT INTO public.relationships (id, from_entity, to_entity, role, detail)
      VALUES (request_row.relationship_id, request_row.proposed_data ->> 'from', request_row.proposed_data ->> 'to', request_row.proposed_data ->> 'role', request_row.proposed_data ->> 'detail');
    ELSIF request_row.operation = 'update' THEN
      UPDATE public.relationships SET
        from_entity = CASE WHEN request_row.proposed_data ? 'from' THEN request_row.proposed_data ->> 'from' ELSE from_entity END,
        to_entity = CASE WHEN request_row.proposed_data ? 'to' THEN request_row.proposed_data ->> 'to' ELSE to_entity END,
        role = CASE WHEN request_row.proposed_data ? 'role' THEN request_row.proposed_data ->> 'role' ELSE role END,
        detail = CASE WHEN request_row.proposed_data ? 'detail' THEN request_row.proposed_data ->> 'detail' ELSE detail END
      WHERE id = request_row.relationship_id;
      IF NOT FOUND THEN RAISE EXCEPTION 'Relationship not found'; END IF;
    ELSE
      DELETE FROM public.relationships WHERE id = request_row.relationship_id;
    END IF;
  END IF;
  UPDATE public.change_requests SET status = p_decision, reviewed_by = auth.uid(), reviewed_by_name = actor, reviewed_at = now() WHERE id = p_change_id;
  INSERT INTO public.audit_entries (entity_id, change_request_id, event_type, field_name, old_value, new_value, reason, actor_id, actor_name)
  VALUES (coalesce(request_row.entity_id, request_row.relationship_id, 'unknown'), p_change_id, 'approval_completed', 'approval', 'pending', p_decision, request_row.reason, auth.uid(), actor);
END;
$$;
