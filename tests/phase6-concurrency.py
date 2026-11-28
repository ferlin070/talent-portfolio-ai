"""CI-only: three independent local psql processes, no hosted connection."""
import os, subprocess, time
assert os.environ.get("GITHUB_ACTIONS") == "true"
env = {k:v for k,v in os.environ.items() if not k.startswith("PG")}
cmd = ["sudo","-u","postgres","psql","-X","-h","/var/run/postgresql","-d","talentfolio_ci","-v","ON_ERROR_STOP=1","-Atq"]
def sql(s):
    return subprocess.check_output(cmd,input=s,text=True,env=env,timeout=25).strip()
admin="67000000-0000-4000-8000-000000000001"
student="67000000-0000-4000-8000-000000000002"
tenant="68000000-0000-4000-8000-000000000001"
token="c"*64
sql(f"""
INSERT INTO auth.users(id,email,email_confirmed_at) VALUES ('{admin}','race-admin@example.invalid',now()),('{student}','race-student@example.invalid',now());
INSERT INTO auth.sessions(id,user_id) VALUES ('{admin}','{admin}'),('{student}','{student}');
INSERT INTO public.institutions(id,name,slug) VALUES ('{tenant}','Synthetic Race','tf-race');
INSERT INTO public.institution_memberships(institution_id,user_id,role) VALUES ('{tenant}','{admin}','institution_admin');
INSERT INTO tf_institution_private.invitations(institution_id,issued_by,recipient_email,role,token_digest,expires_at) VALUES ('{tenant}','{admin}','race-student@example.invalid','student',sha256(convert_to('{token}','UTF8')),now()+interval '1 day');
""")
def actor(name):
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,env=env)
    p.stdin.write(f"""SET application_name='{name}'; SET statement_timeout='15s'; BEGIN; SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub='{student}';
SET LOCAL request.jwt.claims='{{"sub":"{student}","session_id":"{student}"}}';
""")
    p.stdin.flush()
    return p
a=actor("tf_race_a")
b=actor("tf_race_b")
try:
    a.stdin.write(f"SELECT public.tf_accept_institution_invite('{token}');\n")
    a.stdin.flush()
    assert a.stdout.readline().strip()==tenant
    b.stdin.write(f"""DO $$ BEGIN
      BEGIN PERFORM public.tf_accept_institution_invite('{token}');
        RAISE EXCEPTION 'Concurrent replay succeeded';
      EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    END $$;
    COMMIT;
    """)
    b.stdin.flush()
    for _ in range(100):
        if sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='tf_race_b' AND wait_event_type='Lock'")=="1":
            break
        time.sleep(.05)
    else:
        raise AssertionError("Second connection never observed waiting on lock")
    out,err=a.communicate("COMMIT;\n",timeout=20)
    assert a.returncode==0,err
    out,err=b.communicate(timeout=20)
    assert b.returncode==0,err
    assert sql(f"SELECT count(*) FROM public.institution_memberships WHERE institution_id='{tenant}' AND user_id='{student}'")=="1"
    assert sql(f"SELECT count(*) FROM tf_institution_private.invitation_audit a JOIN tf_institution_private.invitations i ON i.id=a.invitation_id WHERE i.institution_id='{tenant}' AND a.event_type='accepted'")=="1"
    print("PASS: observed concurrent lock wait; exactly one acceptance and audit event")
finally:
    for p in (a,b):
        if p.poll() is None:
            p.kill()
            p.wait()
