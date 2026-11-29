import test from "node:test";
import assert from "node:assert/strict";
import {safeSocialUrl,readSocialLinks} from "../lib/social-links.ts";
test("social URLs require HTTPS and correct domain",()=>{
 assert.equal(safeSocialUrl("LinkedIn","https://www.linkedin.com/in/student"),"https://www.linkedin.com/in/student");
 for(const value of ["javascript:alert(1)","http://linkedin.com","https://linkedin.com.evil.example","https://evil.example@linkedin.com","https://linkedin.com:444"])assert.throws(()=>safeSocialUrl("LinkedIn",value));
});
test("metadata reader ignores invalid and unknown fields",()=>{
 assert.deepEqual(readSocialLinks({GitHub:"https://github.com/student",X:"https://evil.example",role:"admin"}),{GitHub:"https://github.com/student"});
});
