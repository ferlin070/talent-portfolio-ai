import test from "node:test";
import assert from "node:assert/strict";
import {publicRead,safeFailure} from "../lib/public-recovery.ts";
import {authFeedback} from "../lib/auth-feedback.ts";
const ok={data:[],error:null,status:200};
const failed=(status,code="unknown")=>({data:null,error:{code,message:"sensitive details"},status});
const pause=async()=>{};
test("transient portfolio errors retry once and return a real success",async()=>{
 let n=0;assert.deepEqual(await publicRead(async()=>++n===1?failed(0):ok,pause),ok);assert.equal(n,2);
});
test("transport exception gets bounded retry, never becomes an empty result",async()=>{
 let n=0;const r=await publicRead(async()=>{n++;throw Error("secret")},pause);assert.equal(n,2);assert.equal(r.status,0);assert.ok(r.error);assert.equal(r.data,null);assert.doesNotMatch(JSON.stringify(r),/secret/);
});
test("missing portfolio, permission and rate limit responses are not retried",async()=>{
 for(const expected of [ok,failed(400),failed(401),failed(403),failed(404),failed(429)]){let n=0;assert.deepEqual(await publicRead(async()=>{n++;return expected},pause),expected);assert.equal(n,1)}
});
test("503 remains an error after at most two tries",async()=>{let n=0;const r=await publicRead(async()=>{n++;return failed(503)},pause);assert.equal(n,2);assert.equal(r.status,503);assert.ok(r.error)});
test("failure logs omit private request and provider details",()=>{assert.deepEqual(safeFailure(failed(503,"bad secret")), {status:503,code:"unknown"});assert.deepEqual(safeFailure(failed(403,"PGRST301")),{status:403,code:"PGRST301"})});
test("email rate limit feedback is distinct from login and does not leak provider details",()=>{
 assert.equal(authFeedback({code:"over_email_send_rate_limit"}).cooldown,60);
 assert.match(authFeedback({message:"email rate limit exceeded"}).message,/Had penghantaran/);
 assert.equal(authFeedback({code:"email_not_confirmed"}).cooldown,0);
 assert.match(authFeedback({code:"invalid_credentials"}).message,/tidak tepat/);
 assert.doesNotMatch(authFeedback({message:"private provider detail"}).message,/private provider/);
 assert.equal(authFeedback({status:429}).cooldown,60);
});
