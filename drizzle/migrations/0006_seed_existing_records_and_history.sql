INSERT INTO public.records (id, kind, name, ref, detail, data) VALUES
('t-ashworth','Trust','The Ashworth Family Trust','TR-00412','Guernsey · Active','{"id":"t-ashworth","name":"The Ashworth Family Trust","kind":"Trust","type":"Trust","ref":"TR-00412","detail":"Guernsey · Active"}'),
('c-sarnia','Company','Sarnia Holdings Limited','CO-01187','Guernsey · Active','{"id":"c-sarnia","name":"Sarnia Holdings Limited","kind":"Company","type":"Company","ref":"CO-01187","detail":"Guernsey · Active"}'),
('t-lemarchant','Trust','Le Marchant Charitable Trust','TR-00508','Jersey · Active','{"id":"t-lemarchant","name":"Le Marchant Charitable Trust","kind":"Trust","type":"Trust","ref":"TR-00508","detail":"Jersey · Active"}'),
('c-havelet','Company','Havelet Property Co. Ltd','CO-01302','BVI · Dormant','{"id":"c-havelet","name":"Havelet Property Co. Ltd","kind":"Company","type":"Company","ref":"CO-01302","detail":"BVI · Dormant"}'),
('f-sarnia','Foundation','Sarnia Heritage Foundation','FD-00031','Guernsey foundation','{"id":"f-sarnia","name":"Sarnia Heritage Foundation","kind":"Foundation","type":"Foundation","ref":"FD-00031","detail":"Guernsey foundation"}'),
('lp-havelet','Partnership','Havelet Ventures LP','LP-00077','Guernsey limited partnership','{"id":"lp-havelet","name":"Havelet Ventures LP","kind":"Partnership","ref":"LP-00077","detail":"Guernsey limited partnership"}'),
('p-edward-ashworth','Individual','Edward Ashworth','—','Party on file','{"id":"p-edward-ashworth","name":"Edward Ashworth","kind":"Individual","ref":"—","detail":"Party on file"}'),
('p-margaret-ashworth','Individual','Margaret Ashworth','—','Party on file','{"id":"p-margaret-ashworth","name":"Margaret Ashworth","kind":"Individual","ref":"—","detail":"Party on file"}'),
('p-james-ashworth','Individual','James Ashworth','—','Party on file','{"id":"p-james-ashworth","name":"James Ashworth","kind":"Individual","ref":"—","detail":"Party on file"}'),
('p-sophie-ashworth','Individual','Sophie Ashworth','—','Party on file','{"id":"p-sophie-ashworth","name":"Sophie Ashworth","kind":"Individual","ref":"—","detail":"Party on file"}'),
('p-lighter-trustees-ltd','Company','Lighter Trustees Ltd','—','Party on file','{"id":"p-lighter-trustees-ltd","name":"Lighter Trustees Ltd","kind":"Company","type":"Company","ref":"—","detail":"Party on file"}'),
('p-robert-mauger','Individual','Robert Mauger','—','Party on file','{"id":"p-robert-mauger","name":"Robert Mauger","kind":"Individual","ref":"—","detail":"Party on file"}'),
('p-philippa-le-marchant','Individual','Philippa Le Marchant','—','Party on file','{"id":"p-philippa-le-marchant","name":"Philippa Le Marchant","kind":"Individual","ref":"—","detail":"Party on file"}'),
('p-island-hospice-foundation','Company','Island Hospice Foundation','—','Party on file','{"id":"p-island-hospice-foundation","name":"Island Hospice Foundation","kind":"Company","type":"Company","ref":"—","detail":"Party on file"}'),
('p-sark-heritage-society','Company','Sark Heritage Society','—','Party on file','{"id":"p-sark-heritage-society","name":"Sark Heritage Society","kind":"Company","type":"Company","ref":"—","detail":"Party on file"}'),
('p-lighter-directors-ltd','Company','Lighter Directors Ltd','—','Party on file','{"id":"p-lighter-directors-ltd","name":"Lighter Directors Ltd","kind":"Company","type":"Company","ref":"—","detail":"Party on file"}'),
('p-helen-brehaut','Individual','Helen Brehaut','—','Party on file','{"id":"p-helen-brehaut","name":"Helen Brehaut","kind":"Individual","ref":"—","detail":"Party on file"}');

INSERT INTO public.relationships (id, from_entity, to_entity, role, detail) VALUES
('r-edward-ashworth-settlor','p-edward-ashworth','t-ashworth','Settlor','UK resident · Deceased 2021'),
('r-margaret-ashworth-life-tenant','p-margaret-ashworth','t-ashworth','Life tenant','Discretionary'),
('r-james-ashworth-remainderman','p-james-ashworth','t-ashworth','Remainderman','Age 34'),
('r-sophie-ashworth-remainderman','p-sophie-ashworth','t-ashworth','Remainderman','Age 29'),
('r-lighter-trustees-ashworth','p-lighter-trustees-ltd','t-ashworth','Corporate trustee',NULL),
('r-robert-mauger-trustee','p-robert-mauger','t-ashworth','Individual trustee',NULL),
('r-lighter-directors-sarnia','p-lighter-directors-ltd','c-sarnia','Corporate director',NULL),
('r-helen-brehaut-director','p-helen-brehaut','c-sarnia','Director',NULL),
('r-ashworth-sarnia-shareholder','t-ashworth','c-sarnia','Shareholder','100% ordinary'),
('r-margaret-sarnia-ubo','p-margaret-ashworth','c-sarnia','UBO','Via trust · PEP check clear'),
('r-philippa-settlor','p-philippa-le-marchant','t-lemarchant','Settlor','Guernsey resident'),
('r-hospice-object','p-island-hospice-foundation','t-lemarchant','Charitable object',NULL),
('r-sark-object','p-sark-heritage-society','t-lemarchant','Charitable object',NULL),
('r-lighter-trustees-lemarchant','p-lighter-trustees-ltd','t-lemarchant','Corporate trustee',NULL),
('r-lighter-directors-havelet','p-lighter-directors-ltd','c-havelet','Corporate director',NULL),
('r-sarnia-havelet-shareholder','c-sarnia','c-havelet','Shareholder','100%'),
('r-margaret-havelet-ubo','p-margaret-ashworth','c-havelet','UBO','Indirect'),
('r-margaret-foundation-founder','p-margaret-ashworth','f-sarnia','Founder',NULL),
('r-helen-foundation-council','p-helen-brehaut','f-sarnia','Council member',NULL),
('r-james-foundation-beneficiary','p-james-ashworth','f-sarnia','Beneficiary',NULL),
('r-sarnia-lp-general-partner','c-sarnia','lp-havelet','General partner',NULL),
('r-ashworth-lp-limited-partner','t-ashworth','lp-havelet','Limited partner','60% interest'),
('r-foundation-lp-limited-partner','f-sarnia','lp-havelet','Limited partner','40% interest');

INSERT INTO public.audit_entries (entity_id, event_type, field_name, old_value, new_value, reason, actor_name, created_at)
SELECT from_entity, 'relationship_added', 'relationship', '—', role || ' → ' || to_entity, 'Initial approved relationship import', 'System import', created_at FROM public.relationships;
INSERT INTO public.audit_entries (entity_id, event_type, field_name, old_value, new_value, reason, actor_name, created_at)
SELECT to_entity, 'relationship_added', 'relationship', '—', role || ' ← ' || from_entity, 'Initial approved relationship import', 'System import', created_at FROM public.relationships;
INSERT INTO public.audit_entries (entity_id, event_type, field_name, old_value, new_value, reason, actor_name, created_at) VALUES
('t-ashworth','document_uploaded','document','—','Trust Deed (restated)','Initial sample document import','System import','2019-02-11T12:00:00Z'),
('t-ashworth','document_uploaded','document','—','Letter of Wishes','Initial sample document import','System import','2020-08-03T12:00:00Z'),
('t-ashworth','document_uploaded','document','—','Q2 Investment Report','Initial sample document import','System import','2026-07-15T12:00:00Z'),
('c-sarnia','document_uploaded','document','—','Memorandum & Articles','Initial sample document import','System import','2011-09-02T12:00:00Z'),
('c-sarnia','document_uploaded','document','—','Register of Members','Initial sample document import','System import','2026-03-10T12:00:00Z'),
('c-sarnia','document_uploaded','document','—','Board Minutes — Sep 2026','Initial sample document import','System import','2026-09-18T12:00:00Z'),
('t-lemarchant','document_uploaded','document','—','Trust Deed','Initial sample document import','System import','2015-11-20T12:00:00Z'),
('t-lemarchant','document_uploaded','document','—','Grant Report 2025','Initial sample document import','System import','2026-02-14T12:00:00Z'),
('c-havelet','document_uploaded','document','—','Certificate of Incorporation','Initial sample document import','System import','2017-06-12T12:00:00Z'),
('t-ashworth','review_completed','Annual trust review','—','Completed','Initial sample history','System import','2026-02-15T12:00:00Z'),
('c-sarnia','review_completed','Annual company review','—','Completed','Initial sample history','System import','2026-03-01T12:00:00Z');
