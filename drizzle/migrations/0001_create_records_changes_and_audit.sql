CREATE TABLE public.records (
  id text PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('Trust', 'Company', 'Foundation', 'Partnership', 'Individual')),
  name text NOT NULL,
  ref text NOT NULL DEFAULT '—',
  detail text NOT NULL DEFAULT '',
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.records TO authenticated;
GRANT ALL ON public.records TO service_role;
ALTER TABLE public.records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read approved records" ON public.records FOR SELECT TO authenticated USING (true);

CREATE TABLE public.relationships (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  from_entity text NOT NULL REFERENCES public.records(id) ON DELETE RESTRICT,
  to_entity text NOT NULL REFERENCES public.records(id) ON DELETE RESTRICT,
  role text NOT NULL,
  detail text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (from_entity <> to_entity)
);
CREATE INDEX relationships_from_entity_idx ON public.relationships(from_entity);
CREATE INDEX relationships_to_entity_idx ON public.relationships(to_entity);
GRANT SELECT ON public.relationships TO authenticated;
GRANT ALL ON public.relationships TO service_role;
ALTER TABLE public.relationships ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read approved relationships" ON public.relationships FOR SELECT TO authenticated USING (true);

CREATE TABLE public.change_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type text NOT NULL CHECK (target_type IN ('entity', 'relationship')),
  operation text NOT NULL CHECK (operation IN ('create', 'update', 'remove')),
  entity_id text,
  relationship_id text,
  proposed_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  submitted_by uuid NOT NULL,
  submitted_by_name text NOT NULL,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  reviewed_by uuid,
  reviewed_by_name text,
  reviewed_at timestamptz
);
CREATE INDEX change_requests_status_submitted_idx ON public.change_requests(status, submitted_at DESC);
CREATE INDEX change_requests_entity_idx ON public.change_requests(entity_id, submitted_at DESC);
GRANT SELECT ON public.change_requests TO authenticated;
GRANT ALL ON public.change_requests TO service_role;
ALTER TABLE public.change_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read change requests" ON public.change_requests FOR SELECT TO authenticated USING (true);

CREATE TABLE public.audit_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id text NOT NULL,
  change_request_id uuid REFERENCES public.change_requests(id) ON DELETE RESTRICT,
  event_type text NOT NULL,
  field_name text NOT NULL,
  old_value text,
  new_value text,
  reason text NOT NULL,
  actor_id uuid,
  actor_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_entries_entity_created_idx ON public.audit_entries(entity_id, created_at DESC);
GRANT SELECT ON public.audit_entries TO authenticated;
GRANT ALL ON public.audit_entries TO service_role;
ALTER TABLE public.audit_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read permanent audit entries" ON public.audit_entries FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.prevent_audit_modification()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  RAISE EXCEPTION 'Audit entries are permanent and cannot be changed or deleted';
END;
$$;
CREATE TRIGGER audit_entries_never_changed BEFORE UPDATE OR DELETE ON public.audit_entries FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_modification();
