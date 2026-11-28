-- Disposable local database only. Synthetic identities and invitations roll back.
BEGIN;
INSERT INTO auth.users(id,email,email_confirmed_at,created_at,updated_at) VALUES
 ('65000000-0000-4000-8000-000000000001','invite-admin@example.invalid',now(),now(),now()),
 ('65000000-0000-4000-8000-000000000002','invite-student@example.invalid',now(),now(),now()),
 ('65000000-0000-4000-8000-000000000003','invite-other@example.invalid',now(),now(),now()),
 ('65000000-0000-4000-8000-000000000004','invite-unconfirmed@example.invalid',NULL,now(),now());
INSERT INTO auth.sessions(id,user_id,not_after)
SELECT id,id,now()+interval '1 hour' FROM auth.users WHERE id::text LIKE '65000000-0000-4000-8000-00000000000%';
INSERT INTO public.institutions(id,name,slug) VALUES
 ('66000000-0000-4000-8000-000000000001','Synthetic Invite Institution','tf6-invite-a'),
 ('66000000-0000-4000-8000-000000000002','Synthetic Other Institution','tf6-invite-b');
INSERT INTO public.institution_memberships(institution_id,user_id,role) VALUES
 ('66000000-0000-4000-8000-000000000001','65000000-0000-4000-8000-000000000001','institution_admin');
DO $inviteqa$
BEGIN
 IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid='tf_institution_private.invitations'::regclass) OR has_schema_privilege('anon','tf_institution_private','USAGE') OR has_table_privilege('anon','tf_institution_private.invitations','SELECT') OR has_table_privilege('authenticated','tf_institution_private.invitations','INSERT,UPDATE,DELETE') OR has_schema_privilege('authenticated','tf_institution_private','USAGE') OR has_table_privilege('authenticated','tf_institution_private.invitations','SELECT')
 OR has_function_privilege('anon','public.tf_issue_institution_invite(uuid,text,text)','EXECUTE')
 OR has_function_privilege('anon','public.tf_accept_institution_invite(text)','EXECUTE')
 OR has_function_privilege('anon','public.tf_revoke_institution_invite(uuid,uuid)','EXECUTE')
 OR has_function_privilege('anon','public.tf_preview_institution_invite(text)','EXECUTE')
 OR has_function_privilege('anon','public.tf_list_institution_invites(uuid)','EXECUTE') THEN
  RAISE EXCEPTION 'Unexpected invitation access';
 END IF;
END $inviteqa$;
SET LOCAL ROLE authenticated;
DO $inviteqa$
DECLARE issued record; revoked record; target uuid; reused boolean; existing record;
BEGIN
 PERFORM set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000001',true);
 PERFORM set_config('request.jwt.claims','{"sub":"65000000-0000-4000-8000-000000000001","session_id":"65000000-0000-4000-8000-000000000001"}',true);
 BEGIN
  PERFORM public.tf_issue_institution_invite('66000000-0000-4000-8000-000000000001','invite-student@example.invalid','institution_admin');
  RAISE EXCEPTION 'Admin invitation allowed';
 EXCEPTION WHEN invalid_parameter_value THEN NULL;
 END;
 BEGIN
  PERFORM public.tf_issue_institution_invite('66000000-0000-4000-8000-000000000002','invite-student@example.invalid','student');
  RAISE EXCEPTION 'Cross-tenant invitation allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 SELECT * INTO issued FROM public.tf_issue_institution_invite('66000000-0000-4000-8000-000000000001',' Invite-Student@EXAMPLE.INVALID ','student');
 IF issued.invite_token !~ '^[a-f0-9]{64}$' OR issued.valid_until<=now() THEN RAISE EXCEPTION 'Invalid issued token'; END IF;
 SELECT * INTO revoked FROM public.tf_issue_institution_invite('66000000-0000-4000-8000-000000000001','invite-other@example.invalid','lecturer');
 IF NOT public.tf_revoke_institution_invite('66000000-0000-4000-8000-000000000001',revoked.invite_id) THEN RAISE EXCEPTION 'Revocation failed'; END IF;
 IF (SELECT count(*) FROM public.tf_list_institution_invites('66000000-0000-4000-8000-000000000001'))<>2 THEN RAISE EXCEPTION 'Admin invite history missing'; END IF;
 PERFORM set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000003',true);
 PERFORM set_config('request.jwt.claims','{"sub":"65000000-0000-4000-8000-000000000003","session_id":"65000000-0000-4000-8000-000000000003"}',true);
 IF EXISTS(SELECT 1 FROM public.tf_preview_institution_invite(issued.invite_token)) THEN RAISE EXCEPTION 'Wrong-email preview leak'; END IF;
 BEGIN
  PERFORM public.tf_list_institution_invites('66000000-0000-4000-8000-000000000001');
  RAISE EXCEPTION 'Non-admin history access';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
  PERFORM public.tf_accept_institution_invite(issued.invite_token);
  RAISE EXCEPTION 'Wrong email accepted invitation';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
  PERFORM public.tf_accept_institution_invite(revoked.invite_token);
  RAISE EXCEPTION 'Revoked invitation accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
  PERFORM public.tf_issue_institution_invite('66000000-0000-4000-8000-000000000001','invite-other@example.invalid','student');
  RAISE EXCEPTION 'Non-admin invitation allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 PERFORM set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000002',true);
 PERFORM set_config('request.jwt.claims','{"sub":"65000000-0000-4000-8000-000000000002","session_id":"65000000-0000-4000-8000-000000000002"}',true);
 IF (SELECT count(*) FROM public.tf_preview_institution_invite(issued.invite_token) WHERE institution_name='Synthetic Invite Institution' AND invite_role='student')<>1 THEN RAISE EXCEPTION 'Recipient preview invalid'; END IF;
 target:=public.tf_accept_institution_invite(issued.invite_token);
 IF EXISTS(SELECT 1 FROM public.tf_preview_institution_invite(issued.invite_token)) THEN RAISE EXCEPTION 'Used invitation preview allowed'; END IF;
 IF target<>'66000000-0000-4000-8000-000000000001'::uuid OR NOT EXISTS(SELECT 1 FROM public.institution_memberships WHERE institution_id=target AND role='student' AND status='active') THEN
  RAISE EXCEPTION 'Invitation acceptance failed';
 END IF;
 BEGIN
  PERFORM public.tf_accept_institution_invite(issued.invite_token);
  RAISE EXCEPTION 'Invitation replay permitted';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 PERFORM set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000001',true);
 PERFORM set_config('request.jwt.claims','{"sub":"65000000-0000-4000-8000-000000000001","session_id":"65000000-0000-4000-8000-000000000001"}',true);
 SELECT * INTO existing FROM public.tf_issue_institution_invite('66000000-0000-4000-8000-000000000001','invite-student@example.invalid','lecturer');
 SELECT * INTO revoked FROM public.tf_issue_institution_invite('66000000-0000-4000-8000-000000000001','invite-unconfirmed@example.invalid','student');
 PERFORM set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000004',true);
 PERFORM set_config('request.jwt.claims','{"sub":"65000000-0000-4000-8000-000000000004","session_id":"65000000-0000-4000-8000-000000000004"}',true);
 BEGIN
  PERFORM public.tf_accept_institution_invite(revoked.invite_token);
  RAISE EXCEPTION 'Unconfirmed email accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 PERFORM set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000002',true);
 PERFORM set_config('request.jwt.claims','{"sub":"65000000-0000-4000-8000-000000000002","session_id":"65000000-0000-4000-8000-000000000002"}',true);
 BEGIN
  PERFORM public.tf_accept_institution_invite(existing.invite_token);
  RAISE EXCEPTION 'Existing membership overwritten';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 IF NOT EXISTS(SELECT 1 FROM public.institution_memberships WHERE institution_id=target AND role='student') THEN RAISE EXCEPTION 'Existing role changed'; END IF;
END $inviteqa$;
RESET ROLE;
DO $inviteqa$
BEGIN
 IF (SELECT count(*) FROM tf_institution_private.invitations WHERE accepted_at IS NOT NULL)<>1 THEN RAISE EXCEPTION 'Unexpected redemption count'; END IF;
 IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='tf_institution_private' AND table_name='invitations' AND column_name='invite_token') THEN RAISE EXCEPTION 'Raw token storage'; END IF;
END $inviteqa$;

-- Explicit expired and suspended-issuer fixtures (no production changes).
INSERT INTO tf_institution_private.invitations(institution_id,issued_by,recipient_email,role,token_digest,created_at,expires_at) VALUES
 ('66000000-0000-4000-8000-000000000001','65000000-0000-4000-8000-000000000001','invite-other@example.invalid','lecturer',sha256(convert_to(repeat('a',64),'UTF8')),now()-interval '8 days',now()-interval '1 day'),
 ('66000000-0000-4000-8000-000000000001','65000000-0000-4000-8000-000000000001','invite-other@example.invalid','lecturer',sha256(convert_to(repeat('b',64),'UTF8')),now(),now()+interval '1 day');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000003',true);
 SELECT set_config('request.jwt.claims','{"sub":"65000000-0000-4000-8000-000000000003","session_id":"65000000-0000-4000-8000-000000000003"}',true);
DO $inviteqa$
BEGIN
 IF EXISTS(SELECT 1 FROM public.tf_preview_institution_invite(repeat('a',64))) THEN RAISE EXCEPTION 'Expired preview allowed'; END IF;
 BEGIN
  PERFORM public.tf_accept_institution_invite(repeat('a',64));
  RAISE EXCEPTION 'Expired token accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
END $inviteqa$;
RESET ROLE;
UPDATE public.institution_memberships SET status='suspended' WHERE user_id='65000000-0000-4000-8000-000000000001';
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000003',true);
 SELECT set_config('request.jwt.claims','{"sub":"65000000-0000-4000-8000-000000000003","session_id":"65000000-0000-4000-8000-000000000003"}',true);
DO $inviteqa$
BEGIN
 IF EXISTS(SELECT 1 FROM public.tf_preview_institution_invite(repeat('b',64))) THEN RAISE EXCEPTION 'Suspended issuer preview allowed'; END IF;
 BEGIN
  PERFORM public.tf_accept_institution_invite(repeat('b',64));
  RAISE EXCEPTION 'Suspended issuer token accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
END $inviteqa$;
RESET ROLE;
UPDATE public.institution_memberships SET status='active' WHERE user_id='65000000-0000-4000-8000-000000000001';
UPDATE public.institutions SET status='suspended' WHERE slug='tf6-invite-a';
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000003',true);
 SELECT set_config('request.jwt.claims','{"sub":"65000000-0000-4000-8000-000000000003","session_id":"65000000-0000-4000-8000-000000000003"}',true);
DO $inviteqa$
BEGIN
 IF EXISTS(SELECT 1 FROM public.tf_preview_institution_invite(repeat('b',64))) THEN RAISE EXCEPTION 'Suspended tenant preview allowed'; END IF;
 BEGIN
  PERFORM public.tf_accept_institution_invite(repeat('b',64));
  RAISE EXCEPTION 'Suspended tenant token accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
END $inviteqa$;
RESET ROLE;
UPDATE public.institutions SET status='active' WHERE slug='tf6-invite-a';
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000001',true);
 SELECT set_config('request.jwt.claims','{"sub":"65000000-0000-4000-8000-000000000001","session_id":"65000000-0000-4000-8000-000000000001"}',true);
DO $inviteqa$
DECLARE successes integer:=0; limited boolean:=false;
BEGIN
 FOR n IN 1..31 LOOP
  BEGIN
   PERFORM public.tf_issue_institution_invite('66000000-0000-4000-8000-000000000001','quota-'||n||'@example.invalid','student');
   successes:=successes+1;
  EXCEPTION WHEN invalid_parameter_value THEN limited:=true; EXIT;
  END;
 END LOOP;
 IF NOT limited OR successes<>25 THEN RAISE EXCEPTION 'Unexpected hourly invitation quota: %',successes; END IF;
END $inviteqa$;
RESET ROLE;
-- Independently exercise the pending cap without the hourly cap masking it.
INSERT INTO tf_institution_private.invitations(institution_id,issued_by,recipient_email,role,token_digest,created_at,expires_at)
SELECT '66000000-0000-4000-8000-000000000001','65000000-0000-4000-8000-000000000001','pending-'||n||'@example.invalid','student',sha256(convert_to('pending-cap-'||n,'UTF8')),now()-interval '2 hours',now()+interval '1 day'
FROM generate_series(1,100) n;
UPDATE tf_institution_private.invitations SET created_at=created_at-interval '2 hours',expires_at=expires_at-interval '2 hours' WHERE created_at>now()-interval '1 hour';
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000001',true);
 SELECT set_config('request.jwt.claims','{"sub":"65000000-0000-4000-8000-000000000001","session_id":"65000000-0000-4000-8000-000000000001"}',true);
DO $inviteqa$
BEGIN
 BEGIN
  PERFORM public.tf_issue_institution_invite('66000000-0000-4000-8000-000000000001','pending-overflow@example.invalid','student');
  RAISE EXCEPTION 'Pending invitation quota bypassed';
 EXCEPTION WHEN invalid_parameter_value THEN NULL;
 END;
END $inviteqa$;
RESET ROLE;
-- Missing, foreign, expired and revoked sessions must fail closed.
SET LOCAL ROLE authenticated;
DO $qa$
DECLARE claims text;
BEGIN
 PERFORM set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000001',true);
 FOREACH claims IN ARRAY ARRAY['{}','{"session_id":"65000000-0000-4000-8000-000000000002"}','{"session_id":"invalid"}'] LOOP
  PERFORM set_config('request.jwt.claims',claims,true);
  BEGIN
   PERFORM public.tf_list_institution_invites('66000000-0000-4000-8000-000000000001');
   RAISE EXCEPTION 'Invalid session permitted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
 END LOOP;
END $qa$;
RESET ROLE;
UPDATE auth.sessions SET not_after=now()-interval '1 hour' WHERE id='65000000-0000-4000-8000-000000000001';
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"session_id":"65000000-0000-4000-8000-000000000001"}',true);
DO $qa$ BEGIN
 BEGIN
  PERFORM public.tf_list_institution_invites('66000000-0000-4000-8000-000000000001');
  RAISE EXCEPTION 'Expired session permitted';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
END $qa$;
RESET ROLE;
DELETE FROM auth.sessions WHERE id='65000000-0000-4000-8000-000000000001';
SET LOCAL ROLE authenticated;
DO $qa$ BEGIN
 BEGIN
  PERFORM public.tf_list_institution_invites('66000000-0000-4000-8000-000000000001');
  RAISE EXCEPTION 'Revoked session permitted';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
END $qa$;
RESET ROLE;
-- Synthetic cascade only; history must survive.
DELETE FROM auth.users WHERE id='65000000-0000-4000-8000-000000000001';
DO $qa$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM tf_institution_private.invitation_audit WHERE event_type='removed')
 OR NOT EXISTS(SELECT 1 FROM tf_institution_private.invitation_audit WHERE event_type='accepted')
 OR has_table_privilege('authenticated','tf_institution_private.invitation_audit','SELECT,INSERT,UPDATE,DELETE')
 THEN RAISE EXCEPTION 'Audit preservation or privileges failed'; END IF;
END $qa$;
ROLLBACK;
