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
def actor(name, user=student):
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,env=env)
    p.stdin.write(f"""SET application_name='{name}'; SET statement_timeout='15s'; BEGIN; SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub='{user}';
SET LOCAL request.jwt.claims='{{"sub":"{user}","session_id":"{user}"}}';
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

# Each race has its own tenant; no production credentials or records.
def fixture(n, expiry="interval '1 day'"):
    t=f"68000000-0000-4000-8000-{n:012d}"
    tok=f"{n:064x}"
    sql(f"""INSERT INTO public.institutions(id,name,slug) VALUES ('{t}','Synthetic Race {n}','tf-race-{n}');
    INSERT INTO public.institution_memberships(institution_id,user_id,role) VALUES ('{t}','{admin}','institution_admin');
    INSERT INTO tf_institution_private.invitations(institution_id,issued_by,recipient_email,role,token_digest,expires_at) VALUES ('{t}','{admin}','race-student@example.invalid','student',sha256(convert_to('{tok}','UTF8')),now()+{expiry});""")
    return t,tok
def race(first, second, expected, first_user, second_user, delay=0):
    a=actor("tf_race_first",first_user)
    b=actor("tf_race_second",second_user)
    try:
        a.stdin.write(first+";\n")
        a.stdin.flush()
        assert a.stdout.readline().strip()==expected
        b.stdin.write(second+";\nCOMMIT;\n")
        b.stdin.flush()
        for _ in range(100):
            if sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='tf_race_second' AND wait_event_type='Lock'")=="1":
                break
            time.sleep(.05)
        else:
            raise AssertionError("Missing concurrent lock wait")
        time.sleep(delay)
        _,err=a.communicate("COMMIT;\n",timeout=20)
        assert a.returncode==0,err
        out,err=b.communicate(timeout=20)
        assert b.returncode==0,err
        return out.strip()
    finally:
        for p in (a,b):
            if p.poll() is None:
                p.kill()
                p.wait()
def denied(query, condition="insufficient_privilege"):
    return f"DO $$ BEGIN BEGIN PERFORM {query}; RAISE EXCEPTION 'Unexpected success'; EXCEPTION WHEN {condition} THEN NULL; END; END $$"
for n, revoke_first in [(2,True),(3,False)]:
    t,tok=fixture(n)
    iid=sql(f"SELECT id FROM tf_institution_private.invitations WHERE institution_id='{t}'")
    accept=f"public.tf_accept_institution_invite('{tok}')"
    revoke=f"public.tf_revoke_institution_invite('{t}','{iid}')"
    if revoke_first:
        race("SELECT "+revoke,denied(accept),"t",admin,student)
    else:
        assert race("SELECT "+accept,"SELECT "+revoke,t,student,admin)=="f"
    expected="revoked" if revoke_first else "accepted"
    assert sql(f"SELECT count(*) FROM tf_institution_private.invitation_audit WHERE invitation_id='{iid}' AND event_type='{expected}'")=="1"
    assert sql(f"SELECT count(*) FROM public.institution_memberships WHERE institution_id='{t}' AND user_id='{student}'")==("0" if revoke_first else "1")
    print("PASS: revoke/accept ordering",expected)
for n, count, age, cap in [(4,29,"0 hours",30),(5,99,"2 hours",100)]:
    t,tok=fixture(n)
    sql(f"""UPDATE tf_institution_private.invitations SET created_at=now()-interval '{age}' WHERE institution_id='{t}';
    INSERT INTO tf_institution_private.invitations(institution_id,issued_by,recipient_email,role,token_digest,created_at,expires_at)
    SELECT '{t}','{admin}','quota@example.invalid','student',sha256(convert_to('{t}'||n,'UTF8')),now()-interval '{age}',now()+interval '1 day' FROM generate_series(1,{count-1}) n;""")
    issue=f"public.tf_issue_institution_invite('{t}','quota@example.invalid','student')"
    race("SELECT count(*) FROM "+issue,denied(issue,"invalid_parameter_value"),"1",admin,admin)
    assert sql(f"SELECT count(*) FROM tf_institution_private.invitations WHERE institution_id='{t}'")==str(cap)
    print("PASS: concurrent quota",cap)
# Hold the invite row without changing it while its expiry passes.
t,tok=fixture(6,"interval '4 seconds'")
iid=sql(f"SELECT id FROM tf_institution_private.invitations WHERE institution_id='{t}'")
a=subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,env=env)
b=actor("tf_race_expiry")
try:
    a.stdin.write(f"BEGIN; SELECT id FROM tf_institution_private.invitations WHERE id='{iid}' FOR UPDATE;\n")
    a.stdin.flush()
    assert a.stdout.readline().strip()==iid
    b.stdin.write(denied(f"public.tf_accept_institution_invite('{tok}')")+";\nCOMMIT;\n")
    b.stdin.flush()
    for _ in range(100):
        if sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='tf_race_expiry' AND wait_event_type='Lock'")=="1":
            break
        time.sleep(.05)
    else:
        raise AssertionError("Expiry test did not wait")
    time.sleep(4.5)
    _,err=a.communicate("COMMIT;\n",timeout=20)
    assert a.returncode==0,err
    _,err=b.communicate(timeout=20)
    assert b.returncode==0,err
    assert sql(f"SELECT count(*) FROM public.institution_memberships WHERE institution_id='{t}' AND user_id='{student}'")=="0"
    print("PASS: expiry during lock wait")
finally:
    for p in (a,b):
        if p.poll() is None:
            p.kill()
            p.wait()
